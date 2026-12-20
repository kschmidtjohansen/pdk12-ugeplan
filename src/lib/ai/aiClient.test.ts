import { afterEach, describe, expect, it, vi } from 'vitest';

const fetchAsUser = vi.fn();
vi.mock('@/lib/functionsFetch', () => ({
  functionUrl: (name: string, params: Record<string, string> = {}) => `https://x/functions/v1/${name}?${new URLSearchParams(params)}`,
  fetchAsUser: (...args: unknown[]) => fetchAsUser(...args),
}));

import { aiStatus, appendDictation, semanticSearch, transcribe, wantsSemantic } from './aiClient';

const ok = (body: unknown, status = 200) => ({ ok: status < 400, status, json: async () => body });

afterEach(() => fetchAsUser.mockReset());

describe('aiClient', () => {
  it('treats every failure as "off"', async () => {
    fetchAsUser.mockResolvedValueOnce(null);
    expect(await aiStatus()).toEqual({ transcribe: false, search: false });
    fetchAsUser.mockResolvedValueOnce(ok({}, 404));
    expect(await aiStatus()).toEqual({ transcribe: false, search: false });
    fetchAsUser.mockRejectedValueOnce(new Error('net'));
    expect(await aiStatus()).toEqual({ transcribe: false, search: false });
    fetchAsUser.mockResolvedValueOnce(ok({ transcribe: true, search: 'yes' }));
    expect(await aiStatus()).toEqual({ transcribe: true, search: false });
  });

  it('sends audio as a form and gives Danish errors', async () => {
    fetchAsUser.mockResolvedValueOnce(ok({ text: '  Fugt i kælderen.  ' }));
    expect(await transcribe(new Blob(['x'], { type: 'audio/webm' }))).toBe('Fugt i kælderen.');
    const [url, init] = fetchAsUser.mock.calls[0];
    expect(url).toContain('polyplan-ai?action=transcribe');
    expect((init as RequestInit).body).toBeInstanceOf(FormData);
    fetchAsUser.mockResolvedValueOnce(ok({}, 413));
    await expect(transcribe(new Blob(['x']))).rejects.toThrow(/for lang/);
    fetchAsUser.mockResolvedValueOnce(ok({}, 502));
    await expect(transcribe(new Blob(['x']))).rejects.toThrow(/Prøv igen/);
  });

  it('returns no rows when search fails', async () => {
    fetchAsUser.mockResolvedValueOnce(ok({}, 500));
    expect(await semanticSearch('vand i kælder', 'd')).toEqual([]);
    fetchAsUser.mockResolvedValueOnce(ok({ rows: [{ id: 'a', title: 'T' }] }));
    expect(await semanticSearch('vand i kælder', 'd')).toHaveLength(1);
    expect(JSON.parse((fetchAsUser.mock.calls[1][1] as RequestInit).body as string)).toEqual({ action: 'search', q: 'vand i kælder', dept: 'd' });
  });

  it('only asks for phrases', () => {
    expect(wantsSemantic('vandskade')).toBe(false);
    expect(wantsSemantic('12345 678')).toBe(false);
    expect(wantsSemantic('fugt i kælder')).toBe(true);
  });

  it('appends dictation as a new sentence', () => {
    expect(appendDictation('', ' Hej ')).toBe('Hej');
    expect(appendDictation('Ringet til kunden', 'Kommer i morgen.')).toBe('Ringet til kunden. Kommer i morgen.');
    expect(appendDictation('Ringet til kunden. ', 'Kommer i morgen.')).toBe('Ringet til kunden. Kommer i morgen.');
    expect(appendDictation('Uændret', '   ')).toBe('Uændret');
  });
});
