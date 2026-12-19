import { describe, expect, it } from 'vitest';
import { leaveSummary } from './leaveSummary';

const d = (s: string) => new Date(`${s}T12:00:00`);

describe('leaveSummary', () => {
  it('tæller hverdage og nævner kalenderdage, når en weekend er med', () => {
    expect(leaveSummary(d('2026-12-21'), d('2026-12-25'), 'full_day', '', '')).toBe('5 hverdage');
    expect(leaveSummary(d('2026-12-21'), d('2026-12-27'), 'full_day', '', '')).toBe('5 hverdage (7 dage)');
    expect(leaveSummary(d('2026-12-21'), undefined, 'full_day', '', '')).toBe('1 hverdag');
  });
  it('viser timer ved delvis fri og intet ved ugyldige tider', () => {
    expect(leaveSummary(d('2026-12-21'), d('2026-12-21'), 'partial_day', '12:00', '15:30')).toBe('1 dag · 3 t 30 min');
    expect(leaveSummary(d('2026-12-21'), d('2026-12-22'), 'partial_day', '08:00', '10:00')).toBe('2 dage · 2 t pr. dag');
    expect(leaveSummary(d('2026-12-21'), d('2026-12-21'), 'partial_day', '15:00', '12:00')).toBeNull();
  });
  it('er tom uden startdato og kan engelsk', () => {
    expect(leaveSummary(undefined, undefined, 'full_day', '', '')).toBeNull();
    expect(leaveSummary(d('2026-12-26'), d('2026-12-27'), 'full_day', '', '', false)).toBe('0 weekdays (2 days)');
  });
});
