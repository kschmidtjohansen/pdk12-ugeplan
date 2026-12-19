import React from 'react';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Celebration, { CELEBRATION_MS } from './Celebration';

afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('Celebration', () => {
  it('viser beskeden for skærmlæsere og forsvinder af sig selv', () => {
    vi.useFakeTimers();
    const onDone = vi.fn();
    render(<Celebration message="Hele ugen er publiceret" onDone={onDone} />);
    expect(screen.getByRole('status').textContent).toContain('Hele ugen er publiceret');
    act(() => { vi.advanceTimersByTime(CELEBRATION_MS); });
    expect(onDone).toHaveBeenCalledTimes(1);
  });
  it('viser intet uden besked', () => {
    const { container } = render(<Celebration message={null} onDone={vi.fn()} />);
    expect(container.firstChild).toBeNull();
  });
});
