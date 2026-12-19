import { describe, expect, it } from 'vitest';
import { tiltAngles } from './spotlight';

describe('tiltAngles', () => {
  it('står lige i midten og vipper højst 4 grader i hjørnerne', () => {
    expect(tiltAngles(50, 50, 100, 100)).toEqual({ x: 0, y: 0 });
    expect(tiltAngles(100, 0, 100, 100)).toEqual({ x: 4, y: 4 });
    expect(tiltAngles(0, 100, 100, 100)).toEqual({ x: -4, y: -4 });
  });
  it('holder sig inden for grænsen uden for kortet og ved nul-størrelse', () => {
    expect(tiltAngles(500, -500, 100, 100)).toEqual({ x: 4, y: 4 });
    expect(tiltAngles(10, 10, 0, 0)).toEqual({ x: 0, y: 0 });
  });
});
