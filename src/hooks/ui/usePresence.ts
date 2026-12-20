import { useEffect, useReducer, useRef } from 'react';
import { reducedMotion } from '@/lib/motion';

export interface Presence<T> { item: T; leaving: boolean }

/**
 * Keeps items that just disappeared on screen for `ms` (marked `leaving`), at their old place,
 * so they can show that they are done and fold away instead of vanishing. With "Reduce motion"
 * (or ms = 0) they disappear at once.
 */
export function usePresence<T>(items: T[], keyOf: (t: T) => string, ms = 900): Presence<T>[] {
  const lastItems = useRef<T[]>(items);
  // Keys in the order they were last shown, leaving ones included, so items that go one
  // after another keep their places.
  const shownOrder = useRef<string[]>(items.map(keyOf));
  const leaving = useRef(new Map<string, T>());
  // One timer per leaving item: a later change must not cancel an earlier item's fold-away.
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const [, refresh] = useReducer((n: number) => n + 1, 0);

  const current = new Set(items.map(keyOf));
  if (lastItems.current !== items) {
    // Worked out while rendering, so a leaver is never missing for even one frame.
    const keep = !reducedMotion() && ms > 0;
    lastItems.current.forEach(item => {
      const k = keyOf(item);
      if (!current.has(k) && keep) leaving.current.set(k, item);
    });
    lastItems.current = items;
  }
  current.forEach(k => leaving.current.delete(k));

  useEffect(() => {
    leaving.current.forEach((_, k) => {
      if (timers.current.has(k)) return;
      timers.current.set(k, setTimeout(() => {
        timers.current.delete(k);
        leaving.current.delete(k);
        refresh();
      }, ms));
    });
    timers.current.forEach((id, k) => { if (!leaving.current.has(k)) { clearTimeout(id); timers.current.delete(k); } });
  }, [items, ms]);

  useEffect(() => () => { timers.current.forEach(clearTimeout); timers.current.clear(); }, []);

  const out: Presence<T>[] = items.map(item => ({ item, leaving: false }));
  // Each leaver goes back in front of whatever followed it last time, so it stays where it was.
  const before = shownOrder.current;
  [...leaving.current.entries()]
    .sort(([a], [b]) => before.indexOf(a) - before.indexOf(b))
    .forEach(([k, item]) => {
      const from = before.indexOf(k);
      const placed = out.map(o => keyOf(o.item));
      const next = from < 0 ? -1 : before.slice(from + 1).map(n => placed.indexOf(n)).find(i => i >= 0) ?? -1;
      out.splice(next < 0 ? out.length : next, 0, { item, leaving: true });
    });
  shownOrder.current = out.map(o => keyOf(o.item));
  return out;
}
