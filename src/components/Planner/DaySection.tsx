
import React, { useRef } from 'react';
import { dayPersonHours, dayLoadLevel } from '@/utils/dayLoad';
import { useWindowVirtualizer } from '@tanstack/react-virtual';
import { useTranslation } from '@/context/TranslationContext';
import { Assignment } from '@/types/assignment';
import { Car } from '@/types/car';
import { formatDateWithCapital, getDateStatus } from '@/utils/dateUtils';
import { Button } from '@/components/ui/button';
import { Send, ChevronRight, CalendarX2, CheckCircle2 } from 'lucide-react';
import AssignmentCard from './AssignmentCard';
import DayAbsenceRow from './DayAbsenceRow';
import { DailyResourceLabels, DailyResourcesPanel } from './DailyResources';
import EmptyDayCTA from './EmptyDayCTA';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';

interface DaySectionProps {
  dateKey: string;
  dayAssignments: Assignment[];
  allAssignments?: Assignment[];
  operationStates: Record<string, 'publishing' | 'deleting' | 'updating' | null>;
  isExpanded: boolean;
  onToggleExpansion: (date: string) => void;
  onPublishDay?: (date: string) => void;
  onEditAssignment: (assignment: Assignment) => void;
  onDeleteAssignment: (assignmentId: string) => void;
  onPublishAssignment?: (assignmentId: string) => void;
  onCopyAssignment?: (assignment: Assignment) => void;
  onViewDetails?: (assignment: Assignment) => void;
  onCreateAssignment?: (date: string) => void;
  onCopyDayFromYesterday?: (date: string) => void;
  yesterdayCount?: number;
  canEdit: boolean;
  canPublishTasks: boolean;
  cars?: Car[];
  gridLayout?: boolean;
  selectedIds?: Set<string>;
  selectionActive?: boolean;
  onToggleSelect?: (id: string, ev: React.MouseEvent | React.KeyboardEvent) => void;
}

const DaySection: React.FC<DaySectionProps> = ({
  dateKey,
  dayAssignments = [],
  allAssignments = [],
  operationStates,
  isExpanded,
  onToggleExpansion,
  onPublishDay,
  onEditAssignment,
  onDeleteAssignment,
  onPublishAssignment,
  onCopyAssignment,
  onViewDetails,
  onCreateAssignment,
  onCopyDayFromYesterday,
  yesterdayCount = 0,
  canEdit,
  canPublishTasks,
  cars = [],
  gridLayout = false,
  selectedIds,
  selectionActive = false,
  onToggleSelect,
}) => {
  const { t, currentLanguage } = useTranslation();
  
  const formattedDate = formatDateWithCapital(dateKey, currentLanguage);
  
  const dayOfWeek = new Date(`${dateKey}T00:00:00`).getDay();
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  const isToday = getDateStatus(dateKey) === 'today';

  
  const draftAssignments = Array.isArray(dayAssignments) ? dayAssignments.filter(a => !a.published) : [];
  const hasUnpublishedAssignments = draftAssignments.length > 0;
  const draftCount = draftAssignments.length;
  const assignmentsCount = Array.isArray(dayAssignments) ? dayAssignments.length : 0;

  const loadHours = Array.isArray(dayAssignments) ? dayPersonHours(dayAssignments) : 0;
  const loadLevel = dayLoadLevel(loadHours);
  const loadLabel = currentLanguage === 'da'
    ? ['', 'Rolig dag', 'Travl dag', 'Meget travl dag'][loadLevel]
    : ['', 'Quiet day', 'Busy day', 'Very busy day'][loadLevel];

  const taskText = currentLanguage === 'da' 
    ? (assignmentsCount === 1 ? 'opgave' : 'opgaver')
    : (assignmentsCount === 1 ? 'task' : 'tasks');

  const draftLabel = currentLanguage === 'da'
    ? (draftCount === 1 ? 'kladde' : 'kladder')
    : (draftCount === 1 ? 'draft' : 'drafts');

  const publishLabel = currentLanguage === 'da'
    ? `Publicér ${draftCount} ${draftLabel}`
    : `Publish ${draftCount} ${draftLabel}`;

  // A short "Publiceret" on the day once its drafts are gone after publishing.
  const [justPublished, setJustPublished] = React.useState(false);
  React.useEffect(() => {
    if (!justPublished) return;
    const id = window.setTimeout(() => setJustPublished(false), 2400);
    return () => window.clearTimeout(id);
  }, [justPublished]);

  const handlePublishDay = () => {
    if (onPublishDay) {
      setJustPublished(true);
      if (import.meta.env.DEV) console.log('[DaySection] Publishing day:', dateKey, 'drafts:', draftCount);
      onPublishDay(dateKey);
    }
  };

  return (
    <div
      data-day-section={dateKey}
      className={cn(
        "facet-card w-full scroll-mt-20 p-4 space-y-3",
        isWeekend && "bg-muted/40",
        isToday && "facet-today"
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div 
          className="flex min-h-11 flex-wrap gap-y-2 items-center min-w-0 cursor-pointer hover:bg-sidebar-accent/60 rounded-control p-2 -m-2 transition-colors duration-140 ease-facet" 
          onClick={() => onToggleExpansion(dateKey)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onToggleExpansion(dateKey);
            }
          }}
          aria-expanded={isExpanded}
          aria-label={`${t(isExpanded ? 'planner.operationsOverview.collapseDay' : 'planner.operationsOverview.expandDay')} ${formattedDate}`}
        >
          <ChevronRight aria-hidden className={cn('mr-2 h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-facet', isExpanded && 'rotate-90')} />
          
          <h3 className={cn(
            "font-display text-base font-semibold tracking-tight select-none truncate",
            isWeekend && "text-muted-foreground"
          )}>
            {formattedDate}
          </h3>
          {isToday && (
            <span className="facet-today-badge ml-2 shrink-0">
              {currentLanguage === 'da' ? 'I dag' : 'Today'}
            </span>
          )}
          <span className="ml-2 shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground tabular-nums select-none">
            {assignmentsCount} {taskText}
          </span>
          <span className="ml-2 flex flex-wrap gap-1.5"><DailyResourceLabels date={dateKey} /></span>
        </div>

        <div className="flex items-center gap-2">
        {justPublished && !hasUnpublishedAssignments && (
          <span role="status" className="facet-chip-in inline-flex min-h-11 items-center gap-1.5 rounded-full bg-success-soft px-3 text-sm font-semibold text-success-soft-foreground">
            <CheckCircle2 aria-hidden className="facet-pop h-4 w-4" />{currentLanguage === 'da' ? 'Publiceret' : 'Published'}
          </span>
        )}
        {canPublishTasks && hasUnpublishedAssignments && (

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="brand" size="sm" className="min-h-11">
                <Send className="mr-2 h-4 w-4" /> {publishLabel}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {currentLanguage === 'da' ? `Publicér ${draftCount} ${draftLabel}?` : `Publish ${draftCount} ${draftLabel}?`}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {currentLanguage === 'da'
                    ? `De ${draftCount} viste kladder for ${formattedDate} bliver publiceret og synlige for medarbejderne.`
                    : `The ${draftCount} displayed drafts for ${formattedDate} will be published and visible to employees.`}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{currentLanguage === 'da' ? 'Annullér' : 'Cancel'}</AlertDialogCancel>
                <AlertDialogAction onClick={handlePublishDay}>
                  {currentLanguage === 'da' ? 'Publicér' : 'Publish'}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
        </div>
      </div>


      {isExpanded && <div className="facet-rise space-y-3"><DayAbsenceRow dateKey={dateKey} />

      <DailyResourcesPanel date={dateKey} />

      {(
        <div className={`w-full grid gap-3 items-stretch  ${gridLayout ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3' : 'grid-cols-1'}`}>
          {Array.isArray(dayAssignments) && dayAssignments.length > 0 ? (
            !gridLayout && dayAssignments.length > 12 ? (
              <VirtualizedAssignmentCards
                assignments={dayAssignments}
                allAssignments={allAssignments}
                cars={cars}
                canEdit={canEdit}
                operationStates={operationStates}
                onEditAssignment={onEditAssignment}
                onDeleteAssignment={onDeleteAssignment}
                onPublishAssignment={onPublishAssignment}
                onCopyAssignment={onCopyAssignment}
                onViewDetails={onViewDetails}
                selectedIds={selectedIds}
                selectionActive={selectionActive}
                onToggleSelect={onToggleSelect}
              />
            ) : (
              dayAssignments.map((assignment) => (
                <AssignmentCard
                  key={assignment.id}
                  assignment={assignment}
                  cars={cars}
                  assignments={allAssignments}
                  canEdit={canEdit}
                  onEdit={() => onEditAssignment(assignment)}
                  onDelete={() => onDeleteAssignment(assignment.id)}
                  onPublish={onPublishAssignment ? () => onPublishAssignment(assignment.id) : undefined}
                  onCopy={onCopyAssignment ? () => onCopyAssignment(assignment) : undefined}
                  onViewDetails={onViewDetails ? () => onViewDetails(assignment) : undefined}
                  operationState={operationStates[assignment.id]}
                  selected={selectedIds?.has(assignment.id) ?? false}
                  selectionActive={selectionActive}
                  onToggleSelect={onToggleSelect}
                />
              ))
            )
          ) : onCreateAssignment && onCopyDayFromYesterday ? (
            <EmptyDayCTA
              dateKey={dateKey}
              yesterdayCount={yesterdayCount}
              canEdit={canEdit}
              onCreateAssignment={onCreateAssignment}
              onCopyFromYesterday={onCopyDayFromYesterday}
            />
          ) : (
            <div className="col-span-full py-6 px-4 rounded-lg text-center text-sm text-muted-foreground bg-muted/50 border border-dashed border-border">
              <CalendarX2 className="h-6 w-6 text-muted-foreground/50 mx-auto mb-1" />
              <p>{t("planner.nothingPlannedToday")}</p>
            </div>

          )}
        </div>
      )}
      </div>}
    </div>
  );
};

interface VirtualizedAssignmentCardsProps {
  assignments: Assignment[];
  allAssignments: Assignment[];
  cars: Car[];
  canEdit: boolean;
  operationStates: Record<string, 'publishing' | 'deleting' | 'updating' | null>;
  onEditAssignment: (assignment: Assignment) => void;
  onDeleteAssignment: (assignmentId: string) => void;
  onPublishAssignment?: (assignmentId: string) => void;
  onCopyAssignment?: (assignment: Assignment) => void;
  onViewDetails?: (assignment: Assignment) => void;
  selectedIds?: Set<string>;
  selectionActive?: boolean;
  onToggleSelect?: (id: string, ev: React.MouseEvent | React.KeyboardEvent) => void;
}

const VirtualizedAssignmentCards: React.FC<VirtualizedAssignmentCardsProps> = ({
  assignments,
  allAssignments,
  cars,
  canEdit,
  operationStates,
  onEditAssignment,
  onDeleteAssignment,
  onPublishAssignment,
  onCopyAssignment,
  onViewDetails,
  selectedIds,
  selectionActive = false,
  onToggleSelect,
}) => {
  const parentRef = useRef<HTMLDivElement | null>(null);

  const virtualizer = useWindowVirtualizer({
    count: assignments.length,
    estimateSize: () => 88,
    overscan: 3,
    scrollMargin: parentRef.current?.offsetTop ?? 0,
    getItemKey: (index) => assignments[index].id,
  });

  const virtualItems = virtualizer.getVirtualItems();
  const totalSize = virtualizer.getTotalSize();
  const scrollMargin = virtualizer.options.scrollMargin;

  return (
    <div ref={parentRef} style={{ position: 'relative', height: totalSize, width: '100%' }}>
      {virtualItems.map((vRow) => {
        const assignment = assignments[vRow.index];
        return (
          <div
            key={vRow.key as string}
            data-index={vRow.index}
            ref={virtualizer.measureElement}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              transform: `translateY(${vRow.start - scrollMargin}px)`,
              paddingBottom: 12,
            }}
          >
            <AssignmentCard
              assignment={assignment}
              cars={cars}
              assignments={allAssignments}
              canEdit={canEdit}
              onEdit={() => onEditAssignment(assignment)}
              onDelete={() => onDeleteAssignment(assignment.id)}
              onPublish={onPublishAssignment ? () => onPublishAssignment(assignment.id) : undefined}
              onCopy={onCopyAssignment ? () => onCopyAssignment(assignment) : undefined}
              onViewDetails={onViewDetails ? () => onViewDetails(assignment) : undefined}
              operationState={operationStates[assignment.id]}
              selected={selectedIds?.has(assignment.id) ?? false}
              selectionActive={selectionActive}
              onToggleSelect={onToggleSelect}
            />
          </div>
        );
      })}
    </div>
  );
};

export default React.memo(DaySection);
