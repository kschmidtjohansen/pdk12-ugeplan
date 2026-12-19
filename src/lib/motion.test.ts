import { afterEach, describe, expect, it, vi } from 'vitest';
import { haptic, readCalmMotion, reducedMotion, setCalmMotion } from './motion';

afterEach(() => { localStorage.clear(); document.documentElement.className = ''; vi.unstubAllGlobals(); });

describe('Færre animationer', () => {
  it('gemmes, sætter html-klassen og gør reducedMotion sand', () => {
    expect(reducedMotion()).toBe(false);
    setCalmMotion(true);
    expect(readCalmMotion()).toBe(true);
    expect(document.documentElement.classList.contains('facet-calm')).toBe(true);
    expect(reducedMotion()).toBe(true);
    setCalmMotion(false);
    expect(reducedMotion()).toBe(false);
  });
  it('følger også telefonens indstilling', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} }));
    expect(reducedMotion()).toBe(true);
  });
});

describe('haptic', () => {
  it('vibrerer kort, men ikke med "Færre animationer"', () => {
    const vibrate = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
    haptic('success');
    expect(vibrate).toHaveBeenCalledWith([10, 40, 16]);
    setCalmMotion(true);
    haptic('tap');
    expect(vibrate).toHaveBeenCalledTimes(1);
  });
});
