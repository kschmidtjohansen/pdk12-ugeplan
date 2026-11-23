import { addDays, addWeeks, parseISO } from 'date-fns';
import type { Vacation } from '@/types/vacation';
import { absenceKind, type AbsenceKind } from '@/lib/absenceKind';

/** Weeks shown in the Fridage overview (about half a year). */
export const WEEKS = 26;

export type Kind = AbsenceKind | 'pending';
export const kindOf = (v: Vacation): Kind => v.status === 'pending' ? 'pending' : absenceKind(v.reason);

/** Which weeks (index from start) a vacation touches. Pure, for the overview rows. */
export const weeksTouched = (v: Vacation, start: Date, weeks = WEEKS): number[] => {
  const out: number[] = [];
  const s = parseISO(v.start_date), e = parseISO(v.end_date);
  for (let i = 0; i < weeks; i++) {
    const ws = addWeeks(start, i), we = addDays(ws, 6);
    if (s <= we && e >= ws) out.push(i);
  }
  return out;
};

