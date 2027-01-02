import { useEffect, useRef, type RefObject, type TouchEvent } from 'react';
import { haptic, reducedMotion } from '@/lib/motion';
import { isEdgeStart, resolveSwipe } from './useSwipeAction';

export const PAGE_SWIPE_THRESHOLD = 80;

/**
 * A page swipe must not start where something else owns the horizontal gesture:
 * cards with their own swipe, horizontal scrollers (Min Dag's deck, the board), fields, dialogs.
 */
export function isSwipeBlocked(target: Element | null): boolean {
  for (let el: Element | null = target; el && el !== document.body; el = el.parentElement) {
    if (el.matches('[data-swipe-action], [data-no-page-swipe], input, textarea, select, [contenteditable="true"], [role="dialog"], [role="slider"], .leaflet-container')) return true;
    if (el instanceof HTMLElement && el.scrollWidth > el.clientWidth + 1) {
      const ox = getComputedStyle(el).overflowX;
      if (ox === 'auto' || ox === 'scroll') return true;
    }
  }
  return false;
}

/** Swipe left/right on a page (e.g. next/previous week). Vertical scroll always wins. */
export function usePageSwipe({ enabled, onLeft, onRight }: { enabled: boolean; onLeft?: () => void; onRight?: () => void }) {
  const start = useRef<{ x: number; y: number } | null>(null);
  if (!enabled) return {};
  return {
    onTouchStart: (e: TouchEvent) => {
      const t = e.touches[0];
      const edge = isEdgeStart(t.clientX, window.innerWidth || Infinity);
      start.current = e.touches.length === 1 && !edge && !isSwipeBlocked(e.target as Element) ? { x: t.clientX, y: t.clientY } : null;
    },
    onTouchEnd: (e: TouchEvent) => {
      if (!start.current) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - start.current.x, dy = t.clientY - start.current.y;
      start.current = null;
      // Mostly sideways: at least twice as far across as down.
      const dir = Math.abs(dx) >= 2 * Math.abs(dy) ? resolveSwipe(dx, dy, PAGE_SWIPE_THRESHOLD) : null;
      if (dir) haptic('tap');
      if (dir === 'left') onLeft?.();
      if (dir === 'right') onRight?.();
    },
    onTouchCancel: () => { start.current = null; },
  };
}

/**
 * When `order` changes (e.g. year*100 + week), the content glides in from the side it came from:
 * a later week from the right, an earlier one from the left. Respects "Reduce motion".
 */
export function useSlideOnChange(ref: RefObject<HTMLElement | null>, order: number) {
  const prev = useRef(order);
  useEffect(() => {
    const from = prev.current;
    prev.current = order;
    const el = ref.current;
    if (from === order || !el || typeof el.animate !== 'function') return;
    if (reducedMotion()) return;
    const dir = order > from ? 1 : -1;
    el.animate([{ opacity: 0, transform: `translateX(${dir * 24}px)` }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(0.2, 0, 0, 1)' });
  }, [ref, order]);
}
