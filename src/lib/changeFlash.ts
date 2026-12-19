import { useSyncExternalStore } from 'react';

/**
 * Kollegaers ændringer lyser kort op på tavlen.
 * Realtime giver id'erne (`noteChange`); når brugeren trykker "Opdater", bliver de ventende id'er
 * aktive i `FLASH_MS` (`releaseChanges`), så det er de nye data, der lyser op – ikke de gamle.
 */
export const FLASH_MS = 2400;

let pending = new Set<string>();
let active: ReadonlySet<string> = new Set();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | null = null;

const emit = () => listeners.forEach(l => l());

export function noteChange(id: unknown): void {
  if (typeof id === 'string' && id) pending.add(id);
}

export function releaseChanges(now = FLASH_MS): void {
  if (pending.size === 0) return;
  active = new Set(pending);
  pending = new Set();
  emit();
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { active = new Set(); timer = null; emit(); }, now);
}

export function resetChangeFlash(): void {
  pending = new Set();
  active = new Set();
  if (timer) clearTimeout(timer);
  timer = null;
  emit();
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const snapshot = () => active;

/** The ids that are lighting up right now. */
export function useFlashingIds(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
