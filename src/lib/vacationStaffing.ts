import type { Vacation } from '@/types/vacation';

/** Headcounts, not hours: pending requests are a separate scenario, never confirmed absence. */
export function vacationStaffing(
  employeeIds: string[], vacations: Pick<Vacation, 'user_id' | 'start_date' | 'end_date' | 'status'>[],
  date: string, otherAbsent: Set<string> = new Set(),
) {
  const scope = new Set(employeeIds);
  const confirmed = new Set([...otherAbsent].filter(id => scope.has(id)));
  const pending = new Set<string>();
  for (const v of vacations) {
    if (!scope.has(v.user_id) || v.start_date > date || v.end_date < date) continue;
    if (v.status === 'approved') confirmed.add(v.user_id);
    if (v.status === 'pending') pending.add(v.user_id);
  }
  const extraPending = [...pending].filter(id => !confirmed.has(id)).length;
  return { confirmed: confirmed.size, pending: pending.size, available: scope.size - confirmed.size,
    ifApproved: scope.size - confirmed.size - extraPending };
}