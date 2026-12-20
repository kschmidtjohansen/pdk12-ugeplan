// STAGED — not deployed. Copy to supabase/functions/p360-capture/index.ts at rollout.
// p360-capture: optagelser til plantegning og 3D (PolyPlan → 3D-scanninger → Ny optagelse).
//
//   action "submit"  (bruger-JWT): ejeren sender en uploadet optagelse til behandling på GPU'en.
//   action "result"  (GPU'en, hemmelighed i x-capture-secret): resultat eller fejl for en optagelse.
//   action "sweep"   (planlagt job, samme hemmelighed): sender ventende optagelser igen og sletter rå data,
//                    der er blevet liggende.
//
// Regler (Kasper 20-12-2026): rå optagelse gemmes, til både 3D og plantegning er lavet, og slettes så.
// GPU'en skal sløre personer og andet personhenførbart, før noget gemmes eller sendes tilbage.
// Plantegninger herfra er altid ikke målfaste: source 'capture', measured false (sættes her, ikke af GPU'en).
//
// Hemmeligheder (Edge Function secrets): GPU_WORKER_URL (fx https://gpu.polyplan.dk), GPU_WORKER_TOKEN,
// CAPTURE_CALLBACK_SECRET. GPU-serveren ligger i services/gpu-worker. Uden GPU_WORKER_URL venter optagelser
// som 'uploaded' ("Venter på behandling"). 3D-modellen gemmes i bucket p360 under captures/<id>/model.glb.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

// Supabase-nøgler: de nye (SUPABASE_SECRET_KEYS, navn "default") bruges først; service_role kun som reserve.
const envKey = (json: string, legacy: string): string => {
  try {
    const keys = JSON.parse(Deno.env.get(json) ?? '') as Record<string, string>;
    const key = keys?.default ?? Object.values(keys ?? {})[0];
    if (typeof key === 'string' && key) return key;
  } catch { /* ikke sat */ }
  return Deno.env.get(legacy) ?? '';
};

const BUCKET = 'p360-captures';
const RESULT_BUCKET = 'p360';
/** Must match PART_SIZE in src/lib/capture/plan.ts (test-enforced). */
const PART_SIZE = 5 * 1024 * 1024;
const SIGNED_URL_SECONDS = 6 * 60 * 60;
const ABANDONED_UPLOAD_DAYS = 7;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const service = (): SupabaseClient => {
  const url = Deno.env.get('SUPABASE_URL');
  const key = envKey('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('server_misconfigured');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Constant-time comparison of the callback secret. */
function sameSecret(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0 && a.length > 0;
}

const partPaths = (id: string, f: { name: string; size: number }): string[] => {
  const n = Math.max(1, Math.ceil(f.size / PART_SIZE));
  return n === 1 ? [`${id}/${f.name}`] : Array.from({ length: n }, (_, i) => `${id}/${f.name}.p${String(i).padStart(4, '0')}`);
};

/** Every stored object of a capture, sub-folders included. */
async function listAll(sb: SupabaseClient, id: string): Promise<string[]> {
  const out: string[] = [];
  const walk = async (prefix: string) => {
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await sb.storage.from(BUCKET).list(prefix, { limit: 1000, offset });
      if (error || !data?.length) return;
      for (const o of data) {
        if (o.id) out.push(`${prefix}/${o.name}`);
        else await walk(`${prefix}/${o.name}`);
      }
      if (data.length < 1000) return;
    }
  };
  await walk(id);
  return out;
}

async function deleteRaw(sb: SupabaseClient, id: string): Promise<void> {
  const paths = await listAll(sb, id);
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await sb.storage.from(BUCKET).remove(paths.slice(i, i + 100));
    if (error) throw new Error('delete_failed');
  }
  await sb.from('p360_captures').update({ raw_deleted_at: new Date().toISOString() }).eq('id', id);
}

type CaptureRow = { id: string; created_by: string; status: string; mode: string; purpose: string };

/** Sends an uploaded capture to the GPU server. Used by "submit" and by "sweep" (retry). */
async function dispatch(sb: SupabaseClient, row: CaptureRow): Promise<{ status: number; body: Record<string, unknown> }> {
  const id = row.id;
  const { data: file } = await sb.storage.from(BUCKET).download(`${id}/manifest.json`);
  const manifest = file ? JSON.parse(await file.text()) as { files?: { name: string; size: number }[] } : null;
  if (!manifest?.files?.length) return { status: 409, body: { error: 'manifest_missing' } };

  const gpu = (Deno.env.get('GPU_WORKER_URL') ?? '').replace(/\/+$/, '');
  if (!gpu) return { status: 202, body: { queued: false } };

  const paths = ['manifest.json', ...manifest.files.flatMap(f => partPaths(id, f).map(p => p.slice(id.length + 1)))];
  const { data: signed, error: signError } = await sb.storage.from(BUCKET).createSignedUrls(paths.map(p => `${id}/${p}`), SIGNED_URL_SECONDS);
  if (signError || !signed) return { status: 500, body: { error: 'sign_failed' } };

  // where the GPU server may put the 3D model (one-time signed upload)
  const uploads: Record<string, { path: string; url: string }> = {};
  if (row.purpose !== 'plan') {
    const path = `captures/${id}/model.glb`;
    const { data: up, error: upError } = await sb.storage.from(RESULT_BUCKET).createSignedUploadUrl(path, { upsert: true });
    if (upError || !up) return { status: 500, body: { error: 'sign_failed' } };
    uploads.model = { path, url: up.signedUrl };
  }

  const res = await fetch(`${gpu}/jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${Deno.env.get('GPU_WORKER_TOKEN') ?? ''}` },
    body: JSON.stringify({
      id, mode: row.mode, purpose: row.purpose,
      // blur always first; nothing unblurred may be stored or returned (the server refuses otherwise)
      steps: ['blur', ...(row.purpose !== 'model' ? ['plan'] : []), ...(row.purpose !== 'plan' ? ['model'] : [])],
      files: signed.map((s, i) => ({ path: paths[i], url: s.signedUrl })),
      uploads,
      callback: `${Deno.env.get('SUPABASE_URL')}/functions/v1/p360-capture`,
    }),
  }).catch(() => null);
  if (!res?.ok) return { status: 502, body: { error: 'gpu_unavailable' } };
  const job = await res.json().catch(() => ({})) as { jobId?: unknown };
  await sb.from('p360_captures').update({ status: 'processing', job_id: typeof job.jobId === 'string' ? job.jobId.slice(0, 200) : null }).eq('id', id);
  return { status: 200, body: { queued: true } };
}

async function submit(req: Request, body: Record<string, unknown>): Promise<Response> {
  const sb = service();
  const auth = req.headers.get('Authorization') ?? '';
  if (!auth.startsWith('Bearer ')) return json(401, { error: 'unauthorized' });
  const { data: who, error: whoError } = await sb.auth.getUser(auth.slice(7).trim());
  if (whoError || !who?.user) return json(401, { error: 'unauthorized' });
  const id = String(body.id ?? '');
  if (!UUID.test(id)) return json(400, { error: 'bad_id' });

  const { data: row } = await sb.from('p360_captures').select('id,created_by,status,mode,purpose').eq('id', id).maybeSingle();
  if (!row || row.created_by !== who.user.id) return json(404, { error: 'not_found' });
  if (row.status !== 'uploaded') return json(409, { error: 'not_ready', status: row.status });
  const out = await dispatch(sb, row as CaptureRow);
  return json(out.status, out.body);
}

async function result(body: Record<string, unknown>): Promise<Response> {
  const sb = service();
  const id = String(body.id ?? '');
  if (!UUID.test(id)) return json(400, { error: 'bad_id' });
  const { data: row } = await sb.from('p360_captures').select('id,status,purpose,plan_done,model_done,result').eq('id', id).maybeSingle();
  if (!row) return json(404, { error: 'not_found' });
  if (row.status === 'done') return json(200, { ok: true, already: true });

  if (body.ok !== true) {
    const error = String(body.error ?? 'Behandlingen fejlede.').slice(0, 300);
    await sb.from('p360_captures').update({ status: 'failed', error }).eq('id', id);
    return json(200, { ok: true });
  }

  const out = (row.result ?? {}) as Record<string, unknown>;
  let planDone = row.plan_done as boolean, modelDone = row.model_done as boolean;
  if (body.plan && typeof body.plan === 'object') {
    // the label cannot be lost: set here, whatever the GPU sent
    out.plan = { ...(body.plan as Record<string, unknown>), source: 'capture', measured: false, notToScale: true };
    planDone = true;
  }
  const model = body.model as { path?: unknown; bytes?: unknown; points?: unknown } | undefined;
  if (model && typeof model === 'object' && model.path === `captures/${id}/model.glb`) {
    // only the path we signed ourselves, and only if the file is really there
    const { data: found } = await sb.storage.from(RESULT_BUCKET).list(`captures/${id}`, { search: 'model.glb' });
    if (found?.some(f => f.name === 'model.glb')) {
      out.model = { path: model.path, bytes: Number(model.bytes) || 0, points: Number(model.points) || 0 };
      modelDone = true;
    }
  }
  if (body.stats && typeof body.stats === 'object') out.stats = body.stats;
  const complete = (row.purpose === 'model' || planDone) && (row.purpose === 'plan' || modelDone);

  await sb.from('p360_captures').update({ result: out, plan_done: planDone, model_done: modelDone, status: complete ? 'done' : 'processing', error: null }).eq('id', id);
  if (complete) await deleteRaw(sb, id);
  return json(200, { ok: true, complete });
}

/** Raw data left behind: finished captures not yet emptied, and uploads abandoned for a week. */
async function sweep(): Promise<Response> {
  const sb = service();
  const cutoff = new Date(Date.now() - ABANDONED_UPLOAD_DAYS * 864e5).toISOString();
  // optagelser, der venter (GPU'en var nede ved upload): send dem igen
  const { data: waiting } = await sb.from('p360_captures').select('id,created_by,status,mode,purpose').eq('status', 'uploaded').limit(10);
  let resent = 0;
  for (const r of waiting ?? []) if ((await dispatch(sb, r as CaptureRow)).status === 200) resent++;

  const [{ data: done }, { data: abandoned }] = await Promise.all([
    sb.from('p360_captures').select('id').eq('status', 'done').is('raw_deleted_at', null).limit(50),
    sb.from('p360_captures').select('id').eq('status', 'uploading').lt('created_at', cutoff).is('raw_deleted_at', null).limit(50),
  ]);
  for (const r of done ?? []) await deleteRaw(sb, r.id);
  for (const r of abandoned ?? []) {
    await deleteRaw(sb, r.id);
    await sb.from('p360_captures').update({ status: 'failed', error: 'Uploaden blev ikke gjort færdig.' }).eq('id', r.id);
  }
  return json(200, { resent, emptied: (done?.length ?? 0) + (abandoned?.length ?? 0) });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json(400, { error: 'bad_json' }); }
  try {
    if (body.action === 'submit') return await submit(req, body);
    if (body.action === 'result' || body.action === 'sweep') {
      if (!sameSecret(req.headers.get('x-capture-secret') ?? '', Deno.env.get('CAPTURE_CALLBACK_SECRET') ?? '')) return json(401, { error: 'unauthorized' });
      return body.action === 'result' ? await result(body) : await sweep();
    }
    return json(400, { error: 'unknown_action' });
  } catch (e) {
    console.error('p360-capture', (e as Error).message);
    return json(500, { error: 'server_error' });
  }
});
