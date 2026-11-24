import { describe, expect, it } from 'vitest';
import { derivePermissions } from '@/context/auth/permissions';
import { dashboardAbsenceRows, type DashboardAbsentEmployee } from './dashboardAbsence';

const employees: DashboardAbsentEmployee[] = [
  { id: 's', name: 'Testperson syg', isSick: true },
  { id: 'v', name: 'Testperson fri', vacation: { reason: 'Privat årsag' } },
  { id: 't', name: 'Testperson kursus', onTraining: true, training: { title: 'Kursus A' } },
];

describe('dashboard absence reason rule', () => {
  it.each(['administrator', 'super_admin'] as const)('%s sees the reasons for absent people', role => {
    const rows = dashboardAbsenceRows(employees, derivePermissions(role, role, false).isAdmin);
    expect(rows.map(row => row.reason)).toEqual([
      { kind: 'sickness' }, { kind: 'vacation', detail: 'Privat årsag' }, { kind: 'training', detail: 'Kursus A' },
    ]);
  });
  it.each(['skadeleder', 'fugttekniker', 'servicemedarbejder', 'vikar'] as const)('%s only receives absent names, without reasons', role => {
    const rows = dashboardAbsenceRows(employees, derivePermissions(role, role, false).isAdmin);
    expect(rows).toEqual(employees.map(({ id, name }) => ({ id, name })));
    expect(rows.every(row => !('reason' in row))).toBe(true);
  });
  it('vacation approval/read grants do not expose dashboard absence reasons for a skadeleder', () => {
    const permissions = derivePermissions('skadeleder', 'skadeleder', false, new Set(['approve_vacations', 'view_all_vacations']));
    expect(dashboardAbsenceRows(employees, permissions.isAdmin)).toEqual(employees.map(({ id, name }) => ({ id, name })));
  });
  it('keeps every absent person in the supplied date-scoped list without adding other people', () => {
    expect(dashboardAbsenceRows(employees.slice(1), false).map(row => row.id)).toEqual(['v', 't']);
  });
});