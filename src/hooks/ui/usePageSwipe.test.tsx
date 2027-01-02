import React, { useRef, useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { isSwipeBlocked, usePageSwipe, useSlideOnChange } from './usePageSwipe';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const Page: React.FC<{ onLeft: () => void; onRight: () => void }> = ({ onLeft, onRight }) => {
  const h = usePageSwipe({ enabled: true, onLeft, onRight });
  return (
    <div data-testid="page" {...h}>
      <div data-swipe-action data-testid="card">kort</div>
      <input data-testid="field" />
      <p data-testid="text">tekst</p>
    </div>
  );
};
const swipe = (el: Element, dx: number, dy = 0) => {
  fireEvent.touchStart(el, { touches: [{ clientX: 200, clientY: 300 }] });
  fireEvent.touchEnd(el, { changedTouches: [{ clientX: 200 + dx, clientY: 300 + dy }] });
};

describe('usePageSwipe', () => {
  it('skifter uge ved et tydeligt sidelæns swipe', () => {
    const onLeft = vi.fn(), onRight = vi.fn();
    render(<Page onLeft={onLeft} onRight={onRight} />);
    swipe(screen.getByTestId('text'), -120, 10);
    expect(onLeft).toHaveBeenCalledTimes(1);
    swipe(screen.getByTestId('text'), 120, -20);
    expect(onRight).toHaveBeenCalledTimes(1);
  });
  it('reagerer ikke på scroll, korte træk, kort med eget swipe eller felter', () => {
    const onLeft = vi.fn(), onRight = vi.fn();
    render(<Page onLeft={onLeft} onRight={onRight} />);
    swipe(screen.getByTestId('text'), -120, 80);
    swipe(screen.getByTestId('text'), -50, 0);
    swipe(screen.getByTestId('card'), -150, 0);
    swipe(screen.getByTestId('field'), 150, 0);
    expect(onLeft).not.toHaveBeenCalled();
    expect(onRight).not.toHaveBeenCalled();
  });
  it('isSwipeBlocked kender dialoger', () => {
    const d = document.createElement('div');
    d.setAttribute('role', 'dialog');
    const inner = document.createElement('span');
    d.appendChild(inner);
    document.body.appendChild(d);
    expect(isSwipeBlocked(inner)).toBe(true);
    d.remove();
  });
});

describe('useSlideOnChange', () => {
  it('glider ind fra højre ved en senere uge og fra venstre ved en tidligere', () => {
    const animate = vi.fn();
    HTMLElement.prototype.animate = animate as unknown as HTMLElement['animate'];
    const Box = () => {
      const ref = useRef<HTMLDivElement>(null);
      const [w, setW] = useState(202652);
      useSlideOnChange(ref, w);
      return <div ref={ref}><button onClick={() => setW(202701)}>næste</button><button onClick={() => setW(202651)}>forrige</button></div>;
    };
    render(<Box />);
    expect(animate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('næste'));
    expect(animate.mock.calls[0][0][0].transform).toBe('translateX(24px)');
    fireEvent.click(screen.getByText('forrige'));
    expect(animate.mock.calls[1][0][0].transform).toBe('translateX(-24px)');
  });
});

describe('usePageSwipe ved skærmkanten', () => {
  it('skifter ikke uge, når swipet starter helt ude ved kanten (telefonens tilbage-bevægelse)', () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    const onLeft = vi.fn(), onRight = vi.fn();
    render(<Page onLeft={onLeft} onRight={onRight} />);
    const el = screen.getByTestId('text');
    fireEvent.touchStart(el, { touches: [{ clientX: 6, clientY: 300 }] });
    fireEvent.touchEnd(el, { changedTouches: [{ clientX: 160, clientY: 305 }] });
    expect(onRight).not.toHaveBeenCalled();
  });
});
