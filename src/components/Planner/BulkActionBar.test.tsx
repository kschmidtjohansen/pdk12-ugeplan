import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BulkActionBar from './BulkActionBar';

afterEach(() => { cleanup(); vi.useRealTimers(); });
const fns = () => ({ onAssignEmployee: vi.fn(), onAssignCar: vi.fn(), onDelete: vi.fn(), onClear: vi.fn() });

describe('BulkActionBar', () => {
  it('har navngivne knapper, også når teksten er skjult på telefonen', () => {
    const f = fns();
    render(<BulkActionBar count={3} {...f} />);
    fireEvent.click(screen.getByRole('button', { name: 'Tildel medarbejder' }));
    fireEvent.click(screen.getByRole('button', { name: 'Slet valgte' }));
    fireEvent.click(screen.getByRole('button', { name: 'Fjern valg' }));
    expect(f.onAssignEmployee).toHaveBeenCalled();
    expect(f.onDelete).toHaveBeenCalled();
    expect(f.onClear).toHaveBeenCalled();
  });
  it('glider væk, når valget ryddes, og forsvinder bagefter', () => {
    vi.useFakeTimers();
    const f = fns();
    const { rerender } = render(<BulkActionBar count={2} {...f} />);
    rerender(<BulkActionBar count={0} {...f} />);
    expect(screen.getByRole('toolbar')).toHaveAttribute('data-leaving', 'true');
    act(() => { vi.advanceTimersByTime(200); });
    expect(screen.queryByRole('toolbar')).toBeNull();
  });
  it('vises ikke uden valg', () => {
    render(<BulkActionBar count={0} {...fns()} />);
    expect(screen.queryByRole('toolbar')).toBeNull();
  });
});
