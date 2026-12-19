import { useLayoutEffect, useState, type RefObject } from 'react';

export interface HighlightBox { top: number; height: number }

/**
 * Measures the row marked `data-active="true"` inside `container`, so one highlight can glide
 * between rows (search results, command line). Also keeps that row in view when the arrow keys move it.
 */
export function useSlidingHighlight(container: RefObject<HTMLElement | null>, activeKey: unknown): HighlightBox | null {
  const [box, setBox] = useState<HighlightBox | null>(null);
  useLayoutEffect(() => {
    const root = container.current;
    const row = root?.querySelector<HTMLElement>('[data-active="true"]');
    if (!root || !row || !row.offsetHeight) { setBox(null); return; }
    setBox(prev => (prev && prev.top === row.offsetTop && prev.height === row.offsetHeight ? prev : { top: row.offsetTop, height: row.offsetHeight }));
    row.scrollIntoView?.({ block: 'nearest' });
  }, [container, activeKey]);
  return box;
}
