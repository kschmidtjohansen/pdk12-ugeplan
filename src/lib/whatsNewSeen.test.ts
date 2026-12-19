import { afterEach, describe, expect, it } from 'vitest';
import { isNewSince, markSeen, readSeen } from './whatsNewSeen';

afterEach(() => localStorage.clear());

describe('whatsNewSeen', () => {
  it('markerer kun nyheder efter sidste besøg', () => {
    expect(isNewSince('2026-12-19', '2026-12-10')).toBe(true);
    expect(isNewSince('2026-12-10', '2026-12-10')).toBe(false);
  });
  it('markerer intet ved første besøg', () => {
    expect(isNewSince('2026-12-19', null)).toBe(false);
  });
  it('husker den nyeste dato', () => {
    markSeen('2026-12-19');
    expect(readSeen()).toBe('2026-12-19');
    markSeen(undefined);
    expect(readSeen()).toBe('2026-12-19');
  });
});
