/** "Hvad er nyt": which entries are new since the user last looked (kept per device). */
export const WHATS_NEW_SEEN_KEY = 'whats_new_seen';

export const readSeen = (): string | null => {
  try { return localStorage.getItem(WHATS_NEW_SEEN_KEY); } catch { return null; }
};

export const markSeen = (newest: string | undefined): void => {
  if (!newest) return;
  try { localStorage.setItem(WHATS_NEW_SEEN_KEY, newest); } catch { /* private mode */ }
};

/**
 * An entry is new when it is newer than the last visit. On the very first visit nothing is
 * marked, so a new user is not greeted by thirty "Nyt" badges.
 */
export const isNewSince = (date: string, seen: string | null): boolean => !!seen && date > seen;
