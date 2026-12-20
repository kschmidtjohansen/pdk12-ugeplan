import React from 'react';
import { ChevronRight } from 'lucide-react';
import { openAssignmentDetails } from '@/stores/assignmentDetailsStore';
import { relativeDay, type RelatedRow } from '@/lib/relatedAssignments';
import { cn } from '@/lib/utils';

/** Compact list of other tasks; a click opens the task's details on top. */
const RelatedAssignmentList: React.FC<{
  rows: RelatedRow[];
  today: string;
  /** Dates (yyyy-MM-dd) that should be marked "samme dag". */
  markDates?: string[];
  showLocation?: boolean;
  className?: string;
}> = ({ rows, today, markDates = [], showLocation = false, className }) => (
  <ul className={cn('space-y-1', className)}>
    {rows.map(r => {
      const same = markDates.includes(r.assignment_date.slice(0, 10));
      return (
        <li key={r.id}>
          <button type="button" onClick={() => openAssignmentDetails(r.id)}
            className="flex min-h-11 w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors duration-140 ease-facet hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <span className="w-20 shrink-0 font-mono text-xs tabular-nums text-muted-foreground">{relativeDay(r.assignment_date, today)}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate">{r.title || r.location}</span>
              {(same || r.case_number || (showLocation && r.location)) && (
                <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                  {same && <span className="shrink-0 rounded-full bg-warning-soft px-1.5 py-px text-[11px] font-medium text-warning-soft-foreground">Samme dag</span>}
                  <span className="truncate">{[r.case_number, showLocation ? r.location : null].filter(Boolean).join(' · ')}</span>
                </span>
              )}
            </span>
            <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground" />
          </button>
        </li>
      );
    })}
  </ul>
);

export default RelatedAssignmentList;
