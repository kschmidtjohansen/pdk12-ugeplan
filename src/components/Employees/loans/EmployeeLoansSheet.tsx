import React, { useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { da as daLocale } from 'date-fns/locale';
import { ArrowRight, CalendarPlus, Check, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { StatusBadge, type StatusVariant } from '@/components/ui/status-badge';
import EmptyState from '@/components/shared/EmptyState';
import { useEmployeeLoans } from '@/hooks/useEmployeeLoans';
import { loanBuckets, loanDaysLeft, loanStatusLabel, type EmployeeLoan } from '@/lib/employeeLoans';
import { expiryLabel, TEMP_EXPIRY_WARNING_DAYS } from '@/utils/tempExpiry';
import LoanRequestDialog from './LoanRequestDialog';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  da: boolean;
  defaultUnitKey?: string;
}

const VARIANT: Record<EmployeeLoan['status'], StatusVariant> = {
  pending: 'pending', approved: 'info', active: 'success', declined: 'rejected', cancelled: 'default', ended: 'default',
};

const fmt = (d: string, da: boolean) => format(parseISO(d), da ? 'd. MMM yyyy' : 'd MMM yyyy', { locale: da ? daLocale : undefined });

const ExtendButton: React.FC<{ loan: EmployeeLoan; da: boolean }> = ({ loan, da }) => {
  const { extend } = useEmployeeLoans();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(loan.ends_on);
  const id = `extend-${loan.id}`;
  const save = async () => {
    try {
      await extend.mutateAsync({ loanId: loan.id, endsOn: date });
      toast.success(da ? `Lånet er forlænget til ${fmt(date, da)}` : `Loan extended to ${fmt(date, da)}`);
      setOpen(false);
    } catch (e) { toast.error((e as Error).message); }
  };
  return (
    <Popover open={open} onOpenChange={o => { setOpen(o); if (o) setDate(loan.ends_on); }}>
      <PopoverTrigger asChild>
        <Button size="sm" variant="outline" className="min-h-10"><CalendarPlus className="h-4 w-4" />{da ? 'Forlæng' : 'Extend'}</Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 space-y-3">
        <Label htmlFor={id}>{da ? 'Ny slutdato (til og med)' : 'New end date'}</Label>
        <Input id={id} type="date" min={loan.ends_on} value={date} onChange={e => setDate(e.target.value)} />
        <Button className="w-full" onClick={save} disabled={date <= loan.ends_on || extend.isPending}>{da ? 'Gem' : 'Save'}</Button>
      </PopoverContent>
    </Popover>
  );
};

const LoanItem: React.FC<{ loan: EmployeeLoan; da: boolean; onEnd: (l: EmployeeLoan) => void }> = ({ loan, da, onEnd }) => {
  const { respond } = useEmployeeLoans();
  const days = loanDaysLeft(loan.ends_on);
  const answer = async (accept: boolean) => {
    try {
      await respond.mutateAsync({ loanIds: [loan.id], accept });
      toast.success(accept ? (da ? 'Godkendt' : 'Approved') : (da ? 'Afvist' : 'Declined'));
    } catch (e) { toast.error((e as Error).message); }
  };
  return (
    <li className="facet-card space-y-2 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-foreground">{loan.employee_name}</span>
        <StatusBadge variant={VARIANT[loan.status]}>{loanStatusLabel(loan, da)}</StatusBadge>
        {loan.status === 'active' && days >= 0 && days <= TEMP_EXPIRY_WARNING_DAYS && (
          <StatusBadge variant="warning">{expiryLabel(days, da)}</StatusBadge>
        )}
      </div>
      <p className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
        <span>{loan.from_name}</span><ArrowRight aria-label={da ? 'til' : 'to'} className="h-3.5 w-3.5" /><span>{loan.to_name}</span>
      </p>
      <p className="text-sm">{fmt(loan.starts_on, da)} – {fmt(loan.ends_on, da)}</p>
      {(loan.requested_by_name || loan.note) && (
        <p className="text-xs text-muted-foreground">
          {loan.requested_by_name && <>{loan.direction === 'offer' ? (da ? 'Tilbudt af ' : 'Offered by ') : loan.direction === 'direct' ? (da ? 'Oprettet af ' : 'Created by ') : (da ? 'Anmodet af ' : 'Requested by ')}{loan.requested_by_name}</>}
          {loan.note && <span className="block italic">“{loan.note}”</span>}
        </p>
      )}
      {(loan.can_respond || loan.can_manage) && (
        <div className="flex flex-wrap gap-2 pt-1">
          {loan.can_respond && (
            <>
              <Button size="sm" className="min-h-10" onClick={() => answer(true)} disabled={respond.isPending}><Check className="h-4 w-4" />{da ? 'Godkend' : 'Approve'}</Button>
              <Button size="sm" variant="outline" className="min-h-10" onClick={() => answer(false)} disabled={respond.isPending}><X className="h-4 w-4" />{da ? 'Afvis' : 'Decline'}</Button>
            </>
          )}
          {loan.can_manage && <ExtendButton loan={loan} da={da} />}
          {loan.can_manage && !loan.can_respond && (
            <Button size="sm" variant="ghost" className="min-h-10 text-destructive hover:text-destructive" onClick={() => onEnd(loan)}>
              {loan.status === 'active' ? (da ? 'Afslut' : 'End') : (da ? 'Annullér' : 'Cancel')}
            </Button>
          )}
        </div>
      )}
    </li>
  );
};

const Section: React.FC<{ title: string; loans: EmployeeLoan[]; da: boolean; onEnd: (l: EmployeeLoan) => void; action?: React.ReactNode }> = ({ title, loans, da, onEnd, action }) =>
  loans.length === 0 ? null : (
    <section aria-label={title} className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">{title} <span className="font-normal text-muted-foreground">({loans.length})</span></h3>
        {action}
      </div>
      <ul className="space-y-2">{loans.map(l => <LoanItem key={l.id} loan={l} da={da} onEnd={onEnd} />)}</ul>
    </section>
  );

/** Medarbejderlån: indbakke, sendte anmodninger og aktive/planlagte lån. */
const EmployeeLoansSheet: React.FC<Props> = ({ open, onOpenChange, da, defaultUnitKey }) => {
  const { loans, isLoading, error, respond, end } = useEmployeeLoans();
  const [newOpen, setNewOpen] = useState(false);
  const [ending, setEnding] = useState<EmployeeLoan | null>(null);
  const b = useMemo(() => loanBuckets(loans), [loans]);

  const approveAll = async () => {
    try {
      const n = await respond.mutateAsync({ loanIds: b.toRespond.map(l => l.id), accept: true });
      toast.success(da ? `${n} lån godkendt` : `${n} loans approved`);
    } catch (e) { toast.error((e as Error).message); }
  };
  const confirmEnd = async () => {
    if (!ending) return;
    try {
      await end.mutateAsync(ending.id);
      toast.success(ending.status === 'active' ? (da ? 'Lånet er afsluttet' : 'Loan ended') : (da ? 'Annulleret' : 'Cancelled'));
    } catch (e) { toast.error((e as Error).message); }
    setEnding(null);
  };

  const empty = !isLoading && !error && b.toRespond.length + b.sent.length + b.current.length + b.closed.length === 0;

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{da ? 'Medarbejderlån' : 'Employee loans'}</SheetTitle>
            <SheetDescription>{da ? 'Lån og udlån af medarbejdere mellem afdelinger.' : 'Borrow and lend employees between departments.'}</SheetDescription>
          </SheetHeader>
          <div className="mt-4 space-y-5">
            <Button onClick={() => setNewOpen(true)} className="min-h-11 w-full"><Plus className="h-4 w-4" />{da ? 'Nyt lån' : 'New loan'}</Button>
            {isLoading && <p className="text-sm text-muted-foreground">{da ? 'Henter…' : 'Loading…'}</p>}
            {error && <p className="text-sm text-destructive">{error.message}</p>}
            {empty && <EmptyState compact title={da ? 'Ingen lån lige nu' : 'No loans right now'} description={da ? 'Anmod om at låne medarbejdere eller udlån fra din afdeling.' : 'Request employees or lend from your department.'} />}
            <Section title={da ? 'Afventer dit svar' : 'Awaiting your answer'} loans={b.toRespond} da={da} onEnd={setEnding}
              action={b.toRespond.length > 1 && <Button size="sm" variant="outline" onClick={approveAll} disabled={respond.isPending}>{da ? 'Godkend alle' : 'Approve all'}</Button>} />
            <Section title={da ? 'Aktive og planlagte' : 'Active and scheduled'} loans={b.current} da={da} onEnd={setEnding} />
            <Section title={da ? 'Sendt, afventer svar' : 'Sent, awaiting answer'} loans={b.sent} da={da} onEnd={setEnding} />
            <Section title={da ? 'Seneste 14 dage' : 'Last 14 days'} loans={b.closed} da={da} onEnd={setEnding} />
          </div>
        </SheetContent>
      </Sheet>

      <LoanRequestDialog open={newOpen} onOpenChange={setNewOpen} da={da} defaultUnitKey={defaultUnitKey} />

      <AlertDialog open={!!ending} onOpenChange={o => { if (!o) setEnding(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{ending?.status === 'active' ? (da ? 'Afslut lånet nu?' : 'End the loan now?') : (da ? 'Annullér lånet?' : 'Cancel the loan?')}</AlertDialogTitle>
            <AlertDialogDescription>
              {ending && (ending.status === 'active'
                ? (da ? `${ending.employee_name} forsvinder fra ${ending.to_name} med det samme.` : `${ending.employee_name} is removed from ${ending.to_name} immediately.`)
                : (da ? `Lånet af ${ending.employee_name} til ${ending.to_name} bliver ikke til noget.` : `The loan of ${ending.employee_name} to ${ending.to_name} will not happen.`))}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{da ? 'Fortryd' : 'Back'}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmEnd}>{ending?.status === 'active' ? (da ? 'Afslut' : 'End') : (da ? 'Annullér lån' : 'Cancel loan')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default EmployeeLoansSheet;
