import React, { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { History, Sparkles } from 'lucide-react';
import RelatedAssignmentList from './RelatedAssignmentList';
import { useSameAddressAssignments, useSimilarAssignments } from '@/hooks/assignment/useRelatedAssignments';
import { similarText } from '@/lib/relatedAssignments';
import { cn } from '@/lib/utils';

const SHOW = 4;

/**
 * "Tidligere opgaver her" i opgavedetaljerne: andre opgaver på samme adresse (fx tidligere skader eller
 * opfølgning) og, når søgning på betydning er slået til, opgaver der minder om. Vises kun, når der er noget.
 */
const RelatedAssignmentsSection: React.FC<{
  id: string;
  date: string;
  title: string;
  location: string;
  description?: string | null;
  departmentId: string | null | undefined;
  /** The task's own series (multi-day bookings) is not "another task". */
  exclude?: string[];
  className?: string;
}> = ({ id, date, title, location, description, departmentId, exclude = [], className }) => {
  const [all, setAll] = useState(false);
  const today = format(new Date(), 'yyyy-MM-dd');
  const skip = useMemo(() => [id, ...exclude], [id, exclude]);
  const { rows: here } = useSameAddressAssignments(location, departmentId, skip);
  const { rows: alike } = useSimilarAssignments(similarText(title, location, description), departmentId, [...skip, ...here.map(r => r.id)]);

  const day = date.slice(0, 10);
  const earlier = here.filter(r => r.assignment_date.slice(0, 10) <= day);
  const later = here.filter(r => r.assignment_date.slice(0, 10) > day).reverse().slice(0, 3);
  const similar = alike.slice(0, 3);
  if (!earlier.length && !later.length && !similar.length) return null;

  const heading = 'text-xs font-semibold uppercase tracking-wider text-muted-foreground';
  return (
    <section aria-label="Tidligere opgaver her" className={cn('facet-rise space-y-4', className)}>
      {(earlier.length > 0 || later.length > 0) && (
        <div className="space-y-2">
          <h4 className={`${heading} flex items-center gap-1.5`}><History aria-hidden className="h-3.5 w-3.5" />Tidligere opgaver her</h4>
          {earlier.length > 0
            ? <RelatedAssignmentList rows={all ? earlier : earlier.slice(0, SHOW)} today={today} />
            : <p className="px-2 text-sm text-muted-foreground">Ingen tidligere opgaver på adressen.</p>}
          {earlier.length > SHOW && (
            <button type="button" onClick={() => setAll(a => !a)} className="min-h-9 px-2 text-sm font-medium text-primary hover:underline">
              {all ? 'Vis færre' : `Vis alle ${earlier.length}`}
            </button>
          )}
          {later.length > 0 && (
            <>
              <p className="px-2 pt-1 text-xs font-medium text-muted-foreground">Kommende på adressen</p>
              <RelatedAssignmentList rows={later} today={today} />
            </>
          )}
        </div>
      )}
      {similar.length > 0 && (
        <div className="space-y-2">
          <h4 className={`${heading} flex items-center gap-1.5`}><Sparkles aria-hidden className="h-3.5 w-3.5" />Lignende opgaver</h4>
          <RelatedAssignmentList rows={similar} today={today} showLocation />
        </div>
      )}
    </section>
  );
};

export default RelatedAssignmentsSection;
