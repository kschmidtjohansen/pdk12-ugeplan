import { differenceInCalendarDays, eachDayOfInterval, isWeekend } from 'date-fns';
import { formatDuration, toMinutes } from './workHours';

/**
 * Kort opsummering af en fraværsperiode til formularen: "5 hverdage (7 dage)" eller
 * "1 dag · 3 t 30 min". Helligdage tælles ikke fra; det står ikke i appen.
 */
export function leaveSummary(
  from: Date | undefined, to: Date | undefined,
  type: 'full_day' | 'partial_day', startTime: string, endTime: string, da = true,
): string | null {
  if (!from) return null;
  const end = to && to >= from ? to : from;
  const days = differenceInCalendarDays(end, from) + 1;
  if (type === 'partial_day') {
    const a = toMinutes(startTime), b = toMinutes(endTime);
    if (a == null || b == null || b <= a) return null;
    const dur = formatDuration(b - a, da);
    return days === 1 ? `${da ? '1 dag' : '1 day'} · ${dur}` : `${days} ${da ? 'dage' : 'days'} · ${dur} ${da ? 'pr. dag' : 'per day'}`;
  }
  const workdays = eachDayOfInterval({ start: from, end }).filter(d => !isWeekend(d)).length;
  const wd = `${workdays} ${da ? (workdays === 1 ? 'hverdag' : 'hverdage') : (workdays === 1 ? 'weekday' : 'weekdays')}`;
  return days === workdays ? wd : `${wd} (${days} ${da ? (days === 1 ? 'dag' : 'dage') : (days === 1 ? 'day' : 'days')})`;
}
