import React, { useEffect, useMemo, useState } from 'react';
import { DndContext, DragOverlay, TouchSensor, KeyboardSensor, useSensor, useSensors, pointerWithin, closestCenter, type DragStartEvent, type DragEndEvent, type DragMoveEvent } from '@dnd-kit/core';
import { CalendarMouseSensor } from './CalendarDragElements';
import { toast } from 'sonner';
import { CalendarLane, CalendarTask } from './CalendarDragElements';
import { calendarChange, calendarEmployeeIds, type CalendarChange, type CalendarDragMode } from '@/utils/calendarDrag';
import { format, parseISO, isSameDay } from 'date-fns';
import type { Locale } from 'date-fns';
import { useDateLocale } from '@/hooks/useDateLocale';
import { Assignment } from '@/types/assignment';
import type { CrossBusyForDate } from '@/hooks/useCrossSubDeptBusy';
import { Employee } from '@/types/employee';
import { Vacation } from '@/types/vacation';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ChevronDown, Users, Send, Trash2, Pencil } from 'lucide-react';
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from '@/components/ui/context-menu';
import { cn } from '@/lib/utils';
import { getEmployeeColor } from './employeeColors';
import { useTranslation } from '@/context/TranslationContext';
import { useAuth } from '@/context/AuthContext';
import { sortEmployeesOwnFirst } from '@/utils/employeeSort';
import { partialAbsencePeriod } from '@/utils/plannerAbsence';
import {
  DAY_START_HOUR,
  HOUR_PX,
  toMinutes,
  hourSlots,
  gridHeightPx,
  minuteToPx,
  slotTopPx,
  slotHeightPx,
  hourLabel,
  isWithinDay,
  layoutOverlaps,
} from '@/utils/calendarTimeGrid';

interface Props {
  dates: string[];
  assignments: Assignment[];
  employees: Employee[];
  vacations: Vacation[];
  onViewDetails: (a: Assignment) => void;
  onCreateAssignment?: (date: string) => void;
  canEdit: boolean;
  onEditAssignment?: (a: Assignment) => void;
  onCalendarChange?: (a: Assignment, change: CalendarChange) => Promise<void>;
  onPreviousWeek?: () => void;
  onNextWeek?: () => void;
  onPublishAssignment?: (id: string) => void;
  onDeleteAssignment?: (id: string) => void;
  operationStates?: Record<string, 'publishing' | 'deleting' | 'updating' | null>;
  /** Busy times from other (sub-)departments — times only, no task details. */
  crossBusyByDate?: Record<string, CrossBusyForDate>;
}


const dateLabel = (d: string | undefined, dateLocale: Locale) => {
  if (!d) return '';
  try { return format(parseISO(d), 'EEE d. MMM yyyy', { locale: dateLocale }); } catch { return d; }
};

const PlannerCalendarView: React.FC<Props> = ({ dates, assignments, employees, vacations, onViewDetails, onCreateAssignment, canEdit, onEditAssignment, onCalendarChange, onPreviousWeek, onNextWeek, onPublishAssignment, onDeleteAssignment, operationStates = {}, crossBusyByDate }) => {
  const { t: tr, currentLanguage } = useTranslation();
  const sensors = useSensors(useSensor(CalendarMouseSensor, { activationConstraint: { distance: 5 } }), useSensor(TouchSensor, { activationConstraint: { delay: 500, tolerance: 8 } }), useSensor(KeyboardSensor));
  const [drag, setDrag] = useState<{ task: Assignment; employeeId: string; mode: CalendarDragMode; change: CalendarChange | null } | null>(null);
  const dragging = React.useRef(false);
  const suppressClick = React.useRef(false);
  const [saving, setSaving] = useState(false);
  const startDrag = ({ active }: DragStartEvent) => {
    dragging.current = true; suppressClick.current = true;
    const data = active.data.current;
    if (!data?.task || !canEdit || saving) return;
    const task = data.task as Assignment;
    if (calendarEmployeeIds(task).length > 1) { toast.warning(tr('planner.calendarDrag.multipleEmployees')); return; }
    setDrag({ task, employeeId: data.employeeId as string, mode: data.mode as CalendarDragMode, change: null });
  };
  const moveDrag = ({ delta, over }: DragMoveEvent) => {
    if (!drag) return;
    const employeeId = over ? String(over.id) : drag.employeeId;
    setDrag({ ...drag, change: calendarChange(drag.task, drag.mode, delta.y, employeeId) });
  };
  const finishDrag = async ({ delta, over }: DragEndEvent) => {
    dragging.current = false;
    setTimeout(() => { suppressClick.current = false; }, 100);
    const current = drag; setDrag(null);
    if (!current || !over || !canEdit || !onCalendarChange || saving) return;
    const employeeId = String(over.id);
    if (!employees.some(e => e.id === employeeId)) return;
    const change = calendarChange(current.task, current.mode, delta.y, employeeId);
    if (!change || (change.fromTime === current.task.fromTime.slice(0, 5) && change.toTime === current.task.toTime.slice(0, 5) && change.employeeId === current.employeeId)) return;
    setSaving(true);
    try { await onCalendarChange(current.task, change); } catch { /* Existing save handler reports failures and rolls back. */ }
    finally { setSaving(false); }
  };
  const { user } = useAuth();
  const dateLocale = useDateLocale();
  const swipeRef = React.useRef<{ x: number; y: number; scroller: Element | null; scrollLeft: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    // Remember the nearest horizontally scrollable ancestor so we can tell a
    // week-swipe apart from a pan-scroll inside the day strip or grid.
    const scroller = (e.target as HTMLElement).closest?.('.overflow-x-auto, .overflow-auto') ?? null;
    swipeRef.current = { x: t.clientX, y: t.clientY, scroller, scrollLeft: scroller?.scrollLeft ?? 0 };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (dragging.current || suppressClick.current) { swipeRef.current = null; return; }
    const st = swipeRef.current; swipeRef.current = null; if (!st) return;
    const t = e.changedTouches[0]; const dx = t.clientX - st.x; const dy = t.clientY - st.y;
    if (Math.abs(dx) < 80 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    // If the gesture scrolled a scrollable child, it was a pan — not a week swipe.
    if (st.scroller && Math.abs(st.scroller.scrollLeft - st.scrollLeft) > 4) return;
    if (dx < 0) onNextWeek?.(); else onPreviousWeek?.();
  };
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const [day, setDay] = useState<string>(() => (dates.includes(todayStr) ? todayStr : dates[0]));
  // Query refreshes can replace the array without changing the available lanes.
  // Cancel only when the actual calendar identity/access changes, not its array reference.
  const employeeIdsKey = JSON.stringify(employees.map(e => e.id).sort());
  useEffect(() => { setDrag(null); dragging.current = false; }, [day, canEdit, employeeIdsKey, user?.id]);
  useEffect(() => { if (!dates.includes(day)) setDay(dates.includes(todayStr) ? todayStr : dates[0]); }, [dates, day, todayStr]);

  // Egen kalender først, derefter de andres alfabetisk
  const sorted = useMemo(() => sortEmployeesOwnFirst(employees, user?.id), [employees, user?.id]);
  const [selected, setSelected] = useState<Set<string>>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('plannerCalendarEmployees') || '[]');
      if (Array.isArray(saved) && saved.length) return new Set(saved);
    } catch { /* ignore */ }
    return new Set();
  });
  // Default: fugtteknikere, ellers alle med opgaver i ugen
  useEffect(() => {
    if (selected.size || !employees.length) return;
    const fugt = employees.filter(e => e.role === 'fugttekniker' || e.roles?.includes('fugttekniker')).map(e => e.id);
    const busy = new Set(assignments.flatMap(a => a.assignedEmployees?.map(x => x.id) || []));
    setSelected(new Set(fugt.length ? fugt : employees.filter(e => busy.has(e.id)).map(e => e.id)));
  }, [employees, assignments, selected.size]);
  useEffect(() => { localStorage.setItem('plannerCalendarEmployees', JSON.stringify([...selected])); }, [selected]);

  const toggle = (id: string) => setSelected(prev => { const n = new Set(prev); if (n.has(id)) { n.delete(id); } else { n.add(id); } return n; });
  const lanes = sorted.filter(e => selected.has(e.id));
  const dayAssignments = assignments.filter(a => a.date === day);

  const absentOn = (empId: string) => vacations.find(v => v.status === 'approved' && v.user_id === empId && v.start_date <= day && v.end_date >= day);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [tapped, setTapped] = useState<Assignment | null>(null);
  const isTouch = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(hover: none) and (pointer: coarse)').matches, []);
  const [minimized, setMinimized] = useState<boolean>(() => {
    try { return localStorage.getItem('plannerCalendarSidebarMinimized') === '1'; } catch { return false; }
  });
  useEffect(() => { try { localStorage.setItem('plannerCalendarSidebarMinimized', minimized ? '1' : '0'); } catch { /* ignore */ } }, [minimized]);
  const [now, setNow] = useState(new Date());
  useEffect(() => { const i = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(i); }, []);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const showNow = day === todayStr && isWithinDay(nowMin);
  const hours = hourSlots();
  const gridHeight = gridHeightPx();
  const scrollRef = React.useRef<HTMLDivElement | null>(null);
  const autoScrolledDay = React.useRef<string | null>(null);
  // A full day does not fit on screen — jump to the current time once when today is opened.
  useEffect(() => {
    if (day !== todayStr || autoScrolledDay.current === day) return;
    const el = scrollRef.current;
    if (!el) return;
    autoScrolledDay.current = day;
    el.scrollTop = Math.max(0, minuteToPx(nowMin) - el.clientHeight / 2);
  }, [day, todayStr, nowMin, lanes.length]);

  return (
    <DndContext sensors={sensors} autoScroll={drag?.mode === 'move'} collisionDetection={args => args.pointerCoordinates ? pointerWithin(args) : closestCenter(args)} onDragStart={startDrag} onDragMove={moveDrag} onDragEnd={finishDrag} onDragCancel={() => { dragging.current = false; setDrag(null); setTimeout(() => { suppressClick.current = false; }, 100); }}>
    <TooltipProvider delayDuration={300}>
    <div className="flex flex-col lg:flex-row gap-3 lg:gap-4" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      {/* Filterkolonne — sammenklappelig på mobil */}
      <aside className={cn('facet-card shrink-0 p-3 transition-all duration-200 ease-facet', minimized ? 'lg:w-11' : 'lg:w-60')}>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              if (window.matchMedia('(min-width: 1024px)').matches) setMinimized(m => !m);
              else setFiltersOpen(o => !o);
            }}
            title={minimized ? tr('ui.showEmployees') : tr('ui.minimizeEmployeeList')}
            className="flex min-w-0 flex-1 items-center gap-2 min-h-[36px] text-xs font-semibold text-muted-foreground uppercase tracking-wide hover:text-foreground transition-colors"
          >
            <Users className="h-3.5 w-3.5 shrink-0" />
            <span className={cn('truncate', minimized && 'lg:hidden')}>{tr('ui.employees')} ({lanes.length})</span>
            <ChevronDown className={cn('h-3.5 w-3.5 shrink-0 lg:hidden transition-transform', filtersOpen && 'rotate-180')} />
            <ChevronDown className={cn('hidden lg:block h-3.5 w-3.5 shrink-0 transition-transform', minimized ? 'rotate-180' : 'rotate-90')} />
          </button>
        </div>
        <div className={cn('mt-2 grid grid-cols-2 gap-1', minimized && 'lg:hidden', !filtersOpen && 'hidden lg:grid')}>
          <Button variant="outline" size="sm" className="h-8 w-full px-2 text-xs" onClick={() => setSelected(new Set(sorted.map(e => e.id)))}>{tr('common.all')}</Button>
          <Button variant="outline" size="sm" className="h-8 w-full px-2 text-xs" onClick={() => setSelected(new Set(sorted.filter(e => e.role === 'fugttekniker' || e.roles?.includes('fugttekniker')).map(e => e.id)))}>{tr('ui.moisture')}</Button>
        </div>
        <div className={cn('mt-2 max-h-56 lg:max-h-[640px] overflow-y-auto space-y-0.5', !filtersOpen && 'hidden', !minimized && 'lg:block')}>
          {sorted.map((e, i) => {
            const c = getEmployeeColor(e.id, i);
            return (
              <label key={e.id} className="flex items-center gap-2 rounded-md px-1.5 py-1 text-sm hover:bg-muted cursor-pointer min-h-[40px] lg:min-h-[32px]">
                <Checkbox checked={selected.has(e.id)} onCheckedChange={() => toggle(e.id)} />
                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: c.border }} />
                <span className="truncate">{e.name}</span>
              </label>
            );
          })}
        </div>
      </aside>

      <div className="facet-card flex-1 min-w-0 overflow-hidden">
        {/* Dagsvælger */}
        <div className="flex gap-1 p-2 border-b border-border overflow-x-auto">
          {dates.map(d => {
            const dt = parseISO(d);
            return (
              <Button key={d} size="sm" variant={d === day ? 'default' : 'ghost'} onClick={() => setDay(d)}
                className={cn('h-9 px-3 text-xs capitalize shrink-0', isSameDay(dt, new Date()) && d !== day && 'text-primary font-semibold')}>
                {format(dt, 'EEE d. MMM', { locale: dateLocale })}
              </Button>
            );
          })}
        </div>

        {lanes.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">{tr('ui.selectEmployeesForCalendar')}</div>
        ) : (
          <div ref={scrollRef} className="overflow-auto max-h-[75vh]">
            <div className="min-w-full w-max">
              {/* Header + heldagsrække */}
              <div className="flex sticky top-0 z-20 bg-card border-b border-border">
                <div className="w-14 shrink-0 sticky left-0 bg-card z-30" />
                {lanes.map(e => {
                  const abs = absentOn(e.id);
                  const pending = vacations.filter(v => v.status === 'pending' && v.user_id === e.id && v.start_date <= day && v.end_date >= day);
                  const c = getEmployeeColor(e.id, sorted.findIndex(s => s.id === e.id));
                  return (
                    <div key={e.id} className="flex-1 min-w-[130px] sm:min-w-[150px] border-l border-border px-2 py-1.5" style={{ borderTop: `3px solid ${c.border}` }}>
                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: c.border }} />
                        <span className="text-xs font-semibold truncate">{e.name}</span>
                      </div>
                      <div className="min-h-5 mt-1 flex flex-col gap-1">
                        {abs && <span className="inline-block max-w-full truncate rounded bg-destructive/15 text-destructive text-[10px] font-medium px-1.5 py-0.5">{abs.request_type === 'partial_day' ? `${tr('ui.absence')} ${abs.start_time?.slice(0,5) ?? ''}–${abs.end_time?.slice(0,5) ?? ''}` : tr('ui.absenceOrVacation')}</span>}
                        {pending.map(v => <span key={v.id} title={`${v.reason || tr('ui.absence')} · ${partialAbsencePeriod(v) || day}`} className="rounded border border-dashed border-warning bg-warning-soft px-1.5 py-0.5 text-[10px] font-medium text-warning-soft-foreground">
                          {currentLanguage === 'da' ? 'Afventer' : 'Pending'} · {v.reason || tr('ui.absence')}{partialAbsencePeriod(v) ? ` (${partialAbsencePeriod(v)})` : ''}
                        </span>)}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex relative" style={{ height: gridHeight }}>
                {/* Tidsakse */}
                <div className="w-14 shrink-0 sticky left-0 bg-card z-10 relative">
                  {hours.map(h => (
                    <div key={h} className={cn('absolute right-1.5 text-[10px] text-muted-foreground', h === DAY_START_HOUR ? 'translate-y-0.5' : '-translate-y-1/2')} style={{ top: (h - DAY_START_HOUR) * HOUR_PX }}>
                      {hourLabel(h)}
                    </div>
                  ))}
                  <div className="absolute right-1.5 text-[10px] text-muted-foreground -translate-y-full" style={{ top: gridHeight }}>23:59</div>
                </div>
                {lanes.map((e, li) => {
                  const items = dayAssignments.filter(a => a.assignedEmployees?.some(x => x.id === e.id) || a.employees?.includes(e.id));
                  const c = getEmployeeColor(e.id, sorted.findIndex(s => s.id === e.id));
                  return (
                    <CalendarLane key={e.id} id={e.id} className={cn('flex-1 min-w-[130px] sm:min-w-[150px] border-l border-border relative', absentOn(e.id) && 'bg-muted/40')}>
                      {hours.map(h => (
                        <button key={h} type="button" disabled={!canEdit || !onCreateAssignment}
                          onClick={() => onCreateAssignment?.(day)}
                          className="absolute inset-x-0 border-t border-border/60 hover:bg-primary/5 disabled:hover:bg-transparent"
                          style={{ top: (h - DAY_START_HOUR) * HOUR_PX, height: HOUR_PX }}
                          aria-label={`Opret opgave ${hourLabel(h)}`} />
                      ))}
                      {(crossBusyByDate?.[day]?.ranges.employees.get(e.id) || []).filter(r => !items.some(a =>
                        a.fromTime.slice(0, 5) === r.from_time?.slice(0, 5) && a.toTime.slice(0, 5) === r.to_time?.slice(0, 5) && a.title === r.title
                      )).map((r, ri) => {
                        const s = toMinutes(r.from_time ?? '') ?? 8 * 60;
                        const en = Math.max(toMinutes(r.to_time ?? '') ?? s + 60, s + 20);
                        const label = `${r.from_time?.slice(0, 5) ?? ''}–${r.to_time?.slice(0, 5) ?? ''}`;
                        return (
                          <div key={`busy-${ri}`} data-testid="calendar-external-busy"
                            className="absolute inset-x-0.5 z-[4] rounded-md border border-dashed border-border bg-muted/80 text-muted-foreground px-1.5 py-0.5 overflow-hidden "
                            style={{ top: slotTopPx(s), height: slotHeightPx(s, en) }}
                            title={[label, r.title, r.case_number && `Sag: ${r.case_number}`, r.location, r.department_name && `Afd. ${r.department_name}`].filter(Boolean).join('\n')}>
                            <div className="text-[10px] font-medium">{label}{r.department_name ? ` · ${r.department_name}` : ''}</div>
                            <div className="text-xs font-semibold leading-tight line-clamp-2">{r.title || 'Optaget andetsteds'}</div>
                            {slotHeightPx(s, en) > 60 && r.location && <div className="text-[10px] truncate">{r.location}</div>}
                          </div>
                        );
                      })}
                      {(() => {
                        const range = (a: Assignment): [number, number] => { const s0 = toMinutes(a.fromTime) ?? 8 * 60; return [s0, Math.max(toMinutes(a.toTime) ?? s0 + 60, s0 + 20)]; };
                        const slots = layoutOverlaps(items, range);
                        return items.map(a => {
                        const [s, en] = range(a);
                        const slot = slots.get(a) ?? { column: 0, columns: 1 };
                        const busy = !!operationStates[a.id];
                        const top = slotTopPx(s);
                        const height = slotHeightPx(s, en);
                        const timeLabel = `${a.fromTime?.slice(0, 5) ?? ''}–${a.toTime?.slice(0, 5) ?? ''}`;
                        return (
                          <ContextMenu key={a.id}>
                          <Tooltip delayDuration={300}>
                            <ContextMenuTrigger asChild>
                            <TooltipTrigger asChild>
                              <div>
                              <CalendarTask task={a} employeeId={e.id} disabled={!canEdit || !onCalendarChange || busy || saving}
                                onClick={() => { if (suppressClick.current) return; if (isTouch) setTapped(a); else onViewDetails(a); }}
                                startLabel={tr('planner.calendarDrag.resizeStart')} endLabel={tr('planner.calendarDrag.resizeEnd')}
                                className={cn('absolute z-[5] rounded-md border-l-4 text-left overflow-hidden shadow-sm', !a.published && 'border-dashed opacity-80')}
                                style={{ top, height, left: `calc(${(slot.column / slot.columns) * 100}% + 2px)`, width: `calc(${100 / slot.columns}% - 4px)`, backgroundColor: c.background, borderColor: c.border, color: c.text }}>
                                <div className="text-[10px] font-medium opacity-80">{timeLabel}{a.departmentName ? ` · ${a.departmentName}` : ''}</div>
                                <div className="text-xs font-semibold leading-tight line-clamp-2">{a.title}</div>
                                {height > 60 && <div className="text-[10px] opacity-80 truncate">{a.location}</div>}
                              </CalendarTask>
                              </div>
                            </TooltipTrigger>
                            </ContextMenuTrigger>
                            <TooltipContent side="right" className="max-w-64 p-2.5">
                              <div className="text-xs font-semibold leading-tight">{a.title}</div>
                              {a.case_number && <div className="mt-1 text-[11px] opacity-90">{tr('ui.caseNumberLabel')}: {a.case_number}</div>}
                              <div className="text-[11px] opacity-90">{tr('ui.dateLabel')}: {dateLabel(a.date, dateLocale)}</div>
                              <div className="text-[11px] opacity-90">{tr('ui.timeLabel')}: {timeLabel}</div>
                              {a.location && <div className="text-[11px] opacity-90">{tr('ui.addressLabel')}: {a.location}</div>}
                            </TooltipContent>
                          </Tooltip>
                          {(canEdit && onEditAssignment) || (onPublishAssignment && !a.published) || onDeleteAssignment ? (
                            <ContextMenuContent>
                              {canEdit && onEditAssignment && <ContextMenuItem disabled={busy} onClick={() => onEditAssignment(a)} className="gap-2"><Pencil className="h-4 w-4" />{tr('common.edit')}</ContextMenuItem>}
                              {onPublishAssignment && !a.published && (
                                <ContextMenuItem disabled={busy} onClick={() => onPublishAssignment(a.id)} className="gap-2"><Send className="h-4 w-4" />{tr('planner.publish')}</ContextMenuItem>
                              )}
                              {onDeleteAssignment && (
                                <ContextMenuItem disabled={busy} onClick={() => onDeleteAssignment(a.id)} className="gap-2 text-destructive"><Trash2 className="h-4 w-4" />{tr('planner.deleteAssignment')}</ContextMenuItem>
                              )}
                            </ContextMenuContent>
                          ) : null}
                          </ContextMenu>
                        );
                      });
                      })()}
                      {showNow && li >= 0 && <div aria-hidden className="facet-now-line facet-now-live pointer-events-none absolute inset-x-0 z-[6]" style={{ top: minuteToPx(nowMin) }}>{li === 0 && <span className="facet-now-dot" />}</div>}
                    </CalendarLane>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobil: tryk på opgave viser kort med detaljer */}
      {tapped && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4" onClick={() => setTapped(null)}>
          <div className="w-full max-w-sm rounded-xl border border-border bg-card p-4 shadow-lg" onClick={e => e.stopPropagation()}>
            <div className="text-sm font-semibold leading-tight">{tapped.title}</div>
            {tapped.case_number && <div className="mt-1.5 text-xs text-muted-foreground">{tr('ui.caseNumberLabel')}: {tapped.case_number}</div>}
            <div className="text-xs text-muted-foreground">{tr('ui.dateLabel')}: {dateLabel(tapped.date, dateLocale)}</div>
            <div className="text-xs text-muted-foreground">{tr('ui.timeLabel')}: {tapped.fromTime?.slice(0, 5) ?? ''}–{tapped.toTime?.slice(0, 5) ?? ''}</div>
            {tapped.location && <div className="text-xs text-muted-foreground">{tr('ui.addressLabel')}: {tapped.location}</div>}
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => { setTapped(null); onViewDetails(tapped); }}>{tr('ui.openDetails')}</Button>
              {canEdit && onEditAssignment && (
                <Button size="sm" variant="outline" onClick={() => { setTapped(null); onEditAssignment(tapped); }}>{tr('common.edit')}</Button>
              )}
              {onPublishAssignment && !tapped.published && (
                <Button size="sm" variant="outline" disabled={!!operationStates[tapped.id]} onClick={() => { const id = tapped.id; setTapped(null); onPublishAssignment(id); }}>{tr('planner.publish')}</Button>
              )}
              {onDeleteAssignment && (
                <Button size="sm" variant="destructive" disabled={!!operationStates[tapped.id]} onClick={() => { const id = tapped.id; setTapped(null); onDeleteAssignment(id); }}>{tr('planner.deleteAssignment')}</Button>
              )}
              <Button size="sm" variant="ghost" onClick={() => setTapped(null)}>{tr('common.close')}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
    </TooltipProvider>
    <DragOverlay dropAnimation={null}>{drag && <div className="facet-drag-overlay rounded-xl border-2 border-primary bg-card p-2 text-xs text-card-foreground pointer-events-none"><strong className="block truncate">{drag.task.title}</strong><span>{drag.change?.fromTime ?? drag.task.fromTime.slice(0, 5)}–{drag.change?.toTime ?? drag.task.toTime.slice(0, 5)}</span><span className="block truncate">{employees.find(e => e.id === (drag.change?.employeeId ?? drag.employeeId))?.name}</span></div>}</DragOverlay>
    </DndContext>
  );
};

export default PlannerCalendarView;
