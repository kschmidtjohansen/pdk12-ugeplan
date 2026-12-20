import { useQuery } from '@tanstack/react-query';
import { functionUrl, fetchAsUser } from '@/lib/functionsFetch';

/**
 * PolyPlans AI-funktioner (staged edge function polyplan-ai → Polygons europæiske GPU-server).
 * Indtil funktionen er udrullet og GPU-serveren kører, svarer status nej, og knapperne vises ikke.
 */

export interface AiStatus { transcribe: boolean; search: boolean }
const OFF: AiStatus = { transcribe: false, search: false };

const call = (body: unknown, params: Record<string, string> = {}) =>
  fetchAsUser(functionUrl('polyplan-ai', params), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export async function aiStatus(): Promise<AiStatus> {
  try {
    const res = await call({ action: 'status' });
    if (!res?.ok) return OFF;
    const data = (await res.json()) as Partial<AiStatus>;
    return { transcribe: data.transcribe === true, search: data.search === true };
  } catch {
    return OFF;
  }
}

/** Asks once per session (and again after half an hour); errors mean "off". */
export const useAiStatus = () =>
  useQuery({ queryKey: ['polyplan-ai-status'], queryFn: aiStatus, staleTime: 30 * 60 * 1000, retry: false }).data ?? OFF;

export async function transcribe(audio: Blob): Promise<string> {
  const form = new FormData();
  const ext = audio.type.includes('mp4') ? 'm4a' : audio.type.includes('ogg') ? 'ogg' : 'webm';
  form.append('audio', audio, `note.${ext}`);
  const res = await fetchAsUser(functionUrl('polyplan-ai', { action: 'transcribe' }), { method: 'POST', body: form });
  if (!res) throw new Error('Du er ikke logget ind.');
  if (res.status === 413) throw new Error('Optagelsen er for lang. Prøv at indtale kortere noter.');
  if (!res.ok) throw new Error('Teksten kunne ikke laves lige nu. Prøv igen.');
  const { text } = (await res.json()) as { text?: string };
  return (text ?? '').trim();
}

export interface SemanticRow { id: string; title: string; location: string | null; case_number: string | null; assignment_date: string; similarity: number }

export async function semanticSearch(q: string, dept: string): Promise<SemanticRow[]> {
  const res = await call({ action: 'search', q, dept });
  if (!res?.ok) return [];
  const { rows } = (await res.json()) as { rows?: SemanticRow[] };
  return Array.isArray(rows) ? rows : [];
}

/** Semantic search is worth asking only for phrases ("vandskade i kælder"), not single words or numbers. */
export const wantsSemantic = (q: string) => {
  const t = q.trim();
  return t.length >= 6 && /\s/.test(t) && !/^\d[\d\s-]*$/.test(t);
};

/** Appends dictated text to what is already in a field, with a space or a new line as needed. */
export const appendDictation = (current: string, text: string) => {
  const t = text.trim();
  if (!t) return current;
  if (!current.trim()) return t;
  return /[.!?]\s*$/.test(current) ? `${current.replace(/\s+$/, '')} ${t}` : `${current.replace(/\s+$/, '')}. ${t}`;
};
