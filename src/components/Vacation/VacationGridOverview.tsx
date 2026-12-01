import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { CalendarDays, CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import {
  format,
  parseISO,
  eachDayOfInterval,
  getISOWeek,
  isWeekend,
  isSameDay,
  addDays,
  startOfMonth,
  endOfMonth,
  addMonths,
  differenceInCalendarDays,
  startOfISOWeek,
} from 'date-fns';
import { useDateLocale } from '@/hooks/useDateLocale';
import { supabase } from '@/integrations/supabase/client';
import { useDepartment } from '@/context/DepartmentContext';
import { useAuth } from '@/context/AuthContext';
import { useEmployees } from '@/hooks/useEmployees';
import { useTranslation } from '@/context/TranslationContext';
import { cn } from '@/lib/utils';
import type { Employee } from '@/types/employee';
import { ABSENCE_COLORS, absenceKind } from '@/lib/absenceKind';
import { vacationStaffing } from '@/lib/vacationStaffing';

const MAX_DAYS = 92;

interface VacationRow {
  id: string;
  user_id: string;
  start_date: string;
  end_date: string;
  status: 'pending' | 'approved';
  reason: string | null;
}
interface TrainingRow {
  id: string;
  user_id: string;
  start_date: string;
  end_date: string;
  title: string | null;
}
interface DutyRow {
  id: string;
  employee_id: string | null;
  duty_date: string;
  duty_type: 'skadeleder_vagt' | 'kørevagt';
  notes?: string | null;
}

type CellKind = 'vacation' | 'pending' | 'training' | 'leave' | 'skadeleder_vagt' | 'kørevagt';

type Group = { key: 'skadeleder' | 'fugttekniker' | 'servicemedarbejder'; label: string; tone: string; rowTone: string; border: string };

const GROUPS: Group[] = [
  { key: 'skadeleder',         label: 'ui.roleSkadeleder',         tone: 'bg-primary/10 text-primary', rowTone: 'bg-primary/10', border: 'border-l-purple-500' },
  { key: 'fugttekniker',       label: 'ui.roleFugttekniker',       tone: 'bg-info-soft text-info-soft-foreground',     rowTone: 'bg-info-soft/30',   border: 'border-l-blue-500' },
  { key: 'servicemedarbejder', label: 'ui.roleServicemedarbejder', tone: 'bg-success-soft text-success-soft-foreground',   rowTone: 'bg-success-soft/30',  border: 'border-l-green-500' },
];

const groupForRole = (role?: string): Group['key'] => {
  switch (role) {
    case 'skadeleder':
    case 'administrator':
    case 'super_admin':
      return 'skadeleder';
    case 'fugttekniker':
      return 'fugttekniker';
    case 'servicemedarbejder':
    case 'vikar':
    default:
      return 'servicemedarbejder';
  }
};

const cellColor: Record<CellKind, string> = {
  vacation: 'bg-success',
  pending: 'facet-hatch-pending',
  training: 'bg-absence-training',
  leave: 'bg-destructive',                 // rød
  skadeleder_vagt: 'bg-duty-leader',    // indigo — adskilt fra feriefridagsblå
  'kørevagt': 'bg-duty-driving',        // rav/gul — adskilt fra feriegrøn
};

const cellLabel: Record<CellKind, string> = {
  vacation: 'ui.kindVacation',
  pending: 'vacation.pending',
  training: 'ui.kindTraining',
  leave: 'ui.kindLeave',
  skadeleder_vagt: 'ui.kindDutyLeaderShort',
  'kørevagt': 'ui.kindDrivingDuty',
};

const VacationGridOverview: React.FC = () => {
  const { selectedDepartmentId } = useDepartment();
  const { isDemoMode } = useAuth();
  const { regularEmployees, loading: employeesLoading } = useEmployees();
  const { t } = useTranslation();
  const dateLocale = useDateLocale();

  const today = useMemo(() => new Date(), []);
  const [fromDate, setFromDate] = useState<Date>(today);
  const [toDate, setToDate] = useState<Date>(addDays(today, 30));
  const [weekAnchor, setWeekAnchor] = useState<Date>(startOfISOWeek(today));
  const [activeKinds, setActiveKinds] = useState<Record<CellKind, boolean>>({
    vacation: true,
    pending: true,
    training: true,
    leave: true,
    skadeleder_vagt: true,
    'kørevagt': true,
  });
  const toggleKind = (k: CellKind) =>
    setActiveKinds((prev) => ({ ...prev, [k]: !prev[k] }));


  const totalDays = differenceInCalendarDays(toDate, fromDate) + 1;
  const tooManyDays = totalDays > MAX_DAYS;

  const days = useMemo(() => {
    if (tooManyDays || totalDays <= 0) return [] as Date[];
    return eachDayOfInterval({ start: fromDate, end: toDate });
  }, [fromDate, toDate, tooManyDays, totalDays]);

  const rangeStart = format(fromDate, 'yyyy-MM-dd');
  const rangeEnd = format(toDate, 'yyyy-MM-dd');

  const queryEnabled = !!selectedDepartmentId && !tooManyDays && totalDays > 0;

  const { data: vacations = [] } = useQuery({
    queryKey: ['vacation-grid', selectedDepartmentId, rangeStart, rangeEnd, isDemoMode],
    enabled: queryEnabled,
    queryFn: async (): Promise<VacationRow[]> => {
      let q = supabase
        .from('vacations')
        .select('id, user_id, start_date, end_date, department_id, status, reason')
        .in('status', ['approved', 'pending'])
        .eq('is_demo', isDemoMode)
        .lte('start_date', rangeEnd)
        .gte('end_date', rangeStart);
      if (selectedDepartmentId) q = q.eq('department_id', selectedDepartmentId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as VacationRow[];
    },
  });

  const { data: trainings = [] } = useQuery({
    queryKey: ['training-grid', selectedDepartmentId, rangeStart, rangeEnd, isDemoMode],
    enabled: queryEnabled,
    queryFn: async (): Promise<TrainingRow[]> => {
      let q = supabase
        .from('trainings')
        .select('id, user_id, start_date, end_date, title, department_id')
        .eq('is_demo', isDemoMode)
        .lte('start_date', rangeEnd)
        .gte('end_date', rangeStart);
      if (selectedDepartmentId) q = q.eq('department_id', selectedDepartmentId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as TrainingRow[];
    },
  });

  const { data: duties = [] } = useQuery({
    queryKey: ['duty-grid', selectedDepartmentId, rangeStart, rangeEnd, isDemoMode],
    enabled: queryEnabled,
    queryFn: async (): Promise<DutyRow[]> => {
      let q = supabase
        .from('on_call_duties')
        .select('id, employee_id, duty_date, duty_type, department_id')
        .eq('is_demo', isDemoMode)
        .gte('duty_date', rangeStart)
        .lte('duty_date', rangeEnd);
      if (selectedDepartmentId) q = q.eq('department_id', selectedDepartmentId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as DutyRow[];
    },
  });

  // ===== Ugentlig oversigt (uafhængig af fra/til-range) =====
  const weekStart = weekAnchor;
  const weekEnd = addDays(weekAnchor, 6);
  const weekStartIso = format(weekStart, 'yyyy-MM-dd');
  const weekEndIso = format(weekEnd, 'yyyy-MM-dd');
  const weekQueryEnabled = !!selectedDepartmentId;

  const { data: weekVacations = [] } = useQuery({
    queryKey: ['vacation-week', selectedDepartmentId, weekStartIso, weekEndIso, isDemoMode],
    enabled: weekQueryEnabled,
    queryFn: async (): Promise<VacationRow[]> => {
      let q = supabase
        .from('vacations')
        .select('id, user_id, start_date, end_date, department_id, status, reason')
        .in('status', ['approved', 'pending'])
        .eq('is_demo', isDemoMode)
        .lte('start_date', weekEndIso)
        .gte('end_date', weekStartIso);
      if (selectedDepartmentId) q = q.eq('department_id', selectedDepartmentId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as VacationRow[];
    },
  });

  const { data: weekTrainings = [] } = useQuery({
    queryKey: ['training-week', selectedDepartmentId, weekStartIso, weekEndIso, isDemoMode],
    enabled: weekQueryEnabled,
    queryFn: async (): Promise<TrainingRow[]> => {
      let q = supabase
        .from('trainings')
        .select('id, user_id, start_date, end_date, title, department_id')
        .eq('is_demo', isDemoMode)
        .lte('start_date', weekEndIso)
        .gte('end_date', weekStartIso);
      if (selectedDepartmentId) q = q.eq('department_id', selectedDepartmentId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as TrainingRow[];
    },
  });

  const { data: weekDuties = [] } = useQuery({
    queryKey: ['duty-week', selectedDepartmentId, weekStartIso, weekEndIso, isDemoMode],
    enabled: weekQueryEnabled,
    queryFn: async (): Promise<DutyRow[]> => {
      let q = supabase
        .from('on_call_duties')
        .select('id, employee_id, duty_date, duty_type, department_id, notes')
        .eq('is_demo', isDemoMode)
        .gte('duty_date', weekStartIso)
        .lte('duty_date', weekEndIso);
      if (selectedDepartmentId) q = q.eq('department_id', selectedDepartmentId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as DutyRow[];
    },
  });


  // Maps user_id -> Map<dayKey, CellKind[]>
  const cellsByUser = useMemo(() => {
    const map = new Map<string, Map<string, Set<CellKind>>>();
    const ensure = (uid: string, key: string) => {
      let inner = map.get(uid);
      if (!inner) { inner = new Map(); map.set(uid, inner); }
      let set = inner.get(key);
      if (!set) { set = new Set(); inner.set(key, set); }
      return set;
    };
    const addRange = (uid: string, sIso: string, eIso: string, kind: CellKind) => {
      const s = parseISO(sIso);
      const e = parseISO(eIso);
      const start = s < fromDate ? fromDate : s;
      const end = e > toDate ? toDate : e;
      if (end < start) return;
      for (const d of eachDayOfInterval({ start, end })) {
        ensure(uid, format(d, 'yyyy-MM-dd')).add(kind);
      }
    };
    for (const v of vacations) addRange(v.user_id, v.start_date, v.end_date, v.status === 'pending' ? 'pending' : 'vacation');
    for (const t of trainings) addRange(t.user_id, t.start_date, t.end_date, 'training');
    for (const d of duties) {
      if (!d.employee_id) continue;
      ensure(d.employee_id, d.duty_date).add(d.duty_type);
    }
    return map;
  }, [vacations, trainings, duties, fromDate, toDate]);

  const onLeaveSet = useMemo(() => {
    const set = new Set<string>();
    for (const e of regularEmployees) {
      if (e.onLeave || e.status === 'on_leave') set.add(e.id);
    }
    return set;
  }, [regularEmployees]);

  const staffing = useMemo(() => days.map(day => {
    const date = format(day, 'yyyy-MM-dd');
    const other = new Set([...onLeaveSet, ...trainings.filter(r => r.start_date <= date && r.end_date >= date).map(r => r.user_id)]);
    return vacationStaffing(regularEmployees.map(e => e.id), vacations, date, other);
  }), [days, regularEmployees, vacations, trainings, onLeaveSet]);

  const weekGroups = useMemo(() => {
    const groups: { weekNum: number; span: number }[] = [];
    for (const d of days) {
      const w = getISOWeek(d);
      const last = groups[groups.length - 1];
      if (last && last.weekNum === w) last.span += 1;
      else groups.push({ weekNum: w, span: 1 });
    }
    return groups;
  }, [days]);

  const grouped = useMemo(() => {
    const buckets: Record<Group['key'], Employee[]> = {
      skadeleder: [], fugttekniker: [], servicemedarbejder: [],
    };
    for (const e of regularEmployees) {
      buckets[groupForRole(e.role)].push(e);
    }
    for (const k of Object.keys(buckets) as Group['key'][]) {
      buckets[k].sort((a, b) => a.name.localeCompare(b.name, 'da'));
    }
    return buckets;
  }, [regularEmployees]);

  const dayNamesShort = ['man', 'tir', 'ons', 'tor', 'fre', 'lør', 'søn'];

  const setQuick = (kind: 'thisMonth' | 'nextMonth' | 'threeMonths') => {
    if (kind === 'thisMonth') {
      setFromDate(startOfMonth(today));
      setToDate(endOfMonth(today));
    } else if (kind === 'nextMonth') {
      const n = addMonths(today, 1);
      setFromDate(startOfMonth(n));
      setToDate(endOfMonth(n));
    } else {
      setFromDate(today);
      setToDate(addDays(today, 91));
    }
  };

  const DatePickerButton: React.FC<{ date: Date; onChange: (d: Date) => void; label: string }> = ({ date, onChange, label }) => (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="justify-start text-left font-normal gap-2">
          <CalendarIcon className="h-4 w-4" />
          <span className="text-xs text-muted-foreground">{label}:</span>
          {format(date, 'd. MMM yyyy', { locale: dateLocale })}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={date}
          onSelect={(d) => d && onChange(d)}
          initialFocus
          weekStartsOn={1}
          locale={dateLocale}
          className={cn('p-3 pointer-events-auto')}
        />
      </PopoverContent>
    </Popover>
  );

  // Determine the dominant cell kind (priority order), respecting active filters
  const pickKind = (kinds: Set<CellKind> | undefined, leave: boolean): CellKind | null => {
    if (kinds?.has('vacation') && activeKinds.vacation) return 'vacation';
    if (kinds?.has('training') && activeKinds.training) return 'training';
    if (leave && activeKinds.leave) return 'leave';
    if (kinds?.has('pending') && activeKinds.pending) return 'pending';
    if (kinds?.has('skadeleder_vagt') && activeKinds.skadeleder_vagt) return 'skadeleder_vagt';
    if (kinds?.has('kørevagt') && activeKinds['kørevagt']) return 'kørevagt';
    return null;
  };


  const renderEmployeeRow = (emp: Employee, group: Group) => {
    const userMap = cellsByUser.get(emp.id);
    const leave = onLeaveSet.has(emp.id);
    return (
      <tr key={emp.id} className="hover:bg-muted/30">
        <td
          className={cn(
            'sticky left-0 z-10 bg-background border-b border-r px-2 py-1 whitespace-nowrap font-medium text-[12px] border-l-2',
            group.border
          )}
        >
          {emp.name}
        </td>
        {days.map((d) => {
          const key = format(d, 'yyyy-MM-dd');
          const kinds = userMap?.get(key);
          const kind = pickKind(kinds, leave);
          const requests = vacations.filter(v => v.user_id === emp.id && v.start_date <= key && v.end_date >= key);
          const approved = requests.find(v => v.status === 'approved');
          const pending = requests.some(v => v.status === 'pending') && activeKinds.pending;
          const color = kind === 'vacation' ? ABSENCE_COLORS[absenceKind(approved?.reason ?? '')] : kind ? cellColor[kind] : '';
          const isToday = isSameDay(d, today);
          const weekend = isWeekend(d);
          const cellBase = cn(
            'border-b border-r p-0 h-6',
            !kind && weekend && 'bg-muted/20',
            !kind && isToday && 'bg-primary/5',
            isToday && 'border-l-2 border-l-primary'
          );
          if (!kind) return <td key={`${emp.id}-${key}`} className={cellBase} />;
          return (
            <td key={`${emp.id}-${key}`} className={cellBase}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className={cn('relative w-full h-full', color)}>
                    {pending && kind !== 'pending' && <span className="absolute inset-x-0 bottom-0 h-1.5 facet-hatch-pending" />}
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <div className="text-xs">
                    {emp.name} — {kind === 'pending' ? 'Afventer godkendelse' : kind === 'vacation' ? (approved?.reason || 'Ferie') : t(cellLabel[kind])} {format(d, 'd. MMM', { locale: dateLocale })}
                    {requests.filter(v => v.status === 'pending').map(v => <div key={v.id}>Afventer: {v.reason || 'Fri'}</div>)}
                  </div>
                </TooltipContent>
              </Tooltip>
            </td>
          );
        })}
      </tr>
    );
  };

  const totalCols = days.length + 1;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5" />
              Oversigt
            </CardTitle>
            <CardDescription>
              Grid-visning grupperet pr. rolle. Viser ferie, kursus, fravær og vagter.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <DatePickerButton date={fromDate} onChange={setFromDate} label="Fra" />
            <DatePickerButton date={toDate} onChange={setToDate} label="Til" />
            <div className="flex gap-1">
              <Button variant="ghost" size="sm" onClick={() => setQuick('thisMonth')}>{t('ui.thisMonth')}</Button>
              <Button variant="ghost" size="sm" onClick={() => setQuick('nextMonth')}>{t('ui.nextMonthLabel')}</Button>
              <Button variant="ghost" size="sm" onClick={() => setQuick('threeMonths')}>3 måneder</Button>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {tooManyDays && (
          <div className="text-sm text-destructive mb-3">
            Perioden er for lang ({totalDays} dage). Vælg højst {MAX_DAYS} dage.
          </div>
        )}
        {totalDays <= 0 && (
          <div className="text-sm text-destructive mb-3">Slutdato skal være efter startdato.</div>
        )}

        {!tooManyDays && totalDays > 0 && (
          <TooltipProvider delayDuration={200}>
            <div className="w-full overflow-x-auto border rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" tabIndex={0} role="region" aria-label={t('navigation.vacation')}>
              <table className="w-full border-collapse text-xs table-fixed">
                <colgroup>
                  <col style={{ width: 160 }} />
                  {days.map((d) => (
                    <col key={`col-${d.toISOString()}`} />
                  ))}
                </colgroup>
                <thead>
                  <tr>
                    <th
                      className="sticky left-0 z-20 bg-muted/50 border-b border-r px-2 py-1 text-left"
                      rowSpan={3}
                    >
                      <span className="font-medium">{t('ui.employee')}</span>
                    </th>
                    {weekGroups.map((g, i) => (
                      <th
                        key={`w-${i}-${g.weekNum}`}
                        colSpan={g.span}
                        className="border-b border-r bg-muted/40 text-center font-medium py-1 text-[11px]"
                      >
                        Uge {g.weekNum}
                      </th>
                    ))}
                  </tr>
                  <tr>
                    {days.map((d) => {
                      const isToday = isSameDay(d, today);
                      return (
                        <th
                          key={`dn-${d.toISOString()}`}
                          className={cn(
                            'border-b border-r text-center font-normal py-0.5 min-w-[20px]',
                            isWeekend(d) && 'bg-muted/30',
                            isToday && 'bg-primary/10 font-bold'
                          )}
                        >
                          {format(d, 'd')}
                        </th>
                      );
                    })}
                  </tr>
                  <tr>
                    {days.map((d) => {
                      const isToday = isSameDay(d, today);
                      return (
                        <th
                          key={`dw-${d.toISOString()}`}
                          className={cn(
                            'border-b border-r text-center font-normal py-0.5 text-[10px] text-muted-foreground',
                            isWeekend(d) && 'bg-muted/30',
                            isToday && 'bg-primary/10 text-foreground font-semibold'
                          )}
                        >
                          {dayNamesShort[(d.getDay() + 6) % 7]}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {employeesLoading && (
                    <tr>
                      <td colSpan={totalCols} className="text-center py-4 text-muted-foreground">
                        Indlæser...
                      </td>
                    </tr>
                  )}
                  {!employeesLoading && regularEmployees.length === 0 && (
                    <tr>
                      <td colSpan={totalCols} className="text-center py-4 text-muted-foreground">
                        Ingen medarbejdere i valgt afdeling.
                      </td>
                    </tr>
                  )}
                  {!employeesLoading && GROUPS.map((g) => {
                    const list = grouped[g.key];
                    if (!list || list.length === 0) return null;
                    return (
                      <React.Fragment key={g.key}>
                        <tr className={cn('border-t', g.rowTone)}>
                          <td
                            colSpan={totalCols}
                            className={cn(
                              'sticky left-0 z-10 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide',
                              g.tone
                            )}
                          >
                            {t(g.label)} <span className="opacity-60 font-normal normal-case">({list.length})</span>
                          </td>
                        </tr>
                        {list.map((emp) => renderEmployeeRow(emp, g))}
                      </React.Fragment>
                    );
                  })}
                </tbody>
                <tfoot>
                  {([
                    ['Bekræftet fravær', 'confirmed'], ['Afventer godkendelse', 'pending'],
                    ['Til rådighed nu', 'available'], ['Til rådighed hvis alle godkendes', 'ifApproved'],
                  ] as const).map(([label, field]) => <tr key={field}>
                    <th className="sticky left-0 z-10 border-r border-b bg-background px-2 py-1 text-left text-[11px] font-medium whitespace-normal">{label}</th>
                    {staffing.map((s, index) => <td key={index} className={cn('border-r border-b text-center tabular-nums text-[11px]', field === 'pending' && s.pending > 0 && 'bg-warning-soft text-warning-soft-foreground')}>
                      {s[field]}
                    </td>)}
                  </tr>)}
                </tfoot>
              </table>
            </div>
          </TooltipProvider>
        )}

        <div className="flex flex-wrap items-center gap-2 mt-3 text-xs">
          <span className="text-muted-foreground mr-1">Filter:</span>
          {([
            { kind: 'vacation' as CellKind, color: 'bg-success', label: 'Godkendte fridage' },
            { kind: 'pending' as CellKind, color: 'facet-hatch-pending', label: 'Afventer godkendelse' },
            { kind: 'training' as CellKind, color: 'bg-absence-training', label: 'Kursus' },
            { kind: 'leave' as CellKind, color: 'bg-destructive', label: 'Fravær' },
            { kind: 'skadeleder_vagt' as CellKind, color: 'bg-duty-leader', label: 'Skadelederv.' },
            { kind: 'kørevagt' as CellKind, color: 'bg-duty-driving', label: 'Kørevagt' },
          ]).map(({ kind, color, label }) => {
            const active = activeKinds[kind];
            return (
              <Button variant="ghost" size="sm"
                key={kind}
                type="button"
                onClick={() => toggleKind(kind)}
                aria-pressed={active}
                className={cn(
                  'flex items-center gap-1.5 px-2 py-1 rounded-md border transition-all',
                  active
                    ? 'bg-background border-border hover:bg-muted/50'
                    : 'bg-muted/30 border-transparent text-muted-foreground opacity-60 hover:opacity-100'
                )}
              >
                <span className={cn('inline-block w-3 h-3 rounded-sm', color, !active && 'opacity-40')} />
                {label}
              </Button>
            );
          })}
          <span className="mx-2 h-4 w-px bg-border" />
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <span className="inline-block w-3 h-3 bg-muted/40 border rounded-sm" /> Weekend
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <span className="inline-block w-3 h-3 border-l-2 border-primary" /> {t('common.today')}
          </div>
        </div>

        {/* ===== Ugentlig statusbar ===== */}
        <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground" aria-label="Fraværstyper">
          {Object.entries(ABSENCE_COLORS)
            // Barn syg og Omsorgsdag kan ikke registreres (kun Sygdom), så de vises ikke i forklaringen
            .filter(([label]) => label !== 'Barn syg' && label !== 'Omsorgsdag')
            .map(([label, color]) => <li key={label} className="inline-flex items-center gap-1.5">
            <span className={cn('h-2.5 w-2.5 rounded-sm', color)} aria-hidden />{label === 'other' ? 'Andet fravær' : label}
          </li>)}
        </ul>
        {(() => {
          const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd });
          const weekDayKeys = new Set(weekDays.map((d) => format(d, 'yyyy-MM-dd')));
          const nameOf = (uid: string) =>
            regularEmployees.find((e) => e.id === uid)?.name ?? t('ui.unknown');

          // Extract a manually entered name from a duty's notes field.
          // Format used elsewhere: "EKSTERN: <name> [INI]\n<optional notes>"
          const extractManualName = (notes: string | null | undefined): string | null => {
            if (!notes) return null;
            const firstLine = notes.split('\n')[0] ?? '';
            const m = firstLine.match(/^EKSTERN:\s*(.+?)(?:\s*\[[^\]]*\])?\s*$/i);
            return m ? m[1].trim() : null;
          };
          const dutyNameOf = (d: DutyRow): string => {
            if (d.employee_id) return nameOf(d.employee_id);
            return extractManualName(d.notes) ?? t('ui.unknown');
          };

          type DateInterval = { start: Date; end: Date };
          const clampToWeek = (d: Date) => (d < weekStart ? weekStart : d > weekEnd ? weekEnd : d);
          const fmtDay = (d: Date) => format(d, 'dd.MM', { locale: dateLocale });
          const fmtRange = (s: Date, e: Date) =>
            isSameDay(s, e) ? fmtDay(s) : `${fmtDay(s)}–${fmtDay(e)}`;

          const mergeIntervals = (intervals: DateInterval[]): DateInterval[] => {
            if (intervals.length === 0) return [];
            const sorted = [...intervals].sort((a, b) => a.start.getTime() - b.start.getTime());
            const merged: DateInterval[] = [];
            for (const cur of sorted) {
              const last = merged[merged.length - 1];
              if (last && cur.start <= addDays(last.end, 1)) {
                if (cur.end > last.end) last.end = cur.end;
              } else {
                merged.push({ start: cur.start, end: cur.end });
              }
            }
            return merged;
          };

          const coversWholeWeek = (merged: DateInterval[]): boolean =>
            merged.length === 1 &&
            isSameDay(merged[0].start, weekStart) &&
            isSameDay(merged[0].end, weekEnd);

          const formatPeriod = (merged: DateInterval[]): string | null => {
            if (merged.length === 0) return null;
            if (coversWholeWeek(merged)) return t('ui.wholeWeek');
            return merged.map((i) => fmtRange(i.start, i.end)).join(', ');
          };

          const entriesForRanges = (
            rows: { user_id: string; start_date: string; end_date: string }[]
          ) => {
            const byUser = new Map<string, DateInterval[]>();
            for (const r of rows) {
              const s = clampToWeek(parseISO(r.start_date));
              const e = clampToWeek(parseISO(r.end_date));
              if (e < s) continue;
              const arr = byUser.get(r.user_id) ?? [];
              arr.push({ start: s, end: e });
              byUser.set(r.user_id, arr);
            }
            return Array.from(byUser.entries())
              .map(([uid, intervals]) => ({
                name: nameOf(uid),
                period: formatPeriod(mergeIntervals(intervals)),
              }))
              .sort((a, b) => a.name.localeCompare(b.name, 'da'));
          };

          const vacationEntries = entriesForRanges(weekVacations.filter(v => v.status === 'approved'));
          const pendingEntries = entriesForRanges(weekVacations.filter(v => v.status === 'pending'));
          const trainingEntries = entriesForRanges(weekTrainings);

          const leaveEntries = Array.from(onLeaveSet)
            .map((uid) => ({ name: nameOf(uid), period: null as string | null }))
            .sort((a, b) => a.name.localeCompare(b.name, 'da'));

          const dutyEntriesForType = (type: 'skadeleder_vagt' | 'kørevagt') => {
            const byName = new Map<string, Date[]>();
            for (const d of weekDuties) {
              if (d.duty_type !== type || !weekDayKeys.has(d.duty_date)) continue;
              const name = dutyNameOf(d);
              const arr = byName.get(name) ?? [];
              arr.push(parseISO(d.duty_date));
              byName.set(name, arr);
            }
            return Array.from(byName.entries())
              .map(([name, dates]) => ({
                name,
                period: formatPeriod(
                  mergeIntervals(
                    dates
                      .sort((a, b) => a.getTime() - b.getTime())
                      .map((d) => ({ start: d, end: d }))
                  )
                ),
              }))
              .sort((a, b) => a.name.localeCompare(b.name, 'da'));
          };

          const skadelederEntries = dutyEntriesForType('skadeleder_vagt');
          const korevagtEntries = dutyEntriesForType('kørevagt');

          type StatusEntry = { name: string; period: string | null };
          const sections: { kind: CellKind; color: string; label: string; entries: StatusEntry[] }[] = [
            { kind: 'vacation', color: 'bg-success', label: 'ui.kindVacation', entries: vacationEntries },
            { kind: 'pending', color: 'facet-hatch-pending', label: 'Afventer godkendelse', entries: pendingEntries },
            { kind: 'training', color: 'bg-absence-training', label: 'ui.kindTraining', entries: trainingEntries },
            { kind: 'leave', color: 'bg-destructive', label: 'ui.kindLeave', entries: leaveEntries },
            { kind: 'skadeleder_vagt', color: 'bg-duty-leader', label: 'ui.kindDutyLeaderShort', entries: skadelederEntries },
            { kind: 'kørevagt', color: 'bg-duty-driving', label: 'ui.kindDrivingDuty', entries: korevagtEntries },
          ];

          const weekNum = getISOWeek(weekStart);
          const isCurrentWeek = isSameDay(weekStart, startOfISOWeek(today));
          return (
            <div className="mt-4 border rounded-xl p-3 bg-muted/20">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-11 w-11 sm:h-7 sm:w-7"
                  onClick={() => setWeekAnchor((w) => addDays(w, -7))}
                  aria-label={t('ui.previousWeek')}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="text-sm font-medium">
                  Uge {weekNum}
                  <span className="text-muted-foreground font-normal">
                    {' · '}
                    {format(weekStart, 'd. MMM', { locale: dateLocale })} – {format(weekEnd, 'd. MMM yyyy', { locale: dateLocale })}
                  </span>
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-11 w-11 sm:h-7 sm:w-7"
                  onClick={() => setWeekAnchor((w) => addDays(w, 7))}
                  aria-label={t('ui.nextWeek')}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
                {!isCurrentWeek && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7"
                    onClick={() => setWeekAnchor(startOfISOWeek(today))}
                  >
                    {t('common.today')}
                  </Button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {sections.map((s) => (
                  <div key={s.kind} className="border rounded-lg p-2 bg-background">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <span className={cn('inline-block w-3 h-3 rounded-sm', s.color)} />
                      <span className="font-medium">{s.kind === 'pending' ? s.label : t(s.label)}</span>
                      <span className="ml-auto text-muted-foreground tabular-nums">
                        {s.entries.length}
                      </span>
                    </div>
                    {s.entries.length === 0 ? (
                      <div className="text-muted-foreground italic">{t('ui.none')}</div>
                    ) : (
                      <ul className="space-y-0.5">
                        {s.entries.map((entry, idx) => (
                          <li key={`${entry.name}-${idx}`} className="flex items-center gap-1.5 min-w-0">
                            <span className="truncate" title={entry.name}>{entry.name}</span>
                            {entry.period && (
                              <span className="ml-auto text-muted-foreground whitespace-nowrap">{entry.period}</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

      </CardContent>

    </Card>
  );
};

export default VacationGridOverview;
