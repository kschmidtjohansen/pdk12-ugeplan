import { describe, expect, it } from 'vitest';
import { PULL_THRESHOLD, pullResistance } from './PullToRefresh';

describe('pullResistance', () => {
  it('er 0 uden træk og vokser, men aftagende', () => {
    expect(pullResistance(-20)).toBe(0);
    expect(pullResistance(0)).toBe(0);
    const a = pullResistance(50), b = pullResistance(100), c = pullResistance(150);
    expect(b - a).toBeGreaterThan(c - b);
  });
  it('kan nå grænsen for at opdatere med et almindeligt træk og stopper ved 120 px', () => {
    expect(pullResistance(220)).toBeGreaterThanOrEqual(PULL_THRESHOLD);
    expect(pullResistance(2000)).toBeLessThanOrEqual(120);
  });
});
