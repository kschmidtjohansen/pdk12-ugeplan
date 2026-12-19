import React, { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { da as daLocale } from 'date-fns/locale';
import { Car as CarIcon, Edit, RotateCcw, Route, StickyNote, ToggleLeft, ToggleRight, Trash2, Wrench } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/context/TranslationContext';
import RowActions from '@/components/shared/RowActions';
import FalckSubscriptionButton from './FalckSubscriptionButton';
import VWAssistanceButton from './VWAssistanceButton';
import { carStatusKind, type CarToday, type CarTrip } from '@/lib/carToday';
import { TONE_CHIP } from '@/lib/employeeToday';
import { sortCarsByNumber } from '@/utils/sortCars';
import type { CarData } from './types';

/** The face you can't see is out of reach for keyboard and screen readers (inert; React 18 types lack it). */
const hiddenFace = (hidden: boolean) => (hidden ? ({ inert: '', 'aria-hidden': true } as unknown as React.HTMLAttributes<HTMLDivElement>) : {});

type Extras = { _scheduledActive?: { end_date: string } | null };

interface Props {
  cars: CarData[];
  today: Map<string, CarToday>;
  /** All of today's trips per car (the back of the card). */
  trips?: Map<string, CarTrip[]>;
  isAdmin: boolean;
  onEdit: (car: CarData) => void;
  onDelete: (car: CarData) => void;
  onToggleAvailability: (car: CarData) => void;
  onSchedule?: (car: CarData) => void;
  onEditNote?: (car: CarData) => void;
}

/** Lærredets bilkort: nummerpladen, dagens status, hvem der kører og hvorhen, og genveje til Falck, VW og note. */
const CarCardGrid: React.FC<Props> = ({ cars, today, trips, isAdmin, onEdit, onDelete, onToggleAvailability, onSchedule, onEditNote }) => {
  const { t, currentLanguage } = useTranslation();
  const da = currentLanguage === 'da';
  const fmt = (d: string) => format(parseISO(d), 'd. MMM', { locale: da ? daLocale : undefined });
  const [flipped, setFlipped] = useState<string | null>(null);
  // Focus follows the card: to "Turn back" on the back, and to the trips button when it turns back.
  const flip = (id: string | null, focusId: string) => {
    setFlipped(id);
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-flip-focus="${focusId}"]`)?.focus());
  };

  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {sortCarsByNumber(cars).map(car => {
        const td = today.get(car.id);
        const kind = carStatusKind(car.is_available !== false, td);
        const until = (car as Extras)._scheduledActive?.end_date;
        const chip = kind === 'unavailable'
          ? { tone: 'destructive' as const, label: until ? `${da ? 'Ikke tilgængelig til' : 'Unavailable until'} ${fmt(until)}` : (da ? 'Ikke tilgængelig' : 'Unavailable') }
          : kind === 'missing' ? { tone: 'warning' as const, label: `${da ? 'Mangler hold' : 'Needs crew'} ${td?.from}` }
          : kind === 'inuse' ? { tone: 'info' as const, label: da ? 'I brug' : 'In use' }
          : { tone: 'success' as const, label: da ? 'Ledig' : 'Free' };
        const number = String(car.car_number || '').replace(/^bil\s*/i, '');
        const dayTrips = trips?.get(car.id) ?? [];
        const isFlipped = flipped === car.id;
        const tripsLabel = da ? `Dagens ture (${dayTrips.length})` : `Today's trips (${dayTrips.length})`;
        return (
          <li key={car.id} className="facet-flip" data-flipped={isFlipped ? 'true' : 'false'}>
          <div className="facet-flip-inner">
          <div className="facet-flip-face facet-card flex h-full flex-col gap-3 p-4" {...hiddenFace(isFlipped)}>
            <div className="flex items-start justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-primary-strong/70 px-2 py-0.5 font-mono text-xs font-bold text-primary-strong">
                <CarIcon aria-hidden className="h-3.5 w-3.5" />BIL {number}
              </span>
              <span className={cn('truncate rounded-full px-2.5 py-1 text-[11px] font-semibold', TONE_CHIP[chip.tone])}>{chip.label}</span>
            </div>
            <div className="-mt-1 flex min-w-0 items-center justify-between gap-2">
              <p className="truncate text-xs text-muted-foreground">{car.name}</p>
              {car.number_plate && <span className="facet-plate" aria-label={`${da ? 'Nummerplade' : 'Number plate'} ${car.number_plate}`}>{car.number_plate}</span>}
            </div>
            <div className="min-h-[2.5rem] text-sm">
              {kind === 'unavailable' ? (
                <><p className="font-semibold text-foreground">–</p><p className="truncate text-xs text-muted-foreground">{car.notes || (da ? 'Ingen note' : 'No note')}</p></>
              ) : td && !td.done ? (
                <><p className="truncate font-semibold text-foreground">{td.names.length ? td.names.join(', ') : (da ? 'Intet hold endnu' : 'No crew yet')}</p>
                  <p className="truncate text-xs text-muted-foreground">{td.place}{td.until ? ` ${da ? 'til' : 'until'} ${td.until}` : ''}</p></>
              ) : (
                <><p className="font-semibold text-foreground">–</p><p className="truncate text-xs text-muted-foreground">{t('cars.notBookedToday')}</p></>
              )}
            </div>
            <div className="-mx-2 mt-auto flex items-center gap-0.5 border-t border-border pt-2">
              <FalckSubscriptionButton isAdmin={isAdmin} compact />
              <VWAssistanceButton compact />
              {onEditNote && <button type="button" onClick={() => onEditNote(car)} className="min-h-8 rounded-full px-2 text-[11px] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground">Note</button>}
              {dayTrips.length > 0 && (
                <button type="button" data-flip-focus={`${car.id}-front`} onClick={() => flip(car.id, `${car.id}-back`)} aria-label={`${tripsLabel}, BIL ${number}`}
                  className="inline-flex min-h-8 items-center gap-1 rounded-full px-2 text-[11px] font-semibold text-primary-strong hover:bg-muted">
                  <Route aria-hidden className="h-3.5 w-3.5" />{da ? 'Ture' : 'Trips'} {dayTrips.length}
                </button>
              )}
              {isAdmin && (
                <RowActions className="ml-auto" subject={`BIL ${number}`} items={[
                  { key: 'edit', label: t('common.edit'), icon: Edit, onClick: () => onEdit(car) },
                  onEditNote && { key: 'note', label: t('ui.addEditNote'), icon: StickyNote, onClick: () => onEditNote(car) },
                  { key: 'avail', label: car.is_available ? t('cars.markUnavailable') : t('cars.markAvailable'), icon: car.is_available ? ToggleLeft : ToggleRight, onClick: () => onToggleAvailability(car) },
                  onSchedule && { key: 'schedule', label: t('ui.scheduleWorkshopVisit'), icon: Wrench, onClick: () => onSchedule(car) },
                  { key: 'delete', label: t('common.delete'), icon: Trash2, onClick: () => onDelete(car), destructive: true },
                ]} />
              )}
            </div>
          </div>
          {dayTrips.length > 0 && (
            <div className="facet-flip-face facet-flip-back facet-card flex flex-col gap-2 overflow-hidden p-4" {...hiddenFace(!isFlipped)}>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-mono text-xs font-bold text-primary-strong"><CarIcon aria-hidden className="h-3.5 w-3.5" />BIL {number}{car.number_plate && <span className="truncate font-medium text-muted-foreground">· {car.number_plate}</span>}</span>
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">{da ? 'Dagens ture' : "Today's trips"}</span>
              </div>
              <ol className={cn("-mx-1 min-h-0 flex-1 space-y-1 overflow-y-auto px-1", dayTrips.length > 2 && "facet-fade-bottom")}>
                {dayTrips.map(tr => (
                  <li key={tr.id} className={cn('rounded-lg px-2 py-1.5 text-xs', tr.now ? 'bg-sidebar-accent' : tr.done && 'opacity-60')}>
                    <span className="flex items-baseline gap-2">
                      <span className="font-mono font-semibold tabular-nums text-foreground">{tr.from}–{tr.to}</span>
                      <span className="truncate font-semibold text-foreground">{tr.place}</span>
                    </span>
                    <span className="block truncate text-muted-foreground">{tr.names.length ? tr.names.join(', ') : (da ? 'Intet hold endnu' : 'No crew yet')}</span>
                  </li>
                ))}
              </ol>
              <button type="button" data-flip-focus={`${car.id}-back`} onClick={() => flip(null, `${car.id}-front`)} className="inline-flex min-h-9 items-center justify-center gap-1.5 self-start rounded-full px-2.5 text-[11px] font-semibold text-primary-strong hover:bg-muted">
                <RotateCcw aria-hidden className="h-3.5 w-3.5" />{da ? 'Vend tilbage' : 'Turn back'}
              </button>
            </div>
          )}
          </div>
          </li>
        );
      })}
    </ul>
  );
};

export default CarCardGrid;
