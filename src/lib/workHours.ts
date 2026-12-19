/**
 * Normtid pr. afdeling og ugedag (department_settings, nøgle 'work_hours').
 *
 * En medarbejder er fuldt booket, når den bookede tid når dagens normtid,
 * uanset hvornår på dagen den ligger: folk møder på forskellige tidspunkter.
 * Normtidens start og slut bruges kun som forslag til nye opgaver.
 */

export interface DayHours { start: string; end: string }
/** ISO-ugedag 1 = mandag … 7 = søndag; null = ingen normtid den dag. */
export type WorkHours = Record<1 | 2 | 3 | 4 | 5 | 6 | 7, DayHours | null>;

export const WORK_HOURS_SETTING_KEY = 'work_hours';

/** Samme som hidtil: 8 timer, 08–16 mandag–fredag. Afdelinger sætter egen normtid i Admin. */
export const DEFAULT_WORK_HOURS: WorkHours = {
  1: { start: '08:00', end: '16:00' },
  2: { start: '08:00', end: '16:00' },
  3: { start: '08:00', end: '16:00' },
  4: { start: '08:00', end: '16:00' },
  5: { start: '08:00', end: '16:00' },
  6: null,
  7: null,
};

/** Op til så meget under normtiden tæller stadig som fuldt booket. */
export const FULL_TOLERANCE_MINUTES = 15;
/** Så meget fri tid skal der mindst være, før man tælles som ledig. */
export const MIN_FREE_MINUTES = 120;

const TIME = /^([01]\d|2[0-3]):([0-5]\d)/;
export const toMinutes = (t?: string | null): number | null => {
  const m = t ? TIME.exec(t) : null;
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

const validDay = (d: unknown): DayHours | null | undefined => {
  if (d === null) return null;
  if (!d || typeof d !== 'object') return undefined;
  const { start, end } = d as Record<string, unknown>;
  const s = toMinutes(typeof start === 'string' ? start : null);
  const e = toMinutes(typeof end === 'string' ? end : null);
  if (s === null || e === null || e <= s) return undefined;
  return { start: (start as string).slice(0, 5), end: (end as string).slice(0, 5) };
};

export function parseWorkHours(raw?: string | null): WorkHours {
  if (!raw) return DEFAULT_WORK_HOURS;
  try {
    const p = JSON.parse(raw) as Record<string, unknown>;
    const out = { ...DEFAULT_WORK_HOURS };
    for (const k of [1, 2, 3, 4, 5, 6, 7] as const) {
      if (!(String(k) in p)) continue;
      const v = validDay(p[String(k)]);
      if (v !== undefined) out[k] = v;
    }
    return out;
  } catch {
    return DEFAULT_WORK_HOURS;
  }
}

export const serializeWorkHours = (wh: WorkHours): string => JSON.stringify(wh);

/** ISO-ugedag for en lokal dato 'yyyy-MM-dd' (eller Date). */
const isoWeekday = (date: string | Date): 1 | 2 | 3 | 4 | 5 | 6 | 7 => {
  const d = typeof date === 'string' ? new Date(`${date.slice(0, 10)}T12:00:00`) : date;
  return (((d.getDay() + 6) % 7) + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
};

export const dayHours = (wh: WorkHours, date: string | Date): DayHours | null => wh[isoWeekday(date)];

export const normMinutes = (wh: WorkHours, date: string | Date): number => {
  const h = dayHours(wh, date);
  if (!h) return 0;
  return (toMinutes(h.end) ?? 0) - (toMinutes(h.start) ?? 0);
};

/** Booket tid i minutter; overlappende opgaver tælles kun én gang. */
export function bookedMinutes(intervals: Array<{ from?: string | null; to?: string | null }>): number {
  const ranges = intervals
    .map(i => [toMinutes(i.from), toMinutes(i.to)] as const)
    .filter((r): r is readonly [number, number] => r[0] !== null && r[1] !== null && r[1] > r[0])
    .sort((a, b) => a[0] - b[0]);
  let total = 0, curStart = -1, curEnd = -1;
  for (const [s, e] of ranges) {
    if (s > curEnd) { total += curEnd - curStart; curStart = s; curEnd = e; }
    else if (e > curEnd) curEnd = e;
  }
  return total + (curEnd - curStart);
}

export type LoadLevel = 'free' | 'partial' | 'nearlyFull' | 'full';

export interface DayLoad {
  level: LoadLevel;
  bookedMinutes: number;
  normMinutes: number;
  freeMinutes: number;
  overtimeMinutes: number;
}

export function classifyDayLoad(booked: number, norm: number): DayLoad {
  const freeMinutes = Math.max(0, norm - booked);
  const overtimeMinutes = Math.max(0, booked - norm);
  let level: LoadLevel;
  if (booked <= 0) level = 'free';
  else if (freeMinutes <= FULL_TOLERANCE_MINUTES) level = 'full';
  else if (freeMinutes < MIN_FREE_MINUTES) level = 'nearlyFull';
  else level = 'partial';
  return { level, bookedMinutes: booked, normMinutes: norm, freeMinutes, overtimeMinutes };
}

/** '1 t 30 min' / '2 t' / '45 min'. */
export function formatDuration(minutes: number, da = true): string {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  const hs = da ? 't' : 'h';
  if (!h) return `${m} min`;
  return m ? `${h} ${hs} ${m} min` : `${h} ${hs}`;
}

/** Forslag til start- og sluttid for en ny opgave på datoen (afdelingens normtid). */
export function defaultTimes(wh: WorkHours, date: string | Date): { fromTime: string; toTime: string } {
  const h = dayHours(wh, date) ?? wh[1] ?? DEFAULT_WORK_HOURS[1]!;
  return { fromTime: h.start, toTime: h.end };
}

/** How booked someone is on `date`, in whole percent of the norm (can pass 100 with overtime; 0 on a day off). */
export function loadPercent(intervals: Array<{ from?: string | null; to?: string | null }>, wh: WorkHours, date: string | Date): number {
  const norm = normMinutes(wh, date);
  if (!norm) return 0;
  return Math.round((bookedMinutes(intervals) / norm) * 100);
}
