/**
 * Andre opgaver på samme adresse (mulig dublet ved ny opgave, "Tidligere opgaver her" i detaljerne).
 * Adresser i PolyPlan står som "Vejnavn 12, 7000 By" (fra adressesøgningen) eller frit skrevet.
 * Ren logik; data hentes med den eksisterende search_assignments (brugerens egne rettigheder).
 */

export interface RelatedRow {
  id: string;
  title: string;
  location: string | null;
  case_number: string | null;
  assignment_date: string;
}

const clean = (s: string) =>
  s.toLowerCase()
    .replace(/[.]/g, ' ')
    .replace(/(\d)\s+([a-zæøå])\b/g, '$1$2') // "12 A" = "12A"
    .replace(/\s+/g, ' ')
    .trim();

/** "Vestergade 12A, 1. tv, 7000 Fredericia" → "Vestergade 12A". Null if there is no house number to go by. */
export function streetQuery(location: string | null | undefined): string | null {
  const street = (location ?? '').split(',')[0].replace(/\s+/g, ' ').trim();
  if (street.length < 5 || !/\d/.test(street) || !/[a-zæøå]{2}/i.test(street)) return null;
  return street;
}

export function postcodeOf(location: string | null | undefined): string | null {
  const rest = (location ?? '').split(',').slice(1).join(',');
  return rest.match(/\b(\d{4})\b/)?.[1] ?? null;
}

/** Same street and house number; postcodes must match when both are known. */
export function sameAddress(a: string | null | undefined, b: string | null | undefined): boolean {
  const sa = streetQuery(a), sb = streetQuery(b);
  if (!sa || !sb || clean(sa) !== clean(sb)) return false;
  const pa = postcodeOf(a), pb = postcodeOf(b);
  return !pa || !pb || pa === pb;
}

const day = (iso: string) => iso.slice(0, 10);

/** Rows at the same address, minus the task itself and its own series, newest first. */
export function atSameAddress<T extends RelatedRow>(rows: T[], location: string, exclude: Iterable<string> = []): T[] {
  const skip = new Set(exclude);
  return rows
    .filter(r => !skip.has(r.id) && sameAddress(r.location, location))
    .sort((x, y) => (day(y.assignment_date) > day(x.assignment_date) ? 1 : day(y.assignment_date) < day(x.assignment_date) ? -1 : 0));
}

/** For a new task: only what is recent or coming up is a likely duplicate (default 30 days back). */
export function likelyDuplicates<T extends RelatedRow>(rows: T[], today: string, daysBack = 30): T[] {
  const d = new Date(`${today}T12:00:00`);
  d.setDate(d.getDate() - daysBack);
  const from = d.toISOString().slice(0, 10);
  return rows.filter(r => day(r.assignment_date) >= from);
}

/** Duplicates in the order to check them: the new task's own days first, then the closest to today. */
export function byCloseness<T extends RelatedRow>(rows: T[], today: string, markDates: string[] = []): T[] {
  const t = new Date(`${today}T12:00:00`).getTime();
  const dist = (r: T) => Math.abs(new Date(`${day(r.assignment_date)}T12:00:00`).getTime() - t);
  const mark = (r: T) => (markDates.includes(day(r.assignment_date)) ? 0 : 1);
  return [...rows].sort((a, b) => mark(a) - mark(b) || dist(a) - dist(b));
}

/** Search text for "similar by meaning": title and address, plus the start of the description. */
export function similarText(title: string, location: string, description?: string | null): string {
  return [title, location, (description ?? '').slice(0, 160)].map(s => s.trim()).filter(Boolean).join(' · ').slice(0, 300);
}

/** "i dag", "i morgen", "i går" or dd-MM-yyyy. */
export function relativeDay(iso: string, today: string): string {
  const a = new Date(`${day(iso)}T12:00:00`), b = new Date(`${today}T12:00:00`);
  const diff = Math.round((a.getTime() - b.getTime()) / 86_400_000);
  if (diff === 0) return 'i dag';
  if (diff === 1) return 'i morgen';
  if (diff === -1) return 'i går';
  const [y, m, dd] = day(iso).split('-');
  return `${dd}-${m}-${y}`;
}
