/**
 * Hvornår en medarbejders adgang til den valgte afdeling slutter.
 * null = fast adgang; 'yyyy-MM-dd' = kun via medarbejderlån til og med den dag.
 */
export interface DepartmentAccessRow {
  user_id: string;
  loan_id?: string | null;
  loan_until?: string | null;
}

export function accessUntilByUser(rows: DepartmentAccessRow[]): Map<string, string | null> {
  const out = new Map<string, string | null>();
  for (const r of rows) {
    const until = r.loan_id && r.loan_until ? r.loan_until : null;
    if (!out.has(r.user_id)) { out.set(r.user_id, until); continue; }
    const prev = out.get(r.user_id);
    // Fast adgang (null) vinder; ellers den seneste slutdato.
    if (prev === null || until === null) out.set(r.user_id, null);
    else if (until > prev) out.set(r.user_id, until);
  }
  return out;
}
