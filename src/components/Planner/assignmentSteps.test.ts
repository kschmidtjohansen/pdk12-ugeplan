import { describe, expect, it } from 'vitest';
import { firstStepWithErrors, stepErrors } from './assignmentSteps';

const ok = { title: 'Fugtmåling', location: 'Vestergade 12, 6000 Kolding', dates: ['2026-12-21'], fromTime: '08:00', toTime: '11:00' };

describe('stepErrors', () => {
  it('kræver titel og adresse i trin 1', () => {
    expect(stepErrors(1, { ...ok, title: ' ', location: '' })).toEqual(['planner.validation.titleRequired', 'planner.validation.locationRequired']);
    expect(stepErrors(1, ok)).toEqual([]);
  });
  it('kræver dato og tider i rigtig rækkefølge i trin 2', () => {
    expect(stepErrors(2, { ...ok, dates: [], date: '' })).toEqual(['planner.validation.dateRequired']);
    expect(stepErrors(2, { ...ok, fromTime: '12:00', toTime: '09:00' })).toEqual(['planner.validation.timeOrderRequired']);
    expect(stepErrors(2, { ...ok, dates: undefined, date: '2026-12-21' })).toEqual([]);
  });
  it('har ingen krav i trin 3 og 4', () => {
    expect(stepErrors(3, {})).toEqual([]);
    expect(stepErrors(4, {})).toEqual([]);
  });
});

describe('firstStepWithErrors', () => {
  it('finder det første trin, der mangler noget', () => {
    expect(firstStepWithErrors(ok)).toBeNull();
    expect(firstStepWithErrors({ ...ok, toTime: '' })).toBe(2);
    expect(firstStepWithErrors({ ...ok, title: '' , toTime: '' })).toBe(1);
  });
});
