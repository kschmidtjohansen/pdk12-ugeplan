import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useDepartment } from '@/context/DepartmentContext';
import type { DutyContact } from '@/utils/dutyContact';

/** Reuse the existing department-authorized contact RPC across duty overviews. */
export const useDutyContacts = () => {
  const { selectedDepartmentId } = useDepartment();
  const { data = [] } = useQuery({
    queryKey: ['duty-contacts', selectedDepartmentId],
    enabled: !!selectedDepartmentId,
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<DutyContact[]> => {
      if (!selectedDepartmentId) return [];
      const { data, error } = await supabase.rpc('get_duty_contacts', { _department_id: selectedDepartmentId });
      return error ? [] : data || [];
    },
  });
  return { contacts: data };
};