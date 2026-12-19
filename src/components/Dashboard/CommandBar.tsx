import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format, startOfWeek, endOfWeek } from 'date-fns';
import { useDateLocale } from '@/hooks/useDateLocale';
import { Clock, Moon, Quote, Sun } from 'lucide-react';
import { useDutyData } from '@/hooks/duty/useDutyData';
import { useDutyEmployees } from '@/hooks/duty/useDutyEmployees';
import { useDutyContacts } from '@/hooks/duty/useDutyContacts';
import { useDepartment } from '@/context/DepartmentContext';
import { resolveDutyContact } from '@/utils/dutyContact';
import { useEmployees } from '@/hooks/useEmployees';
import { useDashboardMetrics } from '@/hooks/useDashboardMetrics';
import { isTempExpiringSoon, getTempDaysLeft, expiryLabel } from '@/utils/tempExpiry';
import { getDailyQuote } from '@/utils/dailyQuotes';
import AbsentEmployeesList from './AbsentEmployeesList';
import CarAvailabilityModal from './CarAvailabilityModal';
import GlobalSearch from './GlobalSearch';
import { NumberTicker } from '@/components/ui/number-ticker';
import StatusPill from './StatusPill';
import StatusDetailSheet from './StatusDetailSheet';
import { DutyDetailPanel, AvailableCarsPanel, ExpiringTempsPanel } from './StatusPanels';
import { useTranslation } from '@/context/TranslationContext';
import { Assignment } from '@/types/assignment';
import { usePermissions } from '@/context/AuthContext';
import { getAssignmentEmployeeIds } from '@/utils/assignmentConflicts';
import { cn } from '@/lib/utils';
import type { Duty } from '@/types/duty';

/** Lærredets nøgletal under hilsenen: stort tal, kort forklaring, klik åbner detaljer. */
const KpiStat: React.FC<{ label: string; value: number; total?: number; sub?: string; onClick?: () => void; tone?: 'warning'; index?: number }> = ({ label, value, total, sub, onClick, tone, index = 0 }) => {
  const style = { '--i': index } as React.CSSProperties;
  const body = (
    <>
      <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">{label}</span>
      <span className="font-display text-3xl font-bold leading-tight tracking-tight text-foreground tabular-nums">
        <NumberTicker value={value} countUpOnMount />
        {total !== undefined && <span className="text-xl text-muted-foreground">/{total}</span>}
      </span>
      {sub && <span className={cn('truncate text-xs', tone === 'warning' ? 'font-semibold text-warning-soft-foreground' : 'text-muted-foreground')}>{sub}</span>}
    </>
  );
  return onClick
    ? <button type="button" onClick={onClick} style={style} className="facet-rise facet-tilt flex min-w-0 flex-col items-start gap-0.5 rounded-card px-3 py-2 text-left transition-colors duration-140 ease-facet hover:bg-card/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{body}</button>
    : <div style={style} className="facet-rise flex min-w-0 flex-col items-start gap-0.5 px-3 py-2">{body}</div>;
};

const greetKey = (h: number) =>
  h >= 5 && h < 10 ? 'ui.goodMorning' : h < 12 && h >= 10 ? 'ui.goodForenoon' : h >= 12 && h < 17 ? 'ui.goodAfternoon' : 'ui.goodEvening';

interface CommandBarProps {
  userName?: string;
  actions?: React.ReactNode;
}

const CommandBar: React.FC<CommandBarProps> = ({ userName, actions }) => {
  const navigate = useNavigate();
  const { t, currentLanguage } = useTranslation();
  const dateLocale = useDateLocale();
  const now = useMemo(() => new Date(), []);
  const todayStr = format(now, 'yyyy-MM-dd');
  const weekStart = useMemo(() => startOfWeek(now, { weekStartsOn: 1 }), [now]);
  const weekEnd = useMemo(() => endOfWeek(now, { weekStartsOn: 1 }), [now]);
  const { duties } = useDutyData(weekStart, weekEnd);
  const { employees } = useEmployees();
  const { employees: dutyEmployees } = useDutyEmployees();
  const { contacts: dutyContacts } = useDutyContacts();
  const { departments, selectedDepartmentId } = useDepartment();
  const { metrics, assignments } = useDashboardMetrics(todayStr);
  const [carOpen, setCarOpen] = useState(false);

  const todayDuties = useMemo(() => duties.filter(d => d.duty_date === todayStr), [duties, todayStr]);
  const dutyPerson = (d: Duty) => {
    const contact = resolveDutyContact(d, dutyEmployees.length ? dutyEmployees : employees, dutyContacts);
    return {
      id: d.id,
      type: d.duty_type,
      name: contact.name || t('ui.unknown'),
      phone: contact.phone,
      dept: d.department_id && d.department_id !== selectedDepartmentId ? departments?.find(x => x.id === d.department_id)?.name ?? null : null,
    };
  };
  const dutyPeople = todayDuties.map(dutyPerson);
  const leaderDuties = dutyPeople.filter(d => d.type === 'skadeleder_vagt');
  const driveDuties = dutyPeople.filter(d => d.type === 'kørevagt');
  const names = (list: typeof dutyPeople) => list.map(d => d.name.split(' ')[0]).join(', ');
  const upcomingDuties = duties
    .filter(d => d.duty_date > todayStr)
    .sort((a, b) => a.duty_date.localeCompare(b.duty_date))
    .map(d => ({
      ...dutyPerson(d),
      date: format(new Date(d.duty_date + 'T00:00:00'), 'EEE d/M', { locale: dateLocale }),
    }));

  const expiring = useMemo(() => employees.filter(isTempExpiringSoon), [employees]);
  const firstName = userName?.split(' ')[0] ?? '';
  const [panel, setPanel] = useState<null | 'duty' | 'absent' | 'car' | 'temp'>(null);

  const todayAssignments = useMemo(() => (assignments ?? []).filter((a: Assignment) => a.date === todayStr), [assignments, todayStr]);
  const availCarIds = new Set(metrics.availableCars.cars.map((c: { id: string }) => c.id));
  const busyCars = useMemo(() => {
    const out: { id: string; name: string; by?: string }[] = [];
    todayAssignments.forEach((a: Assignment) => {
      const ids: string[] = a.cars?.length ? a.cars : typeof a.car === 'string' ? [a.car] : a.car?.id ? [a.car.id] : [];
      ids.forEach(id => {
        if (availCarIds.has(id) || out.some(o => o.id === id)) return;
        const carName = typeof a.car === 'object' ? a.car?.name : undefined;
        out.push({ id, name: carName ?? 'Bil', by: (a.assignedEmployees ?? []).map((e) => e.name.split(' ')[0]).join(', ') || a.title });
      });
    });
    return out;
  }, [todayAssignments, metrics.availableCars.cars]);

  const { isAdmin } = usePermissions();
  const noCrew = todayAssignments.filter((a: Assignment) => getAssignmentEmployeeIds(a).length === 0).length;
  const absent = metrics.absentEmployees.employees as Array<{ vacation?: unknown; onTraining?: boolean; isSick?: boolean }>;
  const sick = absent.filter(e => e.isSick).length, onVac = absent.filter(e => !e.isSick && e.vacation).length, onTraining = absent.filter(e => !e.isSick && !e.vacation && e.onTraining).length;
  const otherAbs = absent.length - sick - onVac - onTraining;
  const absentParts = [
    sick && `${sick} ${sick === 1 ? 'syg' : 'syge'}`,
    onVac && `${onVac} ferie`, onTraining && `${onTraining} kursus`,
    otherAbs > 0 && `${otherAbs} andet`,
  ].filter(Boolean).join(', ');
  const dutyCount = leaderDuties.length + driveDuties.length;
  const dutySub = [leaderDuties.length && `${t('ui.caseManager')}: ${names(leaderDuties)}`, driveDuties.length && `${driveDuties.length > 1 ? t('ui.drivingDuties') : t('ui.drivingDuty')}: ${names(driveDuties)}`].filter(Boolean).join(' · ');
  const da = currentLanguage === 'da';

  const hour = now.getHours();
  const tid = hour < 10 ? 'morgen' : hour < 17 ? 'dag' : 'aften';
  // Sun by day, moon in the evening (from 18) – a small sign beside the date.
  const SkyIcon = hour >= 6 && hour < 18 ? Sun : Moon;
  const placeCount = useMemo(
    () => new Set(todayAssignments.map((a: Assignment) => [a.location, a.city].filter(Boolean).join(', ').trim().toLowerCase()).filter(Boolean)).size,
    [todayAssignments],
  );
  const taskCount = todayAssignments.length;
  const summary = taskCount === 0
    ? t('ui.daySummaryNone')
    : t('ui.daySummary', {
        tasks: taskCount === 1 ? t('ui.dayTasksOne') : t('ui.dayTasksMany', { count: taskCount }),
        places: placeCount === 1 ? t('ui.dayPlacesOne') : t('ui.dayPlacesMany', { count: placeCount }),
      });

  return (
    <section aria-labelledby="dagslys-title" data-tid={tid} className="facet-dagslys facet-glow -mx-3 -mt-3 px-3 pb-3 pt-4 sm:-mx-6 sm:-mt-4 sm:px-6 sm:pt-6 lg:-mx-8 lg:px-8 xl:-mx-12 xl:px-12">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(240px,380px)] xl:items-start">
        <div className="flex items-start justify-between gap-3 min-w-0">
          <div className="min-w-0 space-y-1.5">
            <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground">
              <SkyIcon aria-hidden className={`facet-sky-icon h-3.5 w-3.5 shrink-0 ${hour >= 6 && hour < 18 ? 'is-sun' : 'is-moon'}`} />
              <span className="sm:hidden">{format(now, "EEE d. MMM · 'uge' I", { locale: dateLocale })}</span>
              <span className="hidden sm:inline">{format(now, "EEEE d. MMMM · 'uge' I", { locale: dateLocale })}</span>
            </p>
            <h1 id="dagslys-title" className="facet-rise font-display text-[1.75rem] font-bold leading-tight tracking-tight text-foreground break-words sm:text-[2.5rem] sm:leading-[1.15]">
              {t(greetKey(hour))}{firstName && `, ${firstName}`}
            </h1>
            <p className="text-sm text-foreground/80 sm:text-base">{summary}</p>
          </div>
          <div className="hidden flex-wrap items-center gap-1 sm:flex xl:hidden">{actions}</div>
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <GlobalSearch />
          <div className="hidden items-center gap-1 xl:flex">{actions}</div>
        </div>
        <div className="flex items-center gap-1 sm:hidden">{actions}</div>
      </div>

      <figure className="mt-3 flex sm:mt-4 max-w-3xl items-start gap-2 text-sm text-muted-foreground">
        <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
        <blockquote className="italic"><span className="sr-only">{t('ui.dailyQuote')}: </span>{getDailyQuote()}</blockquote>
      </figure>

      <div className="mt-4 grid grid-cols-2 gap-x-2 gap-y-1 sm:mt-5 lg:grid-cols-4">
        <KpiStat label={da ? 'Opgaver i dag' : 'Tasks today'} value={taskCount} sub={noCrew ? (da ? `${noCrew} mangler hold` : `${noCrew} need a crew`) : (da ? `${placeCount} adresser` : `${placeCount} addresses`)} tone={noCrew ? 'warning' : undefined} onClick={() => navigate('/planner')} index={0} />
        <KpiStat label={da ? 'Vagter i dag' : 'Duties today'} value={dutyCount} sub={dutyCount ? dutySub : t('ui.noDutyToday')} onClick={() => setPanel('duty')} index={1} />
        <KpiStat label={da ? 'Fraværende' : 'Absent'} value={metrics.absentEmployees.count} sub={metrics.absentEmployees.count === 0 ? (da ? 'Alle er på arbejde' : 'Everyone is in') : isAdmin ? absentParts : undefined} onClick={() => setPanel('absent')} index={2} />
        <KpiStat label={da ? 'Ledige biler' : 'Free cars'} value={metrics.availableCars.count} total={metrics.availableCars.total} index={3} sub={da ? `${metrics.availableEmployees.count}/${metrics.availableEmployees.total} medarbejdere ledige` : `${metrics.availableEmployees.count}/${metrics.availableEmployees.total} people free`} onClick={() => setPanel('car')} />
      </div>
      {expiring.length > 0 && (
        <div className="mt-2 px-3">
          <StatusPill icon={Clock} tone="warning" label={`${expiring.length} ${expiring.length === 1 ? t('ui.tempExpiringOne') : t('ui.tempExpiringMany')}`} onClick={() => setPanel('temp')} />
        </div>
      )}

      <StatusDetailSheet open={panel === 'duty'} onOpenChange={o => !o && setPanel(null)} title={t('ui.duty')} description={t('ui.todaysOnCall')}>
        <DutyDetailPanel today={dutyPeople} upcoming={upcomingDuties} onOpenPlan={() => { setPanel(null); navigate('/duty'); }} />
      </StatusDetailSheet>
      <StatusDetailSheet open={panel === 'absent'} onOpenChange={o => !o && setPanel(null)} title={t('dashboard.metrics.absentEmployees')}>
        <AbsentEmployeesList employees={metrics.absentEmployees.employees} />
      </StatusDetailSheet>
      <StatusDetailSheet open={panel === 'car'} onOpenChange={o => !o && setPanel(null)} title={t('ui.carsToday')}>
        <AvailableCarsPanel
          available={metrics.availableCars.cars.map((c) => ({ id: c.id, name: c.name, plate: c.number_plate }))}
          busy={busyCars}
          onShowAll={() => { setPanel(null); setCarOpen(true); }}
        />
      </StatusDetailSheet>
      <StatusDetailSheet open={panel === 'temp'} onOpenChange={o => !o && setPanel(null)} title={t('ui.tempExpiringTitle')}>
        <ExpiringTempsPanel
          items={expiring.map(e => ({ id: e.id, name: e.name, label: expiryLabel(getTempDaysLeft(e) ?? 0, true) }))}
          onExtend={() => { setPanel(null); navigate('/employees'); }}
        />
      </StatusDetailSheet>

      <CarAvailabilityModal
        isOpen={carOpen}
        onClose={() => setCarOpen(false)}
        cars={metrics.availableCars.cars}
        title={t('ui.availableCars')}
        selectedDate={todayStr}
      />
    </section>
  );
};

export default CommandBar;
