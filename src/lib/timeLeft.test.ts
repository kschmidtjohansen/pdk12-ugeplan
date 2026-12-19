import { describe, expect, it } from 'vitest';
import { shareLeft, timeLeft } from './timeLeft';

const now = new Date('2026-12-19T12:00:00Z');

describe('timeLeft', () => {
  it('skriver minutter, timer og dage', () => {
    expect(timeLeft('2026-12-19T12:45:30Z', now).text).toBe('om 45 min');
    expect(timeLeft('2026-12-19T14:14:00Z', now).text).toBe('om 2 t 14 min');
    expect(timeLeft('2026-12-19T15:00:00Z', now).text).toBe('om 3 t');
    expect(timeLeft('2026-12-22T13:00:00Z', now).text).toBe('om 3 dage');
    expect(timeLeft('2026-12-19T11:00:00Z', now)).toEqual({ text: 'udløbet', minutes: 0 });
    expect(timeLeft('2026-12-20T12:00:00Z', now, false).text).toBe('in 1 day');
  });
});

describe('shareLeft', () => {
  it('giver den del af tiden, der er tilbage', () => {
    expect(shareLeft('2026-12-19T10:00:00Z', '2026-12-19T14:00:00Z', now)).toBe(0.5);
    expect(shareLeft('2026-12-19T10:00:00Z', '2026-12-19T11:00:00Z', now)).toBe(0);
    expect(shareLeft('2026-12-19T14:00:00Z', '2026-12-19T10:00:00Z', now)).toBe(0);
  });
});
