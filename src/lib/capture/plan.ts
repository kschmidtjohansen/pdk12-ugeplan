/**
 * Optagelse til plantegning og 3D: valg af tilstand, filer, upload i bidder og tekster.
 * Rene funktioner; selve optagelsen ligger i arRecorder/videoRecorder.
 */

export type CaptureMode = 'ar' | 'video' | 'none';
export type CapturePurpose = 'both' | 'plan' | 'model';
export type CaptureStatus = 'uploading' | 'uploaded' | 'processing' | 'done' | 'failed';

export const PURPOSE_TEXT: Record<CapturePurpose, string> = {
  both: 'Plantegning og 3D',
  plan: 'Kun plantegning',
  model: 'Kun 3D',
};

export const STATUS_TEXT: Record<CaptureStatus, string> = {
  uploading: 'Uploades',
  uploaded: 'Venter på behandling',
  processing: 'Behandles',
  done: 'Klar',
  failed: 'Fejlede',
};

/** Står på alle plantegninger lavet ud fra en optagelse. */
export const NOT_TO_SCALE = 'Ikke målfast. Mål og arealer er vejledende og skal kontrolleres på stedet.';

export interface CaptureCapabilities {
  /** navigator.xr.isSessionSupported('immersive-ar') */
  xrAr: boolean;
  /** getUserMedia and MediaRecorder exist */
  camera: boolean;
  /** DeviceMotionEvent exists */
  motion: boolean;
}

/** AR when the browser has it (Chrome on Android), otherwise video with the motion sensors (iPhone). */
export const pickCaptureMode = (c: CaptureCapabilities): CaptureMode =>
  c.xrAr ? 'ar' : c.camera && c.motion ? 'video' : 'none';

export const MODE_TEXT: Record<CaptureMode, { title: string; body: string }> = {
  ar: {
    title: 'AR med dybde',
    body: 'Telefonen måler sin placering i meter og afstanden til væggene, mens du går. Det giver den bedste plantegning.',
  },
  video: {
    title: 'Video',
    body: 'Telefonen filmer og bruger bevægelsessensorerne. Målene sættes bagefter ud fra ét kendt mål, fx en dørbredde.',
  },
  none: {
    title: 'Kan ikke optage her',
    body: 'Åbn siden på en telefon med kamera, fx i Chrome på Android eller Safari på iPhone.',
  },
};

/** Video formats in order of preference; iPhone records MP4, Android Chrome usually WebM. */
export const VIDEO_TYPES = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
export const pickVideoType = (isSupported: (t: string) => boolean): string | null => VIDEO_TYPES.find(isSupported) ?? null;
export const extensionFor = (type: string): string => (type.startsWith('video/mp4') ? 'mp4' : type.startsWith('video/webm') ? 'webm' : type === 'image/jpeg' ? 'jpg' : type === 'application/json' ? 'json' : 'bin');

/** Longest recording before it stops by itself. */
export const MAX_RECORDING_MS = 15 * 60 * 1000;

// ---------- Files and upload in parts ----------

export const PART_SIZE = 5 * 1024 * 1024;

export interface CaptureFile { name: string; type: string; size: number }

export interface CaptureManifest {
  version: 1;
  id: string;
  mode: Exclude<CaptureMode, 'none'>;
  purpose: CapturePurpose;
  startedAt: string;
  durationMs: number;
  /** Known measurement for scale in video mode, in metres. */
  knownMeasureM: number | null;
  knownMeasureLabel: string | null;
  /** Times (ms from start) where the person pressed "Nyt rum". */
  roomMarks: number[];
  /** How many seconds each warning was shown. */
  warningSeconds: Partial<Record<string, number>>;
  device: { userAgent: string; screen: string };
  files: CaptureFile[];
}

/** Object paths a file is stored under: the file itself, or name.p0000, name.p0001 … above PART_SIZE. */
export const partPaths = (captureId: string, f: Pick<CaptureFile, 'name' | 'size'>, partSize = PART_SIZE): string[] => {
  const n = Math.max(1, Math.ceil(f.size / partSize));
  if (n === 1) return [`${captureId}/${f.name}`];
  return Array.from({ length: n }, (_, i) => `${captureId}/${f.name}.p${String(i).padStart(4, '0')}`);
};

export interface UploadPiece { path: string; file: string; start: number; end: number }

/** Everything not yet in storage, manifest last; the manifest marks the capture as complete. */
export function pendingPieces(captureId: string, files: readonly CaptureFile[], existing: ReadonlySet<string>, partSize = PART_SIZE): UploadPiece[] {
  const out: UploadPiece[] = [];
  for (const f of files) {
    partPaths(captureId, f, partSize).forEach((path, i) => {
      if (!existing.has(path)) out.push({ path, file: f.name, start: i * partSize, end: Math.min(f.size, (i + 1) * partSize) });
    });
  }
  return out;
}

export const manifestPath = (captureId: string) => `${captureId}/manifest.json`;

export const totalBytes = (files: readonly CaptureFile[]) => files.reduce((s, f) => s + f.size, 0);

// ---------- Texts ----------

export const formatBytes = (n: number): string => {
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} kB`;
  const mb = n / (1024 * 1024);
  return mb < 1024 ? `${mb.toLocaleString('da-DK', { maximumFractionDigits: mb < 10 ? 1 : 0 })} MB` : `${(mb / 1024).toLocaleString('da-DK', { maximumFractionDigits: 1 })} GB`;
};

export const formatDuration = (ms: number): string => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** "0,80" or "0.8" or "80 cm" → metres; null when it is not a sensible indoor length (5 cm – 30 m). */
export function parseMeasure(input: string): number | null {
  const m = input.trim().toLowerCase().replace(/\s+/g, '').match(/^(\d+(?:[.,]\d+)?)(mm|cm|m)?$/);
  if (!m) return null;
  const v = Number(m[1].replace(',', '.'));
  const unit = m[2] ?? (v > 30 ? 'cm' : 'm');
  const metres = unit === 'mm' ? v / 1000 : unit === 'cm' ? v / 100 : v;
  return metres >= 0.05 && metres <= 30 ? Math.round(metres * 1000) / 1000 : null;
}
