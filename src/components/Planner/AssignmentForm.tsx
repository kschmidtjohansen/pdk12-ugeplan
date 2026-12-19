import { useWorkHours } from '@/hooks/useWorkHours';
import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Assignment, normalizeEmployees } from '@/types/assignment';
import { Car } from '@/types/car';
import { Employee } from '@/types/employee';
import { Vacation } from '@/types/vacation';
import { useTranslation } from '@/context/TranslationContext';
import { usePermissions } from '@/context/AuthContext';
import { useDepartment } from '@/context/DepartmentContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Send, Edit3, AlertTriangle, ArrowLeft, ArrowRight } from 'lucide-react';
import { useIsMobile } from '@/hooks/use-mobile';
import { LAST_STEP, stepErrors } from './assignmentSteps';
import { StepProgress, StepSummary, type SummaryRow } from './AssignmentStepper';
import { format } from 'date-fns';
import AssignmentFormFields from './AssignmentFormFields';
import { getEmployeeVacationStatus, getEmployeeAvailabilityStatus } from '@/utils/employeeAvailability';
import { Card } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { unifiedDataService } from '@/services/data/unifiedDataService';
import { useAuth } from '@/context/AuthContext';

type FormDataWithDates = Partial<Assignment> & { dates?: string[] };

export interface EmployeeConflict {
  employeeId: string;
  employeeName: string;
  date: string;
  reason: 'booking' | 'vacation' | 'partialVacation' | 'onLeave' | 'training';
  details: string;
}

interface AssignmentFormProps {
  currentAssignment: Assignment | null;
  formData: Partial<Assignment>;
  setFormData: (data: Partial<Assignment>) => void;
  onSubmit: (data: Partial<Assignment>) => void;
  onDelete: (assignmentId: string) => void;
  onPublish: (assignmentId: string) => void;
  assignments: Assignment[];
  cars: Car[];
  employees: Employee[];
  employeesLoading?: boolean;
  vacations: Vacation[];
  selectedDay: string;
  onPublishDay: (date: string) => void;
  onEmployeeToggle: (employeeId: string) => void;
}

const AssignmentForm: React.FC<AssignmentFormProps> = ({
  currentAssignment,
  formData,
  setFormData,
  onSubmit,
  onDelete,
  onPublish,
  assignments,
  cars,
  employees,
  employeesLoading = false,
  vacations,
  selectedDay,
  onPublishDay,
  onEmployeeToggle
}) => {
  const { t, currentLanguage } = useTranslation();
  const isDa = currentLanguage !== 'en';
  const { canEdit, canPublishTasks } = usePermissions();
  const { userSubDepartments, selectedDepartmentId, selectedSubDepartmentId } = useDepartment();
  const formDepartmentId = currentAssignment?.departmentId ?? selectedDepartmentId;
  const crossDepartmentEdit = formDepartmentId !== selectedDepartmentId;
  const { workHours } = useWorkHours(formDepartmentId);
  const { isDemoMode } = useAuth();
  const queryClient = useQueryClient();

  // Resources must follow the sub-department chosen IN the form, not the planner page filter.
  const formSubDeptId = formData.subDepartmentId === undefined ? (selectedSubDepartmentId || null) : formData.subDepartmentId;
  const needsOwnResources = !isDemoMode && !!formDepartmentId && (crossDepartmentEdit || formSubDeptId !== (selectedSubDepartmentId || null));
  const { data: formEmployees, isLoading: formEmployeesLoading } = useQuery({
    queryKey: ['assignment-form-employees', formDepartmentId, formSubDeptId],
    enabled: needsOwnResources,
    queryFn: async () => {
      if (!formDepartmentId) throw new Error('Afdeling mangler');
      const res = await unifiedDataService.fetchEmployees(formDepartmentId, formSubDeptId);
      if (res.error) throw new Error(res.error);
      return res.data as Employee[];
    },
    staleTime: 60_000,
  });
  const { data: formCars } = useQuery({
    queryKey: ['assignment-form-cars', formDepartmentId, formSubDeptId],
    enabled: needsOwnResources,
    queryFn: async () => {
      if (!formDepartmentId) throw new Error('Afdeling mangler');
      const res = await unifiedDataService.fetchCars(formDepartmentId, formSubDeptId);
      if (res.error) throw new Error(res.error);
      return res.data as Car[];
    },
    staleTime: 60_000,
  });
  const effectiveEmployees = needsOwnResources ? (formEmployees || []) : employees;
  const effectiveCars = needsOwnResources ? (formCars || []) : cars;
  const effectiveEmployeesLoading = needsOwnResources ? formEmployeesLoading : employeesLoading;
  const { data: sourceVacations = [], isLoading: sourceVacationsLoading, error: sourceVacationsError } = useQuery({
    queryKey: ['assignment-form-vacations', formDepartmentId],
    enabled: crossDepartmentEdit && !!formDepartmentId,
    queryFn: async () => {
      if (!formDepartmentId) throw new Error('Afdeling mangler');
      const { data, error } = await supabase.from('vacations').select('*').eq('department_id', formDepartmentId).eq('status', 'approved');
      if (error) throw error;
      return data as Vacation[];
    },
  });
  const effectiveVacations = crossDepartmentEdit ? sourceVacations : vacations;
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // "Ny opgave i trin": only new tasks on the phone. Editing keeps the whole form, so you can jump anywhere.
  const isMobile = useIsMobile();
  const stepped = isMobile && !currentAssignment;
  const [step, setStep] = useState(1);
  const [stepMessages, setStepMessages] = useState<string[]>([]);
  const stepPanelRef = useRef<HTMLDivElement>(null);
  const stepDir = useRef(1);
  const firstStepRender = useRef(true);
  useEffect(() => {
    if (firstStepRender.current) { firstStepRender.current = false; return; }
    const el = stepPanelRef.current;
    const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!el || reduce || typeof el.animate !== 'function') return;
    el.animate(
      [{ opacity: 0, transform: `translateX(${stepDir.current * 18}px)` }, { opacity: 1, transform: 'none' }],
      { duration: 320, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
    );
  }, [step]);
  const submittingRef = React.useRef(false);
  const [zipCode, setZipCode] = useState(formData.zip_code || '');
  const [city, setCity] = useState(formData.city || '');
  const [assignmentLat, setAssignmentLat] = useState<number | undefined>(formData.lat ?? undefined);
  const [assignmentLng, setAssignmentLng] = useState<number | undefined>(formData.lng ?? undefined);
  const [conflictDetails, setConflictDetails] = useState<EmployeeConflict[]>([]);

  const { handleSubmit, formState: { errors } } = useForm<Partial<Assignment>>({
    defaultValues: formData
  });

  // Fetch trainings for currently selected employees within the date range
  const selectedEmployeeIds = useMemo(() => normalizeEmployees(formData.employees), [formData.employees]);
  const selectedDatesForQuery: string[] = useMemo(() => {
    const arr = (formData as FormDataWithDates).dates?.length ? (formData as FormDataWithDates).dates! : (formData.date ? [formData.date] : []);
    return arr;
  }, [formData]);
  const dateRangeKey = useMemo(() => {
    if (selectedDatesForQuery.length === 0) return { start: '', end: '' };
    const sorted = [...selectedDatesForQuery].sort();
    return { start: sorted[0], end: sorted[sorted.length - 1] };
  }, [selectedDatesForQuery]);

  const { data: trainingRows = [] } = useQuery({
    queryKey: ['assignment-form-trainings', selectedEmployeeIds, dateRangeKey.start, dateRangeKey.end],
    enabled: selectedEmployeeIds.length > 0 && !!dateRangeKey.start,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('trainings')
        .select('user_id, start_date, end_date, title')
        .in('user_id', selectedEmployeeIds)
        .lte('start_date', dateRangeKey.end)
        .gte('end_date', dateRangeKey.start);
      if (error) throw error;
      return (data || []) as Array<{ user_id: string; start_date: string; end_date: string; title: string | null }>;
    },
    staleTime: 60_000,
  });

  // Helper: check if two time ranges overlap
  const timeRangesOverlap = (startA: string, endA: string, startB: string, endB: string): boolean => {
    return startA < endB && startB < endA;
  };

  // Check all selected employees for conflicts across all selected dates
  const checkEmployeeConflicts = useCallback((): EmployeeConflict[] => {
    const conflicts: EmployeeConflict[] = [];
    const selectedEmployeeIds = normalizeEmployees(formData.employees);
    const dates: string[] = (formData as FormDataWithDates).dates?.length ? (formData as FormDataWithDates).dates! : (formData.date ? [formData.date] : []);
    const fromTime = formData.fromTime || '08:00';
    const toTime = formData.toTime || '16:00';

    for (const empId of selectedEmployeeIds) {
      const emp = effectiveEmployees.find(e => e.id === empId);
      if (!emp) continue;

      for (const dateStr of dates) {
        const [y, m, d] = dateStr.split('-').map(Number);
        const dateObj = new Date(y, m - 1, d);

        // 1. Check onLeave
        if (emp.onLeave || emp.status === 'on_leave') {
          conflicts.push({
            employeeId: empId,
            employeeName: emp.name,
            date: dateStr,
            reason: 'onLeave',
            details: t('planner.conflicts.onLeaveDetails')
          });
          continue; // no need to check further for this emp+date
        }

        // 1b. Check training for this employee on this date
        const activeTraining = trainingRows.find(
          (tr) => tr.user_id === empId && tr.start_date <= dateStr && tr.end_date >= dateStr
        );
        if (activeTraining) {
          conflicts.push({
            employeeId: empId,
            employeeName: emp.name,
            date: dateStr,
            reason: 'training',
            details: activeTraining.title
              ? `${t('planner.conflicts.trainingDetails')} · ${activeTraining.title}`
              : t('planner.conflicts.trainingDetails'),
          });
          continue;
        }

        // 2. Check vacations
        const vacStatus = getEmployeeVacationStatus(empId, dateObj, effectiveVacations);
        if (vacStatus.isOnVacation) {
          if (vacStatus.vacationType === 'full_day') {
            conflicts.push({
              employeeId: empId,
              employeeName: emp.name,
              date: dateStr,
              reason: 'vacation',
              details: t('planner.conflicts.fullDayVacation')
            });
            continue;
          }
          if (vacStatus.vacationType === 'partial_day' && vacStatus.startTime && vacStatus.endTime) {
            if (timeRangesOverlap(fromTime, toTime, vacStatus.startTime, vacStatus.endTime)) {
              conflicts.push({
                employeeId: empId,
                employeeName: emp.name,
                date: dateStr,
                reason: 'partialVacation',
                details: t('planner.conflicts.partialVacationDetails', { from: vacStatus.startTime, to: vacStatus.endTime })
              });
            }
          }
        }

        // 3. Check existing assignment overlaps
        const overlapping = assignments.filter(a => {
          if (currentAssignment && a.id === currentAssignment.id) return false;
          const aDate = a.date.includes('T') ? a.date.split('T')[0] : a.date;
          if (aDate !== dateStr) return false;
          const aEmployees = normalizeEmployees(a.employees);
          if (!aEmployees.includes(empId)) return false;
          return timeRangesOverlap(fromTime, toTime, a.fromTime, a.toTime);
        });

        for (const overlap of overlapping) {
          conflicts.push({
            employeeId: empId,
            employeeName: emp.name,
            date: dateStr,
            reason: 'booking',
            details: t('planner.conflicts.bookingDetails', {
              title: overlap.title || overlap.case_number || '',
              from: overlap.fromTime,
              to: overlap.toTime
            })
          });
        }

        // 4. Fully booked (8+ h) without direct overlap → non-blocking conflict
        if (overlapping.length === 0) {
          const others = currentAssignment ? assignments.filter(a => a.id !== currentAssignment.id) : assignments;
          const avail = getEmployeeAvailabilityStatus(emp, dateObj, others, effectiveVacations, t, workHours);
          if (avail.status === 'fullyBooked' && !avail.nearlyFull) {
            const hours = ((avail.bookedMinutes ?? 480) / 60).toFixed(1).replace('.', ',');
            conflicts.push({
              employeeId: empId,
              employeeName: emp.name,
              date: dateStr,
              reason: 'booking',
              details: `${t('employees.status.fullyBooked')} (${hours} t)`,
            });
          }
        }
      }
    }
    return conflicts;
  }, [formData, effectiveEmployees, effectiveVacations, assignments, currentAssignment, trainingRows, t, workHours]);

  // Absence reasons that block saving entirely (no "proceed anyway")
  const hasBlockingConflicts = (c: EmployeeConflict[]) =>
    c.some((x) => x.reason === 'vacation' || x.reason === 'onLeave' || x.reason === 'training' || x.reason === 'partialVacation');

  // Proceed with actual submission
  const executeSubmit = async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      if (import.meta.env.DEV) console.log('[AssignmentForm] Submitting with data:', formData);
      await onSubmit({ ...formData, zip_code: zipCode, city, lat: assignmentLat, lng: assignmentLng });
    } catch (error) {
      if (import.meta.env.DEV) console.error('[AssignmentForm] Error in form submission:', error);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  // Handle form submission with validation + conflict check
  const stepInput = {
    title: formData.title, location: formData.location, date: formData.date,
    dates: (formData as FormDataWithDates).dates, fromTime: formData.fromTime, toTime: formData.toTime,
  };
  const goToStep = (n: number) => {
    stepDir.current = n > step ? 1 : -1;
    setStepMessages([]);
    setStep(n);
  };
  const nextStep = () => {
    const errs = stepErrors(step, stepInput);
    if (errs.length) { setStepMessages(errs.map(k => t(k))); return; }
    goToStep(Math.min(step + 1, LAST_STEP));
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Enter in a field moves to the next step instead of submitting half a task.
    if (stepped && step < LAST_STEP) { nextStep(); return; }
    if (crossDepartmentEdit && (sourceVacationsLoading || sourceVacationsError)) {
      toast({ title: t('common.error'), description: t('planner.calendarDrag.availabilityFailed'), variant: 'destructive' });
      return;
    }
    if (submittingRef.current) return; // Bloker dobbeltklik/gentaget submit
    if (import.meta.env.DEV) console.log('[AssignmentForm] === FORM SUBMISSION DEBUG ===');

    // Validation
    const validationErrors: string[] = [];
    if (!formData.title?.trim()) validationErrors.push(t('planner.validation.titleRequired'));
    if (!formData.location?.trim()) validationErrors.push(t('planner.validation.locationRequired'));
    if (!formData.date && !((formData as FormDataWithDates).dates?.length > 0)) validationErrors.push(t('planner.validation.dateRequired'));
    if (!formData.fromTime) validationErrors.push(t('planner.validation.fromTimeRequired'));
    if (!formData.toTime) validationErrors.push(t('planner.validation.toTimeRequired'));
    if (formData.fromTime && formData.toTime && formData.fromTime >= formData.toTime) {
      validationErrors.push(t('planner.validation.timeOrderRequired'));
    }

    if (validationErrors.length > 0) {
      validationErrors.forEach(error => {
        toast({ title: t('common.error'), description: error, variant: 'destructive' });
      });
      return;
    }

    // Conflict check
    const conflicts = checkEmployeeConflicts();
    if (conflicts.length > 0) {
      if (import.meta.env.DEV) console.log('[AssignmentForm] Conflicts found:', conflicts);
      setConflictDetails(conflicts);
      return;
    }

    await executeSubmit();
  };

  const handleDeleteClick = () => {
    if (import.meta.env.DEV) console.log('[AssignmentForm] Delete clicked for assignment:', currentAssignment?.id);
    if (currentAssignment?.id) onDelete(currentAssignment.id);
  };

  const handlePublishClick = () => {
    if (import.meta.env.DEV) console.log('[AssignmentForm] Publishing assignment:', currentAssignment?.id);
    if (currentAssignment?.id) onPublish(currentAssignment.id);
  };

  const handlePublishDayClick = () => {
    if (selectedDay) onPublishDay(selectedDay);
  };

  const getCarId = (car: string | { id: string; name: string } | null): string => {
    if (typeof car === 'string') return car;
    if (car && typeof car === 'object' && 'id' in car) return car.id;
    return '';
  };

  const getResponsibleUserId = (user: { id: string; name: string } | null): string => {
    if (formData.responsibleUserId) return formData.responsibleUserId as string;
    if (user && typeof user === 'object' && 'id' in user) return user.id;
    return '';
  };

  const setResponsibleUserById = (userId: string) => {
    if (userId) {
      const candidates = queryClient.getQueryData<Employee[]>(['responsible-user-candidates', formDepartmentId]) || [];
      const user = effectiveEmployees.find(emp => emp.id === userId)
        || employees.find(emp => emp.id === userId)
        || candidates.find(emp => emp.id === userId);
      const userName = user ? user.name : '';
      setFormData({ ...formData, responsibleUser: { id: userId, name: userName }, responsibleUserId: userId });
    } else {
      setFormData({ ...formData, responsibleUser: null, responsibleUserId: null });
    }
  };

  const handleEmployeesChange = (employees: string[]) => {
    setFormData({ ...formData, employees });
  };

  const handleCarChange = (carId: string) => {
    setFormData({ ...formData, car: carId === '' ? null : carId });
  };

  const handleCarsChange = (carIds: string[]) => {
    if (import.meta.env.DEV) console.log('[AssignmentForm] Cars changed to:', carIds);
    setFormData({ ...formData, cars: carIds, car: carIds.length > 0 ? carIds[0] : '' });
  };

  const handleDatesChange = (dates: Date[]) => {
    if (dates && dates.length > 0) {
      const dateStrings = dates.map(date => format(date, 'yyyy-MM-dd'));
      if (import.meta.env.DEV) console.log('[AssignmentForm] Dates changed:', dateStrings);
      const updatedData: FormDataWithDates = { ...formData, date: dateStrings[0] };
      updatedData.dates = dateStrings;
      setFormData(updatedData);
    } else {
      const clearedData: FormDataWithDates = { ...formData, date: '' };
      clearedData.dates = [];
      setFormData(clearedData);
    }
  };

  const canPublishAssignment = currentAssignment && canPublishTasks && !currentAssignment.published;

  // Format date for display in conflict dialog
  const formatConflictDate = (dateStr: string): string => {
    try {
      const [y, m, d] = dateStr.split('-').map(Number);
      return format(new Date(y, m - 1, d), 'dd/MM/yyyy');
    } catch {
      return dateStr;
    }
  };

  // Map conflict reason to translated label
  const getConflictReasonLabel = (reason: EmployeeConflict['reason']): string => {
    switch (reason) {
      case 'booking': return t('planner.conflicts.reasonBooking');
      case 'vacation': return t('planner.conflicts.reasonVacation');
      case 'partialVacation': return t('planner.conflicts.reasonPartialVacation');
      case 'onLeave': return t('planner.conflicts.reasonOnLeave');
      case 'training': return t('planner.conflicts.reasonTraining');
      default: return reason;
    }
  };
  // "Book available days only" — remove dates where ANY employee has a conflict
  const handleBookAvailableOnly = async () => {
    const allDates: string[] = (formData as FormDataWithDates).dates?.length ? (formData as FormDataWithDates).dates! : (formData.date ? [formData.date] : []);
    const conflictDates = new Set(conflictDetails.map(c => c.date));
    const safeDates = allDates.filter((d: string) => !conflictDates.has(d));

    if (safeDates.length === 0) {
      toast({ title: t('planner.conflicts.title'), description: t('planner.conflicts.allDatesConflict'), variant: 'destructive' });
      setConflictDetails([]);
      return;
    }

    // Update formData with only safe dates, then submit
    const updatedData: FormDataWithDates = { ...formData, date: safeDates[0], zip_code: zipCode, city, lat: assignmentLat, lng: assignmentLng };
    updatedData.dates = safeDates;
    setConflictDetails([]);
    setIsSubmitting(true);
    try {
      await onSubmit(updatedData);
    } catch (error) {
      if (import.meta.env.DEV) console.error('[AssignmentForm] Error in filtered submission:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const summaryRows: SummaryRow[] = (() => {
    if (!stepped || step !== LAST_STEP) return [];
    const none = isDa ? 'Ikke valgt' : 'Not chosen';
    const dates = ((formData as FormDataWithDates).dates?.length ? (formData as FormDataWithDates).dates! : formData.date ? [formData.date] : []);
    const people = normalizeEmployees(formData.employees).map(id => effectiveEmployees.find(e => e.id === id)?.name).filter(Boolean) as string[];
    const carNames = (formData.cars || []).map(id => effectiveCars.find(c => c.id === id)?.name).filter(Boolean) as string[];
    return [
      { step: 1, label: isDa ? 'Opgave' : 'Task', value: formData.title },
      { step: 1, label: isDa ? 'Adresse' : 'Address', value: [formData.location, [zipCode, city].filter(Boolean).join(' ')].filter(Boolean).join(', ') },
      { step: 2, label: isDa ? 'Hvornår' : 'When', value: <><span className="font-mono">{formData.fromTime}–{formData.toTime}</span> · {dates.map(formatConflictDate).join(', ')}</> },
      { step: 3, label: isDa ? 'Ansvarlig' : 'Responsible', value: formData.responsibleUser?.name || none, missing: !formData.responsibleUser?.name },
      { step: 3, label: isDa ? 'Medarbejdere' : 'People', value: people.length ? people.join(', ') : none, missing: !people.length },
      { step: 3, label: isDa ? 'Bil' : 'Car', value: carNames.length ? carNames.join(', ') : none, missing: !carNames.length },
      ...(formData.description ? [{ step: 1, label: isDa ? 'Beskrivelse' : 'Description', value: <span className="whitespace-pre-line font-normal">{formData.description}</span> }] : []),
    ];
  })();

  return (
    <form onSubmit={handleFormSubmit} className="space-y-6">
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">
          {currentAssignment ? t('planner.editAssignment') : t('planner.createNew')}
        </h2>

        {stepped && <StepProgress step={step} isDa={isDa} onJump={goToStep} />}
        {stepped && stepMessages.length > 0 && (
          <div role="alert" className="facet-rise rounded-card border border-destructive/40 bg-destructive-soft px-3 py-2 text-sm text-destructive-soft-foreground">
            {stepMessages.map(m => <p key={m}>{m}</p>)}
          </div>
        )}

        <div ref={stepPanelRef} className="space-y-4">
        {stepped && step === LAST_STEP && <StepSummary rows={summaryRows} isDa={isDa} onJump={goToStep} />}

        {userSubDepartments.length > 0 && !crossDepartmentEdit && (!stepped || step === 1) && (
          <div className="space-y-1.5">
            <Label htmlFor="sub-department">Underafdeling</Label>
            <Select
              value={formData.subDepartmentId ?? '__all__'}
              onValueChange={(val) =>
                setFormData({ ...formData, subDepartmentId: val === '__all__' ? null : val })
              }
            >
              <SelectTrigger id="sub-department">
                <SelectValue placeholder={t('ui.selectSubDepartment')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">{t('common.all')}</SelectItem>
                {userSubDepartments.map((sd) => (
                  <SelectItem key={sd.id} value={sd.id}>{sd.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}


        <div className={stepped && step === LAST_STEP ? 'hidden' : undefined}>
        <AssignmentFormFields
          step={stepped ? Math.min(step, LAST_STEP - 1) : undefined}
          title={formData.title || ''}
          setTitle={value => {
            if (import.meta.env.DEV) console.log('[AssignmentForm] Title updated:', value);
            setFormData({ ...formData, title: value });
          }}
          location={formData.location || ''}
          setLocation={value => {
            if (import.meta.env.DEV) console.log('[AssignmentForm] Location updated:', value);
            setFormData({ ...formData, location: value });
          }}
          selectedDates={(formData as FormDataWithDates).dates?.map((d: string) => { const [y,m,day] = d.split('-').map(Number); return new Date(y, m-1, day); }) || (formData.date ? (() => { const [y,m,day] = formData.date!.split('-').map(Number); return [new Date(y, m-1, day)]; })() : [])}
          setSelectedDates={handleDatesChange}
          isEditMode={!!currentAssignment}
          fromTime={formData.fromTime || '08:00'}
          setFromTime={value => {
            if (import.meta.env.DEV) console.log('[AssignmentForm] From time updated:', value);
            setFormData({ ...formData, fromTime: value });
          }}
          toTime={formData.toTime || '16:00'}
          setToTime={value => {
            if (import.meta.env.DEV) console.log('[AssignmentForm] To time updated:', value);
            setFormData({ ...formData, toTime: value });
          }}
          description={formData.description || ''}
          setDescription={value => {
            if (import.meta.env.DEV) console.log('[AssignmentForm] Description updated:', value);
            setFormData({ ...formData, description: value });
          }}
          selectedCarIds={formData.cars || []}
          setSelectedCarIds={handleCarsChange}
          selectedResponsibleUserId={getResponsibleUserId(formData.responsibleUser)}
          setSelectedResponsibleUserId={setResponsibleUserById}
          selectedEmployees={normalizeEmployees(formData.employees)}
          onEmployeeToggle={onEmployeeToggle}
          cars={effectiveCars}
          employees={effectiveEmployees}
          employeesLoading={effectiveEmployeesLoading}
          vacations={effectiveVacations}
          assignmentId={currentAssignment?.id}
          departmentId={formDepartmentId}
          assignments={assignments}
          zipCode={zipCode}
          setZipCode={setZipCode}
          city={city}
          setCity={setCity}
          onCoordsChange={(lat, lng) => {
            setAssignmentLat(lat);
            setAssignmentLng(lng);
          }}
          initialLat={formData.lat ?? undefined}
          initialLng={formData.lng ?? undefined}
        />
        </div>
        </div>
      </div>

      {/* Inline Conflict Warning Banner */}
      {conflictDetails.length > 0 && (() => {
        const blocking = hasBlockingConflicts(conflictDetails);
        // Group conflicts by employee for a cleaner overview
        const grouped = new Map<string, EmployeeConflict[]>();
        conflictDetails.forEach((c) => {
          const list = grouped.get(c.employeeId) || [];
          list.push(c);
          grouped.set(c.employeeId, list);
        });
        const blockedEmployeeIds = new Set(
          conflictDetails
            .filter((c) => c.reason === 'vacation' || c.reason === 'onLeave' || c.reason === 'training' || c.reason === 'partialVacation')
            .map((c) => c.employeeId)
        );
        const handleRemoveBlocked = async () => {
          if (submittingRef.current) return;
          const current = normalizeEmployees(formData.employees);
          const remaining = current.filter((id) => !blockedEmployeeIds.has(id));
          const updated: FormDataWithDates = { ...formData, employees: remaining, zip_code: zipCode, city, lat: assignmentLat, lng: assignmentLng };
          setFormData(updated);
          setConflictDetails([]);
          submittingRef.current = true;
          setIsSubmitting(true);
          try {
            await onSubmit(updated);
          } finally {
            submittingRef.current = false;
            setIsSubmitting(false);
          }
        };
        return (
        <Card className="rounded-2xl border-destructive/40 bg-destructive/5 p-4 space-y-3">
          <div className="flex items-center gap-2 text-destructive font-semibold">
            <AlertTriangle className="h-5 w-5 flex-shrink-0" />
            {t('planner.conflicts.title')}
          </div>
          <p className="text-sm text-muted-foreground">
            {blocking
              ? t('planner.conflicts.absenceBlockDescription')
              : t('planner.conflicts.description')}
          </p>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {Array.from(grouped.entries()).map(([empId, list]) => (
              <div key={empId} className="rounded-md border border-destructive/20 bg-background p-3 text-sm">
                <div className="font-medium text-foreground mb-1">
                  {list[0].employeeName}
                </div>
                <ul className="space-y-1">
                  {list.map((conflict, idx) => (
                    <li key={idx} className="flex flex-wrap items-center gap-2 text-muted-foreground">
                      <span className="inline-block rounded bg-destructive/10 px-1.5 py-0.5 text-xs font-medium text-destructive">
                        {getConflictReasonLabel(conflict.reason)}
                      </span>
                      <span className="text-foreground">{formatConflictDate(conflict.date)}</span>
                      <span>· {conflict.details}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setConflictDetails([])} className="flex-1">
              {t('common.cancel')}
            </Button>
            {blocking && blockedEmployeeIds.size > 0 && (
              <Button type="button" variant="secondary" onClick={handleRemoveBlocked} className="flex-1">
                {t('planner.conflicts.removeBlockedAndContinue') || 'Fjern blokerede og fortsæt'}
              </Button>
            )}
            {!blocking && (
              <>
                <Button type="button" variant="secondary" onClick={handleBookAvailableOnly} className="flex-1">
                  {t('planner.conflicts.bookAvailableOnly')}
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={async () => { setConflictDetails([]); await executeSubmit(); }}
                  className="flex-1"
                >
                  {t('planner.conflicts.proceedAnyway')}
                </Button>
              </>
            )}
          </div>
        </Card>
        );
      })()}


      {stepped && step < LAST_STEP ? (
        <div className="sticky bottom-0 z-10 flex gap-3 border-t border-border bg-background pb-3 pt-3">
          {step > 1 && (
            <Button type="button" variant="secondary" onClick={() => goToStep(step - 1)} className="facet-field-btn flex-1">
              <ArrowLeft className="h-5 w-5" aria-hidden />{isDa ? 'Tilbage' : 'Back'}
            </Button>
          )}
          <Button type="button" onClick={nextStep} className="facet-field-btn flex-[1.4]">
            {isDa ? 'Næste' : 'Next'}<ArrowRight className="h-5 w-5" aria-hidden />
          </Button>
        </div>
      ) : (
      <div className="sticky bottom-0 bg-background border-t border-border pt-3 pb-3 flex flex-col sm:flex-row gap-3 z-10">
        {stepped && (
          <Button type="button" variant="secondary" onClick={() => goToStep(step - 1)} className="facet-field-btn">
            <ArrowLeft className="h-5 w-5" aria-hidden />{isDa ? 'Tilbage' : 'Back'}
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting || conflictDetails.length > 0 || (crossDepartmentEdit && (sourceVacationsLoading || !!sourceVacationsError))} className="flex-1">
          <Edit3 className="mr-2 h-4 w-4" />
          {isSubmitting ? t('planner.operations.saving') : currentAssignment ? t('common.update') : t('common.create')}
        </Button>

        {currentAssignment && canEdit}

        {canPublishAssignment && (
          <Button type="button" variant="secondary" onClick={handlePublishClick} className="flex-none">
            <Send className="mr-2 h-4 w-4" />
            {t('planner.publish')}
          </Button>
        )}

        {canPublishTasks && selectedDay}
      </div>
      )}
    </form>
  );
};
export default AssignmentForm;