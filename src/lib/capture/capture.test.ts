import { describe, expect, it } from 'vitest';
import { heading, luminanceOf, motionWarnings, pickWarning, poseWarnings, yawRate, type MotionSample, type PoseSample } from './warnings';
import { formatBytes, formatDuration, parseMeasure, partPaths, pendingPieces, pickCaptureMode, pickVideoType } from './plan';

const still = (t: number, over: Partial<MotionSample> = {}): MotionSample => ({ t, ax: 0.02, ay: 0.01, az: 0.03, gx: 0, gy: 9.81, gz: 0, ra: 0.5, rb: 0.5, rg: 0.5, ...over });
const series = (ms: number, step: number, f: (t: number, i: number) => MotionSample) => Array.from({ length: Math.floor(ms / step) + 1 }, (_, i) => f(i * step, i));

describe('motionWarnings (video)', () => {
  it('siger "står stille", når telefonen ikke bevæger sig i 4 sekunder', () => {
    const s = series(4200, 20, t => still(t));
    expect(motionWarnings(s, 4200, null)).toEqual(['standingStill']);
  });
  it('siger "drejer på stedet", når man drejer om sig selv uden at gå', () => {
    // upright portrait phone: gravity along device y, turning about y = gamma
    const s = series(1600, 20, t => still(t, { rg: 45 }));
    expect(motionWarnings(s, 1600, null)).toContain('turningInPlace');
  });
  it('siger ikke "drejer på stedet", når man drejer, mens man går', () => {
    const s = series(1600, 20, (t, i) => still(t, { rg: 30, ay: i % 2 ? 1.5 : -1.5 }));
    expect(motionWarnings(s, 1600, null)).not.toContain('turningInPlace');
  });
  it('siger "for hurtigt" ved hurtige drej', () => {
    const s = series(600, 20, t => still(t, { ra: 60, rb: 60 }));
    expect(motionWarnings(s, 600, null)).toContain('tooFast');
  });
  it('siger "for mørkt" ved lav lysstyrke', () => {
    expect(motionWarnings([], 0, 0.05)).toEqual(['tooDark']);
  });
  it('venter med at dømme, til vinduet er fyldt', () => {
    expect(motionWarnings(series(1000, 20, t => still(t)), 1000, null)).toEqual([]);
  });
  it('måler drej om tyngdekraften, uanset hvordan telefonen holdes', () => {
    // landscape: gravity along device x → turning about x = beta
    expect(yawRate(still(0, { gx: 9.81, gy: 0, rb: 30, rg: 0, ra: 0 }))).toBeCloseTo(30);
  });
});

const pose = (t: number, x: number, z: number, yawDeg = 0, tracked = true): PoseSample => {
  const h = (yawDeg * Math.PI) / 360;
  return { t, tracked, x, y: 1.4, z, qx: 0, qy: Math.sin(h), qz: 0, qw: Math.cos(h) };
};

describe('poseWarnings (AR)', () => {
  it('siger "mistede overblikket", når AR ikke har haft styr på positionen i over et sekund', () => {
    const p = [pose(0, 0, 0), pose(500, 0, 0, 0, false), pose(1500, 0, 0, 0, false)];
    expect(poseWarnings(p, 1500, [], null)).toEqual(['lostTracking']);
  });
  it('siger "for tæt på væggen" under 0,5 m', () => {
    const p = series(600, 50, t => still(t)).map(s => pose(s.t, s.t / 1000 * 0.3, 0));
    expect(poseWarnings(p, 600, [{ t: 400, d: 0.3 }, { t: 500, d: 0.35 }, { t: 600, d: 0.32 }], null)).toContain('tooClose');
  });
  it('siger "for hurtigt" over 1 m/s', () => {
    const p = Array.from({ length: 12 }, (_, i) => pose(i * 50, i * 0.1, 0));
    expect(poseWarnings(p, 550, [], null)).toContain('tooFast');
  });
  it('siger "drejer på stedet", når man drejer uden at flytte sig', () => {
    const p = Array.from({ length: 33 }, (_, i) => pose(i * 50, 0, 0, i * 2));
    expect(poseWarnings(p, 1600, [], null)).toContain('turningInPlace');
  });
  it('er stille om en rolig gåtur langs væggen', () => {
    const p = Array.from({ length: 90 }, (_, i) => pose(i * 50, i * 0.025, 0, i * 0.2));
    expect(poseWarnings(p, 4450, [{ t: 4400, d: 1.2 }], null)).toEqual([]);
  });
  it('heading følger drej om lodret akse', () => {
    expect(heading(pose(0, 0, 0, 0))).toBeCloseTo(0);
    expect(Math.abs(heading(pose(0, 0, 0, 90)))).toBeCloseTo(90);
  });
});

describe('pickWarning og lysstyrke', () => {
  it('vælger den vigtigste advarsel', () => {
    expect(pickWarning(['standingStill', 'tooFast', 'tooClose'])).toBe('tooClose');
    expect(pickWarning([])).toBeNull();
  });
  it('regner lysstyrke ud fra RGBA', () => {
    expect(luminanceOf([255, 255, 255, 255, 0, 0, 0, 255])).toBeCloseTo(0.5);
  });
});

describe('tilstand, filer og tekster', () => {
  it('vælger AR, når browseren har det, ellers video', () => {
    expect(pickCaptureMode({ xrAr: true, camera: true, motion: true })).toBe('ar');
    expect(pickCaptureMode({ xrAr: false, camera: true, motion: true })).toBe('video');
    expect(pickCaptureMode({ xrAr: false, camera: true, motion: false })).toBe('none');
  });
  it('foretrækker MP4 og falder tilbage til WebM', () => {
    expect(pickVideoType(t => t.startsWith('video/webm'))).toBe('video/webm;codecs=vp9');
    expect(pickVideoType(() => false)).toBeNull();
  });
  it('deler store filer i dele og springer dem over, der allerede er uploadet', () => {
    expect(partPaths('c1', { name: 'a.json', size: 10 }, 100)).toEqual(['c1/a.json']);
    expect(partPaths('c1', { name: 'video.mp4', size: 250 }, 100)).toEqual(['c1/video.mp4.p0000', 'c1/video.mp4.p0001', 'c1/video.mp4.p0002']);
    const pending = pendingPieces('c1', [{ name: 'video.mp4', type: 'video/mp4', size: 250 }], new Set(['c1/video.mp4.p0000']), 100);
    expect(pending).toEqual([
      { path: 'c1/video.mp4.p0001', file: 'video.mp4', start: 100, end: 200 },
      { path: 'c1/video.mp4.p0002', file: 'video.mp4', start: 200, end: 250 },
    ]);
  });
  it('læser kendte mål på dansk', () => {
    expect(parseMeasure('0,80')).toBe(0.8);
    expect(parseMeasure('80 cm')).toBe(0.8);
    expect(parseMeasure('80')).toBe(0.8);
    expect(parseMeasure('2.4 m')).toBe(2.4);
    expect(parseMeasure('900mm')).toBe(0.9);
    expect(parseMeasure('abc')).toBeNull();
    expect(parseMeasure('0,01')).toBeNull();
  });
  it('skriver tid og størrelse kort', () => {
    expect(formatDuration(65_400)).toBe('1:05');
    expect(formatBytes(512)).toBe('1 kB');
    expect(formatBytes(3.5 * 1024 * 1024)).toBe('3,5 MB');
  });
});

describe('p360-capture (staged edge function)', () => {
  it('deler filer i samme størrelse dele som klienten', async () => {
    const { readFileSync } = await import('node:fs');
    const { PART_SIZE } = await import('./plan');
    const src = readFileSync('supabase/staged/functions/p360-capture/index.ts', 'utf8');
    const m = src.match(/const PART_SIZE = ([\d\s*]+);/);
    expect(m).not.toBeNull();
    expect(Function(`return ${m![1]}`)()).toBe(PART_SIZE);
  });
});
