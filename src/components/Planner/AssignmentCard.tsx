
import React from 'react';
import { AvatarStack } from '@/components/ui/avatar-stack';
import { Checkbox } from '@/components/ui/checkbox';
import { Card } from '@/components/ui/card';
import { Assignment } from '../../types/assignment';
import { Car } from '../../types/car';
import AssignmentStatusBadge from './AssignmentStatusBadge';
import AssignmentActionButtons from './AssignmentActionButtons';
import AssignmentDetails from './AssignmentDetails';
import { useTranslation } from '@/context/TranslationContext';
import { Package, Pencil, Copy, Trash2, Send, CalendarArrowDown, CalendarArrowUp, Layers } from 'lucide-react';
import { useEmployees } from '@/hooks/useEmployees';
import { useWarehouseIndicators } from '@/hooks/warehouse/useWarehouseIndicators';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from '@/components/ui/context-menu';
import { useAssignmentConflicts } from '@/hooks/useAssignmentConflicts';
import ConflictBadge from './ConflictBadge';
import CaseNumber from '@/components/shared/CaseNumber';
import { getSeriesPosition } from '@/utils/assignmentSeries';
import { usePlannerActions } from '@/context/PlannerActionsContext';
import { usePlannerWeekData } from '@/context/PlannerWeekDataContext';
import type { Employee } from '@/types/employee';
import type { AssignmentConflict } from '@/utils/assignmentConflicts';
import { cn } from '@/lib/utils';
import { useSwipeAction, SWIPE_THRESHOLD } from '@/hooks/ui/useSwipeAction';
import { useIsMobile } from '@/hooks/use-mobile';

interface AssignmentCardProps {
  assignment: Assignment;
  cars: Car[];
  assignments?: Assignment[];
  canEdit: boolean;
  onEdit: (assignment: Assignment) => void;
  onDelete: () => void;
  onPublish?: () => void;
  onCopy?: () => void;
  onViewDetails?: () => void;
  operationState?: 'publishing' | 'deleting' | 'updating' | null;
  selected?: boolean;
  selectionActive?: boolean;
  onToggleSelect?: (id: string, ev: React.MouseEvent | React.KeyboardEvent) => void;
}

const AssignmentCardBody: React.FC<AssignmentCardProps & { employees: Employee[]; conflicts: AssignmentConflict[] }> = ({
  assignment,
  cars,
  assignments = [],
  canEdit,
  onEdit,
  onDelete,
  onPublish,
  onCopy,
  onViewDetails,
  operationState = null,
  selected = false,
  selectionActive = false,
  onToggleSelect,
  employees, conflicts,
}) => {
  const { t } = useTranslation();
  const { data: warehouseIndicators } = useWarehouseIndicators();
  const hasConflict = conflicts.length > 0;

  const plannerActions = usePlannerActions();
  const seriesPosition = React.useMemo(
    () => getSeriesPosition(assignment, assignments),
    [assignment, assignments]
  );


  const warehouseData = warehouseIndicators 
    ? (assignment.case_number && warehouseIndicators.get(assignment.case_number)) || 
      warehouseIndicators.get(assignment.title) || { count: 0, totalQuantity: 0 }
    : { count: 0, totalQuantity: 0 };
  const warehouseItemCount = warehouseData.totalQuantity;

  
  const getResponsibleUserInfo = () => {
    const responsibleId = assignment.responsibleUserId || assignment.responsibleUser?.id;
    
    if (!responsibleId) return null;

    if (assignment.responsibleUser?.name) {
      return {
        id: assignment.responsibleUser.id,
        name: assignment.responsibleUser.name,
        role: assignment.responsibleUser.role || 'unknown'
      };
    }

    const responsibleEmployee = employees.find(emp => emp.id === responsibleId);
    if (responsibleEmployee) {
      return {
        id: responsibleEmployee.id,
        name: responsibleEmployee.name,
        role: responsibleEmployee.role
      };
    }

    if (import.meta.env.DEV) {
      console.warn('[AssignmentCard] Responsible user not found:', responsibleId);
    }
    return null;
  };

  const responsibleUserInfo = getResponsibleUserInfo();

  const handleEditClick = (assignment: Assignment) => {
    onEdit(assignment);
  };

  const handleCopyClick = () => {
    if (onCopy) onCopy();
  };

  const handlePublishClick = async (assignmentId: string) => {
    if (onPublish) {
      try {
        await onPublish();
      } catch (error) {
        if (import.meta.env.DEV) console.error('[AssignmentCard] Error in onPublish:', error);
      }
    }
  };

  const isPublished = assignment.published === true;
  const isLoading = operationState !== null;

  const getOperationText = (state: 'publishing' | 'deleting' | 'updating') => {
    switch (state) {
      case 'publishing':
        return t('planner.operations.publishing') + '...';
      case 'deleting':
        return t('planner.operations.deleting') + '...';
      case 'updating':
        return t('planner.operations.updating') + '...';
      default:
        return t('planner.operations.processing') + '...';
    }
  };

  const isMobile = useIsMobile();
  const swipeEnabled = isMobile && canEdit && !selectionActive && !operationState;
  const swipe = useSwipeAction({
    enabled: swipeEnabled,
    onRight: !isPublished && onPublish ? () => { void handlePublishClick(assignment.id); } : undefined,
    onLeft: onDelete,
  });

  const handleCardClick = (e: React.MouseEvent) => {
    if (swipe.consumeSwipe()) return;
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('a') || target.closest('[role="button"]') || target.closest('[data-select-checkbox]')) {
      return;
    }
    if (selectionActive && onToggleSelect && canEdit) {
      onToggleSelect(assignment.id, e);
      return;
    }
    if (onViewDetails) {
      onViewDetails();
    }
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div className={cn('relative h-full w-full', swipe.dx !== 0 && 'overflow-hidden rounded-card')} data-swipe-action={swipeEnabled ? '' : undefined}>
        {swipe.dx !== 0 && (() => {
          // The action grows while you pull and pops when letting go will do it.
          const ready = Math.abs(swipe.dx) >= SWIPE_THRESHOLD;
          const scale = 0.7 + 0.3 * Math.min(1, Math.abs(swipe.dx) / SWIPE_THRESHOLD);
          const Icon = swipe.dx > 0 ? Send : Trash2;
          const label = swipe.dx > 0 ? t('planner.contextMenu.publish') : t('planner.contextMenu.delete');
          return (
            <div aria-hidden className={cn('absolute inset-0 flex items-center gap-2 rounded-card px-5 text-sm font-semibold',
              swipe.dx > 0 ? 'justify-start bg-success-soft text-success-soft-foreground' : 'flex-row-reverse justify-start bg-destructive-soft text-destructive-soft-foreground')}>
              <span key={ready ? 'ready' : 'pull'} className={cn('flex h-9 w-9 items-center justify-center rounded-full bg-card/70', ready && 'facet-pop bg-card')} style={{ transform: ready ? undefined : `scale(${scale})` }}>
                <Icon className="h-4 w-4" />
              </span>
              <span className={cn('motion-safe:transition-opacity motion-safe:duration-140', ready ? 'opacity-100' : 'opacity-60')}>{label}</span>
            </div>
          );
        })()}
        <Card
          className={cn(
            'group spotlight relative flex h-full w-full flex-col p-3 rounded-card bg-card border-border/60 shadow-flade overflow-hidden facet-lift',
            hasConflict && 'border-destructive/40',

            isLoading && 'opacity-75',
            swipe.dx === 0 && 'transition-transform duration-320 ease-facet',
            (onViewDetails || selectionActive) && 'cursor-pointer',
            selected && 'ring-2 ring-primary'
          )}
          onClick={handleCardClick}
          {...swipe.handlers}
          style={swipe.dx ? { ...swipe.style, transform: `translateX(${swipe.dx}px)` } : swipe.style}
          tabIndex={onViewDetails ? 0 : undefined}
          onKeyDown={e => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onViewDetails?.(); } }}
          aria-busy={isLoading}
        >
          {canEdit && onToggleSelect && (
            <div
              data-select-checkbox
              className={cn(
                'absolute top-2 left-2 z-30 transition-opacity',
                // Only mice show it on hover: on a phone a tap leaves :hover stuck, and the box covered the case number.
                selected || selectionActive ? 'opacity-100' : 'opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-within:opacity-100 [@media(hover:none)]:pointer-events-none'
              )}
              onClick={(e) => { e.stopPropagation(); onToggleSelect(assignment.id, e); }}
            >
              <Checkbox
                checked={selected}
                aria-label={t('ui.selectAssignment')}
                className="bg-background border-border shadow-sm"
              />
            </div>
          )}
      <div className="flex justify-between items-start gap-2">
        <div className="flex flex-col flex-1 min-w-0">
          <CaseNumber value={assignment.case_number} className="mb-0.5" />
          <div className="flex items-center gap-1.5 flex-wrap">
            <h3 className="font-semibold text-sm text-foreground tracking-tight truncate">
              {assignment.title || t('planner.titleLabel')}
            </h3>
            {hasConflict && (
              <ConflictBadge
                conflicts={conflicts}
                size="sm"
                assignment={assignment}
                allAssignments={assignments}
                employees={employees}
                cars={cars}
              />
            )}
            {seriesPosition && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary shrink-0">
                <Layers className="h-3 w-3" />
                Dag {seriesPosition.index} af {seriesPosition.total}
              </span>
            )}
            {operationState && (
              <span className="text-xs text-foreground font-medium">
                {getOperationText(operationState)}
              </span>
            )}
          </div>
          {assignment.location && (
            <p className="text-xs text-muted-foreground mt-0.5 truncate">{assignment.location}</p>
          )}
          {responsibleUserInfo?.name && (
            <p className="text-xs text-muted-foreground mt-0.5 truncate">
              {t('planner.responsibleUser')}: <span className="font-medium text-foreground">{responsibleUserInfo.name}</span>
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <AssignmentStatusBadge isPublished={isPublished} />
          <div className="flex flex-wrap">
            <AssignmentActionButtons
              assignment={assignment}
              onEdit={handleEditClick}
              onDelete={onDelete}
              onPublish={async (assignmentId: string) => {
                await handlePublishClick(assignmentId);
              }}
              onCopy={handleCopyClick}
              operationState={operationState}
            />
          </div>
        </div>
      </div>

      {assignment.description && (
        <p className="text-muted-foreground mt-2 text-xs line-clamp-2">{assignment.description}</p>
      )}


      <div className="mt-auto pt-2 flex items-end justify-between gap-2">
        <div className="min-w-0 flex-1">
          <AssignmentDetails assignment={assignment} cars={cars} assignments={assignments} showFullTeamDetails={true} />
        </div>
        {(assignment.assignedEmployees?.length ?? 0) >= 2 && (
          <AvatarStack people={assignment.assignedEmployees!} className="shrink-0" />
        )}
        {warehouseItemCount > 0 && (
          <TooltipProvider delayDuration={100}>
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-warning-soft text-warning-soft-foreground text-xs font-semibold shrink-0 cursor-help">
                  <Package className="h-3.5 w-3.5" />
                  <span className="tabular-nums">{warehouseItemCount}</span>
                </span>
              </TooltipTrigger>
              <TooltipContent side="left" align="end" sideOffset={8} className="max-w-xs z-[100]">
                <p className="font-medium whitespace-normal">Der er {warehouseData.totalQuantity} møbelkasser/paller på lager</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </div>

        </Card>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent>
        {canEdit && (
          <ContextMenuItem onClick={() => onEdit(assignment)} className="gap-2">
            <Pencil className="h-4 w-4" />
            {t('planner.contextMenu.edit')}
          </ContextMenuItem>
        )}
        {onCopy && (
          <ContextMenuItem onClick={handleCopyClick} className="gap-2">
            <Copy className="h-4 w-4" />
            {t('planner.contextMenu.duplicate')}
          </ContextMenuItem>
        )}
        {canEdit && plannerActions && (
          <>
            <ContextMenuSeparator />
            <ContextMenuItem onClick={() => plannerActions.quickMove(assignment, 1)} className="gap-2">
              <CalendarArrowDown className="h-4 w-4" />
              Skub 1 dag frem
            </ContextMenuItem>
            <ContextMenuItem onClick={() => plannerActions.quickMove(assignment, -1)} className="gap-2">
              <CalendarArrowUp className="h-4 w-4" />
              Træk 1 dag tilbage
            </ContextMenuItem>
          </>
        )}
        {!assignment.published && onPublish && canEdit && (
          <ContextMenuItem onClick={() => handlePublishClick(assignment.id)} className="gap-2">
            <Send className="h-4 w-4" />
            {t('planner.contextMenu.publish')}
          </ContextMenuItem>
        )}
        {(canEdit) && <ContextMenuSeparator />}
        {canEdit && (
          <ContextMenuItem onClick={onDelete} className="gap-2 text-destructive focus:text-destructive">
            <Trash2 className="h-4 w-4" />
            {t('planner.contextMenu.delete')}
          </ContextMenuItem>
        )}
      </ContextMenuContent>
    </ContextMenu>
  );
};

function StandaloneAssignmentCard(props: AssignmentCardProps) {
  const { employees } = useEmployees();
  const { getConflicts } = useAssignmentConflicts(props.assignments);
  return <AssignmentCardBody {...props} employees={employees} conflicts={getConflicts(props.assignment.id)} />;
}
function AssignmentCard(props: AssignmentCardProps) {
  const shared = usePlannerWeekData();
  return shared ? <AssignmentCardBody {...props} employees={shared.employees} conflicts={shared.summary.conflictMap.get(props.assignment.id) || []} /> : <StandaloneAssignmentCard {...props} />;
}
export default React.memo(AssignmentCard);
