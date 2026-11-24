import { describe, expect, it } from 'vitest';
import type { Duty } from '@/types/duty';
import { resolveDutyContact } from './dutyContact';

const duty: Duty = { id: 'd', duty_type: 'kørevagt', duty_date: '2026-11-24', employee_id: 'a', notes: null, created_by: '', created_at: '', updated_at: '' };
describe('consistent duty contacts', () => {
  it('uses the shared duty employee number before a stale joined number', () => {
    const d = { ...duty, employee: { id: 'a', name: 'A', email: '', avatar_url: null, phone: '11111111' } };
    expect(resolveDutyContact(d, [{ id: 'a', name: 'A', phone: '22222222' }]).phone).toBe('22222222');
  });
  it('retains joined numbers when the employee list has not loaded', () => {
    const d = { ...duty, employee: { id: 'a', name: 'A', email: '', avatar_url: null, phone: '11111111' } };
    expect(resolveDutyContact(d, []).phone).toBe('11111111');
  });
  it('uses the existing authorized contact RPC as a fallback', () => {
    expect(resolveDutyContact(duty, [], [{ id: 'a', name: 'A', phone: '33333333' }]).phone).toBe('33333333');
  });
  it('resolves external duty names from employees even when the RPC returns nothing', () => {
    expect(resolveDutyContact({ ...duty, employee_id: '', notes: 'EKSTERN: Test Person [TP]' }, [{ id: 'a', name: 'Test Person', phone: '22222222' }]).phone).toBe('22222222');
  });
  it('never guesses a phone for an ambiguous external name', () => {
    expect(resolveDutyContact({ ...duty, employee_id: '', notes: 'EKSTERN: Test Person' }, [
      { id: 'a', name: 'Test Person', phone: '11111111' }, { id: 'b', name: 'Test Person', phone: '22222222' },
    ]).phone).toBeUndefined();
  });
  it('does not match a different employee by name when an ID exists', () => {
    expect(resolveDutyContact({ ...duty, notes: 'EKSTERN: Test Person' }, [{ id: 'b', name: 'Test Person', phone: '22222222' }]).phone).toBeUndefined();
  });
});