import React from 'react';
import { Check, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ASSIGNMENT_STEPS, LAST_STEP } from './assignmentSteps';

/** Fremdriftslinje for "Ny opgave i trin". Trin man har været på, kan man hoppe tilbage til. */
export const StepProgress: React.FC<{ step: number; isDa: boolean; onJump: (n: number) => void }> = ({ step, isDa, onJump }) => {
  const current = ASSIGNMENT_STEPS[step - 1];
  return (
    <nav aria-label={isDa ? 'Trin' : 'Steps'} className="space-y-2">
      <p className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground" aria-live="polite">
        {isDa ? `Trin ${step} af ${LAST_STEP}` : `Step ${step} of ${LAST_STEP}`} · <span className="text-primary-strong">{isDa ? current.da : current.en}</span>
      </p>
      <ol className="grid grid-cols-4 gap-1.5">
        {ASSIGNMENT_STEPS.map((s, i) => {
          const n = i + 1, done = n < step, on = n === step;
          return (
            <li key={s.key}>
              <button
                type="button"
                disabled={n >= step}
                onClick={() => onJump(n)}
                aria-current={on ? 'step' : undefined}
                aria-label={`${isDa ? s.da : s.en}${done ? (isDa ? ', udfyldt' : ', done') : ''}`}
                className="group flex w-full flex-col gap-1 text-left disabled:cursor-default"
              >
                <span className="block h-1.5 overflow-hidden rounded-full bg-muted">
                  <span className={cn('facet-step-fill block h-full rounded-full bg-primary', (done || on) && 'is-on')} />
                </span>
                <span className={cn('flex items-center gap-1 truncate text-[11px] font-medium', on ? 'text-foreground' : done ? 'text-primary-strong' : 'text-muted-foreground')}>
                  {done && <Check aria-hidden className="h-3 w-3 shrink-0" />}
                  <span className="truncate">{isDa ? s.da : s.en}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export interface SummaryRow { step: number; label: string; value: React.ReactNode; missing?: boolean }

/** Sidste trin: alt på ét kort, med "Ret" der hopper tilbage til trinnet. */
export const StepSummary: React.FC<{ rows: SummaryRow[]; isDa: boolean; onJump: (n: number) => void }> = ({ rows, isDa, onJump }) => (
  <div className="facet-card divide-y divide-border/60 overflow-hidden">
    {rows.map(r => (
      <div key={r.label} className="flex items-start gap-3 px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">{r.label}</p>
          <div className={cn('mt-0.5 break-words text-[15px]', r.missing ? 'text-muted-foreground' : 'font-semibold text-foreground')}>{r.value}</div>
        </div>
        <button type="button" onClick={() => onJump(r.step)} className="flex min-h-10 shrink-0 items-center gap-0.5 rounded-full px-2 text-xs font-semibold text-primary-strong hover:bg-muted"
          aria-label={`${isDa ? 'Ret' : 'Edit'} ${r.label}`}>
          {isDa ? 'Ret' : 'Edit'}<ChevronRight aria-hidden className="h-3.5 w-3.5" />
        </button>
      </div>
    ))}
  </div>
);
