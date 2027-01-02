import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { isEdgeStart, resolveSwipe, rubberBand, SWIPE_THRESHOLD, useSwipeAction } from './useSwipeAction';

describe('resolveSwipe', () => {
  it('swipe til højre over tærsklen = publicér-retning', () => expect(resolveSwipe(120, 10)).toBe('right'));
  it('swipe til venstre over tærsklen = slet-retning', () => expect(resolveSwipe(-120, 5)).toBe('left'));
  it('kort træk udløser intet', () => expect(resolveSwipe(60, 0)).toBeNull());
  it('lodret scroll udløser intet', () => expect(resolveSwipe(110, 150)).toBeNull());
});

describe('rubberBand', () => {
  it('følger fingeren op til tærsklen og bliver tungere bagefter', () => {
    expect(rubberBand(40)).toBe(40);
    expect(rubberBand(-SWIPE_THRESHOLD)).toBe(-SWIPE_THRESHOLD);
    const far = rubberBand(400);
    expect(far).toBeGreaterThan(SWIPE_THRESHOLD);
    expect(far).toBeLessThan(SWIPE_THRESHOLD + 60);
    expect(rubberBand(-400)).toBe(-far);
  });
});

describe('isEdgeStart', () => {
  it('lader telefonens egen tilbage-bevægelse fra kanten være', () => {
    expect(isEdgeStart(8, 390)).toBe(true);
    expect(isEdgeStart(385, 390)).toBe(true);
    expect(isEdgeStart(120, 390)).toBe(false);
  });
});

describe('useSwipeAction', () => {
  const Card = ({ onLeft }: { onLeft: () => void }) => {
    const s = useSwipeAction({ enabled: true, onLeft });
    return <div data-testid="c" {...s.handlers} style={{ transform: `translateX(${s.dx}px)`, ...s.style }} />;
  };
  const drag = (el: Element, x0: number, dx: number) => {
    fireEvent.touchStart(el, { touches: [{ clientX: x0, clientY: 300 }] });
    fireEvent.touchMove(el, { touches: [{ clientX: x0 + dx, clientY: 302 }] });
    fireEvent.touchEnd(el, { changedTouches: [{ clientX: x0 + dx, clientY: 302 }] });
  };

  it('beder browseren kun om at scrolle lodret, så siden ikke flytter sig', () => {
    render(<Card onLeft={() => {}} />);
    expect(screen.getByTestId('c').style.touchAction).toBe('pan-y pinch-zoom');
  });

  it('sletter ved et langt træk, men ikke når det starter ved skærmkanten', () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    const onLeft = vi.fn();
    render(<Card onLeft={onLeft} />);
    drag(screen.getByTestId('c'), 380, -150);
    expect(onLeft).not.toHaveBeenCalled();
    drag(screen.getByTestId('c'), 300, -150);
    expect(onLeft).toHaveBeenCalledTimes(1);
  });
});
