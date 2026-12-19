import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { NumberTicker } from './number-ticker';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('NumberTicker', () => {
  it('viser startværdien med det samme', () => {
    render(<NumberTicker value={7} data-testid="t" />);
    expect(screen.getByTestId('t').textContent).toBe('7');
  });
  it('ender altid på den rigtige værdi, også når animationen ikke får lov at køre (skjult fane)', () => {
    vi.useFakeTimers();
    vi.stubGlobal('requestAnimationFrame', () => 1);   // frames never arrive, as in a background tab
    vi.stubGlobal('cancelAnimationFrame', () => {});
    const { rerender } = render(<NumberTicker value={0} data-testid="t" />);
    rerender(<NumberTicker value={4} data-testid="t" />);
    act(() => { vi.advanceTimersByTime(1000); });
    expect(screen.getByTestId('t').textContent).toBe('4');
  });
});

describe('NumberTicker med optælling', () => {
  it('tæller op fra 0 første gang og ender på værdien', () => {
    vi.useFakeTimers();
    let frameCb: FrameRequestCallback | null = null;
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { frameCb = cb; return 1; });
    vi.stubGlobal('cancelAnimationFrame', () => {});
    render(<NumberTicker value={8} countUpOnMount data-testid="t" />);
    expect(screen.getByTestId('t').textContent).toBe('0');
    act(() => { frameCb?.(performance.now() + 300); });
    const mid = Number(screen.getByTestId('t').textContent);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(8);
    act(() => { vi.advanceTimersByTime(1000); });
    expect(screen.getByTestId('t').textContent).toBe('8');
  });
  it('viser værdien med det samme ved "Reducer bevægelse"', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} }));
    render(<NumberTicker value={5} countUpOnMount data-testid="t" />);
    expect(screen.getByTestId('t').textContent).toBe('5');
  });
});
