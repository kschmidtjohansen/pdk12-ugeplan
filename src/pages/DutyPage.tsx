import { useState, useMemo } from 'react';
import { SlidingSegments } from '@/components/ui/sliding-segments';
import { DataFetchErrorBoundary } from '@/components/ErrorBoundary/DataFetchErrorBoundary';
import { useTranslation } from '@/context/TranslationContext';
import { usePermissions, useAuth } from '@/context/AuthContext';
import { useDepartment } from '@/context/DepartmentContext';
import { useDutyData } from '@/hooks/duty/useDutyData';
import { useDutyEmployees } from '@/hooks/duty/useDutyEmployees';
import { useSharedDutyDepartments } from '@/hooks/duty/useSharedDutyDepartments';
import { useDutySwapRequests } from '@/hooks/duty/useDutySwapRequests';
import { DutyAssignmentDialog } from '@/components/Duty/DutyAssignmentDialog';
import { DutyRotationDialog } from '@/components/Duty/DutyRotationDialog';
import { DutyEditDialog } from '@/components/Duty/DutyEditDialog';
import { DutySwapSelectDialog } from '@/components/Duty/DutySwapSelectDialog';
import { DutySwapDialog } from '@/components/Duty/DutySwapDialog';
import { PendingSwapOffers } from '@/components/Duty/PendingSwapOffers';
import { DutyList } from '@/components/Duty/DutyList';
import { DutyMonthCalendar } from '@/components/Duty/DutyMonthCalendar';
import TodayDutyCard from '@/components/Duty/TodayDutyCard';
import DutyWeekBoard from '@/components/Duty/DutyWeekBoard';
import DutyProximitySearch from '@/components/Duty/DutyProximitySearch';
import { useDutyRosterMembers } from '@/hooks/duty/useDutyRosterMembers';
import { Button } from '@/components/ui/button';
import PageHeader from '@/components/Layout/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, ArrowLeftRight, Shield, CalendarDays, Repeat } from 'lucide-react';
import { startOfMonth, endOfMonth, addMonths, subMonths, getISOWeek, startOfWeek, endOfWeek } from 'date-fns';
import { parseYYYYMMDD } from '@/utils/dateUtils';
import type { Duty } from '@/types/duty';
import ListSkeleton from '@/components/shared/ListSkeleton';
import ErrorState from '@/components/shared/ErrorState';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { X } from 'lucide-react';
import { filterDuties, isDutyFilterActive, DEFAULT_DUTY_FILTERS, type DutyFilterState } from '@/utils/dutyFilters';

export default function DutyPage() {
  const { t, currentLanguage } = useTranslation();
  const { canManageDuty, canViewDuty } = usePermissions();
  const { user, isDemoMode } = useAuth();
  const { isDutyEnabled, selectedDepartmentId, departments, selectedDepartment } = useDepartment();
  const canManage = canManageDuty;

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [rotationDialogOpen, setRotationDialogOpen] = useState(false);
  const [swapSelectDialogOpen, setSwapSelectDialogOpen] = useState(false);
  const [swapDialogOpen, setSwapDialogOpen] = useState(false);
  const [selectedDuty, setSelectedDuty] = useState<Duty | null>(null);
  const [dutyToSwap, setDutyToSwap] = useState<Duty | null>(null);
  const [pendingNewDate, setPendingNewDate] = useState<Date | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [filters, setFilters] = useState<DutyFilterState>(DEFAULT_DUTY_FILTERS);
  // Kalender: lærredets ugetavle by default; the month grid keeps "Vælg flere" and its other tools.
  const [calendarScale, setCalendarScale] = useState<'week' | 'month'>('week');
  const [boardWeek, setBoardWeek] = useState(new Date());
  
  const today = new Date();
  const todayStart = new Date(today);
  todayStart.setHours(0, 0, 0, 0);
  
  // Datointerval følger den måned brugeren har åben i kalenderen, med en
  // måneds buffer i hver retning så vagter i synlige overflow-uger og
  // kommende-listen også hentes.
  const viewAnchor = calendarScale === 'week' ? boardWeek : calendarMonth;
  const startDate = calendarScale === 'week'
    ? startOfMonth(subMonths(startOfWeek(boardWeek, { weekStartsOn: 1 }), 1))
    : startOfMonth(subMonths(viewAnchor, 1));
  const endDate = calendarScale === 'week'
    ? endOfMonth(addMonths(endOfWeek(boardWeek, { weekStartsOn: 1 }), 1))
    : endOfMonth(addMonths(viewAnchor, 1));

  const { duties, loading: dutiesLoading, error, refetch } = useDutyData(startDate, endDate);
  const { employees, loading: employeesLoading } = useDutyEmployees();
  const { sharedDepartmentIds } = useSharedDutyDepartments();
  const { incoming, outgoing, refetch: refetchSwap } = useDutySwapRequests();
  const { rosterIds } = useDutyRosterMembers();

  const loading = dutiesLoading || employeesLoading;

  const todayStr = useMemo(() => {
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today.toDateString()]);

  // Only employees who are (or have been) on the duty plan
  const rosterEmployees = useMemo(() => {
    const idSet = new Set(rosterIds);
    return employees.filter((e) => idSet.has(e.id));
  }, [employees, rosterIds]);


  // Build a department name map for shared-dept badge labels
  const departmentNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    departments.forEach((d) => { map[d.id] = d.name; });
    return map;
  }, [departments]);

  // Enrich duties with employee roles + department label based on the EMPLOYEE's department
  const dutiesWithRoles = useMemo(() => {
    const normalize = (s: string) => s.toLowerCase().replace(/[^a-zæøå]/g, '');
    const byName = new Map<string, any>();
    employees.forEach((e) => byName.set(normalize(e.name || ''), e));

    return duties.map(duty => {
      let employee: any = duty.employee_id ? employees.find(emp => emp.id === duty.employee_id) : undefined;
      let linkedEmployee = duty.employee;

      // Auto-link manually typed EKSTERN names to a matching user
      if (!employee && !duty.employee_id && duty.notes?.startsWith('EKSTERN:')) {
        const typed = duty.notes.split('\n')[0].replace('EKSTERN: ', '').replace(/\s*\[.*?\]\s*/, '').trim();
        const match = byName.get(normalize(typed));
        if (match) {
          employee = match;
          linkedEmployee = { id: match.id, name: match.name, email: match.email, avatar_url: match.avatar_url ?? null };
        }
      }

      const labelDeptId: string | null = employee?.department_id ?? (employee ? null : duty.department_id ?? null);
      const sharedDepartmentName = labelDeptId && labelDeptId !== selectedDepartmentId
        ? (departmentNameMap[labelDeptId] || null)
        : null;

      return {
        ...duty,
        employee_id: duty.employee_id || employee?.id || duty.employee_id,
        employee: linkedEmployee ? { ...linkedEmployee, role: employee?.role } : undefined,
        sharedDepartmentName,
      } as Duty & { sharedDepartmentName: string | null };
    });
  }, [duties, employees, selectedDepartmentId, departmentNameMap]);

  const filteredDuties = useMemo(() => filterDuties(dutiesWithRoles, filters), [dutiesWithRoles, filters]);

  const filterEmployeeOptions = useMemo(() => {
    const map = new Map<string, string>();
    rosterEmployees.forEach((e) => map.set(e.id, e.name));
    dutiesWithRoles.forEach((d) => {
      if (d.employee_id && d.employee?.name && !map.has(d.employee_id)) map.set(d.employee_id, d.employee.name);
    });
    return Array.from(map, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, 'da'));
  }, [rosterEmployees, dutiesWithRoles]);

  const upcomingDuties = filteredDuties.filter((duty) => {
    // duty_date is a date-only string; parse it as a LOCAL date. `new Date(str)`
    // would parse it as UTC midnight and shift the day in the Danish timezone.
    const dutyDate = parseYYYYMMDD(duty.duty_date);
    return dutyDate !== null && dutyDate >= todayStart;
  });
  const da = currentLanguage !== 'en';
  const filterActive = isDutyFilterActive(filters);
  const sharedNames = sharedDepartmentIds.map((id) => departmentNameMap[id]).filter(Boolean) as string[];
  const scaleSwitch = (
    <SlidingSegments
      ariaLabel={da ? 'Vis uge eller måned' : 'Show week or month'}
      value={calendarScale}
      onChange={(v) => setCalendarScale(v as 'week' | 'month')}
      segments={[
        { key: 'week', label: t('planner.week'), dot: null },
        { key: 'month', label: da ? 'Måned' : 'Month', dot: null },
      ]}
    />
  );

  const employeesWithRoles = employees.map((emp) => ({
    id: emp.id,
    name: emp.name,
    role: emp.role,
    avatar_url: emp.avatar_url,
    jobTitle: emp.jobTitle,
    status: emp.status,
    onLeave: emp.onLeave,
    department_id: emp.department_id ?? null,
    department_name: emp.department_id && emp.department_id !== selectedDepartmentId ? emp.department_name : null,
  }));

  const handleDutyClick = (duty: Duty) => {
    setSelectedDuty(duty);
    setEditDialogOpen(true);
  };

  const handleDutySelectedForSwap = (duty: Duty) => {
    setDutyToSwap(duty);
    setSwapSelectDialogOpen(false);
    setSwapDialogOpen(true);
  };

  // legacy reassign handler removed — swap now uses request flow

  if (!isDutyEnabled || !canViewDuty) {
    return (
      <div className="container mx-auto py-16 text-center">
        <Shield className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
        <p className="text-lg text-muted-foreground">{t('admin.features.featureDisabled')}</p>
      </div>
    );
  }

  return (
    <DataFetchErrorBoundary>
    
      <div className="w-full px-3 sm:px-6 lg:px-8 xl:px-12 py-3 sm:py-5 space-y-3 sm:space-y-4">
        <PageHeader
          title={t('duty.title')}
          description={sharedNames.length
            ? `${t('duty.upcomingDuties')}. ${da ? 'Flere vagter pr. dag og delt med' : 'Several duties a day, shared with'} ${sharedNames.join(da ? ' og ' : ' and ')}.`
            : t('duty.upcomingDuties')}
          eyebrow={`${t('planner.week')} ${getISOWeek(today)} · ${selectedDepartment?.name ?? ''}${sharedNames.length ? ` ${da ? 'med' : 'with'} ${sharedNames.join(', ')}` : ''}`}
        >
          <Button
            variant="outline"
            className="min-h-11 rounded-full shadow-flade"
            onClick={() => setSwapSelectDialogOpen(true)}
            disabled={
              dutiesWithRoles.length === 0 ||
              (user?.role === 'servicemedarbejder'
                ? !dutiesWithRoles.some(d => d.duty_type === 'kørevagt' && d.employee_id === user.id)
                : !dutiesWithRoles.some(d => d.employee_id === user.id))
            }
          >
            <ArrowLeftRight className="h-4 w-4 mr-1 sm:mr-2" />
            {t('duty.swapDuty')}
          </Button>
          {canManage && !isDemoMode && (
            <Button variant="outline" className="min-h-11 rounded-full shadow-flade" onClick={() => setRotationDialogOpen(true)}>
              <Repeat className="h-4 w-4 mr-1 sm:mr-2" />
              {da ? 'Opret vagtrul' : 'Create rotation'}
            </Button>
          )}
          {canManage && (
            <Button onClick={() => setDialogOpen(true)} className="min-h-11 rounded-full">
              <Plus className="h-4 w-4 mr-1 sm:mr-2" />
              {t('duty.assignDuty')}
            </Button>
          )}
        </PageHeader>

      {error && (
        <ErrorState onRetry={refetch} />
      )}

      <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] items-stretch">
        {loading ? (
          <ListSkeleton rowCount={2} />
        ) : (
          <TodayDutyCard duties={dutiesWithRoles} employees={employees} todayStr={todayStr} />
        )}
        <DutyProximitySearch
          rosterEmployees={rosterEmployees}
          duties={dutiesWithRoles}
          todayStr={todayStr}
        />
      </div>



      <Tabs defaultValue="calendar" className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <TabsList>
            <TabsTrigger value="calendar">{t('duty.calendar')}</TabsTrigger>
            <TabsTrigger value="list">{t('duty.list')}</TabsTrigger>
          </TabsList>
          <SlidingSegments
            ariaLabel={t('duty.filterByType')}
            value={filters.type}
            onChange={(v) => setFilters((f) => ({ ...f, type: v }))}
            segments={[
              { key: 'all', label: t('duty.allTypes'), dot: null },
              { key: 'skadeleder_vagt', label: t('duty.skadelederVagt'), dot: 'bg-duty-leader' },
              { key: 'kørevagt', label: t('duty.kørevagt'), dot: 'bg-duty-driving' },
            ]}
          />
          <Select value={filters.employeeId} onValueChange={(v) => setFilters((f) => ({ ...f, employeeId: v }))}>
            <SelectTrigger className="h-9 w-[220px]" aria-label={da ? 'Filtrer efter medarbejder' : 'Filter by employee'}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{da ? 'Alle medarbejdere' : 'All employees'}</SelectItem>
              {filterEmployeeOptions.map((e) => (
                <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {filterActive && (
            <>
              <span role="status" className="text-xs text-muted-foreground tabular-nums">
                {da ? `Viser ${filteredDuties.length} af ${dutiesWithRoles.length} vagter` : `Showing ${filteredDuties.length} of ${dutiesWithRoles.length} duties`}
              </span>
              <Button variant="ghost" size="sm" className="h-8 gap-1" onClick={() => setFilters(DEFAULT_DUTY_FILTERS)}>
                <X className="h-3.5 w-3.5" />
                {da ? 'Ryd filtre' : 'Clear filters'}
              </Button>
            </>
          )}
        </div>

        <TabsContent value="list" className="space-y-4 blur-fade" key={`list-${filters.type}-${filters.employeeId}`}>
          {loading ? (
            <ListSkeleton />
          ) : dutiesWithRoles.length === 0 ? (
            <EmptyState compact icon={<CalendarDays />} title={t('duty.noDutiesInPlan')} />
          ) : upcomingDuties.length === 0 ? (
            <EmptyState compact icon={<CalendarDays />} title={t('duty.noUpcomingDuties')} />
          ) : (
            <DutyList
              duties={upcomingDuties}
              onSuccess={refetch}
              canManage={canManage}
              onDutyClick={handleDutyClick}
            />
          )}
        </TabsContent>

        <TabsContent value="calendar" className="space-y-4 blur-fade" key={`cal-${filters.type}-${filters.employeeId}`}>
          {loading ? (
            <ListSkeleton />
          ) : calendarScale === 'week' ? (
            <DutyWeekBoard
              duties={filteredDuties}
              week={boardWeek}
              onWeekChange={setBoardWeek}
              todayStr={todayStr}
              onDutyClick={handleDutyClick}
              onAddDuty={canManage ? (date) => { setPendingNewDate(date); setDialogOpen(true); } : undefined}
              right={scaleSwitch}
              sharedName={sharedNames[0]}
            />
          ) : (
            <>
            <div className="flex justify-end">{scaleSwitch}</div>
            <DutyMonthCalendar
              duties={filteredDuties}
              month={calendarMonth}
              onMonthChange={setCalendarMonth}
              onDutyClick={handleDutyClick}
              canManage={canManage}
              onSuccess={refetch}

              onAddDuty={canManage ? (date) => {
                setPendingNewDate(date);
                setDialogOpen(true);
              } : undefined}
            />
            </>
          )}
        </TabsContent>
      </Tabs>

      <PendingSwapOffers
        incoming={incoming}
        outgoing={outgoing}
        onChanged={() => { refetchSwap(); refetch(); }}
      />

      {canManage && (
        <>
          <DutyAssignmentDialog
            open={dialogOpen}
            onOpenChange={(o) => {
              setDialogOpen(o);
              if (!o) setPendingNewDate(null);
            }}
            employees={employeesWithRoles}
            duties={dutiesWithRoles}
            onSuccess={refetch}
            initialDate={pendingNewDate}
          />
          <DutyRotationDialog
            open={rotationDialogOpen}
            onOpenChange={setRotationDialogOpen}
            employees={employeesWithRoles}
            onSuccess={refetch}
          />
          <DutyEditDialog
            open={editDialogOpen}
            onOpenChange={setEditDialogOpen}
            duty={selectedDuty}
            employees={employeesWithRoles}
            onSuccess={refetch}
          />
        </>
      )}
      
      <DutySwapSelectDialog
        open={swapSelectDialogOpen}
        onOpenChange={setSwapSelectDialogOpen}
        duties={dutiesWithRoles}
        currentUserId={user?.id}
        onDutySelected={handleDutySelectedForSwap}
      />
      <DutySwapDialog
        duty={dutyToSwap}
        employees={employeesWithRoles}
        open={swapDialogOpen}
        onOpenChange={setSwapDialogOpen}
        onSuccess={() => {
          setSwapDialogOpen(false);
          setDutyToSwap(null);
          refetch();
        }}
      />
      </div>
    </DataFetchErrorBoundary>
  );
}
