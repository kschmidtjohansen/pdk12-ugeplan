import React from 'react';
import { AlertTriangle, DoorOpen, Square } from 'lucide-react';
import { WARNING_TEXT, type CaptureWarning } from '@/lib/capture/warnings';
import { formatDuration, MODE_TEXT, type CaptureMode } from '@/lib/capture/plan';
import { cn } from '@/lib/utils';

interface Props {
  mode: Exclude<CaptureMode, 'none'>;
  elapsedMs: number;
  warning: CaptureWarning | null;
  detail: string | null;
  rooms: number;
  stopping: boolean;
  onRoom: () => void;
  onStop: () => void;
}

/**
 * Knapper og advarsler oven på kamerabilledet. I AR-tilstand er det browserens "DOM overlay",
 * så alt her skal kunne læses mod et levende kamerabillede: glas, hvid tekst og store trykflader.
 */
const RecordingHud: React.FC<Props> = ({ mode, elapsedMs, warning, detail, rooms, stopping, onRoom, onStop }) => (
  <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-[calc(1rem+env(safe-area-inset-top))] text-white">
    <div className="flex items-center gap-2">
      <span className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 text-sm font-semibold backdrop-blur">
        <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-destructive motion-safe:animate-pulse" />
        Optager
        <span className="font-mono tabular-nums">{formatDuration(elapsedMs)}</span>
      </span>
      <span className="ml-auto rounded-full bg-black/55 px-3 py-1.5 text-xs font-semibold backdrop-blur">{MODE_TEXT[mode].title}</span>
    </div>

    <div className="flex flex-col items-center gap-2" aria-live="polite">
      {warning && (
        <p key={warning} className="facet-pop flex max-w-sm items-start gap-2 rounded-card bg-warning px-4 py-3 text-base font-semibold text-warning-foreground shadow-flydende">
          <AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />{WARNING_TEXT[warning]}
        </p>
      )}
      {detail && <p className="max-w-sm rounded-card bg-black/55 px-3 py-2 text-center text-xs backdrop-blur">{detail}</p>}
    </div>

    <div className="flex items-end justify-between gap-4">
      <button type="button" onClick={onRoom} disabled={stopping}
        className="pointer-events-auto flex min-h-14 min-w-[7.5rem] items-center justify-center gap-2 whitespace-nowrap rounded-full bg-black/55 px-4 text-sm font-semibold backdrop-blur transition-transform duration-140 ease-facet active:scale-95 disabled:opacity-50">
        <DoorOpen aria-hidden className="h-5 w-5" />Nyt rum{rooms > 0 && <span key={rooms} className="facet-pop rounded-full bg-white/25 px-1.5 text-xs tabular-nums">{rooms}</span>}
      </button>
      <button type="button" onClick={onStop} disabled={stopping} aria-label="Stop optagelsen"
        className={cn('pointer-events-auto flex h-20 w-20 items-center justify-center rounded-full border-4 border-white/90 bg-destructive shadow-flydende transition-transform duration-140 ease-facet active:scale-95',
          stopping && 'opacity-60')}>
        <Square aria-hidden className="h-7 w-7 fill-current" />
      </button>
      <span className="min-w-[7.5rem]" aria-hidden />
    </div>
  </div>
);

export default RecordingHud;
