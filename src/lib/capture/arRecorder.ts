import { pickWarning, poseWarnings, luminanceOf, type CaptureWarning, type DepthSample, type PoseSample } from './warnings';
import { MAX_RECORDING_MS } from './plan';
import { keepScreenOn, type Recorder, type RecorderTick, type RecordedFile, type RecordingResult } from './videoRecorder';

// ---------- The small part of WebXR used here (not in TypeScript's DOM types) ----------
interface XRRigidTransform { position: DOMPointReadOnly; orientation: DOMPointReadOnly; matrix: Float32Array }
interface XRCamera { width: number; height: number }
interface XRView { transform: XRRigidTransform; projectionMatrix: Float32Array; camera?: XRCamera }
interface XRViewerPose { transform: XRRigidTransform; views: readonly XRView[]; emulatedPosition: boolean }
interface XRCPUDepthInformation { width: number; height: number; getDepthInMeters(x: number, y: number): number }
interface XRFrame {
  getViewerPose(space: XRReferenceSpace): XRViewerPose | null;
  getDepthInformation?(view: XRView): XRCPUDepthInformation | null;
}
type XRReferenceSpace = object;
interface XRWebGLLayerLike { framebuffer: WebGLFramebuffer | null; framebufferWidth: number; framebufferHeight: number }
interface XRSession extends EventTarget {
  enabledFeatures?: readonly string[];
  renderState: { baseLayer?: XRWebGLLayerLike };
  updateRenderState(s: { baseLayer: XRWebGLLayerLike }): void;
  requestReferenceSpace(t: 'local' | 'local-floor'): Promise<XRReferenceSpace>;
  requestAnimationFrame(cb: (time: number, frame: XRFrame) => void): number;
  end(): Promise<void>;
}
interface XRSystem { isSessionSupported(mode: string): Promise<boolean>; requestSession(mode: string, init: object): Promise<XRSession> }
interface XRGlobals {
  XRWebGLLayer: new (s: XRSession, gl: WebGLRenderingContext | WebGL2RenderingContext) => XRWebGLLayerLike;
  XRWebGLBinding?: new (s: XRSession, gl: WebGLRenderingContext | WebGL2RenderingContext) => { getCameraImage(c: XRCamera): WebGLTexture | null };
}

const xr = (): XRSystem | undefined => (navigator as unknown as { xr?: XRSystem }).xr;

/** Does this browser offer AR sessions (Chrome on ARCore phones)? Never throws. */
export async function arSupported(): Promise<boolean> {
  try { return (await xr()?.isSessionSupported('immersive-ar')) === true; } catch { return false; }
}

const DEPTH_W = 24, DEPTH_H = 18;
const DEPTH_EVERY_MS = 333;
const FRAME_EVERY_MS = 1000;
const MAX_FRAMES = 900;
const FRAME_LONG_SIDE = 1280;

/** Copies the camera texture into a small framebuffer and reads it back as RGBA (top row first). */
function cameraReader(gl: WebGLRenderingContext) {
  const vs = 'attribute vec2 p;varying vec2 uv;void main(){uv=p*0.5+0.5;gl_Position=vec4(p,0.0,1.0);}';
  const fs = 'precision mediump float;varying vec2 uv;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,uv);}';
  const compile = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  let fb: WebGLFramebuffer | null = null, tex: WebGLTexture | null = null, w = 0, h = 0;

  return (camera: WebGLTexture, cw: number, ch: number): { rgba: Uint8ClampedArray; w: number; h: number } => {
    const scale = Math.min(1, FRAME_LONG_SIDE / Math.max(cw, ch));
    const tw = Math.round(cw * scale), th = Math.round(ch * scale);
    if (tw !== w || th !== h) {
      w = tw; h = th;
      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.viewport(0, 0, w, h);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, camera);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const raw = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, raw);
    // WebGL reads bottom row first
    const rgba = new Uint8ClampedArray(raw.length);
    const row = w * 4;
    for (let y = 0; y < h; y++) rgba.set(raw.subarray((h - 1 - y) * row, (h - y) * row), y * row);
    return { rgba, w, h };
  };
}

/**
 * AR mode (Chrome on Android with ARCore): the phone's position in metres, a coarse depth grid and,
 * where the browser allows camera access, one picture a second. The camera picture itself is drawn
 * by the browser; `overlay` (the recording controls) is shown on top of it.
 */
export async function startArRecording(opts: {
  overlay: HTMLElement;
  onTick: (t: RecorderTick) => void;
  onAutoStop: () => void;
  onEnded: () => void;
}): Promise<Recorder> {
  const system = xr();
  if (!system) throw new Error('AR findes ikke i denne browser.');
  const session = await system.requestSession('immersive-ar', {
    requiredFeatures: ['local'],
    optionalFeatures: ['depth-sensing', 'dom-overlay', 'camera-access'],
    depthSensing: { usagePreference: ['cpu-optimized'], dataFormatPreference: ['luminance-alpha', 'float32'] },
    domOverlay: { root: opts.overlay },
  });
  const g = window as unknown as XRGlobals;
  const canvas = document.createElement('canvas');
  const gl = (canvas.getContext('webgl', { xrCompatible: true, alpha: true, preserveDrawingBuffer: false }) as WebGLRenderingContext | null);
  if (!gl) { await session.end(); throw new Error('Telefonen kan ikke tegne til AR.'); }
  await (gl as unknown as { makeXRCompatible?: () => Promise<void> }).makeXRCompatible?.();
  session.updateRenderState({ baseLayer: new g.XRWebGLLayer(session, gl) });
  const space = await session.requestReferenceSpace('local');
  const features = session.enabledFeatures ?? [];
  const binding = features.includes('camera-access') && g.XRWebGLBinding ? new g.XRWebGLBinding(session, gl) : null;
  const readCamera = binding ? cameraReader(gl) : null;
  const hasDepth = features.includes('depth-sensing');

  const t0 = performance.now();
  const poses: PoseSample[] = [];
  const centre: DepthSample[] = [];
  const depthIndex: { t: number; pose: number; offset: number }[] = [];
  const depthChunks: Uint16Array[] = [];
  const frames: RecordedFile[] = [];
  const frameIndex: { t: number; pose: number; name: string; w: number; h: number }[] = [];
  const encoding: Promise<void>[] = [];
  let projection: number[] | null = null;
  let lastDepth = -Infinity, lastFrame = -Infinity, lastPose = -Infinity;
  let luminance: number | null = null;
  let ended = false;
  let frameNo = 0;
  const encoder = document.createElement('canvas');
  const encCtx = encoder.getContext('2d');

  const onFrame = (_time: number, frame: XRFrame) => {
    if (ended) return;
    session.requestAnimationFrame(onFrame);
    const t = performance.now() - t0;
    const pose = frame.getViewerPose(space);
    if (t - lastPose >= 33) {
      lastPose = t;
      const p = pose?.transform.position, o = pose?.transform.orientation;
      poses.push(pose && p && o
        ? { t, tracked: !pose.emulatedPosition, x: p.x, y: p.y, z: p.z, qx: o.x, qy: o.y, qz: o.z, qw: o.w }
        : { t, tracked: false, x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 });
    }
    const view = pose?.views[0];
    if (view && !projection) projection = Array.from(view.projectionMatrix);
    if (view && hasDepth && t - lastDepth >= DEPTH_EVERY_MS) {
      lastDepth = t;
      try {
        const info = frame.getDepthInformation?.(view);
        if (info) {
          const grid = new Uint16Array(DEPTH_W * DEPTH_H);
          for (let y = 0; y < DEPTH_H; y++) for (let x = 0; x < DEPTH_W; x++) {
            const d = info.getDepthInMeters((x + 0.5) / DEPTH_W, (y + 0.5) / DEPTH_H);
            grid[y * DEPTH_W + x] = Number.isFinite(d) ? Math.min(65535, Math.round(d * 1000)) : 0;
          }
          depthIndex.push({ t, pose: poses.length - 1, offset: depthChunks.length * DEPTH_W * DEPTH_H });
          depthChunks.push(grid);
          centre.push({ t, d: info.getDepthInMeters(0.5, 0.5) });
        }
      } catch { /* depth not ready yet */ }
    }
    if (view?.camera && binding && readCamera && encCtx && frameNo < MAX_FRAMES && t - lastFrame >= FRAME_EVERY_MS) {
      const tex = binding.getCameraImage(view.camera);
      if (tex) {
        lastFrame = t;
        const { rgba, w, h } = readCamera(tex, view.camera.width, view.camera.height);
        luminance = luminanceOf(rgba.subarray(0, Math.min(rgba.length, 4 * 4096)));
        encoder.width = w; encoder.height = h;
        encCtx.putImageData(new ImageData(rgba as Uint8ClampedArray<ArrayBuffer>, w, h), 0, 0);
        const name = `frames/${String(frameNo++).padStart(6, '0')}.jpg`;
        frameIndex.push({ t, pose: poses.length - 1, name, w, h });
        encoding.push(new Promise<void>(res => encoder.toBlob(b => { if (b) frames.push({ name, type: 'image/jpeg', blob: b }); res(); }, 'image/jpeg', 0.85)));
      }
    }
    const layer = session.renderState.baseLayer;
    if (layer) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer);
      gl.viewport(0, 0, layer.framebufferWidth, layer.framebufferHeight);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    }
  };
  session.requestAnimationFrame(onFrame);

  const release = await keepScreenOn();
  const roomMarks: number[] = [];
  const warningSeconds: Partial<Record<CaptureWarning, number>> = {};
  let lastTick = 0;
  const detail = [!hasDepth && 'Telefonen giver ingen dybde. Positionen bruges alligevel.', !binding && 'Browseren giver ikke adgang til billeder under AR. Kun mål gemmes.'].filter(Boolean).join(' ') || null;
  const tickTimer = window.setInterval(() => {
    const now = performance.now() - t0;
    const warning = pickWarning(poseWarnings(poses.slice(-200), now, centre.slice(-10), luminance));
    if (warning) warningSeconds[warning] = (warningSeconds[warning] ?? 0) + (now - lastTick) / 1000;
    lastTick = now;
    opts.onTick({ elapsedMs: now, warning, detail });
    if (now >= MAX_RECORDING_MS) opts.onAutoStop();
  }, 250);

  let endedResolve: () => void = () => undefined;
  const endedPromise = new Promise<void>(r => { endedResolve = r; });
  session.addEventListener('end', () => {
    ended = true;
    window.clearInterval(tickTimer);
    release();
    endedResolve();
    opts.onEnded();
  });

  const finish = async (): Promise<RecordingResult> => {
    const durationMs = Math.round(performance.now() - t0);
    if (!ended) await session.end().catch(() => undefined);
    await endedPromise;
    await Promise.all(encoding);
    frames.sort((a, b) => a.name.localeCompare(b.name));
    const depth = new Uint16Array(depthChunks.length * DEPTH_W * DEPTH_H);
    depthChunks.forEach((c, i) => depth.set(c, i * DEPTH_W * DEPTH_H));
    const json = (o: unknown) => new Blob([JSON.stringify(o)], { type: 'application/json' });
    return {
      durationMs,
      roomMarks,
      warningSeconds,
      files: [
        { name: 'poses.json', type: 'application/json', blob: json({ space: 'local', unit: 'm', fields: ['t', 'tracked', 'x', 'y', 'z', 'qx', 'qy', 'qz', 'qw'], poses: poses.map(p => [Math.round(p.t), p.tracked ? 1 : 0, p.x, p.y, p.z, p.qx, p.qy, p.qz, p.qw]), projection }) },
        { name: 'depth.json', type: 'application/json', blob: json({ unit: 'mm', width: DEPTH_W, height: DEPTH_H, coords: 'normalised view, centre of each cell', frames: depthIndex }) },
        { name: 'depth.bin', type: 'application/octet-stream', blob: new Blob([depth.buffer], { type: 'application/octet-stream' }) },
        { name: 'frames.json', type: 'application/json', blob: json({ frames: frameIndex.filter(f => frames.some(x => x.name === f.name)) }) },
        ...frames,
      ],
    };
  };

  return {
    markRoom: () => roomMarks.push(Math.round(performance.now() - t0)),
    cancel: () => { if (!ended) void session.end().catch(() => undefined); },
    stop: finish,
  };
}
