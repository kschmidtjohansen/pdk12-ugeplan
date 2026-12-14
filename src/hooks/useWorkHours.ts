import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useDepartment } from '@/context/DepartmentContext';
import {
  DEFAULT_WORK_HOURS, WORK_HOURS_SETTING_KEY, parseWorkHours, serializeWorkHours, type WorkHours,
} from '@/lib/workHours';

const key = (departmentId?: string | null) => ['work-hours', departmentId ?? null];

/**
 * Afdelingens normtid pr. ugedag (department_settings 'work_hours').
 * Giver altid en værdi: standard indtil indstillingen er hentet eller sat.
 */
export const useWorkHours = (departmentId?: string | null) => {
  const { selectedDepartmentId } = useDepartment();
  const dept = departmentId === undefined ? selectedDepartmentId : departmentId;
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: key(dept),
    enabled: !!dept,
    staleTime: 15 * 60 * 1000,
    queryFn: async (): Promise<WorkHours> => {
      const { data, error } = await supabase
        .from('department_settings')
        .select('setting_value')
        .eq('department_id', dept!)
        .eq('setting_key', WORK_HOURS_SETTING_KEY)
        .maybeSingle();
      if (error) throw error;
      return parseWorkHours(data?.setting_value);
    },
  });

  const save = useMutation({
    mutationFn: async (wh: WorkHours) => {
      if (!dept) throw new Error('Ingen afdeling valgt');
      const { error } = await supabase.from('department_settings').upsert(
        { department_id: dept, setting_key: WORK_HOURS_SETTING_KEY, setting_value: serializeWorkHours(wh) },
        { onConflict: 'department_id,setting_key' },
      );
      if (error) throw error;
      return wh;
    },
    onSuccess: wh => qc.setQueryData(key(dept), wh),
  });

  return {
    workHours: query.data ?? DEFAULT_WORK_HOURS,
    isLoading: query.isLoading,
    save: save.mutateAsync,
    isSaving: save.isPending,
  };
};
