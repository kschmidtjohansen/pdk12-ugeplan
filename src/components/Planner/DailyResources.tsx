import { useWorkHours } from '@/hooks/useWorkHours';
import React, { useMemo } from 'react';
import { usePlannerResources, type PlannerResourcesData } from '@/context/PlannerResourcesContext';
import { useActiveTrainingsForDate } from '@/hooks/useActiveTrainings';
import { useSickForDateValue } from '@/hooks/useSickDays';
import { useTranslation } from '@/context/TranslationContext';
import { usePermissions } from '@/context/AuthContext';
import { availablePeopleByRole } from '@/lib/plannerDailyResources';
import UnassignedResourcesSection from './UnassignedResourcesSection';

function Labels({ date, data }: { date: string; data: PlannerResourcesData }) {
  const { trainingIds, isLoading: trainingLoading } = useActiveTrainingsForDate(date);
  const { sickIds, isLoading: sickLoading } = useSickForDateValue(date);
  const { t, currentLanguage } = useTranslation();
  const { workHours } = useWorkHours();
  const roles = useMemo(() => availablePeopleByRole(data.employees, data.assignments, data.vacations, date,
    new Set([...trainingIds, ...sickIds, ...(data.crossBusyByDate[date]?.employees ?? [])]), t, workHours), [data, date, trainingIds, sickIds, t, workHours]);
  const da = currentLanguage === 'da';
  const serviceCount = roles.servicemedarbejdere.length;
  const technicianCount = roles.fugtteknikere.length;
  return <>
    <span className="rounded-full bg-success-soft px-2 py-0.5 text-xs text-success-soft-foreground tabular-nums">
      {trainingLoading || sickLoading ? '…' : serviceCount}{'\u00a0'}{da ? (serviceCount === 1 ? 'Service' : 'Service') : 'service staff available'}{'\u00a0'}{da ? 'ledige' : ''}
    </span>
    <span className="rounded-full bg-info-soft px-2 py-0.5 text-xs text-info-soft-foreground tabular-nums">
      {trainingLoading || sickLoading ? '…' : technicianCount}{'\u00a0'}{da ? 'Teknikere' : 'moisture technicians available'}{'\u00a0'}{da ? 'ledige' : ''}
    </span>
  </>;
}
export function DailyResourceLabels({ date }: { date: string }) {
  const data = usePlannerResources();
  const { canEdit, canPublishTasks } = usePermissions();
  return data && (canEdit || canPublishTasks) ? <Labels date={date} data={data} /> : null;
}
export function DailyResourcesPanel({ date }: { date: string }) {
  const data = usePlannerResources();
  const { canEdit, canPublishTasks } = usePermissions();
  return data && (canEdit || canPublishTasks) ? <UnassignedResourcesSection {...data} fixedDate={date} embedded /> : null;
}