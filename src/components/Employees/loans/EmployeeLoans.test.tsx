import React from 'react';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EmployeeLoan } from '@/lib/employeeLoans';

const api = vi.hoisted(() => ({
  loans: [] as unknown[],
  create: vi.fn(), respond: vi.fn(), extend: vi.fn(), end: vi.fn(),
  role: 'administrator' as string,
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({ effectiveRole: api.role }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: vi.fn() } }));
vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({
    data: [
      { department_id: 'd06', sub_department_id: null, name: 'Afd. 06' },
      { department_id: 'd12', sub_department_id: null, name: 'Afd. 12' },
    ],
    isSuccess: true,
  }),
}));
vi.mock('@/hooks/useEmployeeLoans', () => {
  const m = (fn: ReturnType<typeof vi.fn>) => ({ mutateAsync: fn, isPending: false });
  return {
    useEmployeeLoans: () => ({
      loans: api.loans, isLoading: false, error: null,
      create: m(api.create), respond: m(api.respond), extend: m(api.extend), end: m(api.end),
    }),
    useLoanManageableUnits: () => ({ data: [{ department_id: 'd12', sub_department_id: null, name: 'Afd. 12' }], isSuccess: true }),
    useLoanableEmployees: (dept: string | null) => ({
      data: dept === 'd06' ? [
        { id: 'a', name: 'Anna', job_title: 'Tekniker', sub_department_id: null, sub_department_name: null },
        { id: 'b', name: 'Bo', job_title: null, sub_department_id: null, sub_department_name: null },
      ] : [],
      isLoading: false, error: null,
    }),
  };
});

import EmployeeLoansSheet from './EmployeeLoansSheet';
import LoanRequestDialog from './LoanRequestDialog';

const loan = (o: Partial<EmployeeLoan>): EmployeeLoan => ({
  id: 'l1', batch_id: 'b', user_id: 'a', employee_name: 'Anna',
  from_department_id: 'd06', from_sub_department_id: null, from_name: 'Afd. 06',
  to_department_id: 'd12', to_sub_department_id: null, to_name: 'Afd. 12',
  direction: 'request', status: 'pending', starts_on: '2026-12-01', ends_on: '2026-12-10', note: null,
  requested_by: 'k', requested_by_name: 'Kasper', decided_by_name: null, created_at: '2026-12-01T08:00:00Z',
  can_respond: false, can_manage: true, ...o,
});

// Radix Select bruger API'er, som jsdom mangler.
beforeAll(() => {
  const proto = Element.prototype as unknown as Record<string, unknown>;
  proto.scrollIntoView ??= () => {};
  proto.hasPointerCapture ??= () => false;
  proto.releasePointerCapture ??= () => {};
});
beforeEach(() => { api.loans = []; api.role = 'administrator'; Object.values(api).forEach(v => typeof v === 'function' && (v as ReturnType<typeof vi.fn>).mockReset()); });
afterEach(cleanup);

describe('EmployeeLoansSheet', () => {
  it('viser anmodninger til godkendelse og godkender', async () => {
    api.loans = [loan({ can_respond: true }), loan({ id: 'l2', employee_name: 'Bo', can_respond: true })];
    api.respond.mockResolvedValue(1);
    render(<EmployeeLoansSheet open onOpenChange={vi.fn()} da />);
    const inbox = screen.getByRole('region', { name: 'Afventer dit svar' });
    expect(within(inbox).getAllByRole('listitem')).toHaveLength(2);
    fireEvent.click(within(inbox).getAllByRole('button', { name: 'Godkend' })[0]);
    await waitFor(() => expect(api.respond).toHaveBeenCalledWith({ loanIds: ['l1'], accept: true }));
  });

  it('godkender alle i én handling', async () => {
    api.loans = [loan({ can_respond: true }), loan({ id: 'l2', can_respond: true })];
    api.respond.mockResolvedValue(2);
    render(<EmployeeLoansSheet open onOpenChange={vi.fn()} da />);
    fireEvent.click(screen.getByRole('button', { name: 'Godkend alle' }));
    await waitFor(() => expect(api.respond).toHaveBeenCalledWith({ loanIds: ['l1', 'l2'], accept: true }));
  });

  it('kan forlænge og afslutte et aktivt lån', async () => {
    api.loans = [loan({ status: 'active' })];
    api.end.mockResolvedValue(undefined);
    render(<EmployeeLoansSheet open onOpenChange={vi.fn()} da />);
    const active = screen.getByRole('region', { name: 'Aktive og planlagte' });
    expect(within(active).getByRole('button', { name: 'Forlæng' })).toBeTruthy();
    fireEvent.click(within(active).getByRole('button', { name: 'Afslut' }));
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Afslut' }));
    await waitFor(() => expect(api.end).toHaveBeenCalledWith('l1'));
  });

  it('viser sendte anmodninger uden godkend-knap', () => {
    api.loans = [loan({ can_respond: false })];
    render(<EmployeeLoansSheet open onOpenChange={vi.fn()} da />);
    const sent = screen.getByRole('region', { name: 'Sendt, afventer svar' });
    expect(within(sent).queryByRole('button', { name: 'Godkend' })).toBeNull();
    expect(within(sent).getByRole('button', { name: 'Annullér' })).toBeTruthy();
  });
});

describe('LoanRequestDialog', () => {
  it('Kasper anmoder om at låne to fra afd. 06 til afd. 12', async () => {
    api.create.mockResolvedValue('batch');
    const close = vi.fn();
    render(<LoanRequestDialog open onOpenChange={close} da defaultUnitKey="d12|" />);
    fireEvent.click(screen.getByRole('combobox', { name: 'Fra afdeling' }));
    fireEvent.click(await screen.findByRole('option', { name: 'Afd. 06' }));
    fireEvent.click(screen.getByRole('checkbox', { name: /Anna/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: /Bo/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Send anmodning' }));
    await waitFor(() => expect(api.create).toHaveBeenCalled());
    const arg = api.create.mock.calls[0][0];
    expect(arg).toMatchObject({ kind: 'request', userIds: ['a', 'b'], from: { departmentId: 'd06', subDepartmentId: null }, to: { departmentId: 'd12', subDepartmentId: null } });
    expect(close).toHaveBeenCalledWith(false);
  });

  it('kræver mindst én medarbejder', () => {
    render(<LoanRequestDialog open onOpenChange={vi.fn()} da defaultUnitKey="d12|" />);
    expect((screen.getByRole('button', { name: 'Send anmodning' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('IT Support opretter lånet direkte', () => {
    api.role = 'super_admin';
    render(<LoanRequestDialog open onOpenChange={vi.fn()} da />);
    expect(screen.getByText(/uden godkendelse/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Opret lån' })).toBeTruthy();
  });
});
