import { describe, it, expect } from 'vitest';
import { driveGapLabel } from './driveGap';

const est = { fromAssignmentId: 'a', distanceKm: 18, durationMin: 25 };

describe('driveGapLabel', () => {
  it('shows nothing for the first task', () => {
    expect(driveGapLabel(0, est, true, true)).toBeNull();
  });
  it('shows nothing before estimates load', () => {
    expect(driveGapLabel(1, undefined, false, true)).toBeNull();
  });
  it('shows time and distance from the previous task', () => {
    expect(driveGapLabel(1, est, true, true)).toBe('ca. 25 min i bil · 18 km fra forrige');
  });
  it('shows same place when 0 min', () => {
    expect(driveGapLabel(2, { ...est, durationMin: 0, distanceKm: 0.1 }, true, true)).toBe('Samme sted som forrige');
  });
  it('shows unknown when a later task has no estimate', () => {
    expect(driveGapLabel(1, undefined, true, true)).toBe('Køretid ukendt – mangler adresse');
  });
});
