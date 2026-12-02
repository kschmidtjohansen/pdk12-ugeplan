import { describe, expect, it } from 'vitest';
import {
  annotateLoans, isLoanFeatureMissing, loanBuckets, loanDaysLeft, loanStatusLabel, unitKey, parseUnitKey,
  type EmployeeLoan,
} from './employeeLoans';

const D12 = 'd12', D06 = 'd06', D02 = 'd02', BRAND = 'brand', VS = 'vs';
const loan = (o: Partial<EmployeeLoan> = {}): EmployeeLoan => ({
  id: 'l1', batch_id: 'b1', user_id: 'a', employee_name: 'Anna',
  from_department_id: D06, from_sub_department_id: null, from_name: 'Afd. 06',
  to_department_id: D12, to_sub_department_id: null, to_name: 'Afd. 12',
  direction: 'request', status: 'active', starts_on: '2026-12-01', ends_on: '2026-12-10', note: null,
  requested_by: 'k', requested_by_name: 'Kasper', decided_by_name: 'Ole', created_at: '2026-12-01T08:00:00Z',
  can_respond: false, can_manage: true, ...o,
});

describe('annotateLoans', () => {
  const emps = [{ id: 'a', name: 'Anna' }, { id: 'b', name: 'Bo' }];

  it('markerer en lånt medarbejder i den lånende afdeling', () => {
    const out = annotateLoans(emps, [loan()], D12, null);
    expect(out[0].loan).toEqual({ kind: 'in', unitName: 'Afd. 06', endsOn: '2026-12-10', loanId: 'l1' });
    expect(out[1].loan).toBeUndefined();
  });

  it('markerer en udlånt medarbejder i egen afdeling', () => {
    expect(annotateLoans(emps, [loan()], D06, null)[0].loan?.kind).toBe('out');
  });

  it('ignorerer lån der ikke er aktive', () => {
    expect(annotateLoans(emps, [loan({ status: 'pending' }), loan({ status: 'approved' })], D12, null)[0].loan).toBeUndefined();
  });

  it('skelner underafdelinger i samme afdeling', () => {
    const l = loan({ from_department_id: D02, from_sub_department_id: BRAND, from_name: 'Afd. 02 · Brand', to_department_id: D02, to_sub_department_id: VS, to_name: 'Afd. 02 · Vand og Skimmel' });
    expect(annotateLoans(emps, [l], D02, VS)[0].loan?.kind).toBe('in');
    expect(annotateLoans(emps, [l], D02, BRAND)[0].loan?.kind).toBe('out');
    // Hele afdelingen valgt: medarbejderen er både "ind" og "ud" — vis ind (lånt til en underafdeling)
    expect(annotateLoans(emps, [l], D02, null)[0].loan?.kind).toBe('in');
  });

  it('returnerer samme array når der ingen lån er', () => {
    expect(annotateLoans(emps, [], D12, null)).toBe(emps);
  });
});

describe('loanBuckets', () => {
  it('sorterer i afventer dig, sendt og aktive/planlagte', () => {
    const b = loanBuckets([
      loan({ id: '1', status: 'pending', can_respond: true }),
      loan({ id: '2', status: 'pending', can_respond: false }),
      loan({ id: '3', status: 'approved' }),
      loan({ id: '4', status: 'active' }),
      loan({ id: '5', status: 'ended' }),
    ]);
    expect(b.toRespond.map(l => l.id)).toEqual(['1']);
    expect(b.sent.map(l => l.id)).toEqual(['2']);
    expect(b.current.map(l => l.id)).toEqual(['3', '4']);
    expect(b.closed.map(l => l.id)).toEqual(['5']);
  });
});

describe('hjælpere', () => {
  it('beregner dage tilbage inklusive slutdagen', () => {
    expect(loanDaysLeft('2026-12-10', new Date('2026-12-10T15:00:00'))).toBe(0);
    expect(loanDaysLeft('2026-12-10', new Date('2026-12-08T09:00:00'))).toBe(2);
    expect(loanDaysLeft('2026-12-01', new Date('2026-12-08T09:00:00'))).toBe(-7);
  });

  it('genkender manglende database-funktion', () => {
    expect(isLoanFeatureMissing({ code: 'PGRST202', message: 'Could not find the function' })).toBe(true);
    expect(isLoanFeatureMissing({ code: '42883', message: 'function does not exist' })).toBe(true);
    expect(isLoanFeatureMissing({ code: '42501', message: 'Kun administratorer' })).toBe(false);
    expect(isLoanFeatureMissing(null)).toBe(false);
  });

  it('koder og afkoder enheder', () => {
    expect(parseUnitKey(unitKey(D02, VS))).toEqual({ departmentId: D02, subDepartmentId: VS });
    expect(parseUnitKey(unitKey(D12, null))).toEqual({ departmentId: D12, subDepartmentId: null });
  });

  it('giver danske statustekster', () => {
    expect(loanStatusLabel(loan({ status: 'pending', direction: 'offer' }), true)).toBe('Tilbud afventer');
    expect(loanStatusLabel(loan({ status: 'approved' }), true)).toBe('Planlagt');
    expect(loanStatusLabel(loan({ status: 'active' }), false)).toBe('Active');
  });
});
