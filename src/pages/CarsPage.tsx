import React, { useState, useMemo } from 'react';
import { DataFetchErrorBoundary } from '@/components/ErrorBoundary/DataFetchErrorBoundary';
import { usePermissions } from '../context/AuthContext';
import { useTranslation } from '../context/TranslationContext';
import CarsList from '@/components/Cars/CarsList';
import CarDialogs from '@/components/Cars/CarDialogs';
import CarMarkUnavailableDialog from '@/components/Cars/CarMarkUnavailableDialog';
import CarMarkAvailableDialog from '@/components/Cars/CarMarkAvailableDialog';
import CarScheduledUnavailabilityDialog from '@/components/Cars/CarScheduledUnavailabilityDialog';
import CarNoteDialog from '@/components/Cars/CarNoteDialog';

import { useCars } from '@/hooks/car';
import { useCarUnavailability } from '@/hooks/car/useCarUnavailability';
import { isCarScheduledUnavailableToday, nextScheduledUnavailability } from '@/services/carUnavailabilityService';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

import FalckSubscriptionButton from '@/components/Cars/FalckSubscriptionButton';
import VWAssistanceButton from '@/components/Cars/VWAssistanceButton';
import ListPageShell from '@/components/shared/ListPageShell';
import ListSkeleton from '@/components/shared/ListSkeleton';
import ErrorState from '@/components/shared/ErrorState';
import { FilterSegment } from '@/components/shared/SegmentedFilterBar';
import ModuleListTools from '@/components/shared/ModuleListTools';
import { formatListCount } from '@/components/shared/listCount';
import EmptyState from '@/components/shared/EmptyState';
import { useDepartment } from '@/context/DepartmentContext';
import { filterCars } from '@/utils/moduleListFilters';
import type { Car } from '@/types/car';
import { format } from 'date-fns';
import { SlidingSegments } from '@/components/ui/sliding-segments';
import CarCardGrid from '@/components/Cars/CarCardGrid';
import { useAssignmentDataOptimized } from '@/hooks/assignment/useAssignmentDataOptimized';
import { carStatusKind, carsToday, carTrips } from '@/lib/carToday';

const VIEW_KEY = 'pp-cars-view';
import type { CarUnavailability } from '@/services/carUnavailabilityService';

interface EnrichedCar extends Car {
  _scheduledActive?: CarUnavailability | null;
  _scheduledUpcoming?: CarUnavailability | null;
}

type CarSegment = 'all' | 'free' | 'inuse' | 'unavailable' | 'scheduled';

const CarsPage: React.FC = () => {
  const { canViewFuelCardCode, isAdmin } = usePermissions();
  const { t, currentLanguage } = useTranslation();
  const { selectedDepartment } = useDepartment();
  const da = currentLanguage === 'da';
  const resetFilters = () => { setSegment('all'); setSearch(''); };
  const [segment, setSegment] = useState<CarSegment>('all');
  const [search, setSearch] = useState('');
  const [noteDialogOpen, setNoteDialogOpen] = useState(false);
  const [noteCar, setNoteCar] = useState<Car | null>(null);


  const {
    cars, loading, error, currentCar, formData, setFormData,
    dialogOpen, setDialogOpen, deleteDialogOpen, setDeleteDialogOpen,
    unavailableDialogOpen, setUnavailableDialogOpen, availableDialogOpen, setAvailableDialogOpen,
    scheduleDialogOpen, setScheduleDialogOpen, handleScheduleUnavailability,
    handleCreateNew, handleEdit, handleDelete, confirmDelete,
    handleInputChange, handleCheckboxChange, handleSubmit, handleToggleAvailability,
    fetchCars, markCarUnavailable, markCarAvailableKeepNote, markCarAvailableDeleteNote,
  } = useCars();

  const { periods } = useCarUnavailability();

  // Merge scheduled unavailability info into car data (for badges/labels)
  const enrichedCars = useMemo(() => {
    return cars.map((c: Car): EnrichedCar => {
      const active = isCarScheduledUnavailableToday(periods, c.id);
      const upcoming = nextScheduledUnavailability(periods, c.id);
      return {
        ...c,
        _scheduledActive: active || null,
        _scheduledUpcoming: upcoming || null,
      };
    });
  }, [cars, periods]);

  const [view, setView] = useState<'cards' | 'table'>(() => { try { return localStorage.getItem(VIEW_KEY) === 'table' ? 'table' : 'cards'; } catch { return 'cards'; } });
  const changeView = (v: 'cards' | 'table') => { setView(v); try { localStorage.setItem(VIEW_KEY, v); } catch { /* private mode */ } };
  const { assignments } = useAssignmentDataOptimized();
  const now = new Date();
  const todayStr = format(now, 'yyyy-MM-dd');
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const today = useMemo(() => carsToday(assignments, todayStr, nowMinutes), [assignments, todayStr, nowMinutes]);
  const trips = useMemo(() => carTrips(assignments, todayStr, nowMinutes), [assignments, todayStr, nowMinutes]);
  const kindOf = React.useCallback((c: Car) => carStatusKind(c.is_available !== false, today.get(c.id)), [today]);

  const filteredCars = useMemo(() => {
    if (segment === 'free') return filterCars(enrichedCars, 'all', search).filter(c => kindOf(c) === 'free');
    if (segment === 'inuse') return filterCars(enrichedCars, 'all', search).filter(c => kindOf(c) === 'inuse' || kindOf(c) === 'missing');
    return filterCars(enrichedCars, segment, search);
  }, [enrichedCars, segment, search, kindOf]);

  const segments: FilterSegment[] = useMemo(() => {
    const free = enrichedCars.filter(c => kindOf(c) === 'free').length;
    const inUse = enrichedCars.filter(c => kindOf(c) === 'inuse' || kindOf(c) === 'missing').length;
    const unavailable = enrichedCars.filter(c => c.is_available === false).length;
    const scheduled = enrichedCars.filter((c: EnrichedCar) => c._scheduledActive || c._scheduledUpcoming).length;
    return [
      { key: 'all', label: t('common.all') || 'Alle', count: enrichedCars.length },
      { key: 'free', label: da ? 'Ledige' : 'Free', count: free },
      { key: 'inuse', label: da ? 'I brug' : 'In use', count: inUse },
      { key: 'unavailable', label: da ? 'Ikke tilgængelige' : 'Unavailable', count: unavailable, highlight: unavailable > 0 },
      { key: 'scheduled', label: da ? 'Planlagte perioder' : 'Scheduled periods', count: scheduled },
    ];
  }, [enrichedCars, t, da, kindOf]);

  return (
    <DataFetchErrorBoundary>
      <TooltipProvider>
          <ListPageShell workspace densityToggle={view === 'table'}
            className={view === 'cards' ? 'overflow-visible border-0 bg-transparent shadow-none' : undefined}
            title={t('navigation.cars')}
            description={loading ? t('cars.pageDescription') : (da
              ? `${cars.length} biler · ${segments[1].count} ledige · ${segments[3].count} ikke tilgængelige`
              : `${cars.length} vehicles · ${segments[1].count} free · ${segments[3].count} unavailable`)}
            eyebrow={selectedDepartment?.name}
            meta={loading ? undefined : formatListCount(filteredCars.length, cars.length, segment !== 'all' || !!search.trim(), da)}
            actions={
              <>
                <FalckSubscriptionButton isAdmin={isAdmin} />
                <VWAssistanceButton />
                {isAdmin && (
                  <Button onClick={handleCreateNew} size="sm" className="min-h-11">
                    <Plus className="h-4 w-4" />
                    {t('cars.addNewCar')}
                  </Button>
                )}
              </>
            }
            filterBar={
              <ModuleListTools segments={segments} active={segment} onSelect={k => setSegment(k as CarSegment)} search={search} onSearch={setSearch}
                placeholder={t('cars.searchPlaceholder')} count={filteredCars.length} total={cars.length} onReset={resetFilters}
                trailing={<SlidingSegments ariaLabel={da ? 'Visning' : 'View'} value={view} onChange={changeView}
                  segments={[{ key: 'cards', label: da ? 'Kort' : 'Cards' }, { key: 'table', label: da ? 'Tabel' : 'Table' }]} />}
                note={<>
                  <span>{da ? 'Utilgængelig i planlagt periode i dag' : 'Scheduled unavailable today'} <strong className="text-warning-soft-foreground tabular-nums">{enrichedCars.filter(c => c._scheduledActive).length}</strong></span>
                  <span>{da ? 'Kommende perioder' : 'Upcoming periods'} <strong className="text-foreground tabular-nums">{enrichedCars.filter(c => c._scheduledUpcoming).length}</strong></span>
                </>} />
            }
          >
            {loading ? (
              <ListSkeleton />
            ) : error ? (
              <div className="py-4">
                <ErrorState description={error} onRetry={fetchCars} />
              </div>
            ) : (
              <div className={view === 'cards' ? 'pt-1' : 'py-4'}>
                {filteredCars.length === 0 ? (
                  <EmptyState title={cars.length ? (da ? 'Ingen biler matcher' : 'No matching vehicles') : (da ? 'Ingen biler i afdelingen' : 'No vehicles in this department')}
                    description={cars.length ? (da ? 'Prøv en anden status eller søgning.' : 'Try another status or search.') : undefined}
                    variant={cars.length ? 'filtered' : 'empty'} action={cars.length ? { label: da ? 'Ryd filtre' : 'Clear filters', onClick: resetFilters } : undefined} />
                ) : view === 'cards' ? (
                  <CarCardGrid cars={filteredCars} today={today} trips={trips} isAdmin={isAdmin} onEdit={handleEdit} onDelete={handleDelete}
                    onToggleAvailability={handleToggleAvailability} onSchedule={handleScheduleUnavailability}
                    onEditNote={(car) => { setNoteCar(car); setNoteDialogOpen(true); }} />
                ) : (
                  <CarsList
                    cars={filteredCars}
                    canEdit={false}
                    canViewFuelCardCode={canViewFuelCardCode}
                    isAdmin={isAdmin}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    onToggleAvailability={handleToggleAvailability}
                    onSchedule={handleScheduleUnavailability}
                    onEditNote={(car) => { setNoteCar(car); setNoteDialogOpen(true); }}
                  />

                )}
              </div>
            )}
          </ListPageShell>

          <CarDialogs
            dialogOpen={dialogOpen}
            setDialogOpen={setDialogOpen}
            deleteDialogOpen={deleteDialogOpen}
            setDeleteDialogOpen={setDeleteDialogOpen}
            formData={formData}
            setFormData={setFormData}
            onInputChange={handleInputChange}
            onCheckboxChange={handleCheckboxChange}
            onSubmit={handleSubmit}
            currentCar={currentCar}
            canViewFuelCardCode={canViewFuelCardCode}
            onConfirmDelete={confirmDelete}
            cars={cars}
          />

          <CarMarkUnavailableDialog
            open={unavailableDialogOpen}
            onOpenChange={setUnavailableDialogOpen}
            car={currentCar}
            onConfirm={markCarUnavailable}
          />

          <CarMarkAvailableDialog
            open={availableDialogOpen}
            onOpenChange={setAvailableDialogOpen}
            car={currentCar}
            onConfirmKeepNote={markCarAvailableKeepNote}
            onConfirmDeleteNote={markCarAvailableDeleteNote}
          />

          <CarScheduledUnavailabilityDialog
            open={scheduleDialogOpen}
            onOpenChange={setScheduleDialogOpen}
            car={currentCar}
          />

          <CarNoteDialog
            open={noteDialogOpen}
            onOpenChange={setNoteDialogOpen}
            car={noteCar}
            onSaved={fetchCars}
          />

      </TooltipProvider>
    </DataFetchErrorBoundary>
  );
};

export default CarsPage;
