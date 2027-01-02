import React, { useMemo } from 'react';
import { format } from 'date-fns';
import { CopyCheck } from 'lucide-react';
import RelatedAssignmentList from '@/components/Assignment/RelatedAssignmentList';
import { useDebounced, useSameAddressAssignments, useSimilarAssignments } from '@/hooks/assignment/useRelatedAssignments';
import { byCloseness, likelyDuplicates, similarText } from '@/lib/relatedAssignments';

/**
 * Ved ny opgave: "Findes opgaven allerede?" Viser nylige og kommende opgaver på samme adresse
 * og, når søgning på betydning er slået til, opgaver der minder om. Blokerer intet.
 */
const DuplicateHint: React.FC<{ title: string; location: string; dates: string[]; departmentId: string | null | undefined }> = ({ title, location, dates, departmentId }) => {
  const loc = useDebounced(location.trim(), 600);
  const text = useDebounced(similarText(title, location), 800);
  const today = format(new Date(), 'yyyy-MM-dd');

  const { rows: here } = useSameAddressAssignments(loc, departmentId);
  const dateKey = dates.join(',');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const recent = useMemo(() => byCloseness(likelyDuplicates(here, today), today, dates).slice(0, 4), [here, today, dateKey]);
  const { rows: alike } = useSimilarAssignments(text, departmentId, here.map(r => r.id));
  const similar = useMemo(() => likelyDuplicates(alike, today).slice(0, 3), [alike, today]);

  if (!recent.length && !similar.length) return null;
  const sameDay = recent.some(r => dates.includes(r.assignment_date.slice(0, 10)));

  return (
    <section aria-live="polite" aria-label="Mulige dubletter" className="facet-rise space-y-2 rounded-card bg-warning-soft p-3 text-warning-soft-foreground">
      <p className="flex items-start gap-2 text-sm font-medium">
        <CopyCheck aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
        {recent.length
          ? sameDay
            ? 'Der er allerede en opgave på denne adresse samme dag. Tjek, at det ikke er den samme.'
            : `Der ${recent.length === 1 ? 'er en nylig eller kommende opgave' : `er ${recent.length} nylige eller kommende opgaver`} på denne adresse.`
          : 'Der er opgaver, der minder om denne.'}
      </p>
      {recent.length > 0 && <RelatedAssignmentList rows={recent} today={today} markDates={dates} className="rounded-md bg-card text-foreground" />}
      {similar.length > 0 && (
        <>
          {recent.length > 0 && <p className="text-xs font-medium">Minder også om</p>}
          <RelatedAssignmentList rows={similar} today={today} showLocation className="rounded-md bg-card text-foreground" />
        </>
      )}
    </section>
  );
};

export default DuplicateHint;
