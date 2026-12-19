import React, { useCallback, useState, useEffect, useMemo, Suspense, lazy } from 'react';
import { useWorkHours } from '@/hooks/useWorkHours';
import { defaultTimes } from '@/lib/workHours';
import { DataFetchErrorBoundary } from '@/components/ErrorBoundary/DataFetchErrorBoundary';
import { useTranslation } from '../context/TranslationContext';
import { useOptimizedAssignments } from '../hooks/useOptimizedAssignments';
import { useQueryClient } from '@tanstack/react-query';
import { useEmployeeData } from '@/hooks/employee/useEmployeeData';
import { Assignment } from '../types/assignment';
import { useEmployees } from '../hooks/useEmployees';
import { useCars } from '../hooks/car';
import { useVacations } from '../hooks/useVacations';
import { useAuth } from '../context/AuthContext';
import { useDepartment } from '@/context/DepartmentContext';
import { supabase } from '@/integrations/supabase/client';
import PlannerContent from '../components/Planner/PlannerContent';
import PlannerHeader, { type PlannerViewMode } from '@/components/Planner/page/PlannerHeader';
import PlannerBoard from '@/components/Planner/Board/PlannerBoard';
import PlannerTaskPanel from '@/components/Planner/Board/PlannerTaskPanel';
import PlannerMapView from '@/components/Planner/Board/PlannerMapView';
import { buildBoard } from '@/lib/plannerBoard';
import { PlannerResourcesProvider } from '@/context/PlannerResourcesContext';
import { useCrossSubDeptBusy } from '@/hooks/useCrossSubDeptBusy';
import { useActiveTrainingsForRange } from '@/hooks/useActiveTrainings';
import { useSickToday } from '@/hooks/useSickDays';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { addDays } from 'date-fns';
import PlannerBulkActions from '@/components/Planner/page/PlannerBulkActions';
import { useAdjacentWeekPrefetch } from '@/hooks/planner/useAdjacentWeekPrefetch';
import { useCopyDayFromYesterday } from '@/hooks/planner/useCopyDayFromYesterday';
const PlannerDialogContainer = lazy(() => import('../components/Planner/PlannerDialogContainer'));
const SeriesActionDialog = lazy(() => import('../components/Planner/SeriesActionDialog'));
import { usePermissions } from '@/context/AuthContext';
import ListSkeleton from '@/components/shared/ListSkeleton';
import { getISOWeek, getISOWeekYear, addWeeks, format } from 'date-fns';
import { getWeekDates, getAllWeekDays } from '@/utils/dates';
import SubDepartmentQuickSwitcher from '@/components/shared/SubDepartmentQuickSwitcher';
import PlannerFilterBar from '@/components/Planner/PlannerFilterBar';
import { PlannerActionsProvider } from '@/context/PlannerActionsContext';
import { useSearchParams } from 'react-router-dom';
import { assignmentsInWeek, summarizeWeek, filterPlannerAssignments, readPlannerLocation, type OperationFilter } from '@/utils/plannerOperations';
import { PlannerWeekDataProvider } from '@/context/PlannerWeekDataContext';
import { todayLocalYYYYMMDD } from '@/utils/dateUtils';
import { toast as sonnerToast } from 'sonner';
import { calendarEmployeeIds, calendarPayload, type CalendarChange } from '@/utils/calendarDrag';
import { computeConflicts, timesOverlap } from '@/utils/assignmentConflicts';
import { isTemporaryExpiredOn } from '@/utils/employeeAvailability';
import { sharedCalendarTasks, sameAssignmentScope } from '@/utils/calendarScope';

import { Button } from '@/components/ui/button';
import PublishCelebration from '@/components/Planner/PublishCelebration';
import { usePageSwipe, useSlideOnChange } from '@/hooks/ui/usePageSwipe';
import { useIsMobile } from '@/hooks/use-mobile';
import { useToast } from '@/hooks/use-toast';
import { setPlannerWeek } from '@/stores/plannerWeekStore';
const BulkAssignEmployeeDialog = lazy(() => import('@/components/Planner/BulkAssignEmployeeDialog'));
const BulkAssignCarDialog = lazy(() => import('@/components/Planner/BulkAssignCarDialog'));



const PlannerPage: React.FC = () => {
  const {
    t,
    currentLanguage
  } = useTranslation();
  const {
    canCreate,
    canEdit,
    canPublishTasks
  } = usePermissions();
  const {
    user
  } = useAuth();
  const {
    employees,
    loading: employeesLoading
  } = useEmployees();
  const {
    cars
  } = useCars({ plannerScope: true });
  const {
    vacations
  } = useVacations();
  const { employees: allEmployees } = useEmployeeData();
  const { selectedDepartmentId, selectedSubDepartmentId, userDepartments } = useDepartment();
  const { workHours } = useWorkHours();
  const queryClient = useQueryClient();

  const [urlParams, setUrlParams] = useSearchParams();
  const [issueFilter, setIssueFilter] = useState<OperationFilter>(() => readPlannerLocation(urlParams).issue);

  // Planner filters: employee multi-select + postcode proximity lookup
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<string[]>([]);
  const [filterPostcode, setFilterPostcode] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  
  
  
  const [viewMode, setViewMode] = useState<PlannerViewMode>(() => {
    // Listen er lærredets første visning; et valg gemt efter Tavlen kom (v2) huskes.
    if (localStorage.getItem('plannerViewMode.v2') !== '1') return 'standard';
    const saved = localStorage.getItem('plannerViewMode');
    return saved === 'board' || saved === 'compact' || saved === 'grid' || saved === 'calendar' || saved === 'map' || saved === 'standard' ? saved : 'standard';
  });
  // Use optimized assignments hook for unified data management
  const {
    assignments,
    loading,
    error,
    operationStates,
    refetch,
    createAssignment,
    updateAssignment,
    updateSeriesAssignments,
    deleteAssignment,
    deleteAssignmentsByGroupId,
    detachFromGroup,
    publishAssignment,
    publishAssignmentsByDate,
    publishAssignmentsByIds
  } = useOptimizedAssignments('all', viewMode === 'calendar' ? userDepartments.map(d => d.id) : []);
  const localAssignments = useMemo(() => assignments.filter(a => !a.departmentId || a.departmentId === selectedDepartmentId), [assignments, selectedDepartmentId]);
  const calendarAssignments = useMemo(() => sharedCalendarTasks(assignments, selectedDepartmentId, employees.map(e => e.id))
    .map(a => ({ ...a, departmentName: userDepartments.find(d => d.id === a.departmentId)?.name })), [assignments, selectedDepartmentId, employees, userDepartments]);

  // Simplified planner state management using ISO week numbers with localStorage persistence
  const [selectedWeek, setSelectedWeek] = useState(() => {
    const saved = localStorage.getItem('plannerSelectedWeek');
    return readPlannerLocation(urlParams).week ?? (saved ? parseInt(saved, 10) : getISOWeek(new Date()));
  });
  const [selectedYear, setSelectedYear] = useState(() => {
    const saved = localStorage.getItem('plannerSelectedYear');
    return readPlannerLocation(urlParams).year ?? (saved ? parseInt(saved, 10) : getISOWeekYear(new Date()));
  });
  
  // View mode state with localStorage persistence
  
  
  // Expanded days state - only today is expanded by default
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>(() => {
    const today = format(new Date(), 'yyyy-MM-dd');
    return { [today]: true };
  });
  
  // Track if all days are expanded
  const [allExpanded, setAllExpanded] = useState(false);
  
  // Handler to toggle day section expansion
  const handleToggleExpansion = useCallback((date: string) => {
    setExpandedDays(prev => ({
      ...prev,
      [date]: !(prev[date] ?? false)
    }));
  }, []);
  
  // Memoized week dates — getWeekDates is module-level cached, so the same
  // (week, year) returns the same object reference across renders.
  const weekDates = useMemo(
    () => getWeekDates(selectedWeek, selectedYear),
    [selectedWeek, selectedYear]
  );

  // Persist view mode
  useEffect(() => {
    localStorage.setItem('plannerViewMode', viewMode);
    localStorage.setItem('plannerViewMode.v2', '1');
  }, [viewMode]);
  // Genvejstaster: 1-4 skifter visning (Liste, Kalender, Tavle, Kort) (ignoreres i tekstfelter og dialoger)
  useEffect(() => {
    const modes = ['standard', 'calendar', 'board', 'map'] as const;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return;
      const idx = ['1', '2', '3', '4'].indexOf(e.key);
      if (idx >= 0 && window.innerWidth >= 768) setViewMode(modes[idx]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Persist selected week and year
  useEffect(() => {
    localStorage.setItem('plannerSelectedWeek', selectedWeek.toString());
    localStorage.setItem('plannerSelectedYear', selectedYear.toString());
    setPlannerWeek(selectedWeek, selectedYear);
  }, [selectedWeek, selectedYear]);

  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const clearSelection = useCallback(() => setSelectedIds(new Set()), []);

  const handleToggleSelect = useCallback((id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  // Clear selection when navigating to a different week
  useEffect(() => {
    clearSelection();
  }, [selectedWeek, selectedYear, clearSelection]);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentAssignment, setCurrentAssignment] = useState<Assignment | null>(null);
  const [selectedDay, setSelectedDay] = useState(todayLocalYYYYMMDD());
  const [seriesAction, setSeriesAction] = useState<{ assignment: Assignment; mode: 'edit' | 'delete' } | null>(null);
  const [editMode, setEditMode] = useState<'single' | 'series' | null>(null);
  const [formData, setFormData] = useState<Partial<Assignment>>({
    title: '',
    description: '',
    date: todayLocalYYYYMMDD(),
    ...defaultTimes(workHours, todayLocalYYYYMMDD()),
    location: '',
    car: '',
    employees: []
  });

  // Handler to expand/collapse all days
  const handleToggleAllExpanded = useCallback(() => {
    const newExpanded = !allExpanded;
    setAllExpanded(newExpanded);
    if (weekDates) {
      const newExpandedDays: Record<string, boolean> = {};
      getAllWeekDays(weekDates).forEach(dateStr => {
        newExpandedDays[dateStr] = newExpanded;
      });
      setExpandedDays(newExpandedDays);
    }
  }, [allExpanded, weekDates]);

  const weekAssignments = useMemo(() => assignmentsInWeek(localAssignments, selectedWeek, selectedYear), [localAssignments, selectedWeek, selectedYear]);
  const externalWeekAssignments = useMemo(() => assignmentsInWeek(calendarAssignments, selectedWeek, selectedYear), [calendarAssignments, selectedWeek, selectedYear]);
  const weekSummary = useMemo(() => summarizeWeek(weekAssignments, employees, cars), [weekAssignments, employees, cars]);
  const sharedWeekData = useMemo(() => ({ assignments: weekAssignments, employees, summary: weekSummary }), [weekAssignments, employees, weekSummary]);

  useEffect(() => {
    const location = readPlannerLocation(urlParams);
    if (location.week && location.year) { setSelectedWeek(location.week); setSelectedYear(location.year); }
    setIssueFilter(location.issue);
  }, [urlParams]);

  const selectIssue = useCallback((issue: OperationFilter) => {
    setIssueFilter(issue);
    setUrlParams(prev => { const next = new URLSearchParams(prev); next.set('week', String(selectedWeek)); next.set('year', String(selectedYear)); next.set('issue', issue); return next; }, { replace: true });
  }, [setUrlParams, selectedWeek, selectedYear]);
  const clearFilters = () => { selectIssue('all'); setSearchQuery(''); setSelectedEmployeeIds([]); setFilterPostcode(''); };
  const filtersActive = issueFilter !== 'all' || !!searchQuery.trim() || selectedEmployeeIds.length > 0;
  const navigateWeek = useCallback((date: Date) => {
    const week = getISOWeek(date), year = getISOWeekYear(date);
    setSelectedWeek(week); setSelectedYear(year);
    setUrlParams(prev => { const next = new URLSearchParams(prev); next.set('week', String(week)); next.set('year', String(year)); return next; }, { replace: true });
  }, [setUrlParams]);
  // Filter assignments by search query
  // Handlers — reuse memoized weekDates
  const handlePreviousWeek = useCallback(() => {
    const prevWeekStart = addWeeks(weekDates.start, -1);
    navigateWeek(prevWeekStart);
  }, [weekDates, navigateWeek]);

  const handleNextWeek = useCallback(() => {
    const nextWeekStart = addWeeks(weekDates.start, 1);
    navigateWeek(nextWeekStart);
  }, [weekDates, navigateWeek]);

  const { handlePrefetchAssignments, handleCancelPrefetch } = useAdjacentWeekPrefetch();

  // Swipe between weeks on the phone; the new week glides in from the side it came from.
  const isPhone = useIsMobile();
  const weekPanelRef = React.useRef<HTMLDivElement>(null);
  useSlideOnChange(weekPanelRef, selectedYear * 100 + selectedWeek);
  const weekSwipe = usePageSwipe({ enabled: isPhone, onLeft: handleNextWeek, onRight: handlePreviousWeek });

  const handleOpenCreateDialog = useCallback((date: string) => {
    setCurrentAssignment(null);
    setSelectedDay(date);
    setFormData({
      title: '',
      description: '',
      date,
      ...defaultTimes(workHours, date),
      location: '',
      car: '',
      employees: [],
      published: false,
      subDepartmentId: selectedSubDepartmentId || null
    });
    setIsDialogOpen(true);
  }, [selectedSubDepartmentId, workHours]);

  // "Ny opgave" in the top bar navigates here with ?new=1
  useEffect(() => {
    if (urlParams.get('new') !== '1' || !canCreate) return;
    handleOpenCreateDialog(todayLocalYYYYMMDD());
    const next = new URLSearchParams(urlParams);
    next.delete('new');
    setUrlParams(next, { replace: true });
  }, [urlParams, canCreate, handleOpenCreateDialog, setUrlParams]);

  const openEditDialogDirect = useCallback((assignment: Assignment) => {
    setCurrentAssignment(assignment);
    setSelectedDay(assignment.date);
    setFormData({
      ...assignment,
      employees: assignment.employees ? [...assignment.employees] : [],
      car: assignment.car ? (typeof assignment.car === 'string' ? assignment.car : assignment.car.id) : '',
      published: assignment.published
    });
    setIsDialogOpen(true);
  }, []);

  // Detect if assignment is part of a series — either via groupId, or via legacy fallback
  // (same case_number/title + same department + multiple dates)
  const findSeriesSiblings = useCallback((assignment: Assignment): Assignment[] => {
    if (assignment.groupId) {
      return assignments.filter(a => a.groupId === assignment.groupId && sameAssignmentScope(a, assignment));
    }
    // Legacy fallback: match on case_number first, then on title
    const key = (assignment.case_number && assignment.case_number.trim()) || assignment.title?.trim();
    if (!key) return [assignment];
    return assignments.filter(a => {
      const aKey = (a.case_number && a.case_number.trim()) || a.title?.trim();
      return aKey === key && sameAssignmentScope(a, assignment);
    });
  }, [assignments]);

  const handleOpenEditDialog = useCallback((assignment: Assignment) => {
    const siblings = findSeriesSiblings(assignment);
    // INTENTIONAL: only prompt SeriesActionDialog when siblings.length > 1.
    // A lone assignment (incl. orphaned groupId after sibling deletion) edits directly.
    if (siblings.length > 1) {
      setSeriesAction({ assignment, mode: 'edit' });
    } else {
      openEditDialogDirect(assignment);
    }
  }, [findSeriesSiblings, openEditDialogDirect]);

  const handleSubmit = async (data: Partial<Assignment>) => {
    if (import.meta.env.DEV) console.log('[PlannerPage] Form submission started with data:', data);
    try {
      if (currentAssignment?.id) {
        if (import.meta.env.DEV) console.log('[PlannerPage] Updating existing assignment:', currentAssignment.id);
        await updateAssignment(currentAssignment.id, data);
        if (import.meta.env.DEV) console.log('[PlannerPage] Assignment updated successfully');
        setCurrentAssignment(null);
        setFormData({
          title: '',
          description: '',
          date: todayLocalYYYYMMDD(),
          ...defaultTimes(workHours, todayLocalYYYYMMDD()),
          location: '',
          car: '',
          employees: [],
          published: false
        });
        setIsDialogOpen(false);
      } else {
        if (import.meta.env.DEV) console.log('[PlannerPage] Creating new assignment');
        await createAssignment(data);
        if (import.meta.env.DEV) console.log('[PlannerPage] Assignment created successfully');
        setFormData({
          title: '',
          description: '',
          date: todayLocalYYYYMMDD(),
          ...defaultTimes(workHours, todayLocalYYYYMMDD()),
          location: '',
          car: '',
          employees: [],
          published: false
        });
        setIsDialogOpen(false);
      }
    } catch (error) {
      if (import.meta.env.DEV) console.error('[PlannerPage] Operation failed:', error);
    }
  };

  const handleCopyAssignment = useCallback((assignment: Assignment) => {
    setCurrentAssignment(null);
    const today = todayLocalYYYYMMDD();
    setSelectedDay(today);
    setFormData({
      ...assignment,
      id: undefined,
      groupId: undefined,
      date: today,
      published: false,
      employees: assignment.employees ? [...assignment.employees] : [],
      car: assignment.car ? (typeof assignment.car === 'string' ? assignment.car : assignment.car.id) : ''
    });
    setIsDialogOpen(true);
  }, []);

  const { toast } = useToast();

  const handleCopyDayFromYesterday = useCopyDayFromYesterday(assignments, vacations, createAssignment);

  const sortedWeekAssignments = useMemo(() => filterPlannerAssignments(weekAssignments, weekSummary,
    { issue: issueFilter, query: searchQuery, employeeIds: selectedEmployeeIds }, employees),
    [weekAssignments, weekSummary, issueFilter, searchQuery, selectedEmployeeIds, employees]);
  // A selected issue reveals its matching days in every view, including past days.
  const visibleExpandedDays = useMemo(() => filtersActive
    ? { ...expandedDays, ...Object.fromEntries(sortedWeekAssignments.map(a => [a.date, true])) }
    : expandedDays, [expandedDays, filtersActive, sortedWeekAssignments]);
  // Define handlers that use the optimized hooks
  const [celebration, setCelebration] = useState<string | null>(null);
  const endCelebration = useCallback(() => setCelebration(null), []);
  const handlePublishDay = useCallback(async (date: string) => {
    // Whether this publish finishes the week (counted before, as the list refreshes afterwards).
    const restOfWeek = weekAssignments.filter(a => a.date !== date && !a.published).length;
    const ok = filtersActive
      ? await publishAssignmentsByIds(sortedWeekAssignments.filter(a => a.date === date && !a.published).map(a => a.id))
      : await publishAssignmentsByDate(date);
    if (ok) setCelebration(restOfWeek === 0 && !filtersActive ? (currentLanguage === 'da' ? 'Hele ugen er publiceret' : 'The whole week is published') : (currentLanguage === 'da' ? 'Dagen er publiceret' : 'The day is published'));
  }, [publishAssignmentsByDate, publishAssignmentsByIds, filtersActive, sortedWeekAssignments, weekAssignments, currentLanguage]);

  // Quick move: shift a single assignment N days with an undo toast
  const handleQuickMove = useCallback(async (assignment: Assignment, days: number) => {
    const base = assignment.date?.includes('T') ? assignment.date.split('T')[0] : assignment.date;
    if (!base) return;
    const target = new Date(`${base}T00:00:00`);
    target.setDate(target.getDate() + days);
    const newDate = format(target, 'yyyy-MM-dd');

    // updateAssignment validates title/location/times and relinks employees, so
    // pass the full assignment (with employee IDs, not display names).
    const buildPayload = (date: string): Partial<Assignment> => ({
      title: assignment.title,
      description: assignment.description,
      location: assignment.location,
      fromTime: assignment.fromTime,
      toTime: assignment.toTime,
      date,
      case_number: assignment.case_number,
      published: assignment.published,
      responsibleUserId: assignment.responsibleUserId,
      car: assignment.car,
      cars: assignment.cars,
      employees: assignment.assignedEmployees?.map(e => e.id) ?? [],
      ...(assignment.lat != null ? { lat: assignment.lat } : {}),
      ...(assignment.lng != null ? { lng: assignment.lng } : {}),
    });

    try {
      await updateAssignment(assignment.id, buildPayload(newDate));
      sonnerToast.success(
        t('ui.movedTo', { date: target.toLocaleDateString(currentLanguage === 'da' ? 'da-DK' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'short' }) }),
        {
          duration: 6000,
          action: {
            label: t('ui.undo'),
            onClick: () => {
              updateAssignment(assignment.id, buildPayload(base)).catch(() => {
                sonnerToast.error(t('ui.undoMoveFailed'));
              });
            },
          },
        }
      );
    } catch (err) {
      sonnerToast.error(t('ui.moveFailed'));
      if (import.meta.env.DEV) console.error('[PlannerPage] Quick move failed:', err);
    }
  }, [updateAssignment, t, currentLanguage]);

  const plannerActions = useMemo(() => ({ quickMove: handleQuickMove }), [handleQuickMove]);

  // Calendar gestures use the same scoped mutation and form/series decisions as ordinary edits.
  const calendarContext = React.useRef({ assignments, selectedDepartmentId, selectedSubDepartmentId, userId: user?.id, canEdit });
  calendarContext.current = { assignments, selectedDepartmentId, selectedSubDepartmentId, userId: user?.id, canEdit };
  const handleCalendarChange = useCallback(async (task: Assignment, change: CalendarChange) => {
    if (!canEdit || !selectedDepartmentId || operationStates[task.id]) return;
    const original = assignments.find(a => a.id === task.id);
    if (!original || calendarEmployeeIds(original).length !== 1) {
      sonnerToast.warning(t('planner.calendarDrag.multipleEmployees')); return;
    }
    const scope = { department: selectedDepartmentId, subDepartment: selectedSubDepartmentId, userId: user?.id };
    const sameScope = () => calendarContext.current.canEdit && calendarContext.current.selectedDepartmentId === scope.department && calendarContext.current.selectedSubDepartmentId === scope.subDepartment && calendarContext.current.userId === scope.userId;
    const employee = employees.find(e => e.id === change.employeeId);
    if (!employee || change.fromTime >= change.toTime) return;
    const proposal = calendarPayload(original, change);
    const sourceDepartmentId = original.departmentId ?? selectedDepartmentId;
    // Check destination employee eligibility in the original department, not the viewing department.
    const eligibility = await supabase.rpc('list_department_absent_user_ids', { _department_id: sourceDepartmentId, _date: original.date });
    if (eligibility.error || !sameScope()) { sonnerToast.error(t('planner.calendarDrag.availabilityFailed')); return; }
    if (eligibility.data?.some(e => e.user_id === employee.id)) { sonnerToast.warning(t('planner.conflicts.absenceBlockDescription')); return; }
    const membership = await supabase.from('user_access').select('user_id').eq('department_id', sourceDepartmentId).eq('user_id', employee.id);
    if (membership.error || !sameScope()) { sonnerToast.error(t('planner.calendarDrag.availabilityFailed')); return; }
    if (change.employeeId !== calendarEmployeeIds(original)[0] && !membership.data?.length) {
      sonnerToast.warning(t('planner.calendarDrag.availabilityFailed')); return;
    }
    if (findSeriesSiblings(original).length > 1) {
      sonnerToast.info(t('planner.calendarDrag.seriesReview'));
      handleOpenEditDialog(proposal); return;
    }
    // Fail closed if training availability cannot be read. No new write path or permissions.
    const training = await queryClient.fetchQuery({
      queryKey: ['calendar-training', sourceDepartmentId, employee.id, original.date],
      queryFn: async () => {
        const { data, error } = await supabase.from('trainings').select('user_id')
          .eq('department_id', sourceDepartmentId).eq('user_id', employee.id)
          .lte('start_date', original.date).gte('end_date', original.date);
        if (error) throw error;
        return data ?? [];
      }, staleTime: 0,
    }).catch(() => { sonnerToast.error(t('planner.calendarDrag.availabilityFailed')); return null; });
    if (!training || !sameScope()) return;
    const absence = vacations.some(v => v.user_id === employee.id && v.status === 'approved' && v.start_date <= original.date && v.end_date >= original.date &&
      (v.request_type !== 'partial_day' || !v.start_time || !v.end_time || timesOverlap(change.fromTime, change.toTime, v.start_time.slice(0, 5), v.end_time.slice(0, 5))));
    if (employee.onLeave || employee.status === 'on_leave' || isTemporaryExpiredOn(employee, original.date) || training.length || absence) {
      sonnerToast.warning(t('planner.conflicts.absenceBlockDescription')); return;
    }
    const conflicts = computeConflicts([...assignments.filter(a => a.id !== original.id), { ...proposal, assignedEmployees: [{ id: employee.id, name: employee.name, email: employee.email }] }], employees, cars).byAssignment.get(original.id);
    if (conflicts?.length) {
      sonnerToast.warning(t('planner.calendarDrag.conflictReview'));
      openEditDialogDirect(proposal); return;
    }
    // Re-read after async availability so a concurrent edit cannot silently overwrite the source.
    const latest = calendarContext.current.assignments.find(a => a.id === original.id);
    if (!latest || latest.updatedAt !== original.updatedAt || latest.fromTime !== original.fromTime || latest.toTime !== original.toTime || calendarEmployeeIds(latest).join() !== calendarEmployeeIds(original).join()) {
      sonnerToast.warning(t('planner.calendarDrag.changed')); return;
    }
    await updateAssignment(original.id, proposal);
    sonnerToast.success(t('planner.calendarDrag.saved'), { duration: 6000, action: { label: t('planner.undo'), onClick: async () => {
      const current = calendarContext.current.assignments.find(a => a.id === original.id);
      if (!sameScope() || !current || current.fromTime.slice(0, 5) !== change.fromTime || current.toTime.slice(0, 5) !== change.toTime || calendarEmployeeIds(current).join() !== change.employeeId) {
        sonnerToast.warning(t('planner.calendarDrag.changed')); return;
      }
      try { await updateAssignment(original.id, calendarPayload(current, { fromTime: original.fromTime, toTime: original.toTime, employeeId: calendarEmployeeIds(original)[0] })); }
      catch { sonnerToast.error(t('ui.undoMoveFailed')); }
    } } });
  }, [canEdit, selectedDepartmentId, selectedSubDepartmentId, operationStates, assignments, user?.id, employees, vacations, cars, findSeriesSiblings, handleOpenEditDialog, openEditDialogDirect, updateAssignment, queryClient, t]);



  const handleDeleteAssignment = useCallback(async (id: string) => {
    const assignment = assignments.find(a => a.id === id);
    if (!assignment) return;
    const siblings = findSeriesSiblings(assignment);
    // INTENTIONAL: only prompt SeriesActionDialog when siblings.length > 1.
    // A lone assignment deletes directly without the series prompt.
    if (siblings.length > 1) {
      setSeriesAction({ assignment, mode: 'delete' });
    } else {
      await deleteAssignment(id);
    }
  }, [deleteAssignment, assignments, findSeriesSiblings]);

  // Backfill group_id for legacy series (where group_id is NULL but case_number/title matches)
  const ensureGroupId = useCallback(async (assignment: Assignment): Promise<string | null> => {
    if (assignment.groupId) return assignment.groupId;
    const siblings = findSeriesSiblings(assignment);
    if (siblings.length <= 1) return null;
    const newGroupId = crypto.randomUUID();
    const ids = siblings.map(s => s.id);
    const { error } = await supabase
      .from('assignments')
      .update({ group_id: newGroupId, updated_at: new Date().toISOString() })
      .in('id', ids);
    if (error) {
      if (import.meta.env.DEV) console.error('[PlannerPage] Failed to backfill group_id:', error);
      return null;
    }
    await refetch();
    return newGroupId;
  }, [findSeriesSiblings, refetch]);

  // Series action handlers
  const handleSeriesSingleDay = useCallback(async () => {
    if (!seriesAction) return;
    const { assignment, mode } = seriesAction;
    setSeriesAction(null);

    if (mode === 'delete') {
      await deleteAssignment(assignment.id);
    } else {
      // Detach from group then open edit dialog as single
      if (assignment.groupId) {
        await detachFromGroup(assignment.id);
      }
      setEditMode('single');
      openEditDialogDirect({ ...assignment, groupId: undefined });
    }
  }, [seriesAction, deleteAssignment, detachFromGroup, openEditDialogDirect]);

  const handleSeriesEntireSeries = useCallback(async () => {
    if (!seriesAction) return;
    const { assignment, mode } = seriesAction;
    setSeriesAction(null);

    // Backfill group_id for legacy data so series operations work
    const groupId = await ensureGroupId(assignment);

    if (mode === 'delete') {
      if (groupId) {
        await deleteAssignmentsByGroupId(groupId);
      } else {
        await deleteAssignment(assignment.id);
      }
    } else {
      // Open edit dialog for the clicked assignment in series mode
      setEditMode('series');
      openEditDialogDirect({ ...assignment, groupId: groupId || assignment.groupId });
    }
  }, [seriesAction, deleteAssignmentsByGroupId, deleteAssignment, ensureGroupId, openEditDialogDirect]);

  const handlePublishAssignment = useCallback(async (id: string) => {
    await publishAssignment(id);
  }, [publishAssignment]);

  const handleEmployeeToggle = useCallback((employeeId: string) => {
    if (import.meta.env.DEV) console.log('[PlannerPage] Employee toggled:', employeeId);
    
    if (!employeeId || employeeId.trim() === '') {
      if (import.meta.env.DEV) console.warn('[PlannerPage] Invalid employee ID provided');
      return;
    }

    setFormData(prev => {
      const currentEmployees = prev.employees || [];
      if (import.meta.env.DEV) console.log('[PlannerPage] Current employees before toggle:', currentEmployees);
      
      let newEmployees;
      
      if (currentEmployees.includes(employeeId)) {
        newEmployees = currentEmployees.filter(id => id !== employeeId);
        if (import.meta.env.DEV) console.log('[PlannerPage] Removing employee:', employeeId);
      } else {
        newEmployees = [...currentEmployees, employeeId];
        if (import.meta.env.DEV) console.log('[PlannerPage] Adding employee:', employeeId);
      }
      
      if (import.meta.env.DEV) console.log('[PlannerPage] New employees array:', newEmployees);
      
      return {
        ...prev,
        employees: newEmployees
      };
    });
  }, []);


  // ---- Lærredets Tavle og Kort ----
  const da = currentLanguage === 'da';
  const todayStr = todayLocalYYYYMMDD();
  const { trainingRangesByUser } = useActiveTrainingsForRange(weekDates.startStr, weekDates.endStr);
  const { sickIds, canSeeSickReason } = useSickToday();
  const boardDays = useMemo(() => {
    const all = Array.from({ length: 7 }, (_, i) => format(addDays(weekDates.start, i), 'yyyy-MM-dd'));
    return all.filter((d, i) => i < 5 || weekAssignments.some(a => a.date === d));
  }, [weekDates, weekAssignments]);
  const carById = useMemo(() => new Map((cars || []).map(c => [c.id, c])), [cars]);
  const carLabelsOf = useCallback((a: Assignment) => {
    const ids = [...new Set([...(a.cars ?? []), typeof a.car === 'string' ? a.car : a.car?.id].filter(Boolean) as string[])];
    return ids.map(id => { const c = carById.get(id); return c ? (c.car_number ? `BIL ${String(c.car_number).replace(/^bil\s*/i, '')}` : c.name) : null; }).filter(Boolean) as string[];
  }, [carById]);
  const carLabel = useCallback((a: Assignment) => carLabelsOf(a)[0] ?? null, [carLabelsOf]);
  const boardRows = useMemo(() => {
    const people = selectedEmployeeIds.length ? employees.filter(e => selectedEmployeeIds.includes(e.id)) : employees;
    const rows = buildBoard({ employees: people, assignments: sortedWeekAssignments, days: boardDays, vacations, trainingRanges: trainingRangesByUser,
      sickToday: sickIds, canSeeSickReason, today: todayStr, conflictIds: new Set(weekSummary.conflictMap.keys()), da, workHours });
    return filtersActive ? rows.filter(r => r.cells.some(c => c.tasks.length)) : rows;
  }, [employees, selectedEmployeeIds, sortedWeekAssignments, boardDays, vacations, trainingRangesByUser, sickIds, canSeeSickReason, todayStr, weekSummary, da, filtersActive, workHours]);
  const focusDay = boardDays.includes(todayStr) ? todayStr : boardDays[0];
  const { crossBusyByDate } = useCrossSubDeptBusy({ weekDates });
  const dailyResources = useMemo(() => ({ employees, assignments: weekAssignments, vacations, cars: cars || [], crossBusyByDate }),
    [employees, weekAssignments, vacations, cars, crossBusyByDate]);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [mapDay, setMapDay] = useState<string | null>(null);
  const selectedTask = useMemo(() => (selectedTaskId ? weekAssignments.find(a => a.id === selectedTaskId) ?? null : null), [selectedTaskId, weekAssignments]);
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.('(min-width: 1280px)').matches);
  useEffect(() => {
    const m = window.matchMedia?.('(min-width: 1280px)'); if (!m) return;
    const on = () => setWide(m.matches); m.addEventListener('change', on); return () => m.removeEventListener('change', on);
  }, []);
  const panel = selectedTask && (
    <PlannerTaskPanel assignment={selectedTask} conflicts={weekSummary.conflictMap.get(selectedTask.id) ?? []} carLabels={carLabelsOf(selectedTask)}
      canEdit={canEdit} canPublish={canPublishTasks}
      onEdit={() => handleOpenEditDialog(selectedTask)} onCopy={canCreate ? () => handleCopyAssignment(selectedTask) : undefined}
      onPublish={() => handlePublishAssignment(selectedTask.id)} onDelete={canEdit ? () => { void handleDeleteAssignment(selectedTask.id); setSelectedTaskId(null); } : undefined}
      onClose={() => setSelectedTaskId(null)} />
  );
  const issueChips = (
    <div role="group" aria-label={da ? 'Vis opgaver' : 'Show tasks'} className="flex flex-wrap items-center gap-1.5">
      {([
        { key: 'all', label: da ? `Alle i ${userDepartments.find(d => d.id === selectedDepartmentId)?.name ?? 'afdelingen'}` : 'All', n: null },
        { key: 'drafts', label: da ? 'Ikke publiceret' : 'Not published', n: weekSummary.drafts },
        { key: 'unassigned', label: da ? 'Uden medarbejder' : 'No employee', n: weekSummary.unassigned },
        { key: 'conflicts', label: da ? 'Konflikter' : 'Conflicts', n: weekSummary.conflicts },
      ] as const).map(c => {
        const on = issueFilter === c.key;
        return (
          <button key={c.key} type="button" aria-pressed={on} onClick={() => selectIssue(c.key)}
            className={cn('inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors',
              on ? 'bg-foreground text-background' : 'bg-card text-foreground shadow-flade hover:bg-muted')}>
            {c.label}
            {c.n !== null && <span className={cn('min-w-[18px] rounded-full px-1 text-center text-[11px] font-bold tabular-nums',
              c.key === 'conflicts' && c.n > 0 ? 'bg-destructive text-destructive-foreground' : on ? 'bg-background/20' : 'bg-muted text-muted-foreground')}>{c.n}</span>}
          </button>
        );
      })}
      {viewMode === 'board' && (
        <span className="ml-1 hidden flex-wrap gap-3 text-xs text-muted-foreground xl:flex">
          <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-3.5 rounded-[3px] border-[1.5px] border-dashed border-muted-foreground/60" />{da ? 'Ikke publiceret' : 'Not published'}</span>
          <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 rounded-full bg-warning" />{da ? 'Over 85 % booket' : 'Over 85 % booked'}</span>
          <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 rounded-full bg-destructive" />{da ? 'Konflikt' : 'Conflict'}</span>
        </span>
      )}
    </div>
  );

  const handleShowOnScreen = () => {
    const today = todayLocalYYYYMMDD();
    const params = new URLSearchParams({
      date: today,
      t: String(Date.now()),
      source: 'button',
    });
    if (selectedDepartmentId) params.set('departmentId', selectedDepartmentId);
    if (selectedSubDepartmentId) params.set('subDepartmentId', selectedSubDepartmentId);
    const screenUrl = `/screen-display?${params.toString()}`;
    window.open(screenUrl, '_blank', 'fullscreen=yes');
  };

  // operationStates uses the shared AssignmentOperationState contract
  // ('publishing' | 'deleting' | 'updating' | null) — no conversion needed.

  // NOTE: We intentionally do NOT return a full-page skeleton while loading.
  // Swapping the whole page caused large layout shifts (CLS ~0.7 on /planner).
  // The header renders immediately and only the content area shows the skeleton.

  
  return (
    <DataFetchErrorBoundary>
    <PlannerResourcesProvider value={dailyResources}>
    <div className="min-h-dvh w-full">
      <div className="w-full px-3 sm:px-6 lg:px-8 xl:px-12 py-3 sm:py-5 space-y-3 sm:space-y-4">
        {/* Clean Header — Apple/Arc style */}
        <PlannerHeader
          selectedWeek={selectedWeek}
          selectedYear={selectedYear}
          weekDates={weekDates}
          viewMode={viewMode}
          setViewMode={setViewMode}
          handlePreviousWeek={handlePreviousWeek}
          handleNextWeek={handleNextWeek}
          onCurrentWeek={() => navigateWeek(new Date())}
          handlePrefetchAssignments={handlePrefetchAssignments}
          handleCancelPrefetch={handleCancelPrefetch}
          handleShowOnScreen={handleShowOnScreen}
          handleOpenCreateDialog={handleOpenCreateDialog}
          chips={issueChips}
          filters={<PlannerFilterBar
          employees={employees}
          selectedEmployeeIds={selectedEmployeeIds}
          onSelectedEmployeeIdsChange={setSelectedEmployeeIds}
          postcode={filterPostcode}
          onPostcodeChange={setFilterPostcode}
          weekAssignments={weekAssignments}
          weekDates={weekDates}
          showProximity={canCreate || canPublishTasks}
          query={searchQuery}
          onQueryChange={setSearchQuery}
          onClearAll={clearFilters}
          additionalFiltersActive={issueFilter !== 'all'}
        />}
        />

        {/* Quick sub-department switch, so users don't have to go via the dashboard */}
        <SubDepartmentQuickSwitcher showDepartments />



        {/* Main Content — skeleton reserves the same vertical space as the week list */}
        <div ref={weekPanelRef} {...weekSwipe}>

        {error ? (<div role="alert" className="border border-destructive p-4"><p>{t('planner.operationsOverview.error')}</p><Button variant="outline" onClick={() => refetch()}>{t('planner.operationsOverview.retry')}</Button></div>) : loading ? (
          <div aria-label={`${t('common.loading')}...`}>
            <ListSkeleton rowCount={5} rowHeight={168} variant="card" className="p-0 sm:p-0" />
          </div>
        ) : viewMode === 'board' || viewMode === 'map' ? (
          <div className={cn('grid items-start gap-4', wide && selectedTask && 'grid-cols-[minmax(0,1fr)_22rem]')}>
            <div className="min-w-0 space-y-4">
              {viewMode === 'board' ? (
                <>
                  {boardRows.length ? (
                    <PlannerBoard rows={boardRows} days={boardDays} today={todayStr} selectedId={selectedTaskId} onSelect={a => setSelectedTaskId(a.id)}
                      onCreate={canCreate ? handleOpenCreateDialog : undefined} carLabel={carLabel} roleLabel={r => t(`employees.${r}`)} />
                  ) : (
                    <div className="facet-card p-8 text-center text-sm text-muted-foreground">
                      {da ? 'Ingen opgaver matcher filtrene.' : 'No tasks match the filters.'}
                      {filtersActive && <Button variant="link" onClick={clearFilters}>{da ? 'Ryd filtre' : 'Clear filters'}</Button>}
                    </div>
                  )}
                </>
              ) : (
                <PlannerMapView days={boardDays} day={mapDay && boardDays.includes(mapDay) ? mapDay : focusDay} onDayChange={setMapDay} assignments={sortedWeekAssignments}
                  selectedId={selectedTaskId} onSelect={a => setSelectedTaskId(a.id)} nowMin={new Date().getHours() * 60 + new Date().getMinutes()} da={da} />
              )}
            </div>
            {wide && panel && <div className="sticky top-20">{panel}</div>}
          </div>
        ) : (
          <PlannerWeekDataProvider value={sharedWeekData}><PlannerActionsProvider value={plannerActions}>
            <PlannerContent 
              weekAssignments={sortedWeekAssignments} 
              allAssignments={assignments}
              calendarAssignments={externalWeekAssignments}
              operationStates={operationStates}
              expandedDays={visibleExpandedDays}
              resourceAssignments={weekAssignments}
              filtersActive={filtersActive}
              onClearFilters={clearFilters}
              onToggleExpansion={handleToggleExpansion}
              onEditAssignment={handleOpenEditDialog} 
              onCalendarChange={handleCalendarChange}
              onDeleteAssignment={handleDeleteAssignment} 
              onPublishAssignment={handlePublishAssignment} 
              onPublishDay={handlePublishDay} 
              onCreateAssignment={handleOpenCreateDialog} 
              onCopyAssignment={handleCopyAssignment} 
              onCopyDayFromYesterday={handleCopyDayFromYesterday}
              selectedWeek={selectedWeek} 
              onPreviousWeek={handlePreviousWeek}
              onNextWeek={handleNextWeek}
              selectedYear={selectedYear} 
              weekDates={weekDates}
              viewMode={viewMode as 'standard' | 'compact' | 'grid' | 'calendar'}
              selectedIds={selectedIds}
              selectionActive={selectedIds.size > 0}
              onToggleSelect={handleToggleSelect}
              allExpanded={allExpanded}
              onToggleAllExpanded={handleToggleAllExpanded}
              employees={employees || []}
              cars={cars || []}
            />
          </PlannerActionsProvider></PlannerWeekDataProvider>
        )}
        </div>


        <Sheet open={!wide && !!panel && (viewMode === 'board' || viewMode === 'map')} onOpenChange={o => { if (!o) setSelectedTaskId(null); }}>
          <SheetContent side="right" className="w-full overflow-y-auto p-0 sm:max-w-md [&>button]:hidden">
            <SheetTitle className="sr-only">{selectedTask?.title}</SheetTitle>
            {!wide && panel}
          </SheetContent>
        </Sheet>

        <PublishCelebration message={celebration} onDone={endCelebration} />

        {/* Assignment Dialog */}
        {isDialogOpen && (
          <Suspense fallback={null}>
            <PlannerDialogContainer 
              isDialogOpen={isDialogOpen} 
              onClose={() => { setIsDialogOpen(false); setEditMode(null); }} 
              onSubmit={handleSubmit} 
              onSubmitSeries={updateSeriesAssignments}
              onDetachFromGroup={detachFromGroup}
              editMode={editMode}
              currentAssignment={currentAssignment} 
              selectedDay={selectedDay} 
              formData={formData} 
              setFormData={setFormData} 
              employees={employees}
              employeesLoading={employeesLoading}
              cars={cars} 
              vacations={vacations} 
              assignments={assignments} 
              onEmployeeToggle={handleEmployeeToggle} 
            />
          </Suspense>
        )}

        {/* Series Action Dialog */}
        {seriesAction && (
          <Suspense fallback={null}>
            <SeriesActionDialog
              open={!!seriesAction}
              onOpenChange={(open) => { if (!open) setSeriesAction(null); }}
              mode={seriesAction?.mode || 'edit'}
              onSingleDay={handleSeriesSingleDay}
              onEntireSeries={handleSeriesEntireSeries}
            />
          </Suspense>
        )}

        <PlannerBulkActions
          selectedIds={selectedIds}
          clearSelection={clearSelection}
          weekAssignments={weekAssignments}
          refetch={refetch}
          deleteAssignment={deleteAssignment}
        />
      </div>
    </div>
    </PlannerResourcesProvider>
    </DataFetchErrorBoundary>
  );
};

export default PlannerPage;
