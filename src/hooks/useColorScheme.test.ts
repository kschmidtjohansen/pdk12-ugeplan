import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyColorSchemeAnimated } from './useColorScheme';

const mm = (dark: boolean, reduce = false) => (q: string) => ({ matches: q.includes('dark') ? dark : q.includes('reduce') ? reduce : false, media: q, addEventListener() {}, removeEventListener() {} });

afterEach(() => {
  document.documentElement.className = '';
  delete (document as { startViewTransition?: unknown }).startViewTransition;
  vi.unstubAllGlobals();
});

describe('applyColorSchemeAnimated', () => {
  it('skifter med en cirkel via View Transitions, når temaet ændrer sig', async () => {
    vi.stubGlobal('matchMedia', mm(false));
    let resolve!: () => void;
    const start = vi.fn((cb: () => void) => { cb(); return { finished: new Promise<void>(r => { resolve = r; }) }; });
    (document as { startViewTransition?: unknown }).startViewTransition = start;
    applyColorSchemeAnimated('dark');
    expect(start).toHaveBeenCalledTimes(1);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.classList.contains('facet-theme-vt')).toBe(true);
    resolve();
    await Promise.resolve(); await Promise.resolve();
    expect(document.documentElement.classList.contains('facet-theme-vt')).toBe(false);
  });
  it('skifter direkte ved "Reducer bevægelse", uden understøttelse, eller når intet ændrer sig', () => {
    vi.stubGlobal('matchMedia', mm(false, true));
    const start = vi.fn();
    (document as { startViewTransition?: unknown }).startViewTransition = start;
    applyColorSchemeAnimated('dark');
    expect(start).not.toHaveBeenCalled();
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    vi.stubGlobal('matchMedia', mm(false));
    applyColorSchemeAnimated('dark'); // allerede mørkt
    expect(start).not.toHaveBeenCalled();
  });
});
