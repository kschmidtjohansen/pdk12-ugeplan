import { Employee } from '@/types/employee';
import { Assignment, normalizeEmployees } from '@/types/assignment';
import { Vacation } from '@/types/vacation';
import { format } from 'date-fns';
import {
  DEFAULT_WORK_HOURS, bookedMinutes as mergedBookedMinutes, classifyDayLoad, dayHours, formatDuration, normMinutes,
  type WorkHours,
} from '@/lib/workHours';

export type EmployeeAvailabilityStatus = 'available' | 'partiallyBooked' | 'fullyBooked' | 'onLeave' | 'onVacation' | 'partialVacation';

/**
 * A temporary employee (vikar) is expired RELATIVE TO THE ASSIGNMENT DATE —
 * not relative to "now". Booking a vikar on a date after his expiry must be
 * blocked, even if the expiry has not passed yet today.
 * The expiry day itself still counts as a valid working day.
 * Borrowed employees (medarbejderlån) end the same way at accessUntil.
 */
export const isTemporaryExpiredOn = (
  employee: Pick<Employee, 'is_temporary' | 'expires_at' | 'accessUntil'> | null | undefined,
  date: Date | string
): boolean => {
  if (!employee) return false;
  const ends: Date[] = [];
  if (employee.is_temporary && employee.expires_at) ends.push(new Date(employee.expires_at));
  if (employee.accessUntil) ends.push(new Date(`${employee.accessUntil}T00:00:00`));
  const valid = ends.filter(d => !isNaN(d.getTime()));
  if (!valid.length) return false;
  const target = typeof date === 'string'
    ? new Date(`${date.includes('T') ? date.split('T')[0] : date}T12:00:00`)
    : date;
  if (!target || isNaN(target.getTime())) return false;
  return valid.some(expiry => {
    expiry.setHours(23, 59, 59, 999);
    return target.getTime() > expiry.getTime();
  });
};

export type EmployeeAvailabilityBadgeVariant = 'success' | 'warning' | 'error' | 'default';

export interface EmployeeAvailabilityInfo {
  status: EmployeeAvailabilityStatus;
  statusText: string;
  badgeColor: string;
  badgeVariant: EmployeeAvailabilityBadgeVariant;
  availableAt?: string;
  bookedMinutes?: number;
  /** Dagens normtid for afdelingen (minutter). */
  normMinutes?: number;
  /** Fri tid tilbage af normtiden (minutter). */
  freeMinutes?: number;
  /** Booket ud over normtiden (minutter). */
  overtimeMinutes?: number;
  /** Under 2 timer fri: vises som næsten fuld og tælles ikke som ledig. */
  nearlyFull?: boolean;
  text?: string;
}

export interface EmployeeVacationInfo {
  isOnVacation: boolean;
  vacationType: 'none' | 'full_day' | 'partial_day';
  startTime?: string;
  endTime?: string;
  vacation?: Vacation;
}

// Enhanced function to get detailed vacation information
export const getEmployeeVacationStatus = (employeeId: string, selectedDate: Date, vacations: Vacation[]): EmployeeVacationInfo => {
  const applicableVacation = vacations.find(vacation => {
    if (vacation.user_id !== employeeId || vacation.status !== 'approved') {
      return false;
    }
    
    const startDate = new Date(vacation.start_date);
    const endDate = new Date(vacation.end_date);
    
    const normalizedSelectedDate = new Date(selectedDate);
    normalizedSelectedDate.setHours(0, 0, 0, 0);
    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(0, 0, 0, 0);
    
    return normalizedSelectedDate >= startDate && normalizedSelectedDate <= endDate;
  });

  if (!applicableVacation) {
    return {
      isOnVacation: false,
      vacationType: 'none'
    };
  }

  if (applicableVacation.request_type === 'partial_day' && applicableVacation.start_time && applicableVacation.end_time) {
    return {
      isOnVacation: true,
      vacationType: 'partial_day',
      startTime: applicableVacation.start_time,
      endTime: applicableVacation.end_time,
      vacation: applicableVacation
    };
  }

  return {
    isOnVacation: true,
    vacationType: 'full_day',
    vacation: applicableVacation
  };
};

// Helper function to check if an employee is on vacation for a specific date (legacy compatibility)
export const isEmployeeOnVacation = (employeeId: string, selectedDate: Date, vacations: Vacation[]): boolean => {
  const vacationStatus = getEmployeeVacationStatus(employeeId, selectedDate, vacations);
  return vacationStatus.isOnVacation && vacationStatus.vacationType === 'full_day';
};

// Helper function to normalize time to HH:MM format
const normalizeTime = (time: string): string => {
  if (!time) return '';
  
  time = time.trim();
  time = time.replace(/^(\d{2}:\d{2}):\d{2}$/, '$1');
  time = time.replace(/\s+/g, '');
  
  if (time.length === 5 && time.includes(':')) {
    return time;
  }
  
  if (time.length !== 5 || !time.includes(':')) {
    if (import.meta.env.DEV) console.warn(`[normalizeTime] Unexpected time format: "${time}"`);
  }
  
  return time;
};

// Helper function to get the latest end time from assignments
const getLatestEndTime = (assignments: Assignment[]): string => {
  let latestEndTime = "00:00";
  assignments.forEach(assignment => {
    const normalizedTime = normalizeTime(assignment.toTime);
    if (compareTimeStrings(normalizedTime, latestEndTime) > 0) {
      latestEndTime = normalizedTime;
    }
  });
  return latestEndTime;
};

// Helper function to get the earliest start time from assignments
const getEarliestStartTime = (assignments: Assignment[]): string => {
  let earliestStartTime = "23:59";
  assignments.forEach(assignment => {
    const normalizedTime = normalizeTime(assignment.fromTime);
    if (compareTimeStrings(normalizedTime, earliestStartTime) < 0) {
      earliestStartTime = normalizedTime;
    }
  });
  return earliestStartTime;
};

// Helper function to subtract minutes from a time string
const subtractMinutes = (time: string, minutes: number): string => {
  const [hours, mins] = time.split(':').map(Number);
  const totalMinutes = hours * 60 + mins - minutes;
  const newHours = Math.floor(totalMinutes / 60);
  const newMins = totalMinutes % 60;
  return `${String(newHours).padStart(2, '0')}:${String(newMins).padStart(2, '0')}`;
};

// Helper function to compare time strings robustly
const compareTimeStrings = (time1: string, time2: string): number => {
  const normalize = (t: string) => normalizeTime(t).replace(':', '');
  const num1 = parseInt(normalize(time1), 10);
  const num2 = parseInt(normalize(time2), 10);
  return num1 - num2;
};

export const getEmployeeAvailabilityStatus = (
  employee: Employee,
  selectedDate: Date,
  assignments: Assignment[],
  vacations: Vacation[],
  t: (key: string, params?: any) => string,
  /** Afdelingens normtid; uden den bruges standard (08–16 mandag–fredag). */
  workHours: WorkHours = DEFAULT_WORK_HOURS,
): EmployeeAvailabilityInfo => {
  const dateStr = format(selectedDate, 'yyyy-MM-dd');
  
  // PRIORITY 1: Check vacation status with detailed information
  const vacationStatus = getEmployeeVacationStatus(employee.id, selectedDate, vacations);
  
  if (vacationStatus.isOnVacation) {
    if (vacationStatus.vacationType === 'full_day') {
      return {
        status: 'onVacation',
        statusText: t('employees.status.onVacation'),
        badgeColor: 'bg-warning-soft text-warning-soft-foreground border-transparent',
        badgeVariant: 'warning'
      };
    } else if (vacationStatus.vacationType === 'partial_day' && vacationStatus.startTime) {
      const formattedStartTime = normalizeTime(vacationStatus.startTime);
      return {
        status: 'partialVacation',
        statusText: t('vacation.offFrom', { time: formattedStartTime }),
        badgeColor: 'bg-warning-soft text-warning-soft-foreground border-transparent',
        badgeVariant: 'warning'
      };
    }
  }

  // PRIORITY 2: Check if employee is manually marked as on leave (fraværende)
  if (employee.onLeave) {
    return {
      status: 'onLeave',
      statusText: t('employees.status.onLeave'),
      badgeColor: 'bg-destructive-soft text-destructive-soft-foreground border-transparent',
      badgeVariant: 'error'
    };
  }

  // Get assignments for this employee on the selected date
  const targetDateStr = format(selectedDate, 'yyyy-MM-dd');
  
  const employeeAssignments = assignments.filter(assignment => {
    const assignmentDateStr = assignment.date.includes('T') 
      ? assignment.date.split('T')[0] 
      : assignment.date;
    
    const isOnDate = assignmentDateStr === targetDateStr;
    
    let isAssigned = false;
    const normalizedEmployees = normalizeEmployees(assignment.employees);
    if (normalizedEmployees && normalizedEmployees.length > 0) {
      isAssigned = normalizedEmployees.includes(employee.name) || normalizedEmployees.includes(employee.id);
    }
    
    return isOnDate && isAssigned;
  });

  if (employeeAssignments.length === 0) {
    return {
      status: 'available',
      statusText: t('employees.status.available'),
      badgeColor: 'bg-success-soft text-success-soft-foreground border-transparent',
      badgeVariant: 'success'
    };
  }

  // Booket tid tælles uanset mødetid (overlap én gang) og holdes op mod
  // afdelingens normtid for dagen. Se src/lib/workHours.ts.
  const booked = mergedBookedMinutes(employeeAssignments.map(a => ({ from: normalizeTime(a.fromTime), to: normalizeTime(a.toTime) })));
  const load = classifyDayLoad(booked, normMinutes(workHours, selectedDate));
  const latestEndTime = getLatestEndTime(employeeAssignments);
  const extra = {
    bookedMinutes: booked,
    normMinutes: load.normMinutes,
    freeMinutes: load.freeMinutes,
    overtimeMinutes: load.overtimeMinutes,
  };
  const da = t('employees.status.fullyBooked') === 'Fuldt booket';

  if (load.level === 'full' || load.level === 'nearlyFull') {
    const nearlyFull = load.level === 'nearlyFull';
    const base = nearlyFull
      ? t('employees.status.nearlyFull', { time: formatDuration(load.freeMinutes, da) })
      : t('employees.status.fullyBooked');
    const statusText = load.overtimeMinutes > 0
      ? `${base} · ${t('employees.status.overtime', { time: formatDuration(load.overtimeMinutes, da) })}`
      : base;
    return {
      status: 'fullyBooked',
      statusText,
      badgeColor: nearlyFull
        ? 'bg-warning-soft text-warning-soft-foreground border-transparent'
        : 'bg-destructive-soft text-destructive-soft-foreground border-transparent',
      badgeVariant: nearlyFull ? 'warning' : 'error',
      nearlyFull,
      ...extra,
    };
  }

  // Delvist booket: "Tilgængelig efter HH:MM", når den fri tid ligger efter
  // opgaverne; ellers hvor meget der er fri (fx en opgave midt på dagen).
  const formattedTime = latestEndTime.substring(0, 5);
  const dayEnd = dayHours(workHours, selectedDate)?.end;
  const statusText = dayEnd && formattedTime >= dayEnd
    ? t('employees.status.freeTime', { time: formatDuration(load.freeMinutes, da) })
    : t('employees.availableAfter', { time: formattedTime });

  return {
    status: 'partiallyBooked',
    statusText,
    badgeColor: 'bg-warning-soft text-warning-soft-foreground border-transparent',
    badgeVariant: 'warning',
    availableAt: latestEndTime,
    ...extra,
  };
};

export interface DaySchedule {
  /** Merged booked intervals, HH:MM–HH:MM */
  booked: Array<{ from: string; to: string }>;
  /** Free windows between/around bookings; from=null means "before", to=null means "after" */
  free: Array<{ from: string | null; to: string | null }>;
}

const hhmmToMin = (t?: string | null): number | null => {
  if (!t) return null;
  const [h, m] = t.split(':').map(Number);
  return Number.isFinite(h) ? h * 60 + (Number.isFinite(m) ? m : 0) : null;
};
const minToHhmm = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;

/** Booked and free time windows for one employee on one date (local yyyy-MM-dd). */
export const getEmployeeDaySchedule = (
  employee: Pick<Employee, 'id' | 'name'>,
  dateStr: string,
  assignments: Assignment[],
): DaySchedule => {
  const ranges: Array<[number, number]> = [];
  for (const a of assignments) {
    const d = a.date?.includes('T') ? a.date.split('T')[0] : a.date;
    if (d !== dateStr) continue;
    const emps = normalizeEmployees(a.employees) || [];
    if (!emps.includes(employee.id) && !emps.includes(employee.name)) continue;
    const s = hhmmToMin(a.fromTime); const e = hhmmToMin(a.toTime);
    if (s === null || e === null || e <= s) continue;
    ranges.push([s, e]);
  }
  ranges.sort((x, y) => x[0] - y[0]);
  const merged: Array<[number, number]> = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]); else merged.push([...r]);
  }
  const booked = merged.map(([s, e]) => ({ from: minToHhmm(s), to: minToHhmm(e) }));
  const free: DaySchedule['free'] = [];
  if (merged.length) {
    if (merged[0][0] > 0) free.push({ from: null, to: minToHhmm(merged[0][0]) });
    for (let i = 1; i < merged.length; i++) free.push({ from: minToHhmm(merged[i - 1][1]), to: minToHhmm(merged[i][0]) });
    if (merged[merged.length - 1][1] < 24 * 60) free.push({ from: minToHhmm(merged[merged.length - 1][1]), to: null });
  }
  return { booked, free };
};
