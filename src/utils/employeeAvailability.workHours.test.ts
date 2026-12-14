import { describe, expect, it } from 'vitest';
import { getEmployeeAvailabilityStatus } from './employeeAvailability';
import { availablePeopleByRole } from '@/lib/plannerDailyResources';
import { parseWorkHours } from '@/lib/workHours';
import type { Employee } from '@/types/employee';
import type { Assignment } from '@/types/assignment';

const t = (k: string, p?: Record<string, unknown>) => (k === 'employees.status.fullyBooked' ? 'Fuldt booket' : `${k}${p?.time ? `:${p.time}` : ''}`);
const afd05 = parseWorkHours(JSON.stringify({ 5: { start: '07:00', end: '14:30' }, 1: { start: '07:00', end: '15:00' } }));
const emp: Employee = { id: 'm', name: 'Mads', email: '', role: 'servicemedarbejder', status: 'active' } as Employee;
const task = (date: string, from: string, to: string): Assignment =>
  ({ id: `${date}${from}`, title: 'x', date, fromTime: from, toTime: to, location: '', published: true, employees: ['m'] } as unknown as Assignment);
const MON = new Date('2026-12-14T12:00:00'), FRI = new Date('2026-12-18T12:00:00');

describe('fuldt booket ud fra afdelingens normtid (afd. 05)', () => {
  it('07–15 mandag er fuldt booket', () => {
    expect(getEmployeeAvailabilityStatus(emp, MON, [task('2026-12-14', '07:00', '15:00')], [], t, afd05).status).toBe('fullyBooked');
  });
  it('07–14:30 fredag er fuldt booket', () => {
    expect(getEmployeeAvailabilityStatus(emp, FRI, [task('2026-12-18', '07:00', '14:30')], [], t, afd05).status).toBe('fullyBooked');
  });
  it('08:01–16:00 er fuldt booket (tolerance)', () => {
    expect(getEmployeeAvailabilityStatus(emp, MON, [task('2026-12-14', '08:01', '16:00')], [], t, afd05).status).toBe('fullyBooked');
  });
  it('07–13:30 (1,5 t fri) er næsten fuld og tælles ikke som ledig', () => {
    const a = [task('2026-12-14', '07:00', '13:30')];
    const info = getEmployeeAvailabilityStatus(emp, MON, a, [], t, afd05);
    expect(info).toMatchObject({ status: 'fullyBooked', nearlyFull: true, freeMinutes: 90 });
    expect(availablePeopleByRole([emp], a, [], '2026-12-14', new Set(), t, afd05).servicemedarbejdere).toHaveLength(0);
  });
  it('07–12 (3 t fri) er delvist booket og ledig', () => {
    const a = [task('2026-12-14', '07:00', '12:00')];
    expect(getEmployeeAvailabilityStatus(emp, MON, a, [], t, afd05)).toMatchObject({ status: 'partiallyBooked', freeMinutes: 180 });
    expect(availablePeopleByRole([emp], a, [], '2026-12-14', new Set(), t, afd05).servicemedarbejdere).toHaveLength(1);
  });
  it('07–16 viser overarbejde', () => {
    const info = getEmployeeAvailabilityStatus(emp, MON, [task('2026-12-14', '07:00', '16:00')], [], t, afd05);
    expect(info.overtimeMinutes).toBe(60);
    expect(info.statusText).toContain('overtime');
  });
});
