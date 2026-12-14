import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useDepartment } from '@/context/DepartmentContext';
import { useTranslation } from '@/context/TranslationContext';
import { useWorkHours } from '@/hooks/useWorkHours';
import {
  DEFAULT_WORK_HOURS, FULL_TOLERANCE_MINUTES, MIN_FREE_MINUTES, formatDuration, toMinutes, type WorkHours,
} from '@/lib/workHours';

const DAYS_DA = ['Mandag', 'Tirsdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lørdag', 'Søndag'];
const DAYS_EN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const KEYS = [1, 2, 3, 4, 5, 6, 7] as const;

/** Admin → Funktioner: afdelingens normtid pr. ugedag. */
const WorkHoursSettings: React.FC = () => {
  const { selectedDepartmentId } = useDepartment();
  const { currentLanguage } = useTranslation();
  const da = currentLanguage === 'da';
  const { toast } = useToast();
  const { workHours, isLoading, save, isSaving } = useWorkHours(selectedDepartmentId);
  const [draft, setDraft] = useState<WorkHours>(DEFAULT_WORK_HOURS);

  useEffect(() => { if (!isLoading) setDraft(workHours); }, [isLoading, workHours]);

  const invalid = KEYS.filter(k => {
    const d = draft[k];
    if (!d) return false;
    const s = toMinutes(d.start), e = toMinutes(d.end);
    return s === null || e === null || e <= s;
  });
  const setDay = (k: typeof KEYS[number], v: { start: string; end: string } | null) => setDraft(p => ({ ...p, [k]: v }));

  const onSave = async () => {
    try {
      await save(draft);
      toast({ title: da ? 'Gemt' : 'Saved', description: da ? 'Normtiden er opdateret.' : 'Working hours updated.' });
    } catch (e) {
      toast({ title: da ? 'Kunne ikke gemme' : 'Could not save', description: (e as Error).message, variant: 'destructive' });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Clock className="h-5 w-5" aria-hidden />{da ? 'Normtid' : 'Working hours'}</CardTitle>
        <CardDescription>
          {da
            ? `En medarbejder er fuldt booket, når opgaverne fylder dagens normtid, uanset mødetid (højst ${FULL_TOLERANCE_MINUTES} min under). Med mindre end ${formatDuration(MIN_FREE_MINUTES)} fri tælles man ikke som ledig. Start og slut foreslås på nye opgaver.`
            : `An employee is fully booked when tasks fill the day's working hours, whatever the start time. Less than ${formatDuration(MIN_FREE_MINUTES, false)} free does not count as available. Start and end are suggested for new tasks.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <ul className="divide-y divide-border rounded-md border border-border">
          {KEYS.map((k, i) => {
            const d = draft[k];
            const name = (da ? DAYS_DA : DAYS_EN).at(i);
            const s = d ? toMinutes(d.start) : null, e = d ? toMinutes(d.end) : null;
            const len = s !== null && e !== null && e > s ? formatDuration(e - s, da) : '—';
            return (
              <li key={k} className="flex flex-wrap items-center gap-3 px-3 py-2">
                <Switch
                  checked={!!d}
                  onCheckedChange={on => setDay(k, on ? (DEFAULT_WORK_HOURS[k] ?? DEFAULT_WORK_HOURS[1]) : null)}
                  aria-label={da ? `${name}: arbejdsdag` : `${name}: working day`}
                />
                <span className="w-20 text-sm font-medium">{name}</span>
                {d ? (
                  <>
                    <Input type="time" className="w-28" value={d.start} aria-label={da ? `${name} start` : `${name} start`}
                      onChange={ev => setDay(k, { ...d, start: ev.target.value })} aria-invalid={invalid.includes(k)} />
                    <span aria-hidden>–</span>
                    <Input type="time" className="w-28" value={d.end} aria-label={da ? `${name} slut` : `${name} end`}
                      onChange={ev => setDay(k, { ...d, end: ev.target.value })} aria-invalid={invalid.includes(k)} />
                    <span className="text-sm text-muted-foreground">{len}</span>
                  </>
                ) : (
                  <span className="text-sm text-muted-foreground">{da ? 'Fri' : 'Day off'}</span>
                )}
              </li>
            );
          })}
        </ul>
        {invalid.length > 0 && (
          <p className="text-sm text-destructive">{da ? 'Sluttid skal ligge efter starttid.' : 'End time must be after start time.'}</p>
        )}
        <div className="flex justify-end">
          <Button onClick={onSave} disabled={isSaving || invalid.length > 0 || !selectedDepartmentId}>
            {isSaving ? (da ? 'Gemmer…' : 'Saving…') : (da ? 'Gem normtid' : 'Save working hours')}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default WorkHoursSettings;
