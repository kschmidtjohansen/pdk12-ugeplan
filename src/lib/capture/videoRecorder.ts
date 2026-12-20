import { motionWarnings, luminanceOf, pickWarning, type CaptureWarning, type MotionSample } from './warnings';
import { MAX_RECORDING_MS, pickVideoType, extensionFor } from './plan';

/** What a recorder reports while it runs (about four times a second). */
export interface RecorderTick { elapsedMs: number; warning: CaptureWarning | null; detail: string | null }

export interface RecordedFile { name: string; type: string; blob: Blob }

export interface RecordingResult {
  files: RecordedFile[];
  durationMs: number;
  roomMarks: number[];
  warningSeconds: Partial<Record<CaptureWarning, number>>;
}

export interface Recorder {
  markRoom(): void;
  stop(): Promise<RecordingResult>;
  cancel(): void;
}

type PermissionFn = () => Promise<'granted' | 'denied' | 'default'>;

/**
 * iPhone asks for the motion sensors; the request must start inside the tap that starts recording,
 * so call this before anything is awaited. Android and desktop answer "granted" at once.
 */
export function requestMotionPermission(): Promise<boolean> {
  const ask = (ctor: unknown): Promise<boolean> => {
    const fn = (ctor as { requestPermission?: PermissionFn } | undefined)?.requestPermission;
    return typeof fn === 'function' ? fn.call(ctor).then(r => r === 'granted', () => false) : Promise.resolve(true);
  };
  const w = window as unknown as { DeviceMotionEvent?: unknown; DeviceOrientationEvent?: unknown };
  return Promise.all([ask(w.DeviceMotionEvent), ask(w.DeviceOrientationEvent)]).then(([a, b]) => a && b);
}

/** Keeps the screen on while recording, where the browser allows it. */
export async function keepScreenOn(): Promise<() => void> {
  try {
    const lock = await (navigator as unknown as { wakeLock?: { request(t: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock?.request('screen');
    return () => { void lock?.release().catch(() => undefined); };
  } catch {
    return () => undefined;
  }
}

/**
 * Video mode (iPhone, and Android without AR): the rear camera is filmed while the motion sensors
 * are logged; warnings come from the sensors and the picture's brightness.
 */
export async function startVideoRecording(opts: {
  preview: HTMLVideoElement;
  motionAllowed: Promise<boolean>;
  onTick: (t: RecorderTick) => void;
  onAutoStop: () => void;
}): Promise<Recorder> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } },
  });
  const type = pickVideoType(t => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t));
  if (!type) { stream.getTracks().forEach(t => t.stop()); throw new Error('Telefonen kan ikke optage video i browseren.'); }

  opts.preview.srcObject = stream;
  opts.preview.muted = true;
  opts.preview.setAttribute('playsinline', '');
  await opts.preview.play().catch(() => undefined);

  const trackSettings = stream.getVideoTracks()[0]?.getSettings?.() ?? null;
  const motionOk = await opts.motionAllowed;
  const t0 = performance.now();
  const motion: MotionSample[] = [];
  const orientation: number[][] = [];
  const onMotion = (e: DeviceMotionEvent) => {
    const a = e.acceleration, g = e.accelerationIncludingGravity, r = e.rotationRate;
    motion.push({
      t: performance.now() - t0,
      ax: a?.x ?? null, ay: a?.y ?? null, az: a?.z ?? null,
      gx: g?.x ?? 0, gy: g?.y ?? 0, gz: g?.z ?? 0,
      ra: r?.alpha ?? 0, rb: r?.beta ?? 0, rg: r?.gamma ?? 0,
    });
  };
  const onOrientation = (e: DeviceOrientationEvent) => orientation.push([performance.now() - t0, e.alpha ?? 0, e.beta ?? 0, e.gamma ?? 0]);
  if (motionOk) {
    window.addEventListener('devicemotion', onMotion);
    window.addEventListener('deviceorientation', onOrientation);
  }

  const chunks: Blob[] = [];
  const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 5_000_000 });
  recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  recorder.start(1000);
  const release = await keepScreenOn();

  const probe = document.createElement('canvas');
  probe.width = 32; probe.height = 18;
  const probeCtx = probe.getContext('2d', { willReadFrequently: true });
  let luminance: number | null = null;
  const roomMarks: number[] = [];
  const warningSeconds: Partial<Record<CaptureWarning, number>> = {};
  let lastTick = 0;

  const lightTimer = window.setInterval(() => {
    if (!probeCtx || opts.preview.readyState < 2) return;
    probeCtx.drawImage(opts.preview, 0, 0, probe.width, probe.height);
    luminance = luminanceOf(probeCtx.getImageData(0, 0, probe.width, probe.height).data);
  }, 1000);
  const tickTimer = window.setInterval(() => {
    const now = performance.now() - t0;
    // only the last few seconds matter for the warnings
    const tail = motion.length > 400 ? motion.slice(-400) : motion;
    const warning = pickWarning(motionWarnings(tail, now, luminance));
    if (warning) warningSeconds[warning] = (warningSeconds[warning] ?? 0) + (now - lastTick) / 1000;
    lastTick = now;
    const detail = !motionOk ? 'Bevægelsessensorerne er ikke tilladt. Optagelsen virker, men uden advarsler om bevægelse.'
      : motion.length === 0 && now > 2500 ? 'Telefonen sender ingen bevægelsesdata. Optagelsen virker, men uden advarsler om bevægelse.' : null;
    opts.onTick({ elapsedMs: now, warning, detail });
    if (now >= MAX_RECORDING_MS) opts.onAutoStop();
  }, 250);

  const cleanup = () => {
    window.clearInterval(tickTimer);
    window.clearInterval(lightTimer);
    window.removeEventListener('devicemotion', onMotion);
    window.removeEventListener('deviceorientation', onOrientation);
    stream.getTracks().forEach(t => t.stop());
    opts.preview.srcObject = null;
    release();
  };

  return {
    markRoom: () => roomMarks.push(Math.round(performance.now() - t0)),
    cancel: () => { try { recorder.stop(); } catch { /* already stopped */ } cleanup(); },
    stop: () => new Promise<RecordingResult>(resolve => {
      const durationMs = Math.round(performance.now() - t0);
      recorder.onstop = () => {
        cleanup();
        const video = new Blob(chunks, { type: type.split(';')[0] });
        const sensors = {
          motionFields: ['t', 'ax', 'ay', 'az', 'gx', 'gy', 'gz', 'rotAlpha', 'rotBeta', 'rotGamma'],
          motion: motion.map(m => [Math.round(m.t), m.ax, m.ay, m.az, m.gx, m.gy, m.gz, m.ra, m.rb, m.rg]),
          orientationFields: ['t', 'alpha', 'beta', 'gamma'],
          orientation,
          videoTrack: trackSettings,
        };
        resolve({
          durationMs,
          roomMarks,
          warningSeconds,
          files: [
            { name: `video.${extensionFor(type)}`, type: video.type, blob: video },
            { name: 'sensors.json', type: 'application/json', blob: new Blob([JSON.stringify(sensors)], { type: 'application/json' }) },
          ],
        });
      };
      recorder.stop();
    }),
  };
}
