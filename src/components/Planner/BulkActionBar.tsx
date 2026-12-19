import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Trash2, UserPlus, X, Car as CarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { NumberTicker } from '@/components/ui/number-ticker';

interface BulkActionBarProps {
  count: number;
  busy?: boolean;
  onAssignEmployee: () => void;
  onAssignCar: () => void;
  onDelete: () => void;
  onClear: () => void;
}

const LEAVE_MS = 200;

/**
 * Handlingslinje for valgte opgaver. Glider op i glas over bundmenuen og ned igen, når valget ryddes.
 * På telefonen er knapperne ikoner med navn til skærmlæsere; fra sm vises teksten.
 */
const BulkActionBar: React.FC<BulkActionBarProps> = ({
  count,
  busy = false,
  onAssignEmployee,
  onAssignCar,
  onDelete,
  onClear,
}) => {
  // Keep the bar a moment after the selection is cleared, so it can glide away.
  const [shownCount, setShownCount] = useState(count);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (count > 0) { setShownCount(count); setLeaving(false); return; }
    if (shownCount === 0) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { setShownCount(0); return; }
    setLeaving(true);
    const id = window.setTimeout(() => { setShownCount(0); setLeaving(false); }, LEAVE_MS);
    return () => window.clearTimeout(id);
  }, [count, shownCount]);

  if (shownCount === 0) return null;
  const actions = [
    { key: 'emp', label: 'Tildel medarbejder', icon: UserPlus, onClick: onAssignEmployee, cls: '' },
    { key: 'car', label: 'Tildel køretøj', icon: CarIcon, onClick: onAssignCar, cls: '' },
    { key: 'del', label: 'Slet valgte', icon: Trash2, onClick: onDelete, cls: 'text-destructive hover:text-destructive' },
  ];
  return (
    <div
      className={cn(
        'fixed z-40 inset-x-3 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] flex justify-center',
        'sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 lg:bottom-4',
      )}
      role="toolbar"
      aria-label="Bulk-handlinger"
      data-leaving={leaving ? 'true' : undefined}
    >
      <div className="facet-bulk facet-glass flex w-full max-w-full items-center gap-1.5 rounded-panel px-2 py-1.5 shadow-flydende sm:w-auto sm:gap-2 sm:rounded-full sm:px-3">
        <span className="flex items-center gap-1 whitespace-nowrap px-2 text-sm font-semibold tabular-nums text-foreground" aria-live="polite">
          <span key={shownCount} className="facet-pop inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold text-primary-foreground">
            <NumberTicker value={shownCount} />
          </span>
          valgt
        </span>
        <div aria-hidden className="h-5 w-px shrink-0 bg-border" />
        {actions.map(a => (
          <Button key={a.key} size="sm" variant="ghost" disabled={busy} onClick={a.onClick} aria-label={a.label} title={a.label}
            className={cn('h-11 w-11 shrink-0 gap-1.5 p-0 sm:h-9 sm:w-auto sm:px-3', a.cls)}>
            <a.icon className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden /><span className="hidden sm:inline">{a.label}</span>
          </Button>
        ))}
        <Button size="sm" variant="ghost" disabled={busy} onClick={onClear} aria-label="Fjern valg" title="Fjern valg" className="ml-auto h-11 w-11 shrink-0 gap-1.5 p-0 sm:ml-0 sm:h-9 sm:w-auto sm:px-3">
          <X className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden /><span className="hidden sm:inline">Fjern valg</span>
        </Button>
      </div>
    </div>
  );
};

export default BulkActionBar;
