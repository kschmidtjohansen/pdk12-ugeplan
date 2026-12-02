import React, { useEffect, useMemo, useState } from 'react';
import { addDays, format } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SlidingSegments } from '@/components/ui/sliding-segments';
import { useLoanableEmployees, useLoanManageableUnits, useEmployeeLoans } from '@/hooks/useEmployeeLoans';
import { parseUnitKey, unitKey, type LoanUnit } from '@/lib/employeeLoans';

type Kind = 'request' | 'offer';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  da: boolean;
  /** Forvalgt egen enhed (den valgte afdeling/underafdeling). */
  defaultUnitKey?: string;
}

const iso = (d: Date) => format(d, 'yyyy-MM-dd');

/** Alle afdelinger og underafdelinger (læsbare for alle indloggede). */
const useAllUnits = (enabled: boolean) =>
  useQuery({
    queryKey: ['employee_loans', 'all_units'],
    enabled,
    staleTime: 10 * 60_000,
    queryFn: async (): Promise<LoanUnit[]> => {
      const [{ data: deps, error: e1 }, { data: subs, error: e2 }] = await Promise.all([
        supabase.from('departments').select('id, name').order('name'),
        supabase.from('sub_departments').select('id, name, department_id').order('name'),
      ]);
      if (e1 || e2) throw new Error((e1 || e2)!.message);
      const byDept = new Map((deps ?? []).map(d => [d.id, d.name]));
      const out: LoanUnit[] = [];
      for (const d of deps ?? []) {
        out.push({ department_id: d.id, sub_department_id: null, name: d.name });
        for (const s of (subs ?? []).filter(x => x.department_id === d.id)) {
          out.push({ department_id: d.id, sub_department_id: s.id, name: `${byDept.get(d.id)} · ${s.name}` });
        }
      }
      return out;
    },
  });

const LoanRequestDialog: React.FC<Props> = ({ open, onOpenChange, da, defaultUnitKey }) => {
  const { effectiveRole } = useAuth();
  // Kun til tekster: databasen afgør selv, om lånet oprettes direkte.
  const isSuperAdmin = effectiveRole === 'super_admin';
  const { create } = useEmployeeLoans();
  const mine = useLoanManageableUnits(open);
  const all = useAllUnits(open);

  const [kind, setKind] = useState<Kind>('request');
  const [myKey, setMyKey] = useState('');
  const [otherKey, setOtherKey] = useState('');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [startsOn, setStartsOn] = useState(iso(new Date()));
  const [endsOn, setEndsOn] = useState(iso(addDays(new Date(), 6)));
  const [note, setNote] = useState('');

  // Nulstil ved åbning; vælg den aktive enhed, hvis brugeren er admin for den.
  useEffect(() => {
    if (!open) return;
    setKind('request'); setOtherKey(''); setPicked(new Set()); setNote('');
    setStartsOn(iso(new Date())); setEndsOn(iso(addDays(new Date(), 6)));
  }, [open]);
  useEffect(() => {
    if (!open || !mine.data?.length) return;
    const keys = mine.data.map(u => unitKey(u.department_id, u.sub_department_id));
    setMyKey(defaultUnitKey && keys.includes(defaultUnitKey) ? defaultUnitKey : keys[0]);
  }, [open, mine.data, defaultUnitKey]);

  const fromKey = kind === 'request' ? otherKey : myKey;
  const toKey = kind === 'request' ? myKey : otherKey;
  const from = fromKey ? parseUnitKey(fromKey) : null;
  const to = toKey ? parseUnitKey(toKey) : null;
  const loanable = useLoanableEmployees(from?.departmentId ?? null, from?.subDepartmentId ?? null);

  // Skift af afgivende enhed nulstiller valget af medarbejdere.
  useEffect(() => { setPicked(new Set()); }, [fromKey]);

  const otherOptions = useMemo(() => (all.data ?? []).filter(u => unitKey(u.department_id, u.sub_department_id) !== myKey), [all.data, myKey]);
  const toggle = (id: string) => setPicked(p => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const dateError = endsOn < startsOn ? (da ? 'Slutdato skal være efter startdato' : 'End date must be after start date') : null;
  const canSubmit = !!from && !!to && picked.size > 0 && !dateError && !create.isPending;

  const submit = async () => {
    if (!from || !to) return;
    try {
      await create.mutateAsync({ kind, userIds: [...picked], from, to, startsOn, endsOn, note: note.trim() || undefined });
      toast.success(isSuperAdmin
        ? (da ? 'Lånet er oprettet' : 'Loan created')
        : kind === 'request' ? (da ? 'Anmodningen er sendt' : 'Request sent') : (da ? 'Tilbuddet er sendt' : 'Offer sent'));
      onOpenChange(false);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const noUnits = mine.isSuccess && mine.data.length === 0;
  const submitLabel = isSuperAdmin
    ? (da ? 'Opret lån' : 'Create loan')
    : kind === 'request' ? (da ? 'Send anmodning' : 'Send request') : (da ? 'Send tilbud' : 'Send offer');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{da ? 'Nyt medarbejderlån' : 'New employee loan'}</DialogTitle>
          <DialogDescription>
            {isSuperAdmin
              ? (da ? 'Som IT Support træder lånet i kraft uden godkendelse.' : 'As IT Support the loan takes effect without approval.')
              : kind === 'request'
                ? (da ? 'En administrator i den anden afdeling skal godkende.' : 'An administrator in the other department must approve.')
                : (da ? 'En administrator i den anden afdeling skal acceptere.' : 'An administrator in the other department must accept.')}
          </DialogDescription>
        </DialogHeader>

        {noUnits ? (
          <p className="text-sm text-muted-foreground">{da ? 'Du er ikke administrator for nogen afdeling.' : 'You are not an administrator for any department.'}</p>
        ) : (
          <div className="space-y-4">
            <SlidingSegments
              ariaLabel={da ? 'Type' : 'Type'}
              value={kind}
              onChange={(v) => setKind(v as Kind)}
              segments={[
                { key: 'request', label: da ? 'Lån medarbejdere' : 'Borrow employees' },
                { key: 'offer', label: da ? 'Udlån medarbejdere' : 'Lend employees' },
              ]}
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="loan-my-unit">{kind === 'request' ? (da ? 'Til (din afdeling)' : 'To (your department)') : (da ? 'Fra (din afdeling)' : 'From (your department)')}</Label>
                <Select value={myKey} onValueChange={setMyKey}>
                  <SelectTrigger id="loan-my-unit"><SelectValue placeholder={da ? 'Vælg' : 'Choose'} /></SelectTrigger>
                  <SelectContent>
                    {(mine.data ?? []).map(u => (
                      <SelectItem key={unitKey(u.department_id, u.sub_department_id)} value={unitKey(u.department_id, u.sub_department_id)}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="loan-other-unit">{kind === 'request' ? (da ? 'Fra afdeling' : 'From department') : (da ? 'Til afdeling' : 'To department')}</Label>
                <Select value={otherKey} onValueChange={setOtherKey}>
                  <SelectTrigger id="loan-other-unit"><SelectValue placeholder={da ? 'Vælg afdeling' : 'Choose department'} /></SelectTrigger>
                  <SelectContent>
                    {otherOptions.map(u => (
                      <SelectItem key={unitKey(u.department_id, u.sub_department_id)} value={unitKey(u.department_id, u.sub_department_id)}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <fieldset className="space-y-1.5">
              <legend className="text-sm font-medium">
                {da ? 'Medarbejdere' : 'Employees'}
                {picked.size > 0 && <span className="ml-1 text-muted-foreground">({picked.size} {da ? 'valgt' : 'selected'})</span>}
              </legend>
              {!from ? (
                <p className="text-sm text-muted-foreground">{da ? 'Vælg først afdelingen, der afgiver.' : 'Choose the lending department first.'}</p>
              ) : loanable.isLoading ? (
                <p className="text-sm text-muted-foreground">{da ? 'Henter…' : 'Loading…'}</p>
              ) : loanable.error ? (
                <p className="text-sm text-destructive">{(loanable.error as Error).message}</p>
              ) : !loanable.data?.length ? (
                <p className="text-sm text-muted-foreground">{da ? 'Ingen medarbejdere at låne her.' : 'No employees to lend here.'}</p>
              ) : (
                <ul className="max-h-56 space-y-1 overflow-y-auto rounded-md border border-border p-2" aria-label={da ? 'Medarbejdere' : 'Employees'}>
                  {loanable.data.map(e => (
                    <li key={e.id}>
                      <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 hover:bg-muted/60">
                        <Checkbox checked={picked.has(e.id)} onCheckedChange={() => toggle(e.id)} />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium">{e.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">{[e.job_title, e.sub_department_name].filter(Boolean).join(' · ') || ' '}</span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </fieldset>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="loan-start">{da ? 'Fra dato' : 'Start date'}</Label>
                <Input id="loan-start" type="date" min={iso(new Date())} value={startsOn} onChange={e => setStartsOn(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="loan-end">{da ? 'Til og med' : 'End date'}</Label>
                <Input id="loan-end" type="date" min={startsOn} value={endsOn} onChange={e => setEndsOn(e.target.value)} aria-invalid={!!dateError} aria-describedby={dateError ? 'loan-date-error' : undefined} />
              </div>
              {dateError && <p id="loan-date-error" className="text-sm text-destructive sm:col-span-2">{dateError}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="loan-note">{da ? 'Besked (valgfri)' : 'Message (optional)'}</Label>
              <Textarea id="loan-note" maxLength={500} rows={2} value={note} onChange={e => setNote(e.target.value)} />
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{da ? 'Annullér' : 'Cancel'}</Button>
          {!noUnits && <Button onClick={submit} disabled={!canSubmit}>{create.isPending ? (da ? 'Sender…' : 'Sending…') : submitLabel}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default LoanRequestDialog;
