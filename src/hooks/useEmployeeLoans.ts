import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth, usePermissions } from '@/context/AuthContext';
import { rpcWithRefresh } from '@/integrations/supabase/safeRpc';
import {
  isLoanFeatureMissing, type EmployeeLoan, type LoanableEmployee, type LoanUnit,
} from '@/lib/employeeLoans';

const KEY = 'employee_loans';

/** Fejl der kan vises direkte: RPC'erne skriver danske beskeder. */
class LoanError extends Error {}
const call = async <T,>(fn: string, args?: Record<string, unknown>): Promise<T> => {
  const { data, error } = await rpcWithRefresh<T>(fn, args);
  if (error) throw new LoanError(error.message);
  return data as T;
};

/**
 * Medarbejderlån for den indloggede admin. Hvis databasen endnu ikke har
 * funktionerne (staged 008 ikke kørt), er `available` false og intet vises.
 */
export const useEmployeeLoans = () => {
  const { isAdmin } = usePermissions();
  const { user, isDemoMode } = useAuth();
  const qc = useQueryClient();
  const enabled = !!user && isAdmin && !isDemoMode;

  const query = useQuery({
    queryKey: [KEY, user?.id],
    enabled,
    staleTime: 60_000,
    retry: false,
    queryFn: async (): Promise<{ available: boolean; loans: EmployeeLoan[] }> => {
      const { data, error } = await rpcWithRefresh<EmployeeLoan[]>('list_employee_loans', { p_include_closed: false });
      if (isLoanFeatureMissing(error)) return { available: false, loans: [] };
      if (error) throw new Error(error.message);
      return { available: true, loans: data ?? [] };
    },
  });

  const refresh = () => qc.invalidateQueries({ queryKey: [KEY] });
  const opts = { onSuccess: refresh };

  const create = useMutation({
    ...opts,
    mutationFn: (v: {
      kind: 'request' | 'offer';
      userIds: string[];
      from: { departmentId: string; subDepartmentId: string | null };
      to: { departmentId: string; subDepartmentId: string | null };
      startsOn: string;
      endsOn: string;
      note?: string;
    }) => call<string>('create_employee_loans', {
      p_kind: v.kind,
      p_user_ids: v.userIds,
      p_from_department_id: v.from.departmentId,
      p_from_sub_department_id: v.from.subDepartmentId,
      p_to_department_id: v.to.departmentId,
      p_to_sub_department_id: v.to.subDepartmentId,
      p_starts_on: v.startsOn,
      p_ends_on: v.endsOn,
      p_note: v.note ?? null,
    }),
  });
  const respond = useMutation({
    ...opts,
    mutationFn: (v: { loanIds: string[]; accept: boolean }) =>
      call<number>('respond_employee_loans', { p_loan_ids: v.loanIds, p_accept: v.accept }),
  });
  const extend = useMutation({
    ...opts,
    mutationFn: (v: { loanId: string; endsOn: string }) =>
      call<void>('extend_employee_loan', { p_loan_id: v.loanId, p_ends_on: v.endsOn }),
  });
  const end = useMutation({
    ...opts,
    mutationFn: (loanId: string) => call<void>('end_employee_loan', { p_loan_id: loanId }),
  });

  return {
    enabled,
    available: enabled && query.data?.available === true,
    loans: query.data?.loans ?? [],
    isLoading: query.isLoading,
    error: query.error as Error | null,
    refresh,
    create, respond, extend, end,
  };
};

export const useLoanManageableUnits = (enabled: boolean) =>
  useQuery({
    queryKey: [KEY, 'units'],
    enabled,
    staleTime: 5 * 60_000,
    queryFn: () => call<LoanUnit[]>('list_loan_manageable_units'),
  });

export const useLoanableEmployees = (departmentId: string | null, subDepartmentId: string | null) =>
  useQuery({
    queryKey: [KEY, 'loanable', departmentId, subDepartmentId],
    enabled: !!departmentId,
    staleTime: 60_000,
    queryFn: () => call<LoanableEmployee[]>('list_loanable_employees', {
      p_department_id: departmentId,
      p_sub_department_id: subDepartmentId,
    }),
  });
