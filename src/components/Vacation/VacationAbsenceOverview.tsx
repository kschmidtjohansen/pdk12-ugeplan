import React, { useMemo } from 'react';
import { addWeeks, format, startOfISOWeek, startOfMonth } from 'date-fns';
import type { Vacation } from '@/types/vacation';
import { useEmployees } from '@/hooks/useEmployees';
import { useActiveTrainingsForRange } from '@/hooks/useActiveTrainings';
import { useSickToday } from '@/hooks/useSickDays';
import VacationTimeline from './VacationTimeline';

/** Courses and today's sick flags use their existing authorized readers; never invent historical sick periods. */
export default function VacationAbsenceOverview({ vacations, da }: { vacations: Vacation[]; da: boolean }) {
  const today = useMemo(() => new Date(), []);
  const start = startOfISOWeek(startOfMonth(today));
  const { regularEmployees } = useEmployees();
  const { trainingRangesByUser } = useActiveTrainingsForRange(format(start, 'yyyy-MM-dd'), format(addWeeks(start, 26), 'yyyy-MM-dd'));
  const { sickIds, canSeeSickReason } = useSickToday();
  const all = useMemo(() => {
    const rows: Vacation[] = [...vacations];
    for (const employee of regularEmployees) {
      const user = { id: employee.id, name: employee.name, email: '' };
      for (const [index, range] of (trainingRangesByUser.get(employee.id) ?? []).entries()) rows.push({
        id: `training:${employee.id}:${index}`, user_id: employee.id, user, ...range, status: 'approved', reason: 'Kursus',
      });
      if (sickIds.has(employee.id)) rows.push({
        id: `absence:${employee.id}`, user_id: employee.id, user, start_date: format(today, 'yyyy-MM-dd'),
        end_date: format(today, 'yyyy-MM-dd'), status: 'approved', reason: canSeeSickReason ? 'Sygdom' : (da ? 'Fraværende' : 'Absent'),
      });
    }
    return rows;
  }, [vacations, regularEmployees, trainingRangesByUser, sickIds, canSeeSickReason, today, da]);
  return <VacationTimeline vacations={all} da={da} today={today} />;
}