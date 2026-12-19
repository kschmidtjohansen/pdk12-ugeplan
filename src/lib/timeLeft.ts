/** "om 2 t 14 min", "om 3 dage", "udløbet" – how long until `until`. Rounds down to whole minutes. */
export function timeLeft(until: string | Date, now: Date = new Date(), da = true): { text: string; minutes: number } {
  const ms = new Date(until).getTime() - now.getTime();
  const minutes = Math.floor(ms / 60_000);
  if (minutes <= 0) return { text: da ? 'udløbet' : 'expired', minutes: 0 };
  if (minutes < 60) return { text: da ? `om ${minutes} min` : `in ${minutes} min`, minutes };
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    const m = minutes % 60;
    return { text: da ? `om ${hours} t${m ? ` ${m} min` : ''}` : `in ${hours} h${m ? ` ${m} min` : ''}`, minutes };
  }
  const days = Math.floor(hours / 24);
  return { text: da ? `om ${days} ${days === 1 ? 'dag' : 'dage'}` : `in ${days} ${days === 1 ? 'day' : 'days'}`, minutes };
}

/** Share of the time between `from` and `until` that is left (0–1), for a countdown ring. */
export function shareLeft(from: string | Date, until: string | Date, now: Date = new Date()): number {
  const a = new Date(from).getTime(), b = new Date(until).getTime();
  if (!(b > a)) return 0;
  return Math.min(1, Math.max(0, (b - now.getTime()) / (b - a)));
}
