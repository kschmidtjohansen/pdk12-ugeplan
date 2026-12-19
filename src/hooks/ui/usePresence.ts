import { useEffect, useRef, useState } from 'react';

export interface Presence<T> { item: T; leaving: boolean }

/**
 * Keeps items that just disappeared on screen for `ms` (marked `leaving`), at their old place,
 * so they can show that they are done and fold away instead of vanishing. With "Reduce motion"
 * (or ms = 0) they disappear at once.
 */
export function usePresence<T>(items: T[], keyOf: (t: T) => string, ms = 900): Presence<T>[] {
  const prev = useRef<T[]>(items);
  const [leaving, setLeaving] = useState<Map<string, { item: T; index: number }>>(() => new Map());

  useEffect(() => {
    const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const now = new Set(items.map(keyOf));
    const gone = prev.current.map((item, index) => ({ item, index })).filter(({ item }) => !now.has(keyOf(item)));
    prev.current = items;
    if (!gone.length || reduce || ms <= 0) return;
    setLeaving(m => { const next = new Map(m); gone.forEach(g => next.set(keyOf(g.item), g)); return next; });
    const id = setTimeout(() => {
      setLeaving(m => { const next = new Map(m); gone.forEach(g => next.delete(keyOf(g.item))); return next; });
    }, ms);
    return () => clearTimeout(id);
    // keyOf is expected to be stable in meaning; items drive the effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, ms]);

  const out: Presence<T>[] = items.map(item => ({ item, leaving: false }));
  const current = new Set(items.map(keyOf));
  [...leaving.values()].sort((a, b) => a.index - b.index).forEach(({ item, index }) => {
    if (!current.has(keyOf(item))) out.splice(Math.min(index, out.length), 0, { item, leaving: true });
  });
  return out;
}
