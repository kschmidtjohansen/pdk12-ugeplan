/**
 * Advarsler under en optagelse til plantegning og 3D. Rene funktioner over de seneste sekunders
 * sensordata, så de kan testes uden telefon. Den vigtigste advarsel vinder (WARNING_PRIORITY).
 */

export type CaptureWarning = 'lostTracking' | 'tooClose' | 'tooFast' | 'turningInPlace' | 'tooDark' | 'standingStill';

export const WARNING_PRIORITY: CaptureWarning[] = ['lostTracking', 'tooClose', 'tooFast', 'turningInPlace', 'tooDark', 'standingStill'];

export const WARNING_TEXT: Record<CaptureWarning, string> = {
  lostTracking: 'Telefonen mistede overblikket. Peg på noget med mønster, og gå langsomt.',
  tooClose: 'Gå lidt længere væk fra væggen',
  tooFast: 'Gå lidt langsommere',
  turningInPlace: 'Drej ikke rundt på stedet. Gå i en bue.',
  tooDark: 'Det er for mørkt. Tænd lyset.',
  standingStill: 'Gå videre langs væggen',
};

/** Thresholds, shared by both modes. */
export const LIMITS = {
  fastAngularDegS: 70,
  fastLinearMS2: 5,
  fastWalkMS: 1.0,
  turnYawDegS: 20,
  turnWindowMs: 1500,
  /** Walking shakes the phone; below this RMS (m/s²) the person is not walking. */
  walkingAccRms: 0.6,
  stillAccRms: 0.2,
  stillAngularDegS: 6,
  stillWindowMs: 4000,
  tooCloseM: 0.5,
  darkLuminance: 0.15,
  lostTrackingMs: 1000,
} as const;

/** Picks the most important warning, or null. */
export const pickWarning = (active: Iterable<CaptureWarning>): CaptureWarning | null => {
  const set = new Set(active);
  return WARNING_PRIORITY.find(w => set.has(w)) ?? null;
};

/** Samples inside the last `ms` before `now`, if they cover at least 80 % of that window. */
function windowed<T extends { t: number }>(samples: readonly T[], now: number, ms: number): T[] | null {
  const from = now - ms;
  const out: T[] = [];
  for (let i = samples.length - 1; i >= 0 && samples[i].t >= from; i--) out.push(samples[i]);
  if (out.length < 2) return null;
  out.reverse();
  return out[out.length - 1].t - out[0].t >= ms * 0.8 ? out : null;
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1);
const rms = (xs: number[]) => Math.sqrt(mean(xs.map(x => x * x)));

// ---------- Video mode: the phone's motion sensors ----------

/** One DeviceMotion reading. Rotation rates in °/s (alpha about z, beta about x, gamma about y). */
export interface MotionSample {
  t: number;
  /** Acceleration without gravity (m/s²), null when the phone does not give it. */
  ax: number | null; ay: number | null; az: number | null;
  /** Acceleration including gravity (m/s²). */
  gx: number; gy: number; gz: number;
  ra: number; rb: number; rg: number;
}

const linearAcc = (s: MotionSample): number => {
  if (s.ax !== null && s.ay !== null && s.az !== null) return Math.hypot(s.ax, s.ay, s.az);
  return Math.abs(Math.hypot(s.gx, s.gy, s.gz) - 9.81);
};
const angularSpeed = (s: MotionSample): number => Math.hypot(s.ra, s.rb, s.rg);
/** Turning about the vertical (gravity) axis, whatever way the phone is held. */
export const yawRate = (s: MotionSample): number => {
  const g = Math.hypot(s.gx, s.gy, s.gz);
  if (g < 1) return 0;
  // device axes: x → beta, y → gamma, z → alpha
  return (s.rb * s.gx + s.rg * s.gy + s.ra * s.gz) / g;
};

export function motionWarnings(samples: readonly MotionSample[], now: number, luminance: number | null): CaptureWarning[] {
  const out: CaptureWarning[] = [];
  const short = windowed(samples, now, 500);
  if (short && (mean(short.map(angularSpeed)) > LIMITS.fastAngularDegS || Math.max(...short.map(linearAcc)) > LIMITS.fastLinearMS2)) out.push('tooFast');
  const turn = windowed(samples, now, LIMITS.turnWindowMs);
  if (turn && Math.abs(mean(turn.map(yawRate))) > LIMITS.turnYawDegS && rms(turn.map(linearAcc)) < LIMITS.walkingAccRms) out.push('turningInPlace');
  const still = windowed(samples, now, LIMITS.stillWindowMs);
  if (still && rms(still.map(linearAcc)) < LIMITS.stillAccRms && mean(still.map(angularSpeed)) < LIMITS.stillAngularDegS) out.push('standingStill');
  if (luminance !== null && luminance < LIMITS.darkLuminance) out.push('tooDark');
  return out;
}

// ---------- AR mode: the phone's position from WebXR ----------

/** The phone's pose in metres (y up), or tracked=false when AR lost track. */
export interface PoseSample {
  t: number;
  tracked: boolean;
  x: number; y: number; z: number;
  qx: number; qy: number; qz: number; qw: number;
}

/** Compass heading of the camera in degrees (rotation about y). */
export const heading = (p: Pick<PoseSample, 'qx' | 'qy' | 'qz' | 'qw'>): number => {
  // forward = q · (0, 0, -1)
  const fx = -2 * (p.qx * p.qz + p.qw * p.qy);
  const fz = -(1 - 2 * (p.qx * p.qx + p.qy * p.qy));
  return (Math.atan2(fx, -fz) * 180) / Math.PI;
};
const wrap = (d: number) => ((d + 540) % 360) - 180;
const turnBetween = (a: PoseSample, b: PoseSample): number => {
  const dot = Math.abs(a.qx * b.qx + a.qy * b.qy + a.qz * b.qz + a.qw * b.qw);
  return (2 * Math.acos(Math.min(1, dot)) * 180) / Math.PI;
};
const horizontal = (a: PoseSample, b: PoseSample) => Math.hypot(b.x - a.x, b.z - a.z);

export interface DepthSample { t: number; d: number }

export function poseWarnings(poses: readonly PoseSample[], now: number, depths: readonly DepthSample[], luminance: number | null): CaptureWarning[] {
  const out: CaptureWarning[] = [];
  const lastTracked = [...poses].reverse().find(p => p.tracked);
  if (poses.length && (!lastTracked || now - lastTracked.t > LIMITS.lostTrackingMs)) return ['lostTracking'];
  const tracked = poses.filter(p => p.tracked);

  const near = depths.filter(d => d.t >= now - 600 && d.d > 0).map(d => d.d).sort((a, b) => a - b);
  if (near.length && near[Math.floor(near.length / 2)] < LIMITS.tooCloseM) out.push('tooClose');

  const short = windowed(tracked, now, 500);
  if (short) {
    const secs = (short[short.length - 1].t - short[0].t) / 1000;
    let turned = 0;
    for (let i = 1; i < short.length; i++) turned += turnBetween(short[i - 1], short[i]);
    if (horizontal(short[0], short[short.length - 1]) / secs > LIMITS.fastWalkMS || turned / secs > LIMITS.fastAngularDegS) out.push('tooFast');
  }
  const turn = windowed(tracked, now, LIMITS.turnWindowMs);
  if (turn) {
    const secs = (turn[turn.length - 1].t - turn[0].t) / 1000;
    let yaw = 0;
    for (let i = 1; i < turn.length; i++) yaw += wrap(heading(turn[i]) - heading(turn[i - 1]));
    if (Math.abs(yaw) / secs > LIMITS.turnYawDegS && horizontal(turn[0], turn[turn.length - 1]) < 0.15) out.push('turningInPlace');
  }
  const still = windowed(tracked, now, LIMITS.stillWindowMs);
  if (still) {
    let turned = 0;
    for (let i = 1; i < still.length; i++) turned += turnBetween(still[i - 1], still[i]);
    if (horizontal(still[0], still[still.length - 1]) < 0.1 && turned < 10) out.push('standingStill');
  }
  if (luminance !== null && luminance < LIMITS.darkLuminance) out.push('tooDark');
  return out;
}

/** Mean brightness 0–1 of RGBA pixels (Rec. 709 weights). */
export function luminanceOf(rgba: ArrayLike<number>): number {
  let sum = 0, n = 0;
  for (let i = 0; i + 2 < rgba.length; i += 4) { sum += 0.2126 * rgba[i] + 0.7152 * rgba[i + 1] + 0.0722 * rgba[i + 2]; n++; }
  return n ? sum / n / 255 : 0;
}
