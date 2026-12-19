/** "Ny opgave i trin" på telefonen: Hvad → Hvornår → Hvem og bil → Tjek. */
export const ASSIGNMENT_STEPS = [
  { key: 'what', da: 'Hvad', en: 'What' },
  { key: 'when', da: 'Hvornår', en: 'When' },
  { key: 'who', da: 'Hvem og bil', en: 'People and car' },
  { key: 'check', da: 'Tjek', en: 'Check' },
] as const;
export const LAST_STEP = ASSIGNMENT_STEPS.length;

export interface StepInput {
  title?: string | null;
  location?: string | null;
  date?: string | null;
  dates?: string[];
  fromTime?: string | null;
  toTime?: string | null;
}

/**
 * The translation keys of what is missing before you may leave `step` (same rules as on submit).
 * Step 3 (people and car) and 4 (check) have no required fields.
 */
export function stepErrors(step: number, d: StepInput): string[] {
  const errors: string[] = [];
  if (step === 1) {
    if (!d.title?.trim()) errors.push('planner.validation.titleRequired');
    if (!d.location?.trim()) errors.push('planner.validation.locationRequired');
  }
  if (step === 2) {
    if (!d.date && !(d.dates && d.dates.length > 0)) errors.push('planner.validation.dateRequired');
    if (!d.fromTime) errors.push('planner.validation.fromTimeRequired');
    if (!d.toTime) errors.push('planner.validation.toTimeRequired');
    if (d.fromTime && d.toTime && d.fromTime >= d.toTime) errors.push('planner.validation.timeOrderRequired');
  }
  return errors;
}

/** The first step (1–3) that still has errors, or null when everything required is filled in. */
export function firstStepWithErrors(d: StepInput): number | null {
  for (let s = 1; s < LAST_STEP; s++) if (stepErrors(s, d).length) return s;
  return null;
}
