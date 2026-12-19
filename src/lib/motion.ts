/**
 * "Færre animationer": a choice in the user menu that calms all movement in PolyPlan, independent
 * of the phone's own setting. Stored per browser. `reducedMotion()` is the one check every
 * animation in JS uses: true when either the device or the user asks for less movement.
 */
const KEY = 'ui-calm-motion';

export const readCalmMotion = (): boolean => {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
};

export const applyCalmMotion = (on: boolean) => {
  if (typeof document !== 'undefined') document.documentElement.classList.toggle('facet-calm', on);
};

export const setCalmMotion = (on: boolean) => {
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* storage unavailable */ }
  applyCalmMotion(on);
  window.dispatchEvent(new CustomEvent('calm-motion-change', { detail: on }));
};

export const reducedMotion = (): boolean => {
  if (typeof window === 'undefined') return false;
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('facet-calm')) return true;
  return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
};

export type HapticKind = 'tap' | 'success' | 'warning';
const PATTERNS: Record<HapticKind, number | number[]> = { tap: 8, success: [10, 40, 16], warning: [20, 60, 20] };

/**
 * A short vibration on Android for things that matter (published, delivered, a swipe that will act).
 * iPhone browsers have no vibration, so nothing happens there. Off with "Færre animationer".
 */
export const haptic = (kind: HapticKind = 'tap'): void => {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  if (reducedMotion()) return;
  try { navigator.vibrate(PATTERNS[kind]); } catch { /* not allowed */ }
};
