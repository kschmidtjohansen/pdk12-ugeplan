import type { ToastActionElement } from '@/components/ui/toast';
import { useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useDepartment } from '@/context/DepartmentContext';
import { OptimizedAssignmentService, OptimizedAssignmentData } from '@/services/optimizedAssignmentService';
import { Assignment } from '@/types/assignment';
import { Employee } from '@/types/employee';
import { useToast } from '@/hooks/use-toast';
import { ToastAction } from '@/components/ui/toast';
import { useTranslation } from '@/context/TranslationContext';
import { sanitizeUUIDForDB } from '@/utils/uuidValidation';
import { useEmployeeData } from '@/hooks/employee/useEmployeeData';
import { resolveEmployeeDisplayName } from '@/utils/people';
import { PlannerChangeLogger } from '@/services/plannerChangeLogger';
import { supabase } from '@/integrations/supabase/client';
import { subscribeToTables, RealtimePayload } from '@/lib/realtimeChannels';
import { notifyOwnAction } from '@/lib/realtimeUtils';
import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

export type FilterType = 'all' | 'published' | 'unpublished' | 'user';
export type AssignmentFilter = FilterType; // Export for compatibility

// Module-level guard: prevents the same assignment from being saved twice in
// parallel (e.g. double-invoked submit), which would otherwise fire duplicate
// toasts and duplicate change-log entries. Shared across hook instances.
const inFlightUpdates = new Set<string>();

// Single, type-safe contract for per-assignment operation feedback, shared by
// AssignmentCard, CompactAssignmentRow, DaySection and PlannerContent.
// `null` means no operation in progress.
export type AssignmentOperationState = 'publishing' | 'deleting' | 'updating' | null;

interface UseOptimizedAssignmentsResult {
  assignments: Assignment[];
  loading: boolean;
  error: Error | null;
  operationStates: Record<string, AssignmentOperationState>;
  refetch: () => Promise<void>;
  createAssignment: (data: Partial<Assignment>) => Promise<void>;
  updateAssignment: (id: string, data: Partial<Assignment>) => Promise<void>;
  updateSeriesAssignments: (groupId: string, data: Partial<Assignment>) => Promise<void>;
  deleteAssignment: (id: string) => Promise<void>;
  deleteAssignmentsByGroupId: (groupId: string) => Promise<void>;
  detachFromGroup: (id: string) => Promise<boolean>;
  publishAssignment: (id: string) => Promise<void>;
  /** Resolves true when the day was published (errors are shown as a toast and resolve false). */
  publishAssignmentsByDate: (date: string) => Promise<boolean>;
  publishAssignmentsByIds: (ids: string[]) => Promise<boolean>;
  setAssignments: React.Dispatch<React.SetStateAction<Assignment[]>>;
}

// Helper function to convert OptimizedAssignmentData to Assignment
const convertToAssignment = (
  data: OptimizedAssignmentData,
  allEmployees: Employee[] = [],
  profileFallback?: Map<string, { name: string; email: string }>
): Assignment => {
  const employees = data.assignment_employees?.map(emp => emp.user_id).filter(Boolean) || [];
  
  const assignedEmployees = data.assignment_employees?.map(emp => {
    const userId = emp.user_id;
    const profile = emp.profiles as { name?: string; email?: string } | null;
    const fallback = userId ? profileFallback?.get(userId) : undefined;
    const profileName = profile?.name || fallback?.name || '';
    const profileEmail = profile?.email || fallback?.email || '';
    
    
    const displayName = resolveEmployeeDisplayName({
      id: userId,
      name: profileName,
      email: profileEmail
    }, allEmployees);
    
    return {
      id: userId,
      name: displayName,
      email: profileEmail
    };
  }).filter(emp => emp?.id) || [];
  
  let cars: string[] = [];
  let firstCar = '';
  
  if (data.assignment_cars && data.assignment_cars.length > 0) {
    cars = data.assignment_cars.map(car => car.id);
    firstCar = cars[0] || '';
  } else if (data.car_ids && Array.isArray(data.car_ids) && data.car_ids.length > 0) {
    cars = data.car_ids;
    firstCar = cars[0] || '';
  } else if (data.car_id) {
    cars = [data.car_id];
    firstCar = data.car_id;
  }

  return {
    id: data.id,
    title: data.title,
    description: data.description || '',
    date: data.assignment_date,
    fromTime: data.from_time,
    toTime: data.to_time,
    location: data.location,
    type: data.type,
    published: data.published,
    responsibleUserId: data.responsible_user_id || undefined,
    employees: employees,
    assignedEmployees: assignedEmployees,
    car: firstCar,
    cars: cars,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    responsibleUser: data.responsible_user,
    case_number: data.case_number,
    groupId: data.group_id || undefined,
    departmentId: data.department_id ?? null,
    subDepartmentId: data.sub_department_id ?? null,
    lat: data.lat ?? undefined,
    lng: data.lng ?? undefined
  };
};

export interface FetchAssignmentsForQueryArgs {
  userId: string | undefined;
  userRole: string | undefined;
  userEmail: string | undefined;
  filter: FilterType;
  selectedDepartmentId: string | null | undefined;
  selectedSubDepartmentId: string | null | undefined;
  allEmployees: Employee[];
}

export const fetchAssignmentsForQuery = async ({
  userId,
  userRole,
  userEmail,
  filter,
  selectedDepartmentId,
  selectedSubDepartmentId,
  allEmployees,
}: FetchAssignmentsForQueryArgs): Promise<Assignment[]> => {
  if (!userId || !userRole) return [];

  // Multi-tenant guard: never fetch without a resolved department (demo user excepted),
  // otherwise assignments from every department would be merged together.
  if (!selectedDepartmentId && userEmail !== 'test@polygongroup.com') {
    if (import.meta.env.DEV) console.warn('[useOptimizedAssignments] No department selected — skipping fetch');
    return [];
  }

  if (import.meta.env.DEV) console.log(`[useOptimizedAssignments] Fetching assignments with filter: ${filter}, department: ${selectedDepartmentId}, subDepartment: ${selectedSubDepartmentId ?? 'none'}`);

  let result: OptimizedAssignmentData[];

  switch (filter) {
    case 'all':
      result = await OptimizedAssignmentService.fetchAllAssignments(userRole, userEmail, selectedDepartmentId, selectedSubDepartmentId);
      break;
    case 'published':
      result = await OptimizedAssignmentService.fetchAllPublishedAssignments(userEmail, selectedDepartmentId, selectedSubDepartmentId);
      break;
    case 'unpublished':
      result = await OptimizedAssignmentService.fetchUnpublishedAssignments(userId, userRole, userEmail, selectedDepartmentId, selectedSubDepartmentId);
      break;
    case 'user':
      result = await OptimizedAssignmentService.fetchUserAssignments(userId, userRole, userEmail, selectedDepartmentId, selectedSubDepartmentId);
      break;
    default:
      result = [];
  }

  // Sikkerhedsnet: hvis en opgave har medarbejder-id'er uden navn, slås navnene op samlet.
  const missingNameIds = new Set<string>();
  result.forEach(data => {
    data.assignment_employees?.forEach((emp: { user_id: string; profiles: { name?: string } | null }) => {
      const name = emp?.profiles?.name;
      if (emp?.user_id && (!name || !String(name).trim())) missingNameIds.add(emp.user_id);
    });
  });

  let profileFallback: Map<string, { name: string; email: string }> | undefined;
  if (missingNameIds.size > 0) {
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, name, email')
      .in('id', Array.from(missingNameIds));

    if (profilesError) {
      if (import.meta.env.DEV) console.warn('[useOptimizedAssignments] Kunne ikke hente manglende profilnavne:', profilesError);
    } else if (profiles) {
      profileFallback = new Map(
        profiles.map(p => [p.id, { name: p.name || '', email: p.email || '' }])
      );
    }
  }

  if (import.meta.env.DEV) {
    const withTeam = result.filter(a => (a.assignment_employees?.length || 0) > 0).length;
    console.log('[useOptimizedAssignments] Diagnose:', {
      assignments: result.length,
      medOpgaveHold: withTeam,
      manglendeNavne: missingNameIds.size,
      medarbejderlisteStr: allEmployees.length,
    });
  }

  return result.map(data => {
    try {
      return { ...convertToAssignment(data, allEmployees, profileFallback), departmentId: selectedDepartmentId ?? null };
    } catch (conversionError) {
      if (import.meta.env.DEV) console.error('[useOptimizedAssignments] Error converting assignment:', conversionError);
      return {
        id: data.id || 'unknown',
        title: data.title || 'Unknown Assignment',
        description: data.description || '',
        date: data.assignment_date || '',
        fromTime: data.from_time || '08:00',
        toTime: data.to_time || '16:00',
        location: data.location || '',
        type: data.type,
        published: data.published || false,
        responsibleUserId: data.responsible_user_id,
        employees: [],
        assignedEmployees: [],
        car: '',
        cars: [],
        createdAt: data.created_at || '',
        updatedAt: data.updated_at || '',
        responsibleUser: data.responsible_user
      };
    }
  });
};

export const useOptimizedAssignments = (filter: FilterType = 'all', calendarDepartmentIds: string[] = []): UseOptimizedAssignmentsResult => {
  const { user, isAuthenticated, authReady } = useAuth();
  const { selectedDepartmentId, selectedSubDepartmentId } = useDepartment();
  const { toast } = useToast();
  const { t } = useTranslation();
  const { employees: allEmployees } = useEmployeeData();
  const queryClient = useQueryClient();
  const [operationStates, setOperationStates] = useState<Record<string, AssignmentOperationState>>({});
  
  // Local override state for optimistic updates
  const [localAssignments, setLocalAssignments] = useState<Assignment[] | null>(null);

  const setOperationState = useCallback((id: string, state: AssignmentOperationState) => {
    setOperationStates(prev => ({ ...prev, [id]: state }));
  }, []);

  const sourceDepartmentsKey = [...new Set(calendarDepartmentIds)].sort().join(',');
  const queryKey = ['assignments', user?.id, user?.role, filter, selectedDepartmentId, selectedSubDepartmentId, sourceDepartmentsKey];
  useEffect(() => { setLocalAssignments(null); }, [selectedDepartmentId, selectedSubDepartmentId, sourceDepartmentsKey, user?.id]);

  const fetchAssignmentsFn = async (): Promise<Assignment[]> => {
    const local = await fetchAssignmentsForQuery({
      userId: user?.id,
      userRole: user?.role,
      userEmail: user?.email,
      filter,
      selectedDepartmentId,
      selectedSubDepartmentId,
      allEmployees,
    });
    if (!selectedDepartmentId || user?.email === 'test@polygongroup.com') return local;
    const external = await Promise.all(sourceDepartmentsKey.split(',').filter(id => id && id !== selectedDepartmentId).map(async departmentId => {
      // Existing source-department RPC enforces the caller's access; no busy RPC is promoted to editable data.
      const { data: subDepartments, error } = await supabase.from('sub_departments').select('id').eq('department_id', departmentId);
      if (error) throw error;
      const scopes: (string | null)[] = [null, ...(subDepartments ?? []).map(sd => sd.id)];
      const tasks = await Promise.all(scopes.map(subDepartmentId => fetchAssignmentsForQuery({ userId: user?.id, userRole: user?.role, userEmail: user?.email,
        filter, selectedDepartmentId: departmentId, selectedSubDepartmentId: subDepartmentId, allEmployees })));
      return tasks.flat();
    }));
    return [...new Map([...local, ...external.flat()].map(task => [task.id, task])).values()];
  };

  const { data: queryData, isLoading, error: queryError, refetch: queryRefetch } = useQuery({
    queryKey,
    queryFn: fetchAssignmentsFn,
    enabled: authReady && isAuthenticated && !!user?.id && !!user?.role && (user?.email === 'test@polygongroup.com' || !!selectedDepartmentId),
    staleTime: 5 * 60 * 1000, // 5 min
    gcTime: 10 * 60 * 1000, // 10 min
  });

  // Use local override if set, otherwise use query data
  const assignments = localAssignments ?? queryData ?? [];

  // Clear local override when query data updates (from server)
  const prevQueryDataRef = useRef(queryData);
  useEffect(() => {
    if (queryData !== prevQueryDataRef.current) {
      prevQueryDataRef.current = queryData;
      setLocalAssignments(null);
    }
  }, [queryData]);

  // setAssignments sets local override for optimistic UI
  const setAssignments: React.Dispatch<React.SetStateAction<Assignment[]>> = useCallback((action) => {
    setLocalAssignments(prev => {
      const current = prev ?? queryData ?? [];
      return typeof action === 'function' ? action(current) : action;
    });
  }, [queryData]);

  const refetch = useCallback(async () => {
    setLocalAssignments(null);
    await queryRefetch();
  }, [queryRefetch]);

  // Realtime subscription for assignments + assignments_employees tables
  const realtimeThrottleRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (user?.email === 'test@polygongroup.com' || !isAuthenticated || !user?.id) return;

    let isMounted = true;

    // Adaptive burst debounce: a single change syncs after 500 ms; during bursts
    // (>3 events/sec) we wait for quiet, but never longer than 2.5 s in total.
    let burstStart = 0;
    let burstCount = 0;

    // Surgical in-memory patch so only the affected day(s) re-render instantly.
    const patchCache = (table: string, payload: RealtimePayload) => {
      if (table !== 'assignments') return;
      const oldRow = payload?.old;
      const newRow = payload?.new;
      queryClient.setQueriesData<Assignment[]>({ queryKey: ['assignments'] }, (prev) => {
        if (!Array.isArray(prev)) return prev;
        if (payload?.eventType === 'DELETE' && oldRow?.id) {
          return prev.some(a => a.id === oldRow.id) ? prev.filter(a => a.id !== oldRow.id) : prev;
        }
        if (payload?.eventType === 'UPDATE' && newRow?.id) {
          const idx = prev.findIndex(a => a.id === newRow.id);
          if (idx === -1) return prev;
          const cur = prev[idx];
          const next: Assignment = {
            ...cur,
            date: newRow.assignment_date ?? cur.date,
            fromTime: newRow.from_time ? String(newRow.from_time).slice(0, 5) : cur.fromTime,
            toTime: newRow.to_time ? String(newRow.to_time).slice(0, 5) : cur.toTime,
            title: newRow.title ?? cur.title,
            location: newRow.location ?? cur.location,
            published: newRow.published ?? cur.published,
          };
          const copy = prev.slice();
          copy[idx] = next;
          return copy;
        }
        return prev;
      });
    };

    const handleRealtimeChange = (table: string, payload: RealtimePayload) => {
      if (!isMounted) return;
      try { patchCache(table, payload); } catch { /* fall back to full sync */ }

      const now = Date.now();
      if (now - burstStart > 1000 && burstCount === 0) burstStart = now;
      burstCount++;
      const isBurst = burstCount > 3;
      const elapsed = now - burstStart;
      const delay = isBurst ? Math.max(0, Math.min(1000, 2500 - elapsed)) : 500;

      if (realtimeThrottleRef.current) clearTimeout(realtimeThrottleRef.current);
      realtimeThrottleRef.current = setTimeout(() => {
        burstCount = 0;
        if (isMounted) {
          queryClient.invalidateQueries({ queryKey: ['assignments'], refetchType: 'active' });
        }
      }, delay);
    };

    const unsubscribe = subscribeToTables(
      `useOptimizedAssignments:${user.id}`,
      [
        { table: 'assignments' },
        { table: 'assignments_employees' },
      ],
      (table, payload) => handleRealtimeChange(table, payload)
    );

    return () => {
      isMounted = false;
      if (realtimeThrottleRef.current) clearTimeout(realtimeThrottleRef.current);
      unsubscribe();
    };
  }, [isAuthenticated, user?.id, user?.email, queryClient]);

  const createAssignment = useCallback(async (data: Partial<Assignment>) => {
    const operationId = `create-${Date.now()}`;
    notifyOwnAction();

    try {
      setOperationStates(prev => ({ ...prev, [operationId]: 'updating' }));

      // LAG 3: Guard mod oprettelse uden department_id (forhindrer cross-tenant lækage)
      if (!selectedDepartmentId && user?.email !== 'test@polygongroup.com') {
        throw new Error(t('ui.departmentNotReady'));
      }
      
      if (!data.title?.trim()) throw new Error(t('planner.validation.titleRequired'));
      if (!data.fromTime) throw new Error(t('planner.validation.fromTimeRequired'));
      if (!data.toTime) throw new Error(t('planner.validation.toTimeRequired'));
      if (!data.location?.trim()) throw new Error(t('planner.validation.locationRequired'));

      const dates = (data as Partial<Assignment> & { dates?: string[] }).dates?.length
        ? (data as Partial<Assignment> & { dates?: string[] }).dates
        : [data.date];
      
      if (!dates || dates.length === 0 || !dates[0]) throw new Error(t('planner.validation.dateRequired'));

      // MULTI-DATE CREATION
      if (dates.length > 1) {
        if (import.meta.env.DEV) console.log('[useOptimizedAssignments] MULTI-DATE CREATE for', dates.length, 'dates');
        
        const createdAssignments = [];
        const errors = [];
        
        const baseServiceData = {
          title: data.title.trim(),
          description: data.description?.trim() || null,
          from_time: data.fromTime,
          to_time: data.toTime,
          location: data.location.trim(),
          type: data.type || null,
          case_number: data.case_number || null,
          published: data.published || false,
          responsible_user_id: sanitizeUUIDForDB(data.responsibleUserId),
          car_id: sanitizeUUIDForDB(typeof data.car === 'string' ? data.car : null),
          car_ids: data.cars || null,
          employees: data.employees || [],
          department_id: selectedDepartmentId || null,
          sub_department_id: data.subDepartmentId !== undefined ? data.subDepartmentId : (selectedSubDepartmentId || null),
          lat: data.lat ?? null,
          lng: data.lng ?? null,
        };
        
        for (const date of dates) {
          try {
            const serviceData = { ...baseServiceData, assignment_date: date };
            const created = await OptimizedAssignmentService.createAssignment(serviceData, user.email);
            createdAssignments.push(created);
            await PlannerChangeLogger.logCreate(created.id, {
              title: serviceData.title, date, location: serviceData.location,
              fromTime: serviceData.from_time, toTime: serviceData.to_time,
              case_number: serviceData.case_number, employees: serviceData.employees, cars: serviceData.car_ids
            });
          } catch (err) {
            if (import.meta.env.DEV) console.error('[useOptimizedAssignments] Failed to create for', date, err);
            errors.push({ date, error: err });
          }
        }
        
        await refetch();
        setOperationStates(prev => ({ ...prev, [operationId]: null }));
        
        toast({
          title: t('planner.assignmentCreated'),
          description: errors.length === 0
            ? t('planner.assignmentsCreatedAcrossDays', { count: createdAssignments.length, days: dates.length })
            : t('planner.assignmentsCreatedPartialFail', { success: createdAssignments.length, total: dates.length, failed: errors.length }),
          ...(errors.length > 0 && { variant: 'destructive' as const })
        });
        return;
      }

      // SINGLE-DATE CREATION
      const serviceData = {
        title: data.title.trim(),
        description: data.description?.trim() || null,
        assignment_date: dates[0],
        from_time: data.fromTime,
        to_time: data.toTime,
        location: data.location.trim(),
        type: data.type || null,
        case_number: data.case_number || null,
        published: data.published || false,
        responsible_user_id: sanitizeUUIDForDB(data.responsibleUserId),
        car_id: sanitizeUUIDForDB(typeof data.car === 'string' ? data.car : null),
        car_ids: data.cars || null,
        employees: data.employees || [],
        department_id: selectedDepartmentId || null,
        sub_department_id: data.subDepartmentId !== undefined ? data.subDepartmentId : (selectedSubDepartmentId || null),
        lat: data.lat ?? null,
        lng: data.lng ?? null,
      };

      // Optimistic assignment
      const optimisticAssignment: Assignment = {
        id: `temp-${Date.now()}`,
        title: serviceData.title,
        description: serviceData.description,
        date: serviceData.assignment_date,
        fromTime: serviceData.from_time,
        toTime: serviceData.to_time,
        location: serviceData.location,
        type: serviceData.type,
        published: serviceData.published,
        responsibleUserId: serviceData.responsible_user_id,
        employees: serviceData.employees,
        car: serviceData.car_id,
        cars: serviceData.car_ids,
        lat: serviceData.lat ?? undefined,
        lng: serviceData.lng ?? undefined,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      setAssignments(prev => [optimisticAssignment, ...prev]);

      const createdAssignment = await OptimizedAssignmentService.createAssignment(serviceData, user.email);
      
      try {
        await PlannerChangeLogger.logCreate(createdAssignment.id, {
          title: serviceData.title, date: serviceData.assignment_date, location: serviceData.location,
          fromTime: serviceData.from_time, toTime: serviceData.to_time,
          case_number: serviceData.case_number, employees: serviceData.employees, cars: serviceData.car_ids
        });
      } catch (logErr) {
        if (import.meta.env.DEV) console.error('[useOptimizedAssignments] Failed to log creation:', logErr);
      }
      
      // Replace optimistic with real
      setAssignments(prev => 
        prev.map(a => a.id === optimisticAssignment.id ? convertToAssignment(createdAssignment, allEmployees) : a)
      );

      setOperationStates(prev => ({ ...prev, [operationId]: null }));
      toast({ title: t('planner.assignmentCreated'), description: t('planner.assignmentCreatedMsg', { title: serviceData.title }) });

    } catch (error) {
      if (import.meta.env.DEV) console.error('[useOptimizedAssignments] Create error:', error);
      setAssignments(prev => prev.filter(a => !a.id.startsWith('temp-')));
      setOperationStates(prev => ({ ...prev, [operationId]: null }));
      toast({ variant: 'destructive', title: t('common.error'), description: error instanceof Error ? error.message : t('common.error') });
      throw error;
    }
  }, [toast, t, setAssignments, setOperationStates, allEmployees, refetch, user, selectedDepartmentId, selectedSubDepartmentId]);

  const updateAssignment = useCallback(async (id: string, data: Partial<Assignment>) => {
    if (inFlightUpdates.has(id)) {
      if (import.meta.env.DEV) console.log('[useOptimizedAssignments] Ignoring duplicate in-flight update for', id);
      return;
    }
    inFlightUpdates.add(id);
    notifyOwnAction();
    setOperationState(id, 'updating');
    try {
      if (!data.title?.trim()) throw new Error('Title is required');
      if (!data.location?.trim()) throw new Error('Location is required');
      if (!data.fromTime) throw new Error('Start time is required');
      if (!data.toTime) throw new Error('End time is required');
      
      const dates = (data as Partial<Assignment> & { dates?: string[] }).dates?.length
        ? (data as Partial<Assignment> & { dates?: string[] }).dates
        : [data.date!];
      if (!dates || dates.length === 0 || !dates[0]) throw new Error('Date is required');
      
      const originalAssignment = assignments.find(a => a.id === id);
      if (originalAssignment?.departmentId && data.departmentId && originalAssignment.departmentId !== data.departmentId) {
        throw new Error('Opgavens afdeling kan ikke ændres her.');
      }
      
      // MULTI-DATE UPDATE
      if (dates.length > 1) {
        if (import.meta.env.DEV) console.log('[useOptimizedAssignments] MULTI-DATE UPDATE for', dates.length, 'dates');
        
        const firstDateServiceData = {
          title: data.title?.trim(), description: data.description?.trim() || null,
          assignment_date: dates[0], from_time: data.fromTime, to_time: data.toTime,
          location: data.location?.trim(), case_number: data.case_number || null,
          published: data.published || false,
          responsible_user_id: sanitizeUUIDForDB(data.responsibleUserId),
          car_id: sanitizeUUIDForDB(typeof data.car === 'string' ? data.car : (data.car as { id: string } | undefined)?.id || null),
          car_ids: Array.isArray(data.cars) ? data.cars.filter(Boolean) : (data.car ? [typeof data.car === 'string' ? data.car : (data.car as { id: string } | undefined)?.id] : null),
          employees: data.employees || [],
          lat: data.lat ?? null,
          lng: data.lng ?? null,
          ...(data.subDepartmentId !== undefined ? { sub_department_id: data.subDepartmentId } : {})
        };
        
        await OptimizedAssignmentService.updateAssignment(id, firstDateServiceData, user.email);
        if (originalAssignment) {
          await PlannerChangeLogger.logUpdate(id, originalAssignment, { ...data, date: dates[0], case_number: data.case_number ?? originalAssignment.case_number });
        }
        
        const errors = [];
        for (let i = 1; i < dates.length; i++) {
          try {
            const newData = { ...firstDateServiceData, assignment_date: dates[i], type: data.type || null };
            Object.assign(newData, { department_id: originalAssignment?.departmentId ?? selectedDepartmentId });
            const created = await OptimizedAssignmentService.createAssignment(newData, user.email);
            await PlannerChangeLogger.logCreate(created.id, { title: newData.title, date: dates[i], location: newData.location, fromTime: newData.from_time, toTime: newData.to_time, case_number: newData.case_number, employees: newData.employees, cars: newData.car_ids });
          } catch (err) {
            if (import.meta.env.DEV) console.error('[useOptimizedAssignments] Failed for', dates[i], err);
            errors.push({ date: dates[i], error: err });
          }
        }
        
        await refetch();
        setOperationState(id, null);
        toast({
          title: t('planner.assignmentUpdated'),
          description: errors.length === 0
            ? t('planner.assignmentsUpdatedAcrossDays', { days: dates.length })
            : t('planner.assignmentsUpdatedPartialFail', { success: dates.length - 1 - errors.length, total: dates.length - 1, failed: errors.length }),
          ...(errors.length > 0 && { variant: 'destructive' as const })
        });
        return;
      }
      
      // SINGLE-DATE UPDATE - Optimistic UI
      setAssignments(prev => prev.map(assignment => {
        if (assignment.id === id) {
          const updatedAssignment = { ...assignment, ...data };
          
          if (data.employees !== undefined) {
            updatedAssignment.employees = data.employees;
            updatedAssignment.assignedEmployees = data.employees.map(employeeId => {
              const employee = allEmployees.find(emp => emp.id === employeeId);
              if (employee) return { id: employee.id, name: employee.name, email: employee.email };
              const existing = originalAssignment?.assignedEmployees?.find(emp => emp.id === employeeId);
              return existing || { id: employeeId, name: `Employee ${employeeId}`, email: '' };
            }).filter(Boolean);
          }
          
          if (data.car !== undefined) {
            const carId = typeof data.car === 'string' ? data.car : (data.car as { id: string } | undefined)?.id || '';
            updatedAssignment.car = carId;
            updatedAssignment.cars = carId ? [carId] : [];
          }
          
          if (data.cars !== undefined) {
            updatedAssignment.cars = data.cars;
            updatedAssignment.car = data.cars.length > 0 ? data.cars[0] : '';
          }
          
          return updatedAssignment;
        }
        return assignment;
      }));
      
      const serviceData = {
        title: data.title?.trim(), description: data.description?.trim() || null,
        assignment_date: dates[0], from_time: data.fromTime, to_time: data.toTime,
        location: data.location?.trim(), case_number: data.case_number || null,
        published: data.published || false,
        responsible_user_id: sanitizeUUIDForDB(data.responsibleUserId),
        car_id: sanitizeUUIDForDB(typeof data.car === 'string' ? data.car : (data.car as { id: string } | undefined)?.id || null),
        car_ids: Array.isArray(data.cars) ? data.cars.filter(Boolean) : (data.car ? [typeof data.car === 'string' ? data.car : (data.car as { id: string } | undefined)?.id] : null),
        employees: data.employees || [],
        lat: data.lat ?? null,
        lng: data.lng ?? null,
        ...(data.subDepartmentId !== undefined ? { sub_department_id: data.subDepartmentId } : {})
      };
      
      await OptimizedAssignmentService.updateAssignment(id, serviceData, user.email);
      
      if (originalAssignment) {
        await PlannerChangeLogger.logUpdate(id, originalAssignment, { ...data, date: dates[0], case_number: data.case_number ?? originalAssignment.case_number });
      }
      
      await refetch();
      toast({ title: t('planner.assignmentUpdated'), description: t('planner.assignmentUpdatedMsg', { title: data.title }) });
      setOperationState(id, null);
      
    } catch (error) {
      if (import.meta.env.DEV) console.error('[useOptimizedAssignments] Update error:', error);
      setOperationState(id, null);
      await refetch();
      toast({ title: t('common.error'), description: error instanceof Error ? error.message : t('planner.errorUpdatingAssignment'), variant: "destructive" });
      throw error;
    } finally {
      inFlightUpdates.delete(id);
    }
  }, [toast, t, setOperationState, refetch, setAssignments, allEmployees, assignments, user]);

  const deleteAssignment = useCallback(async (id: string) => {
    const originalAssignment = assignments.find(a => a.id === id);
    if (!originalAssignment) return;

    // 1. Optimistic removal
    setAssignments(prev => prev.filter(a => a.id !== id));
    setOperationState(id, 'deleting');

    // 2. Delayed database deletion (5s grace period)
    let cancelled = false;
    const timeoutId = setTimeout(async () => {
      if (cancelled) return;
      try {
        const deleted = await OptimizedAssignmentService.deleteAssignment(id, user.email);
        if (!deleted) throw new Error(t('planner.errorDeletingAssignment'));
        setOperationState(id, null);
        await refetch();
      } catch (error) {
        if (import.meta.env.DEV) console.error('[useOptimizedAssignments] Delete failed:', error);
        setOperationState(id, null);
        setAssignments(prev => [...prev, originalAssignment].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
        toast({ title: t('common.error'), description: error instanceof Error ? error.message : t('planner.errorDeletingAssignment'), variant: "destructive" });
      }
    }, 5000);

    // 3. Toast with Undo
    const caseNumber = originalAssignment?.case_number || originalAssignment?.title;
    toast({
      title: t('planner.assignmentDeleted'),
      description: originalAssignment?.case_number ? t('planner.assignmentDeletedMsgWithCase', { caseNumber }) : t('planner.assignmentDeletedMsg'),
      duration: 6000,
      action: React.createElement(ToastAction, {
        altText: t('planner.undo'),
        onClick: () => {
          cancelled = true;
          clearTimeout(timeoutId);
          setAssignments(prev => [...prev, originalAssignment].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
          setOperationState(id, null);
        }
      }, t('planner.undo')) as unknown as ToastActionElement,
    });
  }, [toast, t, setOperationState, setAssignments, assignments, user, refetch]);

  const publishAssignment = useCallback(async (id: string) => {
    notifyOwnAction();
    setOperationState(id, 'publishing');
    try {
      setAssignments(prev => prev.map(a => a.id === id ? { ...a, published: true } : a));
      await OptimizedAssignmentService.publishAssignment(id, user.email);
      await PlannerChangeLogger.logPublish([id]);
      toast({ title: t('planner.assignmentPublished'), description: t('planner.assignmentPublishedMsg') });
      setOperationState(id, null);
      await refetch();
    } catch (error) {
      if (import.meta.env.DEV) console.error('[useOptimizedAssignments] Publish failed:', error);
      setOperationState(id, null);
      await refetch();
      toast({ title: t('common.error'), description: error instanceof Error ? error.message : t('planner.errorPublishingAssignment'), variant: "destructive" });
    }
  }, [toast, t, setOperationState, refetch, setAssignments, user]);

  const publishAssignmentsByDate = useCallback(async (date: string) => {
    notifyOwnAction();
    try {
      const assignmentIds = assignments.filter(a => a.date === date && !a.published).map(a => a.id);
      setAssignments(prev => prev.map(a => a.date === date ? { ...a, published: true } : a));
      await OptimizedAssignmentService.publishAssignmentsByDate(date, user.email);
      if (assignmentIds.length > 0) await PlannerChangeLogger.logPublish(assignmentIds);
      toast({ title: t('planner.dayPublished'), description: t('planner.dayPublishedMsg', { date }) });
      await refetch();
      return true;
    } catch (error) {
      if (import.meta.env.DEV) console.error('[useOptimizedAssignments] Publish by date failed:', error);
      await refetch();
      toast({ title: t('common.error'), description: error instanceof Error ? error.message : t('planner.errorPublishingDay'), variant: "destructive" });
      return false;
    }
  }, [toast, t, refetch, setAssignments, assignments, user]);

  const publishAssignmentsByIds = useCallback(async (ids: string[]) => {
    if (!ids || ids.length === 0) return false;
    notifyOwnAction();
    const idSet = new Set(ids);
    try {
      setAssignments(prev => prev.map(a => idSet.has(a.id) ? { ...a, published: true } : a));
      await OptimizedAssignmentService.publishAssignmentsByIds(ids, user.email);
      await PlannerChangeLogger.logPublish(ids);
      toast({ title: t('planner.dayPublished'), description: `${ids.length}` });
      await refetch();
      return true;
    } catch (error) {
      if (import.meta.env.DEV) console.error('[useOptimizedAssignments] Publish by ids failed:', error);
      await refetch();
      toast({ title: t('common.error'), description: error instanceof Error ? error.message : t('planner.errorPublishingDay'), variant: 'destructive' });
      return false;
    }
  }, [toast, t, refetch, setAssignments, user]);

  // Delete all assignments sharing a group_id
  const deleteAssignmentsByGroupId = useCallback(async (groupId: string) => {
    notifyOwnAction();
    if (import.meta.env.DEV) console.log('[useOptimizedAssignments] Deleting series with group_id:', groupId);

    // 1. Optimistic: remove all matching assignments
    const removedAssignments = assignments.filter(a => a.groupId === groupId);
    setAssignments(prev => prev.filter(a => a.groupId !== groupId));

    // 2. Delayed database deletion (5s grace period).
    // The RPC deletes employee links and assignments in ONE transaction, so a
    // series can never end up half-deleted.
    let cancelled = false;
    const timeoutId = setTimeout(async () => {
      if (cancelled) return;
      try {
        const { error } = await supabase.rpc('delete_assignment_series', { p_group_id: groupId });
        if (error) throw error;
      } catch (error) {
        if (import.meta.env.DEV) console.error('[useOptimizedAssignments] Series delete failed:', error);
        setAssignments(prev => [...prev, ...removedAssignments].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
        toast({ title: t('common.error'), description: t('planner.errorDeletingAssignment'), variant: "destructive" });
      }
    }, 5000);

    // 3. Toast with Undo
    toast({
      title: t('planner.assignmentDeleted'),
      description: t('planner.series.seriesDeleted'),
      duration: 6000,
      action: React.createElement(ToastAction, {
        altText: t('planner.undo'),
        onClick: () => {
          cancelled = true;
          clearTimeout(timeoutId);
          setAssignments(prev => [...prev, ...removedAssignments].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
        }
      }, t('planner.undo')) as unknown as ToastActionElement,
    });
  }, [toast, t, setAssignments, assignments]);

  // Detach a single assignment from its group
  const detachFromGroup = useCallback(async (id: string): Promise<boolean> => {
    notifyOwnAction();
    try {
      if (import.meta.env.DEV) console.log('[useOptimizedAssignments] Detaching from group:', id);

      const { error } = await supabase
        .from('assignments')
        .update({ group_id: null, updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw error;

      // Update local state
      setAssignments(prev => prev.map(a => a.id === id ? { ...a, groupId: undefined } : a));
      return true;
    } catch (error) {
      if (import.meta.env.DEV) console.error('[useOptimizedAssignments] Detach failed:', error);
      return false;
    }
  }, [setAssignments]);

  // Update all assignments sharing a group_id with shared fields (keeps individual dates)
  const updateSeriesAssignments = useCallback(async (groupId: string, data: Partial<Assignment>) => {
    notifyOwnAction();
    try {
      if (import.meta.env.DEV) console.log('[useOptimizedAssignments] Updating series with group_id:', groupId);

      const serviceData = {
        title: data.title?.trim(),
        description: data.description?.trim() || null,
        from_time: data.fromTime,
        to_time: data.toTime,
        location: data.location?.trim(),
        case_number: data.case_number || null,
        published: data.published || false,
        responsible_user_id: sanitizeUUIDForDB(data.responsibleUserId),
        car_id: sanitizeUUIDForDB(typeof data.car === 'string' ? data.car : (data.car as { id: string } | undefined)?.id || null),
        car_ids: Array.isArray(data.cars) ? data.cars.filter(Boolean) : (data.car ? [typeof data.car === 'string' ? data.car : (data.car as { id: string } | undefined)?.id] : null),
      };

      const employeeIds = (data.employees || []).filter(
        (empId): empId is string => typeof empId === 'string' && !!empId
      );

      // All-or-nothing: the RPC updates every sibling and re-links employees in
      // ONE transaction under the caller's own RLS permissions. A failure rolls
      // everything back, so we never show success for a partial update.
      const { error: updateError } = await supabase.rpc('update_assignment_series', {
        p_group_id: groupId,
        p_fields: serviceData,
        p_employee_ids: employeeIds,
      });

      if (updateError) throw updateError;

      await refetch();
      toast({
        title: t('planner.assignmentUpdated'),
        description: t('planner.series.seriesUpdated'),
      });
    } catch (error) {
      if (import.meta.env.DEV) console.error('[useOptimizedAssignments] Series update error:', error);
      toast({
        title: t('common.error'),
        description: t('planner.series.seriesUpdateFailed'),
        variant: 'destructive',
      });
    }
  }, [toast, t, refetch, setAssignments]);

  return {
    assignments,
    loading: isLoading,
    error: queryError,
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
    publishAssignmentsByIds,
    setAssignments
  };
};
