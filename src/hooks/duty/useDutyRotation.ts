import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { useDepartment } from '@/context/DepartmentContext';
import { useNotifications } from '@/context/NotificationContext';
import { notifyOwnAction } from '@/lib/realtimeUtils';
import { useSharedDutyDepartments } from './useSharedDutyDepartments';
import type { AbsenceRange } from '@/lib/dutyRotation';
import type { DutyType } from '@/types/duty';

const PAGE = 1000;
const CHUNK = 200;

/** Datoer i perioden, der allerede har en vagt af typen. Skadeledervagten er fælles med de afdelinger, vagten deles med. */
const fetchExistingDates = async (dutyType: DutyType, departmentIds: string[], start: string, end: string): Promise<string[]> => {
  const dates = new Set<string>();
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('on_call_duties')
      .select('duty_date')
      .eq('is_demo', false)
      .eq('duty_type', dutyType)
      .in('department_id', departmentIds)
      .gte('duty_date', start)
      .lte('duty_date', end)
      .order('duty_date', { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    (data ?? []).forEach((r) => dates.add(r.duty_date));
    if (!data || data.length < PAGE) break;
  }
  return Array.from(dates);
};

const useRotationScope = (dutyType: DutyType) => {
  const { selectedDepartmentId } = useDepartment();
  const { sharedDepartmentIds } = useSharedDutyDepartments();
  const departmentIds = selectedDepartmentId
    ? (dutyType === 'skadeleder_vagt' ? [selectedDepartmentId, ...sharedDepartmentIds] : [selectedDepartmentId])
    : [];
  return { selectedDepartmentId, departmentIds };
};

interface RotationDataArgs { enabled: boolean; dutyType: DutyType; startDate: string; endDate: string; employeeIds: string[] }

/** Eksisterende vagter og fravær i perioden til forhåndsvisningen af et vagtrul. */
export const useDutyRotationData = ({ enabled, dutyType, startDate, endDate, employeeIds }: RotationDataArgs) => {
  const { departmentIds } = useRotationScope(dutyType);
  const ready = enabled && !!startDate && !!endDate && startDate <= endDate && departmentIds.length > 0;
  const ids = employeeIds.slice().sort();

  const existing = useQuery({
    queryKey: ['duty_rotation_existing', dutyType, departmentIds.slice().sort().join(','), startDate, endDate],
    queryFn: () => fetchExistingDates(dutyType, departmentIds, startDate, endDate),
    enabled: ready,
    staleTime: 0,
  });

  const absences = useQuery({
    queryKey: ['duty_rotation_absences', ids.join(','), startDate, endDate],
    queryFn: async (): Promise<AbsenceRange[]> => {
      const { data, error } = await supabase
        .from('vacations')
        .select('user_id, start_date, end_date, status')
        .eq('is_demo', false)
        .in('user_id', ids)
        .in('status', ['approved', 'pending'])
        .lte('start_date', endDate)
        .gte('end_date', startDate)
        .limit(PAGE);
      if (error) throw new Error(error.message);
      return (data ?? []).map((v) => ({ userId: v.user_id, start: v.start_date, end: v.end_date, pending: v.status === 'pending' }));
    },
    enabled: ready && ids.length > 0,
    staleTime: 0,
  });

  return {
    existingDates: existing.data ?? [],
    absences: absences.data ?? [],
    loading: existing.isLoading || absences.isLoading,
    error: existing.error || absences.error,
  };
};

export interface RotationEntry { date: string; employeeId: string }

/** Opretter rullets vagter samlet. Dage, der i mellemtiden har fået en vagt, springes over, så et ekstra klik ikke giver dubletter. */
export const useCreateDutyRotation = (dutyType: DutyType) => {
  const { user } = useAuth();
  const { selectedSubDepartmentId } = useDepartment();
  const { selectedDepartmentId, departmentIds } = useRotationScope(dutyType);
  const { addNotification } = useNotifications();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);

  const createRotation = async (entries: RotationEntry[], dutyLabel: string): Promise<boolean> => {
    if (!user || !selectedDepartmentId || entries.length === 0 || loading) return false;
    notifyOwnAction();
    setLoading(true);
    let created = 0;
    try {
      const sorted = entries.slice().sort((a, b) => a.date.localeCompare(b.date));
      const taken = new Set(await fetchExistingDates(dutyType, departmentIds, sorted[0].date, sorted[sorted.length - 1].date));
      const rows = sorted.filter((e) => !taken.has(e.date)).map((e) => ({
        duty_type: dutyType,
        employee_id: e.employeeId,
        duty_date: e.date,
        notes: null,
        created_by: user.id,
        department_id: selectedDepartmentId,
        sub_department_id: selectedSubDepartmentId || null,
      }));
      for (let i = 0; i < rows.length; i += CHUNK) {
        const chunk = rows.slice(i, i + CHUNK);
        const { error } = await supabase.from('on_call_duties').insert(chunk);
        if (error) throw error;
        created += chunk.length;
      }

      // Én samlet besked pr. person i stedet for en pr. dag.
      const perEmployee = new Map<string, string[]>();
      rows.forEach((r) => perEmployee.set(r.employee_id, [...(perEmployee.get(r.employee_id) ?? []), r.duty_date]));
      const fmt = (d: string) => d.split('-').reverse().join('.');
      await Promise.all(Array.from(perEmployee, ([employeeId, dates]) =>
        addNotification({
          targetUserId: employeeId,
          type: 'duty',
          title: 'Ny vagtplan',
          message: `Du er sat på ${dutyLabel} ${dates.length} ${dates.length === 1 ? 'dag' : 'dage'} i perioden ${fmt(dates[0])}–${fmt(dates[dates.length - 1])}. Se dine vagter i vagtplanen.`,
          link: '/duty',
        }).catch(() => null),
      ));

      toast.success(rows.length === 0 ? 'Alle dage havde allerede en vagt – intet oprettet' : `${rows.length} vagter oprettet`);
      return true;
    } catch (err) {
      const message = (err as { message?: string })?.message || '';
      const denied = message.includes('row-level security');
      toast.error(
        `${denied ? 'Du har ikke rettighed til at oprette vagter her' : message || 'Vagterne kunne ikke oprettes'}${created ? `. ${created} vagter nåede at blive oprettet – kør rullet igen for resten.` : ''}`,
      );
      return false;
    } finally {
      queryClient.invalidateQueries({ queryKey: ['duties'] });
      queryClient.invalidateQueries({ queryKey: ['duty_roster_members'] });
      queryClient.invalidateQueries({ queryKey: ['duty_rotation_existing'] });
      setLoading(false);
    }
  };

  return { createRotation, loading };
};
