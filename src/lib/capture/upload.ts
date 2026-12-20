import { supabase } from '@/integrations/supabase/client';
import { manifestPath, pendingPieces, totalBytes, type CapturePurpose, type CaptureStatus } from './plan';
import type { StoredCapture } from './store';

/** Private bucket for raw recordings; see supabase/staged/sql/010_p360_captures.sql. */
export const CAPTURE_BUCKET = 'p360-captures';

// p360_captures is not in the generated types (it lives in the staged SQL).
type Loose = { from(t: string): any }; // eslint-disable-line @typescript-eslint/no-explicit-any
const db = () => supabase as unknown as Loose;

export interface CaptureRow {
  id: string;
  tour_id: string | null;
  address: string | null;
  dept: string | null;
  mode: 'ar' | 'video';
  purpose: CapturePurpose;
  status: CaptureStatus;
  bytes: number;
  error: string | null;
  plan_done: boolean;
  /** Set by the server: { plan?, model?, stats? }. The plan is never to scale. */
  result: { plan?: unknown; model?: { path: string } } | null;
  model_done: boolean;
  created_at: string;
}

/** Is the staged capture SQL in place? A missing table, an error or no access all mean no. */
export async function captureBackendReady(): Promise<boolean> {
  try {
    const { error } = await db().from('p360_captures').select('id', { head: true, count: 'exact' }).limit(1);
    return !error;
  } catch {
    return false;
  }
}

export async function listMyCaptures(): Promise<CaptureRow[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data, error } = await db().from('p360_captures')
    .select('id,tour_id,address,dept,mode,purpose,status,bytes,error,plan_done,model_done,result,created_at')
    .eq('created_by', user.id).order('created_at', { ascending: false }).limit(20);
  return error ? [] : (data as CaptureRow[]);
}

export interface TourOption { id: string; title: string; address: string; reference: string }

/** Tours of one department to attach a recording to (newest first, archived left out). */
export async function listTours(dept: string | null): Promise<TourOption[]> {
  if (!dept) return [];
  const { data, error } = await db().from('p360_tours').select('id,doc').eq('dept', dept).eq('arch', false).order('updated_at', { ascending: false }).limit(50);
  if (error || !Array.isArray(data)) return [];
  return (data as { id: string; doc: Record<string, unknown> }[]).map(r => ({
    id: r.id,
    title: typeof r.doc.title === 'string' ? r.doc.title : '',
    address: typeof r.doc.address === 'string' ? r.doc.address : '',
    reference: typeof r.doc.ref === 'string' ? r.doc.ref : '',
  }));
}

const isDuplicate = (e: { message?: string; statusCode?: string | number } | null) =>
  !!e && (String(e.statusCode) === '409' || /exists|duplicate/i.test(e.message ?? ''));

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/** Lists what is already stored for the capture, so an interrupted upload continues where it stopped. */
async function existingPaths(id: string, folders: string[]): Promise<Set<string>> {
  const out = new Set<string>();
  for (const folder of folders) {
    const prefix = folder ? `${id}/${folder}` : id;
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await supabase.storage.from(CAPTURE_BUCKET).list(prefix, { limit: 1000, offset });
      if (error || !data?.length) break;
      data.forEach(o => { if (o.id) out.add(`${prefix}/${o.name}`); });
      if (data.length < 1000) break;
    }
  }
  return out;
}

/**
 * Uploads a stored capture in parts and marks it ready for processing. Safe to call again after a
 * failure: parts already stored are skipped. Throws with a Danish message when it cannot go on.
 */
export async function uploadCapture(c: StoredCapture, onProgress: (done: number, total: number) => void): Promise<void> {
  const m = c.manifest;
  const { error: rowError } = await db().from('p360_captures').insert({
    // only these columns may be written by the client; status starts as 'uploading'
    id: c.id, tour_id: c.tourId, address: c.address, dept: c.dept, mode: m.mode, purpose: m.purpose,
    bytes: totalBytes(m.files), duration_ms: m.durationMs,
  });
  if (rowError && rowError.code !== '23505') throw new Error('Optagelsen kunne ikke oprettes. Prøv igen om lidt.');

  const folders = [...new Set(m.files.map(f => (f.name.includes('/') ? f.name.slice(0, f.name.lastIndexOf('/')) : '')))];
  const existing = await existingPaths(c.id, folders);
  const pieces = pendingPieces(c.id, m.files, existing);
  const total = totalBytes(m.files);
  let done = total - pieces.reduce((s, p) => s + (p.end - p.start), 0);
  onProgress(done, total);

  let next = 0;
  const worker = async () => {
    while (next < pieces.length) {
      const p = pieces[next++];
      const blob = c.blobs[p.file];
      if (!blob) throw new Error('En del af optagelsen mangler på telefonen.');
      for (let attempt = 0; ; attempt++) {
        const { error } = await supabase.storage.from(CAPTURE_BUCKET).upload(p.path, blob.slice(p.start, p.end), { contentType: 'application/octet-stream', upsert: false });
        if (!error || isDuplicate(error)) break;
        if (attempt >= 3) throw new Error('Forbindelsen svigtede under upload. Tryk "Fortsæt upload", når der er net igen.');
        await sleep(1500 * (attempt + 1));
      }
      done += p.end - p.start;
      onProgress(done, total);
    }
  };
  await Promise.all([worker(), worker(), worker()]);

  const { error: manifestError } = await supabase.storage.from(CAPTURE_BUCKET)
    .upload(manifestPath(c.id), new Blob([JSON.stringify(m)], { type: 'application/json' }), { contentType: 'application/json', upsert: true });
  if (manifestError) throw new Error('Optagelsen blev uploadet, men kunne ikke markeres som færdig. Prøv igen.');

  const { error: statusError } = await db().from('p360_captures').update({ status: 'uploaded' }).eq('id', c.id);
  if (statusError) throw new Error('Optagelsen blev uploadet, men kunne ikke sendes videre. Prøv igen.');
  // Hand it to processing; until the function is deployed it simply waits as "Venter på behandling".
  await supabase.functions.invoke('p360-capture', { body: { action: 'submit', id: c.id } }).catch(() => undefined);
}
