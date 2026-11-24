import type { EmployeeAvailabilityInfo } from '@/utils/employeeAvailability';

export interface DashboardAbsentEmployee {
  id: string;
  name: string;
  isSick?: boolean;
  onTraining?: boolean;
  training?: { title: string | null };
  vacation?: { reason?: string };
  availabilityStatus?: Pick<EmployeeAvailabilityInfo, 'status'>;
}

export type DashboardAbsenceReason = {
  kind: 'sickness' | 'training' | 'vacation' | 'leave' | 'other';
  detail?: string;
};
export interface DashboardAbsenceRow {
  id: string;
  name: string;
  reason?: DashboardAbsenceReason;
}

/** Presentation-only projection: lower roles receive no reason fields in the list. */
export function dashboardAbsenceRows(employees: readonly DashboardAbsentEmployee[], canSeeReasons: boolean): DashboardAbsenceRow[] {
  return employees.map(employee => {
    const row: DashboardAbsenceRow = { id: employee.id, name: employee.name };
    if (!canSeeReasons) return row;
    if (employee.isSick) row.reason = { kind: 'sickness' };
    else if (employee.onTraining) row.reason = { kind: 'training', detail: employee.training?.title || undefined };
    else if (employee.vacation) row.reason = { kind: 'vacation', detail: employee.vacation.reason || undefined };
    else if (employee.availabilityStatus?.status === 'onLeave') row.reason = { kind: 'leave' };
    else row.reason = { kind: 'other' };
    return row;
  });
}