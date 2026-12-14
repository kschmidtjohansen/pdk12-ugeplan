import type { Employee } from '@/types/employee';
import type { Assignment } from '@/types/assignment';
import type { Vacation } from '@/types/vacation';
import { getEmployeeAvailabilityStatus, isTemporaryExpiredOn } from '@/utils/employeeAvailability';
import { getAssignmentEmployeeIds } from '@/utils/assignmentConflicts';
import { parseISO } from 'date-fns';
import { DEFAULT_WORK_HOURS, type WorkHours } from '@/lib/workHours';

export function availablePeopleByRole(employees: Employee[], assignments: Assignment[], vacations: Vacation[], date: string,
  excluded: Set<string>, t: (key: string, params?: Record<string, unknown>) => string, workHours: WorkHours = DEFAULT_WORK_HOURS) {
  // Include the canonical employee relation as well as legacy employee arrays.
  const normalized = assignments.map(a => ({ ...a, employees: [...new Set([...(a.employees ?? []), ...getAssignmentEmployeeIds(a)])] }));
  const people = employees.filter(e => !excluded.has(e.id) && !isTemporaryExpiredOn(e, date) && e.status !== 'on_leave')
    .map(e => ({ ...e, availabilityInfo: getEmployeeAvailabilityStatus(e, parseISO(date), normalized, vacations, t, workHours) }))
    .filter(e => e.availabilityInfo.status === 'available' || e.availabilityInfo.status === 'partiallyBooked');
  const rolesOf = (e: Employee) => e.roles?.length ? e.roles : [e.role];
  return {
    skadeledere: people.filter(e => rolesOf(e).some(r => r === 'skadeleder' || r === 'administrator' || r === 'super_admin')),
    fugtteknikere: people.filter(e => rolesOf(e).includes('fugttekniker')),
    servicemedarbejdere: people.filter(e => rolesOf(e).some(r => r === 'servicemedarbejder' || r === 'vikar')),
  };
}