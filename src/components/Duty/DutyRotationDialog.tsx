import { useEffect, useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SlidingSegments } from '@/components/ui/sliding-segments';
import { AlertTriangle, ArrowDown, ArrowUp, Loader2, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDutyRotationData, useCreateDutyRotation } from '@/hooks/duty/useDutyRotation';
import {
  MAX_ROTATION_DAYS, buildRotationPlan, generateRotation, groupPlanByWeek, rotationLength, summarizePlan,
  type DutyRotationConfig, type WeekdayPair,
} from '@/lib/dutyRotation';
import type { DutyType } from '@/types/duty';

interface RotationEmployee { id: string; name: string; role?: string; department_name?: string | null }

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employees: RotationEmployee[];
  onSuccess: () => void;
}

const DAY_NAMES = ['Mandag', 'Tirsdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lørdag', 'Søndag'];
const STEPS = ['Periode', 'Hverdage', 'Weekend', 'Forhåndsvisning'];
const LEADER_ROLES = ['super_admin', 'administrator', 'skadeleder', 'fugttekniker'];
const selectClass = 'h-10 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60';
const emptyWeekdays = (): Record<number, WeekdayPair> => ({ 1: { a: null, b: null }, 2: { a: null, b: null }, 3: { a: null, b: null }, 4: { a: null, b: null }, 5: { a: null, b: null } });
const shortDate = (d: string) => `${Number(d.slice(8, 10))}.${Number(d.slice(5, 7))}.`;

export const DutyRotationDialog = ({ open, onOpenChange, employees, onSuccess }: Props) => {
  const [step, setStep] = useState(0);
  const [dutyType, setDutyType] = useState<DutyType>('kørevagt');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [weekendStartsOn, setWeekendStartsOn] = useState<5 | 6>(5);
  const [weekdays, setWeekdays] = useState<Record<number, WeekdayPair>>(emptyWeekdays);
  const [weekend, setWeekend] = useState<string[]>([]);
  const [overrides, setOverrides] = useState<Record<string, string | null>>({});

  useEffect(() => {
    if (!open) return;
    setStep(0); setStartDate(''); setEndDate(''); setWeekendStartsOn(5);
    setWeekdays(emptyWeekdays()); setWeekend([]); setOverrides({});
  }, [open]);

  const eligible = useMemo(
    () => (dutyType === 'skadeleder_vagt' ? employees.filter((e) => e.role && LEADER_ROLES.includes(e.role)) : employees)
      .slice().sort((a, b) => a.name.localeCompare(b.name, 'da')),
    [employees, dutyType],
  );
  const nameOf = useMemo(() => new Map(employees.map((e) => [e.id, e.name])), [employees]);
  const optionLabel = (e: RotationEmployee) => (e.department_name ? `${e.name} (${e.department_name})` : e.name);
  const dutyLabel = dutyType === 'skadeleder_vagt' ? 'Skadeledervagt' : 'Kørevagt';

  // Skift af vagttype kan gøre valgte personer ugyldige.
  useEffect(() => {
    const ok = new Set(eligible.map((e) => e.id));
    setWeekend((w) => (w.every((id) => ok.has(id)) ? w : w.filter((id) => ok.has(id))));
    setWeekdays((w) => Object.fromEntries(Object.entries(w).map(([k, p]) => [k, { a: p.a && ok.has(p.a) ? p.a : null, b: p.b && ok.has(p.b) ? p.b : null }])));
    setOverrides({});
  }, [eligible]);

  const config: DutyRotationConfig = useMemo(
    () => ({ startDate, endDate, weekendStartsOn, weekdays, weekend }),
    [startDate, endDate, weekendStartsOn, weekdays, weekend],
  );
  const days = useMemo(() => generateRotation(config), [config]);
  const length = rotationLength(startDate, endDate);
  const periodValid = length > 0 && length <= MAX_ROTATION_DAYS;
  const weekNumbers = useMemo(() => {
    const m = new Map<number, number>();
    days.forEach((d) => { if (!m.has(d.weekIndex)) m.set(d.weekIndex, d.isoWeek); });
    return Array.from(m.entries()).sort((a, b) => a[0] - b[0]).map(([, w]) => w);
  }, [days]);
  const slotWeeks = (slot: 0 | 1) => {
    const w = weekNumbers.filter((_, i) => i % 2 === slot);
    return w.length ? `Uge ${w.slice(0, 3).join(', ')}${w.length > 3 ? ' …' : ''}` : '–';
  };

  const involved = useMemo(() => {
    const ids = new Set<string>(weekend);
    Object.values(weekdays).forEach((p) => { if (p.a) ids.add(p.a); if (p.b) ids.add(p.b); });
    Object.values(overrides).forEach((id) => { if (id) ids.add(id); });
    return Array.from(ids);
  }, [weekend, weekdays, overrides]);

  const { existingDates, absences, loading: dataLoading, error: dataError } = useDutyRotationData({
    enabled: open && step === 3, dutyType, startDate, endDate, employeeIds: involved,
  });
  const plan = useMemo(() => buildRotationPlan(days, overrides, new Set(existingDates), absences), [days, overrides, existingDates, absences]);
  const summary = useMemo(() => summarizePlan(plan), [plan]);
  const weeks = useMemo(() => groupPlanByWeek(plan), [plan]);
  const { createRotation, loading: saving } = useCreateDutyRotation(dutyType);

  const weekdayRows = [1, 2, 3, 4, 5].filter((d) => d < weekendStartsOn);
  const setPair = (day: number, slot: 'a' | 'b', id: string) =>
    setWeekdays((w) => ({ ...w, [day]: { ...w[day], [slot]: id || null } }));
  const moveWeekend = (i: number, dir: -1 | 1) => setWeekend((w) => {
    const j = i + dir;
    if (j < 0 || j >= w.length) return w;
    const next = w.slice(); [next[i], next[j]] = [next[j], next[i]]; return next;
  });

  const handleCreate = async () => {
    const entries = plan.filter((d) => d.status === 'new' && d.employeeId).map((d) => ({ date: d.date, employeeId: d.employeeId as string }));
    const ok = await createRotation(entries, dutyLabel);
    if (ok) { onSuccess(); onOpenChange(false); }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!saving) onOpenChange(o); }}>
      <DialogContent className={cn(step === 3 ? 'max-w-5xl' : 'max-w-2xl')}>
        <DialogHeader>
          <DialogTitle>Opret vagtrul</DialogTitle>
          <DialogDescription>
            Trin {step + 1} af {STEPS.length} · {STEPS[step]}
          </DialogDescription>
        </DialogHeader>
        <div className="mt-3 flex gap-1.5" aria-hidden>
          {STEPS.map((s, i) => <span key={s} className={cn('h-1 flex-1 rounded-full', i <= step ? 'bg-primary' : 'bg-muted')} />)}
        </div>

        <div className="mt-5 space-y-5">
          {step === 0 && (
            <>
              <div className="space-y-2">
                <Label>Vagttype</Label>
                <div>
                  <SlidingSegments
                    ariaLabel="Vagttype"
                    value={dutyType}
                    onChange={(v) => setDutyType(v as DutyType)}
                    segments={[
                      { key: 'kørevagt', label: 'Kørevagt', dot: 'bg-duty-driving' },
                      { key: 'skadeleder_vagt', label: 'Skadeledervagt', dot: 'bg-duty-leader' },
                    ]}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="rotation-start">Første dag</Label>
                  <Input id="rotation-start" type="date" value={startDate} onChange={(e) => { setStartDate(e.target.value); setOverrides({}); }} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rotation-end">Sidste dag</Label>
                  <Input id="rotation-end" type="date" value={endDate} min={startDate || undefined} onChange={(e) => { setEndDate(e.target.value); setOverrides({}); }} />
                </div>
              </div>
              {startDate && endDate && (
                <p role="status" className={cn('text-sm', periodValid ? 'text-muted-foreground' : 'text-destructive')}>
                  {length === 0
                    ? 'Sidste dag skal ligge efter første dag.'
                    : length > MAX_ROTATION_DAYS
                      ? `Et rul kan højst dække ${MAX_ROTATION_DAYS} dage ad gangen.`
                      : `Uge ${weekNumbers[0]} til uge ${weekNumbers[weekNumbers.length - 1]} · ${weekNumbers.length} uger · ${length} dage`}
                </p>
              )}
              <div className="space-y-2">
                <Label htmlFor="rotation-weekend">Weekendvagten dækker</Label>
                <select id="rotation-weekend" className={selectClass} value={weekendStartsOn} onChange={(e) => { setWeekendStartsOn(Number(e.target.value) === 6 ? 6 : 5); setOverrides({}); }}>
                  <option value={5}>Fredag til søndag</option>
                  <option value={6}>Lørdag til søndag</option>
                </select>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <p className="text-sm text-muted-foreground">
                Vælg de to personer, der skiftes til hver ugedag. Vælg den samme person i begge felter, hvis dagen er fast hver uge. Tomme felter giver ingen vagt.
              </p>
              <div className="space-y-3">
                <div className="hidden grid-cols-[6rem_1fr_1fr] gap-2 text-xs font-medium text-muted-foreground sm:grid">
                  <span />
                  <span>{slotWeeks(0)}</span>
                  <span>{slotWeeks(1)}</span>
                </div>
                {weekdayRows.map((day) => (
                  <div key={day} className="grid grid-cols-1 gap-2 sm:grid-cols-[6rem_1fr_1fr] sm:items-center">
                    <span className="text-sm font-medium text-foreground">{DAY_NAMES[day - 1]}</span>
                    {(['a', 'b'] as const).map((slot, i) => (
                      <select
                        key={slot}
                        className={selectClass}
                        aria-label={`${DAY_NAMES[day - 1]}, ${slotWeeks(i as 0 | 1)}`}
                        value={weekdays[day]?.[slot] ?? ''}
                        onChange={(e) => setPair(day, slot, e.target.value)}
                      >
                        <option value="">Ingen vagt</option>
                        {eligible.map((e) => <option key={e.id} value={e.id}>{optionLabel(e)}</option>)}
                      </select>
                    ))}
                  </div>
                ))}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <p className="text-sm text-muted-foreground">
                Weekenden ({weekendStartsOn === 5 ? 'fredag–søndag' : 'lørdag–søndag'}) går på omgang i rækkefølgen herunder. Nr. 1 har weekenden i uge {weekNumbers[0] ?? '–'}, og efter den sidste starter listen forfra.
              </p>
              <div className="space-y-2">
                <Label htmlFor="rotation-weekend-add">Tilføj person</Label>
                <select
                  id="rotation-weekend-add"
                  className={selectClass}
                  value=""
                  onChange={(e) => { if (e.target.value) setWeekend((w) => [...w, e.target.value]); }}
                >
                  <option value="">Vælg medarbejder …</option>
                  {eligible.filter((e) => !weekend.includes(e.id)).map((e) => <option key={e.id} value={e.id}>{optionLabel(e)}</option>)}
                </select>
              </div>
              {weekend.length === 0 ? (
                <p className="rounded-md border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                  Ingen valgt endnu – uden personer oprettes der ingen weekendvagter.
                </p>
              ) : (
                <ol className="space-y-1.5">
                  {weekend.map((id, i) => (
                    <li key={id} className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-1.5">
                      <span className="w-6 text-sm tabular-nums text-muted-foreground">{i + 1}.</span>
                      <span className="min-w-0 flex-1 truncate text-sm text-foreground">{nameOf.get(id) ?? 'Ukendt'}</span>
                      <span className="hidden text-xs text-muted-foreground sm:inline">{weekNumbers[i] ? `Uge ${weekNumbers[i]}` : ''}</span>
                      <Button type="button" variant="ghost" size="icon" className="h-9 w-9" disabled={i === 0} onClick={() => moveWeekend(i, -1)} aria-label={`Flyt ${nameOf.get(id)} op`}>
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button type="button" variant="ghost" size="icon" className="h-9 w-9" disabled={i === weekend.length - 1} onClick={() => moveWeekend(i, 1)} aria-label={`Flyt ${nameOf.get(id)} ned`}>
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                      <Button type="button" variant="ghost" size="icon" className="h-9 w-9" onClick={() => setWeekend((w) => w.filter((x) => x !== id))} aria-label={`Fjern ${nameOf.get(id)}`}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </li>
                  ))}
                </ol>
              )}
            </>
          )}

          {step === 3 && (
            dataLoading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Tjekker eksisterende vagter og fravær …
              </div>
            ) : dataError ? (
              <p role="alert" className="rounded-md border border-destructive/40 p-4 text-sm text-destructive">
                Eksisterende vagter og fravær kunne ikke hentes, så rullet kan ikke oprettes sikkert. Gå et trin tilbage og prøv igen.
              </p>
            ) : (
              <>
                <div role="status" className="flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-primary/10 px-2.5 py-1 font-medium text-foreground">{summary.toCreate} nye {dutyLabel.toLowerCase()}er</span>
                  {summary.skippedExisting > 0 && <span className="rounded-full bg-muted px-2.5 py-1 text-muted-foreground">{summary.skippedExisting} dage har allerede en vagt og springes over</span>}
                  {summary.absenceConflicts > 0 && <span className="rounded-full bg-warning-soft px-2.5 py-1 text-warning-soft-foreground">{summary.absenceConflicts} dage med fravær</span>}
                  {summary.empty > 0 && <span className="rounded-full bg-muted px-2.5 py-1 text-muted-foreground">{summary.empty} dage uden vagt</span>}
                </div>
                {summary.perEmployee.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {summary.perEmployee.map((p) => `${nameOf.get(p.employeeId) ?? 'Ukendt'} ${p.count}`).join(' · ')}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">Ret en enkelt dag ved at vælge en anden person i feltet. Gule felter har ferie eller fri den dag.</p>
                <div className="overflow-x-auto rounded-md border border-border">
                  <table className="w-full min-w-[52rem] border-collapse text-xs">
                    <thead>
                      <tr className="bg-muted text-left text-muted-foreground">
                        <th scope="col" className="sticky left-0 z-10 bg-muted px-2 py-2 font-medium">Uge</th>
                        {DAY_NAMES.map((d) => <th key={d} scope="col" className="px-1.5 py-2 font-medium">{d}</th>)}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {weeks.map((w) => (
                        <tr key={w.weekIndex}>
                          <th scope="row" className="sticky left-0 z-10 bg-background px-2 py-1 text-left font-medium tabular-nums text-foreground">{w.isoWeek}</th>
                          {w.days.map((d, i) => (
                            <td key={i} className="px-1 py-1 align-top">
                              {d && (
                                <div className={cn('rounded-md', d.absence && 'bg-warning-soft')}>
                                  <div className="flex items-center justify-between px-1 pt-0.5 text-[10px] tabular-nums text-muted-foreground">
                                    <span>{shortDate(d.date)}</span>
                                    {d.absence && (
                                      <span className="inline-flex items-center gap-0.5 text-warning-soft-foreground" title={d.absence === 'pending' ? 'Har søgt fri denne dag' : 'Har godkendt fri denne dag'}>
                                        <AlertTriangle className="h-3 w-3" aria-hidden />
                                        {d.absence === 'pending' ? 'Søgt fri' : 'Fri'}
                                      </span>
                                    )}
                                  </div>
                                  {d.status === 'existing' ? (
                                    <div className="px-1 pb-1.5 pt-1 text-muted-foreground">Har vagt</div>
                                  ) : (
                                    <select
                                      className="h-8 w-full rounded-md border border-input bg-background px-1 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                                      aria-label={`${DAY_NAMES[i]} ${shortDate(d.date)}`}
                                      value={d.employeeId ?? ''}
                                      onChange={(e) => setOverrides((o) => ({ ...o, [d.date]: e.target.value || null }))}
                                    >
                                      <option value="">Ingen vagt</option>
                                      {eligible.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                                    </select>
                                  )}
                                </div>
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )
          )}
        </div>

        <div className="sticky -bottom-6 -mx-6 mt-5 flex items-center justify-between gap-2 border-t border-border bg-background px-6 py-3">
          <Button type="button" variant="outline" disabled={saving} onClick={() => (step === 0 ? onOpenChange(false) : setStep(step - 1))}>
            {step === 0 ? 'Annuller' : 'Tilbage'}
          </Button>
          {step < 3 ? (
            <Button type="button" disabled={!periodValid} onClick={() => setStep(step + 1)}>Næste</Button>
          ) : (
            <Button type="button" disabled={saving || dataLoading || !!dataError || summary.toCreate === 0} onClick={handleCreate}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {summary.toCreate === 0 ? 'Ingen vagter at oprette' : `Opret ${summary.toCreate} vagter`}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
