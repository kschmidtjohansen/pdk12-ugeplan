// STAGED — not deployed. Copy to supabase/functions/polyplan-ai/index.ts at rollout.
// polyplan-ai: PolyPlans AI-funktioner, der kører på Polygons egen europæiske GPU-server (services/gpu-worker).
//
//   POST {action:"status"}                 (bruger-JWT)  hvilke funktioner er slået til
//   POST ?action=transcribe  multipart     (bruger-JWT)  lyd (felt "audio") → dansk tekst (Røst). Lyden gemmes ikke.
//   POST {action:"search", q, dept}        (bruger-JWT)  søgning på betydning i opgaver, med brugerens egne rettigheder
//   POST {action:"index"}                  (x-ai-secret) laver vektorer for nye og ændrede opgaver (planlagt job)
//
// Secrets: GPU_WORKER_URL, GPU_WORKER_TOKEN, AI_CRON_SECRET. Uden GPU_WORKER_URL svarer status, at intet er slået til,
// og PolyPlan skjuler knapperne.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const envKey = (json: string, legacy: string): string => {
  try {
    const keys = JSON.parse(Deno.env.get(json) ?? '') as Record<string, string>;
    const key = keys?.default ?? Object.values(keys ?? {})[0];
    if (typeof key === 'string' && key) return key;
  } catch { /* ikke sat */ }
  return Deno.env.get(legacy) ?? '';
};

const MAX_AUDIO = 10 * 1024 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const gpu = () => (Deno.env.get('GPU_WORKER_URL') ?? '').replace(/\/+$/, '');
const gpuHeaders = (extra: Record<string, string> = {}) => ({ Authorization: `Bearer ${Deno.env.get('GPU_WORKER_TOKEN') ?? ''}`, ...extra });

const service = (): SupabaseClient =>
  createClient(Deno.env.get('SUPABASE_URL')!, envKey('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });

/** A client acting as the caller, so RLS decides what they may see. */
const asUser = (jwt: string): SupabaseClient =>
  createClient(Deno.env.get('SUPABASE_URL')!, envKey('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY'), {
    auth: { persistSession: false },
    global: { headers: { Authorization: `Bearer ${jwt}` } },
  });

function sameSecret(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0 && a.length > 0;
}

async function caller(req: Request): Promise<string | null> {
  const auth = req.headers.get('Authorization') ?? '';
  if (!auth.startsWith('Bearer ')) return null;
  const jwt = auth.slice(7).trim();
  const { data, error } = await service().auth.getUser(jwt);
  return error || !data?.user ? null : jwt;
}

async function embed(texts: string[], kind: 'query' | 'passage'): Promise<number[][]> {
  const res = await fetch(`${gpu()}/embed`, { method: 'POST', headers: gpuHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify({ texts, kind }) });
  if (!res.ok) throw new Error('embed_failed');
  return (await res.json()).vectors as number[][];
}

const vectorLiteral = (v: number[]) => `[${v.join(',')}]`;

async function status(jwt: string): Promise<Response> {
  if (!gpu()) return json(200, { transcribe: false, search: false });
  const health = await fetch(`${gpu()}/health`).then(r => r.ok, () => false);
  // search needs the staged SQL (011); a missing function means it is not rolled out yet
  const { error } = await asUser(jwt).from('assignment_embeddings').select('assignment_id', { head: true }).limit(1);
  return json(200, { transcribe: health, search: health && !error });
}

async function transcribe(req: Request): Promise<Response> {
  if (!gpu()) return json(503, { error: 'not_enabled' });
  const form = await req.formData().catch(() => null);
  const audio = form?.get('audio');
  if (!(audio instanceof File) || audio.size === 0) return json(400, { error: 'no_audio' });
  if (audio.size > MAX_AUDIO) return json(413, { error: 'too_large' });
  const fwd = new FormData();
  fwd.append('audio', audio, audio.name || 'note.webm');
  const res = await fetch(`${gpu()}/transcribe`, { method: 'POST', headers: gpuHeaders(), body: fwd }).catch(() => null);
  if (!res?.ok) return json(502, { error: 'gpu_unavailable' });
  const { text } = await res.json() as { text?: string };
  return json(200, { text: typeof text === 'string' ? text.slice(0, 4000) : '' });
}

async function search(jwt: string, body: Record<string, unknown>): Promise<Response> {
  if (!gpu()) return json(503, { error: 'not_enabled' });
  const q = String(body.q ?? '').trim().slice(0, 300);
  const dept = String(body.dept ?? '');
  if (q.length < 3 || !UUID.test(dept)) return json(400, { error: 'bad_query' });
  const [vec] = await embed([q], 'query');
  const { data, error } = await asUser(jwt).rpc('semantic_search_assignments', { query_embedding: vectorLiteral(vec), dept_id: dept, match_count: 8 });
  if (error) return json(500, { error: 'search_failed' });
  // only reasonably close matches
  return json(200, { rows: (data ?? []).filter((r: { similarity: number }) => r.similarity >= 0.78) });
}

async function index(): Promise<Response> {
  if (!gpu()) return json(503, { error: 'not_enabled' });
  const sb = service();
  const { data: rows, error } = await sb.rpc('assignments_needing_embedding', { batch: 64 });
  if (error) return json(500, { error: 'list_failed' });
  if (!rows?.length) return json(200, { indexed: 0 });
  const vectors = await embed(rows.map((r: { content: string }) => r.content), 'passage');
  const upserts = rows.map((r: { id: string; department_id: string | null; content_hash: string }, i: number) => ({
    assignment_id: r.id, department_id: r.department_id, content_hash: r.content_hash, embedding: vectorLiteral(vectors[i]), updated_at: new Date().toISOString(),
  }));
  const { error: upError } = await sb.from('assignment_embeddings').upsert(upserts);
  if (upError) return json(500, { error: 'save_failed' });
  return json(200, { indexed: upserts.length });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  try {
    const url = new URL(req.url);
    if (url.searchParams.get('action') === 'transcribe') {
      if (!(await caller(req))) return json(401, { error: 'unauthorized' });
      return await transcribe(req);
    }
    const body = await req.json().catch(() => ({})) as Record<string, unknown>;
    if (body.action === 'index') {
      if (!sameSecret(req.headers.get('x-ai-secret') ?? '', Deno.env.get('AI_CRON_SECRET') ?? '')) return json(401, { error: 'unauthorized' });
      return await index();
    }
    const jwt = await caller(req);
    if (!jwt) return json(401, { error: 'unauthorized' });
    if (body.action === 'status') return await status(jwt);
    if (body.action === 'search') return await search(jwt, body);
    return json(400, { error: 'unknown_action' });
  } catch (e) {
    console.error('polyplan-ai', (e as Error).message);
    return json(500, { error: 'server_error' });
  }
});
