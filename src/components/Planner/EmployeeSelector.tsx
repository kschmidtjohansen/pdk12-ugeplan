import { useWorkHours } from '@/hooks/useWorkHours';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CapacityRing } from '@/components/ui/capacity-ring';
import { useVirtualizer } from '@tanstack/react-virtual';

import { Employee } from '@/types/employee';
import { Vacation } from '@/types/vacation';
import { Assignment } from '@/types/assignment';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { useTranslation } from '@/context/TranslationContext';
import { useAuth } from '@/context/AuthContext';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Users, MapPin, Search, Navigation, Plus } from 'lucide-react';

import { getEmployeeAvailabilityStatus, getEmployeeVacationStatus, isTemporaryExpiredOn } from '@/utils/employeeAvailability';
import { shouldRemoveEmployeeFromAssignment } from '@/utils/employeeAssignmentUtils';
import { haversineDistanceKm } from '@/utils/haversine';
import { useIsMobile } from '@/hooks/use-mobile';
import { getRoleBadgeClass } from '@/utils/roleColors';
import { useActiveTrainingsForDate } from '@/hooks/useActiveTrainings';
import TempExpiryBadge from '@/components/Employees/TempExpiryBadge';
import { selectLastAssignment } from '@/utils/proximityRanking';
import { useSickForDateValue } from '@/hooks/useSickDays';

type MultiDateAvailability = 'full' | 'partial' | 'none';

// Shared rule: a vikar is expired relative to the ASSIGNMENT date.
const isExpiredOn = isTemporaryExpiredOn;

interface EmployeeSelectorProps {
  employees: Employee[];
  selectedEmployees: string[];
  onToggle: (employeeId: string) => void;
  vacations: Vacation[];
  currentDate: string;
  assignments?: Assignment[];
  casePostcode?: string;
  caseLat?: number;
  caseLng?: number;
  allSelectedDates?: Date[];
  employeesLoading?: boolean;
}

export const EmployeeSelector: React.FC<EmployeeSelectorProps> = ({
  employees,
  selectedEmployees,
  onToggle,
  vacations,
  currentDate,
  assignments = [],
  casePostcode,
  caseLat,
  caseLng,
  allSelectedDates = [],
  employeesLoading = false
}) => {
  const { t, currentLanguage } = useTranslation();
  const { workHours } = useWorkHours();
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [autoRemovedEmployees, setAutoRemovedEmployees] = useState<string[]>([]);
  const { trainingIds: trainingIdsForDate } = useActiveTrainingsForDate(currentDate);
  const { sickIds: sickIdsForDate } = useSickForDateValue(currentDate);

  // Haversine sort — deps: employee list + assignment GPS coords
  const distanceMap = useMemo(() => {
    const map = new Map<string, number>();
    if (caseLat == null || caseLng == null) return map;
    for (const emp of employees) {
      if (emp.lat != null && emp.lng != null) {
        map.set(emp.id, haversineDistanceKm(caseLat, caseLng, emp.lat, emp.lng));
      }
    }
    return map;
  }, [employees, caseLat, caseLng]);

  // Role priority: servicemedarbejdere first within the same distance group
  const rolePriority = (emp: Employee): number => {
    const isService = emp.role === 'servicemedarbejder' || emp.roles?.includes('servicemedarbejder');
    return isService ? 0 : 1;
  };

  // Distance (postal code) is the primary factor; role only breaks ties within a distance group
  const sortedEmployees = useMemo(() => {
    // No assignment coords → skip sort entirely, return list as-is
    if (caseLat == null || caseLng == null) return employees;
    if (distanceMap.size === 0) return employees;
    return [...employees].sort((a, b) => {
      const distA = distanceMap.get(a.id);
      const distB = distanceMap.get(b.id);
      const aClose = distA != null && distA <= 15;
      const bClose = distB != null && distB <= 15;
      if (aClose !== bClose) return aClose ? -1 : 1;
      const prioA = rolePriority(a);
      const prioB = rolePriority(b);
      if (prioA !== prioB) return prioA - prioB;
      if (aClose && bClose) return distA! - distB!;
      return a.name.localeCompare(b.name);
    });
  }, [employees, caseLat, caseLng, distanceMap]);

  const top3NearbyIds = useMemo(() => {
    return sortedEmployees
      .filter(emp => {
        const d = distanceMap.get(emp.id);
        return d != null && d <= 15;
      })
      .slice(0, 3)
      .map(emp => emp.id);
  }, [sortedEmployees, distanceMap]);
  // Compute per-employee availability across all selected dates
  const multiDateAvailability = useMemo(() => {
    const map = new Map<string, MultiDateAvailability>();
    if (allSelectedDates.length === 0) return map;

    for (const emp of employees) {
      let unavailableCount = 0;
      for (const date of allSelectedDates) {
        try {
          const vacStatus = getEmployeeVacationStatus(emp.id, date, vacations);
          if (vacStatus.isOnVacation && vacStatus.vacationType === 'full_day') {
            unavailableCount++;
            continue;
          }
          if (emp.onLeave || emp.status === 'terminated' || emp.status === 'inactive') {
            unavailableCount++;
            continue;
          }
          if (isExpiredOn(emp, date)) {
            unavailableCount++;
            continue;
          }
          const avail = getEmployeeAvailabilityStatus(emp, date, assignments, vacations, t, workHours);
          if (avail.status === 'fullyBooked') {
            unavailableCount++;
          }
        } catch {
          // treat errors as available
        }
      }

      if (unavailableCount === 0) {
        map.set(emp.id, 'full');
      } else if (unavailableCount >= allSelectedDates.length) {
        map.set(emp.id, 'none');
      } else {
        map.set(emp.id, 'partial');
      }
    }
    return map;
  }, [employees, allSelectedDates, vacations, assignments, t, workHours]);

  const dateForComparison = (() => {
    try {
      let dateStr: string;
      if (currentDate.includes('/')) {
        const [day, month, year] = currentDate.split('/');
        dateStr = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
      } else if (currentDate.includes('T')) {
        dateStr = currentDate.split('T')[0];
      } else {
        dateStr = currentDate;
      }
      return new Date(dateStr + 'T12:00:00');
    } catch (e) {
      if (import.meta.env.DEV) console.error('Error parsing date for vacation check:', e);
      return new Date();
    }
  })();

  // Central set of locked employee ids — shared by rendering and keyboard
  // navigation so Enter-toggle respects the exact same rules as clicks.
  const disabledIdSet = useMemo(() => {
    const set = new Set<string>();
    for (const emp of employees) {
      if (!emp?.id) continue;
      if (selectedEmployees.includes(emp.id)) continue; // selected stays toggleable
      try {
        const vac = getEmployeeVacationStatus(emp.id, dateForComparison, vacations);
        const expired = isExpiredOn(emp, dateForComparison);
        // Fully booked (8+ h) stays selectable: shown red and flagged as a conflict on save.
        if (
          (vac.isOnVacation && vac.vacationType === 'full_day')
          || emp.onLeave
          || expired
          || trainingIdsForDate.has(emp.id)
          || sickIdsForDate.has(emp.id)
          || emp.status === 'terminated'
          || emp.status === 'inactive'
        ) {
          set.add(emp.id);
        }
      } catch {
        // treat errors as enabled
      }
    }
    return set;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employees, selectedEmployees, vacations, assignments, trainingIdsForDate, sickIdsForDate, currentDate, t, workHours]);

  useEffect(() => {
    const employeesToRemove: string[] = [];
    
    selectedEmployees.forEach(employeeId => {
      const employee = employees.find(emp => emp.id === employeeId);
      if (employee && shouldRemoveEmployeeFromAssignment(employee, currentDate, vacations)) {
        employeesToRemove.push(employeeId);
      }
    });

    if (employeesToRemove.length > 0) {
      if (import.meta.env.DEV) {
        console.log('[EmployeeSelector] Auto-removing unavailable employees:', employeesToRemove);
      }
      setAutoRemovedEmployees(employeesToRemove.map(id => 
        employees.find(emp => emp.id === id)?.name || id
      ));
      
      employeesToRemove.forEach(employeeId => {
        onToggle(employeeId);
      });
    }
  }, [employees, vacations, currentDate, selectedEmployees, onToggle]);
  
  // "Nærmeste lige nu": afstand fra dagens seneste opgave, ellers hjemmeadresse.
  const nearestNow = useMemo(() => {
    if (caseLat == null || caseLng == null) return [];
    const dayStr = (() => { const d = dateForComparison; return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
    const dayAssignments = assignments.filter(a => a.date === dayStr && a.lat != null && a.lng != null);
    const rows: { emp: Employee; km: number; from: string }[] = [];
    for (const emp of employees) {
      if (!emp?.id || selectedEmployees.includes(emp.id) || disabledIdSet.has(emp.id)) continue;
      const mine = dayAssignments.filter(a =>
        a.assignedEmployees?.some(e => e.id === emp.id) || (Array.isArray(a.employees) && a.employees.includes(emp.id)));
      const last = selectLastAssignment(mine);
      if (last) {
        rows.push({ emp, km: haversineDistanceKm(caseLat, caseLng, last.lat!, last.lng!), from: `${last.location} (${last.fromTime?.slice(0, 5)}–${last.toTime?.slice(0, 5)})` });
      } else if (emp.lat != null && emp.lng != null) {
        rows.push({ emp, km: haversineDistanceKm(caseLat, caseLng, emp.lat, emp.lng), from: currentLanguage === 'da' ? 'hjemmeadresse' : 'home' });
      }
    }
    return rows.sort((a, b) => a.km - b.km).slice(0, 2);
  }, [caseLat, caseLng, assignments, employees, selectedEmployees, disabledIdSet, dateForComparison, currentLanguage]);

  const getDisplayText = () => {
    if (selectedEmployees.length === 0) {
      return t('planner.selectEmployees');
    }
    if (selectedEmployees.length === 1) {
      const employee = employees.find(emp => emp.id === selectedEmployees[0]);
      return employee?.name || selectedEmployees[0];
    }
    return `${selectedEmployees.length} ${t('employees.selected')}`;
  };

  useEffect(() => {
    if (import.meta.env.DEV) {
      console.log("EmployeeSelector - Current date:", currentDate);
      if (import.meta.env.DEV) console.log("EmployeeSelector - Selected employees:", selectedEmployees);
      if (import.meta.env.DEV) console.log("EmployeeSelector - User role:", user?.role);
      if (import.meta.env.DEV) console.log("EmployeeSelector - Sorted employees count:", sortedEmployees.length);
      if (import.meta.env.DEV) console.log("EmployeeSelector - All assignments:", assignments);
      if (import.meta.env.DEV) console.log("EmployeeSelector - Date for comparison:", dateForComparison);
      if (import.meta.env.DEV) console.log("EmployeeSelector - Auto-removed employees:", autoRemovedEmployees);
    }
  }, [currentDate, selectedEmployees, assignments, user?.role, sortedEmployees.length, dateForComparison, autoRemovedEmployees]);

  const visibleEmployees = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const filtered = term
      ? sortedEmployees.filter(emp => (emp?.name || '').toLowerCase().includes(term))
      : sortedEmployees;
    // Keep selected employees at the top so they can be removed without scrolling.
    const selectedSet = new Set(selectedEmployees);
    const selected = filtered.filter(emp => selectedSet.has(emp.id));
    const rest = filtered.filter(emp => !selectedSet.has(emp.id));
    return [...selected, ...rest];
  }, [sortedEmployees, searchTerm, selectedEmployees]);

  // Keyboard navigation: arrows move the active row (and scroll the
  // virtualized list to it), Enter toggles the active employee.
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      const len = visibleEmployees.length;
      if (len === 0) return;
      setActiveIndex((prev) => {
        const delta = e.key === 'ArrowDown' ? 1 : -1;
        const next = (((prev ?? 0) + delta) % len + len) % len;
        rowVirtualizer.scrollToIndex(Math.floor(next / columns), { align: 'auto' });
        return next;
      });
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      const emp = visibleEmployees[activeIndex];
      if (emp && !disabledIdSet.has(emp.id)) {
        onToggle(emp.id);
      }
      return;
    }
    if (e.key === 'Escape') {
      // Let the Popover/Drawer handle closing.
      return;
    }
    e.stopPropagation();
  };

  const renderSearchField = () => (
    <div className="sticky top-0 z-10 bg-popover border-b p-2">
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          ref={searchInputRef}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={t('employees.searchPlaceholder')}
          className="pl-8 h-9"
          onKeyDown={handleSearchKeyDown}
        />
      </div>
    </div>
  );

  // Virtualization: only visible rows are rendered so the selector stays fast
  // even with several hundred employees in a department.
  const scrollRef = useRef<HTMLDivElement>(null);
  const columns = isMobile ? 1 : 2;

  const employeeRows = useMemo(() => {
    const rows: Employee[][] = [];
    for (let i = 0; i < visibleEmployees.length; i += columns) {
      rows.push(visibleEmployees.slice(i, i + columns));
    }
    return rows;
  }, [visibleEmployees, columns]);

  const rowVirtualizer = useVirtualizer({
    count: employeeRows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 60,
    overscan: 8,
  });

  useEffect(() => {
    if (employeeRows.length > 0) {
      rowVirtualizer.scrollToIndex(0);
    }
    setActiveIndex(0);
    // Reset scroll position whenever the filtered result changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm]);

  // Reset the keyboard highlight whenever the selector is (re)opened.
  useEffect(() => {
    if (open) setActiveIndex(0);
  }, [open]);

  // Re-measure once the popover/drawer has mounted so the virtualizer
  // never observes a 0-height scroll element and returns zero rows.
  useEffect(() => {
    if (open) {
      // Wait for the portal/animation frame before measuring.
      const raf = requestAnimationFrame(() => rowVirtualizer.measure());
      return () => cancelAnimationFrame(raf);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, employeeRows.length]);

  const renderEmployeeButton = (employee: Employee, isLast: boolean, flatIndex: number) => {


        try {
          if (!employee || !employee.id || !employee.name) {
            if (import.meta.env.DEV) console.error('[EmployeeSelector] Invalid employee object:', employee);
            return null;
          }

          const isSelected = selectedEmployees.includes(employee.id);
          
          const isExpired = isExpiredOn(employee, dateForComparison);
          
          let vacationStatus;
          try {
            vacationStatus = getEmployeeVacationStatus(employee.id, dateForComparison, vacations);
          } catch (err) {
            if (import.meta.env.DEV) console.error(`[EmployeeSelector] Error getting vacation status for ${employee.name}:`, err);
            vacationStatus = { isOnVacation: false, vacationType: 'none' };
          }
          
          const isManuallyOnLeave = employee.onLeave || false;
          
          let availabilityInfo;
          try {
            availabilityInfo = getEmployeeAvailabilityStatus(employee, dateForComparison, assignments, vacations, t, workHours);
          } catch (err) {
            if (import.meta.env.DEV) console.error(`[EmployeeSelector] Error getting availability status for ${employee.name}:`, err);
            availabilityInfo = { status: 'available', statusText: '', badgeColor: '' };
          }
          
          const isOnTraining = trainingIdsForDate.has(employee.id);
          // Fully booked (8+ hours across assignments on the selected date) => not selectable.
          // Partially booked (< 8 hours) stays selectable for additional assignments.
          const isFullyBooked = availabilityInfo.status === 'fullyBooked';
          // Already selected for THIS assignment => always toggleable (can be removed again).
          const isDisabled = disabledIdSet.has(employee.id);
          const isActive = flatIndex === activeIndex;

          // Explain WHY a locked employee cannot be selected (priority order)
          let lockReason: string | null = null;
          if (isDisabled) {
            if (vacationStatus.isOnVacation && vacationStatus.vacationType === 'full_day') {
              lockReason = t('employees.lockedReasonVacation');
            } else if (isManuallyOnLeave) {
              lockReason = t('employees.lockedReasonOnLeave');
            } else if (sickIdsForDate.has(employee.id)) {
              lockReason = t('employees.lockedReasonAbsent');

            } else if (isOnTraining) {
              lockReason = t('employees.lockedReasonTraining');
            } else if (isFullyBooked) {
              const hours = ((availabilityInfo.bookedMinutes ?? 480) / 60)
                .toFixed(1)
                .replace('.', currentLanguage === 'da' ? ',' : '.');
              lockReason = t('employees.lockedReasonFullyBooked', { hours });
            } else if (isExpired) {
              lockReason = t('employees.lockedReasonExpired');
            } else if (employee.status === 'terminated') {
              lockReason = t('employees.lockedReasonTerminated');
            } else if (employee.status === 'inactive') {
              lockReason = t('employees.lockedReasonInactive');
            }
          }

          const dist = distanceMap.get(employee.id);
          const isNearby = dist != null && dist <= 15;
          const isTop3 = top3NearbyIds.includes(employee.id);
          const formattedDist = dist != null
            ? (currentLanguage === 'da' ? dist.toFixed(1).replace('.', ',') : dist.toFixed(1))
            : null;
          
          return (
            <Tooltip key={employee.id}>
              <TooltipTrigger asChild>
            <button
              type="button"
              disabled={isDisabled}
              className={`w-full text-left flex items-center gap-3 py-3 px-4 transition-colors ${
                !isLast ? 'border-b border-border/40' : ''
              } ${
                isDisabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:bg-accent/50'
              } ${
                isSelected ? 'bg-accent/30' : ''
              } ${
                isActive ? 'ring-2 ring-inset ring-primary bg-accent/40' : ''
              }`}
              onMouseEnter={() => setActiveIndex(flatIndex)}
              onFocus={() => setActiveIndex(flatIndex)}
              onPointerUp={(e) => {
                e.stopPropagation();
                e.preventDefault();
                if (!isDisabled) {
                  onToggle(employee.id);
                }
              }}
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
              }}
            >
              <Checkbox
                checked={isSelected}
                disabled={isDisabled}
                className="pointer-events-none"
              />
              {(availabilityInfo.bookedMinutes ?? 0) > 0 && (
                <CapacityRing minutes={availabilityInfo.bookedMinutes ?? 0} />
              )}

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <div className="flex flex-col min-w-0">
                    <span className="font-medium text-foreground truncate flex items-center gap-1.5">
                      {allSelectedDates.length > 0 && multiDateAvailability.has(employee.id) && (
                        <span
                          className={`inline-block w-2 h-2 rounded-full flex-shrink-0 ${
                            multiDateAvailability.get(employee.id) === 'full'
                              ? 'bg-success'
                              : multiDateAvailability.get(employee.id) === 'partial'
                                ? 'bg-warning'
                                : 'bg-destructive'
                          }`}
                        />
                      )}
                      {employee.name}
                      <Badge
                        variant="outline"
                        className={`text-[10px] px-1.5 py-0 h-4 leading-none ${getRoleBadgeClass(employee.role)}`}
                      >
                        {t(`employees.${employee.role}`) || employee.role}
                      </Badge>
                    </span>
                    {isNearby && formattedDist && (
                      <span className={`text-xs flex items-center gap-1 mt-0.5 ${isTop3 ? 'text-success font-medium' : 'text-muted-foreground'}`}>
                        <MapPin className={`h-3 w-3 ${isTop3 ? 'text-success' : ''}`} />
                        {formattedDist} km {t('ui.away')}
                      </span>
                    )}
                    {isDisabled && lockReason && (
                      <span className="text-xs text-muted-foreground mt-0.5">
                        {lockReason}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-1 ml-2 flex-shrink-0">
                    {isOnTraining && (
                      <Badge size="sm" className="bg-warning-soft text-warning-soft-foreground border border-warning/30 hover:bg-warning-soft">
                        Kursus
                      </Badge>
                    )}
                    {!isExpired && <TempExpiryBadge employee={employee} short />}
                    {isExpired && (
                      <Badge variant="destructive" size="sm">
                        {t('employees.statusExpired')}
                      </Badge>
                    )}
                    {(employee.status === 'terminated' || employee.status === 'inactive') && (
                      <Badge variant="outline" size="sm" className="text-destructive border-destructive/30">
                        {employee.status === 'terminated' ? t('employees.statusTerminated') : t('employees.statusInactive')}
                      </Badge>
                    )}
                    {vacationStatus.isOnVacation && vacationStatus.vacationType === 'partial_day' && (
                      <Badge variant="warning" size="sm">
                        {availabilityInfo.statusText}
                      </Badge>
                    )}
                    {isFullyBooked && !isDisabled && (
                      <Badge variant="destructive" size="sm">
                        {availabilityInfo.statusText}
                      </Badge>
                    )}
                    {availabilityInfo.status !== 'available' && !isFullyBooked && !vacationStatus.isOnVacation && !isDisabled && (
                      <Badge variant="warning" size="sm">
                        {availabilityInfo.statusText}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </button>
              </TooltipTrigger>
              {lockReason && (
                <TooltipContent side="top" className="max-w-xs">
                  {lockReason}
                </TooltipContent>
              )}
            </Tooltip>

          );
        } catch (err) {
          if (import.meta.env.DEV) console.error(`[EmployeeSelector] Error rendering employee ${employee?.name || 'unknown'}:`, err);
          return null;
        }
  };

  const renderEmployeeList = () => {
    const virtualRows = rowVirtualizer.getVirtualItems();
    return (
      <TooltipProvider delayDuration={200}>
        {employeesLoading ? (
          <div className="space-y-2 py-2" aria-label={`${t('common.loading')}...`}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="grid grid-cols-1 sm:grid-cols-2 gap-x-2">
                <div className="flex items-center gap-3 px-2 py-2.5">
                  <div className="h-4 w-4 rounded bg-muted animate-pulse" />
                  <div className="h-8 w-8 rounded-full bg-muted animate-pulse" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3.5 w-2/3 rounded bg-muted animate-pulse" />
                    <div className="h-3 w-1/3 rounded bg-muted animate-pulse" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : visibleEmployees.length === 0 ? (
          <div className="py-8 px-4 flex flex-col items-center text-center gap-2">
            <Users className="h-8 w-8 text-muted-foreground/50" />
            {searchTerm.trim() ? (
              <>
                <p className="text-sm font-medium">{t('employees.noSearchResults')}</p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => setSearchTerm('')}
                >
                  {t('employees.clearSearch')}
                </Button>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">{t('employees.noEmployeesAvailable')}</p>
            )}
          </div>
        ) : virtualRows.length === 0 ? (
          // Fallback: virtualizer has not measured yet (e.g. popover just
          // opened). Render rows plainly so the list is never blank.
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-2 py-1">
            {visibleEmployees.map((employee, index) => (
              <React.Fragment key={employee.id}>
                {renderEmployeeButton(employee, index === visibleEmployees.length - 1, index)}
              </React.Fragment>
            ))}
          </div>
        ) : (
          <div
            className="relative w-full py-1"
            style={{ height: rowVirtualizer.getTotalSize() }}
          >
            {virtualRows.map((virtualRow) => {
              const row = employeeRows[virtualRow.index];
              const isLastRow = virtualRow.index === employeeRows.length - 1;
              return (
                <div
                  key={virtualRow.key}
                  data-index={virtualRow.index}
                  ref={rowVirtualizer.measureElement}
                  className="absolute left-0 top-0 w-full grid grid-cols-1 sm:grid-cols-2 gap-x-2"
                  style={{ transform: `translateY(${virtualRow.start}px)` }}
                >
                  {row.map((employee, colIndex) => (
                    <React.Fragment key={employee.id}>
                      {renderEmployeeButton(employee, isLastRow, virtualRow.index * columns + colIndex)}
                    </React.Fragment>
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </TooltipProvider>
    );
  };


  const triggerButton = (
    <Button 
      variant="outline" 
      className="w-full justify-between h-11 px-4 py-2"
    >
      <div className="flex items-center gap-2">
        <Users className="h-4 w-4" />
        <span className="truncate">{getDisplayText()}</span>
      </div>
    </Button>
  );

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium">{t('planner.employees')}</label>

      {caseLat != null && caseLng != null && (
        <div className="rounded-lg border border-primary/20 bg-primary/5 p-2">
          <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-primary">
            <Navigation className="h-3.5 w-3.5" aria-hidden />
            {t('ui.nearestNow')}
          </p>
          {nearestNow.length === 0 ? (
            <p className="text-xs text-muted-foreground">{t('ui.noneNearby')}</p>
          ) : (
            <ul className="space-y-1">
              {nearestNow.map(({ emp, km, from }) => (
                <li key={emp.id} className="flex items-center justify-between gap-2">
                  <div className="min-w-0 text-sm">
                    <span className="font-medium text-foreground">{emp.name}</span>
                    <span className="text-muted-foreground tabular-nums"> · {km.toFixed(1).replace('.', currentLanguage === 'da' ? ',' : '.')} km</span>
                    <p className="truncate text-xs text-muted-foreground">{t('ui.fromLower')} {from}</p>
                  </div>
                  <Button type="button" size="sm" variant="outline" className="min-h-9 shrink-0" onClick={() => onToggle(emp.id)}>
                    <Plus className="mr-1 h-3.5 w-3.5" />{t('common.add')}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      
      {autoRemovedEmployees.length > 0 && (
        <div className="text-sm text-warning bg-warning-soft border border-warning/30 rounded p-2">
          {t('employees.autoRemovedUnavailable')}: {autoRemovedEmployees.join(', ')}
        </div>
      )}
      
      {isMobile ? (
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerTrigger asChild>
            {triggerButton}
          </DrawerTrigger>
          <DrawerContent className="max-h-[85dvh]">
            <DrawerHeader>
              <DrawerTitle>{t('planner.employees')}</DrawerTitle>
            </DrawerHeader>
            <div className="px-4">{renderSearchField()}</div>
            <div 
              ref={scrollRef}
              className="h-[65dvh] overflow-y-auto px-4 pb-4"
              style={{ touchAction: 'pan-y', overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch' } as React.CSSProperties}
            >

              {renderEmployeeList()}
            </div>
          </DrawerContent>
        </Drawer>
      ) : (
        <Popover modal={true} open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            {triggerButton}
          </PopoverTrigger>
          <PopoverContent
            className="w-[760px] max-w-[calc(100vw-2rem)] p-0 z-[60] bg-popover border shadow-lg"
            side="bottom"
            align="start"
            avoidCollisions={true}
            sideOffset={6}
            collisionPadding={12}
            onOpenAutoFocus={(e) => {
              // Focus the search field so keyboard navigation works immediately.
              e.preventDefault();
              searchInputRef.current?.focus();
            }}
          >
            {renderSearchField()}
            <div 
              ref={scrollRef}
              className="max-h-[min(50vh,420px)] overflow-y-auto"


              onWheel={(e) => e.stopPropagation()}
            >
              {renderEmployeeList()}
            </div>
          </PopoverContent>
        </Popover>
      )}

    </div>
  );
};

export default EmployeeSelector;
