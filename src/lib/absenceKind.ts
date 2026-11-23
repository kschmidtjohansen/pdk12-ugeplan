/** Display classification only: legacy free-text reasons do not change request/booking rules. */
export type AbsenceKind = 'Ferie' | 'Feriefridag' | 'Afspadsering' | 'Kursus' | 'Sygdom' | 'Barn syg' | 'Omsorgsdag' | 'other';
export const absenceKind = (reason = ''): AbsenceKind => {
  const value = reason.trim().toLocaleLowerCase('da');
  if (/^barn(s)? syg/.test(value)) return 'Barn syg';
  if (/^(syg|sygdom|sygemeld)/.test(value)) return 'Sygdom';
  if (/^(kursus|uddannelse)/.test(value)) return 'Kursus';
  if (/^omsorgsdag/.test(value)) return 'Omsorgsdag';
  if (/^feriefridag/.test(value)) return 'Feriefridag';
  if (/^ferie(?:$|\s)/.test(value)) return 'Ferie';
  if (/^afspadsering/.test(value)) return 'Afspadsering';
  return 'other';
};
export const ABSENCE_COLORS: Record<AbsenceKind, string> = {
  Ferie: 'bg-success', Feriefridag: 'bg-primary', Afspadsering: 'bg-absence-compensation',
  Kursus: 'bg-absence-training', Sygdom: 'bg-destructive', 'Barn syg': 'bg-absence-child',
  Omsorgsdag: 'bg-absence-care', other: 'bg-muted-foreground/60',
};