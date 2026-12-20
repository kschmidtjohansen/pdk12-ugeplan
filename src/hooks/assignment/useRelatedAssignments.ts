import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { semanticSearch, useAiStatus, wantsSemantic, type SemanticRow } from '@/lib/ai/aiClient';
import { atSameAddress, streetQuery, type RelatedRow } from '@/lib/relatedAssignments';

export function useDebounced<T>(value: T, ms = 500): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const h = setTimeout(() => setV(value), ms);
    return () => clearTimeout(h);
  }, [value, ms]);
  return v;
}

/** Other tasks at the same address in the department, through the existing search_assignments (RLS applies). */
export function useSameAddressAssignments(location: string, departmentId: string | null | undefined, exclude: string[] = [], enabled = true) {
  const street = streetQuery(location);
  const query = useQuery({
    queryKey: ['same-address', departmentId, street],
    enabled: enabled && !!street && !!departmentId,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('search_assignments' as never, { query: street, dept_id: departmentId } as never);
      if (error) throw error;
      return (data as unknown as RelatedRow[]) ?? [];
    },
  });
  return { rows: query.data ? atSameAddress(query.data, location, exclude) : [], loading: query.isFetching };
}

/** Similar tasks by meaning (GPU server). Empty until "Lignende opgaver" is switched on. */
export function useSimilarAssignments(text: string, departmentId: string | null | undefined, exclude: string[] = [], enabled = true) {
  const ai = useAiStatus();
  const query = useQuery({
    queryKey: ['similar-assignments', departmentId, text],
    enabled: enabled && ai.search && !!departmentId && wantsSemantic(text),
    staleTime: 5 * 60_000,
    retry: false,
    queryFn: () => semanticSearch(text, departmentId!),
  });
  const skip = new Set(exclude);
  return { rows: (query.data ?? []).filter((r: SemanticRow) => !skip.has(r.id)), enabled: ai.search };
}
