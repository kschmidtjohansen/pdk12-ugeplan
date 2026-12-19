import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { usePresence } from './usePresence';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
const key = (s: string) => s;

describe('usePresence', () => {
  it('holder et forsvundet punkt på sin plads som "leaving" og fjerner det bagefter', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ items }) => usePresence(items, key, 900), { initialProps: { items: ['a', 'b', 'c'] } });
    rerender({ items: ['a', 'c'] });
    expect(result.current).toEqual([{ item: 'a', leaving: false }, { item: 'b', leaving: true }, { item: 'c', leaving: false }]);
    act(() => { vi.advanceTimersByTime(900); });
    expect(result.current.map(p => p.item)).toEqual(['a', 'c']);
  });
  it('fjerner med det samme ved "Reducer bevægelse"', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} }));
    const { result, rerender } = renderHook(({ items }) => usePresence(items, key), { initialProps: { items: ['a', 'b'] } });
    rerender({ items: ['a'] });
    expect(result.current.map(p => p.item)).toEqual(['a']);
  });
});
