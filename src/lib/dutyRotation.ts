import { addDays, differenceInCalendarDays, getISOWeek, startOfWeek } from 'date-fns';
import { formatDateToYYYYMMDD, parseYYYYMMDD } from '@/utils/dateUtils';

/**
 * Vagtrul: rene beregninger for et gentaget vagtmønster.
 * Hverdage skifter mellem to personer hver anden uge (A = periodens første uge,
 * B = ugen efter), og weekenden går på omgang i en fast rækkefølge.
 * Uge-skiftet regnes fra periodens første uge og ikke fra ugenummerets
 * lige/ulige, så et år med 53 uger ikke giver samme person to uger i træk.
 */

/** ISO-ugedag: 1 = mandag … 7 = søndag. */
export type IsoWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export interface WeekdayPair { a: string | null; b: string | null }

export interface DutyRotationConfig {
  /** Første og sidste dag i perioden, YYYY-MM-DD (begge med). */
  startDate: string;
  endDate: string;
  /** Første dag i weekendvagten: 5 = fredag, 6 = lørdag. */
  weekendStartsOn: 5 | 6;
  /** Hverdagenes to personer pr. ISO-ugedag. */
  weekdays: Partial<Record<number, WeekdayPair>>;
  /** Weekendens rækkefølge; den første har periodens første weekend. */
  weekend: string[];
}

export interface RotationDay {
  date: string;
  isoWeek: number;
  /** 0 = periodens første uge. */
  weekIndex: number;
  weekday: IsoWeekday;
  employeeId: string | null;
}

export const MAX_ROTATION_DAYS = 400;

export const isoWeekday = (d: Date): IsoWeekday => (d.getDay() === 0 ? 7 : d.getDay()) as IsoWeekday;

/** Antal dage i perioden, eller 0 når datoerne mangler eller står omvendt. */
export const rotationLength = (startDate: string, endDate: string): number => {
  const s = parseYYYYMMDD(startDate);
  const e = parseYYYYMMDD(endDate);
  if (!s || !e) return 0;
  const n = differenceInCalendarDays(e, s) + 1;
  return n > 0 ? n : 0;
};

export const generateRotation = (config: DutyRotationConfig): RotationDay[] => {
  const length = rotationLength(config.startDate, config.endDate);
  if (length === 0 || length > MAX_ROTATION_DAYS) return [];
  const start = parseYYYYMMDD(config.startDate)!;
  const firstMonday = startOfWeek(start, { weekStartsOn: 1 });
  const days: RotationDay[] = [];
  for (let i = 0; i < length; i++) {
    const d = addDays(start, i);
    const weekIndex = Math.floor(differenceInCalendarDays(d, firstMonday) / 7);
    const weekday = isoWeekday(d);
    let employeeId: string | null = null;
    if (weekday >= config.weekendStartsOn) {
      employeeId = config.weekend.length ? config.weekend[weekIndex % config.weekend.length] : null;
    } else {
      const pair = config.weekdays[weekday];
      employeeId = pair ? (weekIndex % 2 === 0 ? pair.a : pair.b) : null;
    }
    days.push({ date: formatDateToYYYYMMDD(d), isoWeek: getISOWeek(d), weekIndex, weekday, employeeId });
  }
  return days;
};

export interface AbsenceRange { userId: string; start: string; end: string; pending?: boolean }

export type PlanStatus = 'new' | 'existing' | 'empty';
export interface PlanDay extends RotationDay {
  status: PlanStatus;
  /** Fravær for den valgte person på dagen: godkendt, afventende eller intet. */
  absence: 'approved' | 'pending' | null;
}

/** Fravær for en person på en dato; godkendt fravær vinder over afventende. */
export const absenceOn = (absences: AbsenceRange[], userId: string, date: string): 'approved' | 'pending' | null => {
  let found: 'approved' | 'pending' | null = null;
  for (const a of absences) {
    if (a.userId !== userId || date < a.start || date > a.end) continue;
    if (!a.pending) return 'approved';
    found = 'pending';
  }
  return found;
};

/**
 * Lægger manuelle rettelser, eksisterende vagter og fravær oven på rullet.
 * En dag, der allerede har en vagt af samme type, springes altid over, så
 * rullet aldrig overskriver og kan køres igen uden dubletter.
 */
export const buildRotationPlan = (
  days: RotationDay[],
  overrides: Record<string, string | null>,
  existingDates: ReadonlySet<string>,
  absences: AbsenceRange[],
): PlanDay[] => days.map((day) => {
  const employeeId = day.date in overrides ? overrides[day.date] : day.employeeId;
  const status: PlanStatus = existingDates.has(day.date) ? 'existing' : employeeId ? 'new' : 'empty';
  return {
    ...day,
    employeeId,
    status,
    absence: status === 'new' && employeeId ? absenceOn(absences, employeeId, day.date) : null,
  };
});

export interface PlanSummary {
  toCreate: number;
  skippedExisting: number;
  empty: number;
  absenceConflicts: number;
  perEmployee: { employeeId: string; count: number }[];
}

export const summarizePlan = (plan: PlanDay[]): PlanSummary => {
  const counts = new Map<string, number>();
  let toCreate = 0, skippedExisting = 0, empty = 0, absenceConflicts = 0;
  for (const d of plan) {
    if (d.status === 'existing') { skippedExisting++; continue; }
    if (d.status === 'empty' || !d.employeeId) { empty++; continue; }
    toCreate++;
    if (d.absence) absenceConflicts++;
    counts.set(d.employeeId, (counts.get(d.employeeId) ?? 0) + 1);
  }
  return {
    toCreate, skippedExisting, empty, absenceConflicts,
    perEmployee: Array.from(counts, ([employeeId, count]) => ({ employeeId, count })).sort((a, b) => b.count - a.count),
  };
};

/** Planen grupperet i uger (mandag–søndag) til forhåndsvisningen. */
export const groupPlanByWeek = (plan: PlanDay[]): { weekIndex: number; isoWeek: number; days: (PlanDay | null)[] }[] => {
  const weeks = new Map<number, { weekIndex: number; isoWeek: number; days: (PlanDay | null)[] }>();
  for (const d of plan) {
    let w = weeks.get(d.weekIndex);
    if (!w) { w = { weekIndex: d.weekIndex, isoWeek: d.isoWeek, days: Array(7).fill(null) }; weeks.set(d.weekIndex, w); }
    w.days[d.weekday - 1] = d;
  }
  return Array.from(weeks.values()).sort((a, b) => a.weekIndex - b.weekIndex);
};
