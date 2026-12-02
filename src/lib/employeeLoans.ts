/**
 * Medarbejderlån: rene hjælpere uden data-adgang.
 * Data kommer fra RPC'erne i supabase/staged/sql/008_employee_loans.sql.
 */

export type LoanDirection = 'request' | 'offer' | 'direct';
export type LoanStatus = 'pending' | 'approved' | 'active' | 'declined' | 'cancelled' | 'ended';

export interface EmployeeLoan {
  id: string;
  batch_id: string;
  user_id: string;
  employee_name: string;
  from_department_id: string;
  from_sub_department_id: string | null;
  from_name: string;
  to_department_id: string;
  to_sub_department_id: string | null;
  to_name: string;
  direction: LoanDirection;
  status: LoanStatus;
  starts_on: string;
  ends_on: string;
  note: string | null;
  requested_by: string;
  requested_by_name: string | null;
  decided_by_name: string | null;
  created_at: string;
  can_respond: boolean;
  can_manage: boolean;
}

export interface LoanUnit {
  department_id: string;
  sub_department_id: string | null;
  name: string;
}

export interface LoanableEmployee {
  id: string;
  name: string;
  job_title: string | null;
  sub_department_id: string | null;
  sub_department_name: string | null;
}

/** Lånemærke på en medarbejder set fra den valgte afdeling. */
export interface EmployeeLoanMark {
  kind: 'in' | 'out';
  /** Den anden part: hvor medarbejderen er lånt fra (in) eller til (out). */
  unitName: string;
  endsOn: string;
  loanId: string;
}

const inUnit = (dept: string, sub: string | null, selDept: string | null, selSub: string | null) =>
  dept === selDept && (!selSub || sub === selSub);

/**
 * Tilføj `loan` på medarbejdere med et aktivt lån, der berører den valgte
 * (under)afdeling. Ind vinder over ud, så en medarbejder lånt mellem to
 * underafdelinger vises som lånt, når hele afdelingen er valgt.
 */
export function annotateLoans<T extends { id: string }>(
  employees: T[],
  loans: EmployeeLoan[],
  selectedDepartmentId: string | null,
  selectedSubDepartmentId: string | null,
): Array<T & { loan?: EmployeeLoanMark }> {
  const active = loans.filter(l => l.status === 'active');
  if (!active.length || !selectedDepartmentId) return employees;
  const marks = new Map<string, EmployeeLoanMark>();
  for (const l of active) {
    if (inUnit(l.to_department_id, l.to_sub_department_id, selectedDepartmentId, selectedSubDepartmentId)) {
      marks.set(l.user_id, { kind: 'in', unitName: l.from_name, endsOn: l.ends_on, loanId: l.id });
    } else if (!marks.has(l.user_id) && inUnit(l.from_department_id, l.from_sub_department_id, selectedDepartmentId, selectedSubDepartmentId)) {
      marks.set(l.user_id, { kind: 'out', unitName: l.to_name, endsOn: l.ends_on, loanId: l.id });
    }
  }
  if (!marks.size) return employees;
  return employees.map(e => (marks.has(e.id) ? { ...e, loan: marks.get(e.id) } : e));
}

export function loanBuckets(loans: EmployeeLoan[]) {
  return {
    toRespond: loans.filter(l => l.status === 'pending' && l.can_respond),
    sent: loans.filter(l => l.status === 'pending' && !l.can_respond),
    current: loans.filter(l => l.status === 'approved' || l.status === 'active'),
    closed: loans.filter(l => l.status === 'declined' || l.status === 'cancelled' || l.status === 'ended'),
  };
}

/** Hele dage til og med slutdatoen (0 = sidste dag i dag, negativ = udløbet). */
export function loanDaysLeft(endsOn: string, now: Date = new Date()): number {
  const [y, m, d] = endsOn.split('-').map(Number);
  const end = new Date(y, m - 1, d);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((end.getTime() - today.getTime()) / 86_400_000);
}

/** Sand når databasen endnu ikke har lånefunktionerne (staged 008 ikke kørt). */
export function isLoanFeatureMissing(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  if (error.code === 'PGRST202' || error.code === '42883' || error.code === '42P01') return true;
  return /could not find the function|does not exist/i.test(error.message ?? '');
}

export const unitKey = (departmentId: string, subDepartmentId: string | null) =>
  `${departmentId}|${subDepartmentId ?? ''}`;

export const parseUnitKey = (key: string) => {
  const [departmentId, sub] = key.split('|');
  return { departmentId, subDepartmentId: sub || null };
};

export function loanStatusLabel(l: Pick<EmployeeLoan, 'status' | 'direction'>, da: boolean): string {
  switch (l.status) {
    case 'pending':
      return l.direction === 'offer' ? (da ? 'Tilbud afventer' : 'Offer pending') : (da ? 'Anmodning afventer' : 'Request pending');
    case 'approved': return da ? 'Planlagt' : 'Scheduled';
    case 'active': return da ? 'Aktiv' : 'Active';
    case 'declined': return da ? 'Afvist' : 'Declined';
    case 'cancelled': return da ? 'Annulleret' : 'Cancelled';
    case 'ended': return da ? 'Afsluttet' : 'Ended';
  }
}
