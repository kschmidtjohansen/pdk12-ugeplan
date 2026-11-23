import { expect, it } from 'vitest';
import type { Employee } from '@/types/employee';
import type { Assignment } from '@/types/assignment';
import { availablePeopleByRole } from './plannerDailyResources';
const date = '2026-11-23';
const employee = (id: string, role: Employee['role'] = 'servicemedarbejder', extra: Partial<Employee> = {}): Employee => ({ id, role, name: id, email: '', status: 'active', ...extra });
const task = (id: string, date: string, fromTime = '07:00', toTime = '15:00'): Assignment => ({ id, date, fromTime, toTime, title: 'test', location: 'test', published: true, assignedEmployees: [{ id, name: id, email: '' }] });
const t = (key: string) => key;
it('calculates separate role counts for each day from canonical assignments', () => {
  const employees = [employee('a'), employee('b'), employee('c', 'fugttekniker')];
  const assignments = [task('a', date), task('c', '2026-11-24')];
  const monday = availablePeopleByRole(employees, assignments, [], date, new Set(), t);
  expect(monday.servicemedarbejdere.map(e => e.id)).toEqual(['b']);
  expect(monday.fugtteknikere.map(e => e.id)).toEqual(['c']);
  const tuesday = availablePeopleByRole(employees, assignments, [], '2026-11-24', new Set(), t);
  expect(tuesday.servicemedarbejdere).toHaveLength(2);
  expect(tuesday.fugtteknikere).toHaveLength(0);
});
it('keeps partially booked staff available using existing booking rules', () => {
  expect(availablePeopleByRole([employee('a')], [task('a', date, '07:00', '11:00')], [], date, new Set(), t).servicemedarbejdere).toHaveLength(1);
});
it('excludes approved absence but not pending requests', () => {
  const vacations = [{ id: 'v1', user_id: 'a', status: 'approved' as const, start_date: date, end_date: date }, { id: 'v2', user_id: 'b', status: 'pending' as const, start_date: date, end_date: date }];
  expect(availablePeopleByRole([employee('a'), employee('b')], [], vacations, date, new Set(), t).servicemedarbejdere.map(e => e.id)).toEqual(['b']);
});
it('excludes sick, training, cross-department busy and expired staff', () => {
  expect(availablePeopleByRole([employee('a'), employee('b'), employee('c'), employee('d', 'servicemedarbejder', { is_temporary: true, expires_at: '2026-11-22T12:00:00Z' })], [], [], date, new Set(['a', 'b', 'c']), t).servicemedarbejdere).toHaveLength(0);
});
it('counts multi-role employees in each applicable role', () => {
  const result = availablePeopleByRole([employee('a', 'skadeleder', { roles: ['skadeleder', 'fugttekniker'] })], [], [], date, new Set(), t);
  expect(result.fugtteknikere).toHaveLength(1); expect(result.skadeledere).toHaveLength(1); expect(result.servicemedarbejdere).toHaveLength(0);
});