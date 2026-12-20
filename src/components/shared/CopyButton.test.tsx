import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CopyButton from './CopyButton';

afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('CopyButton', () => {
  it('kopierer, viser "Kopieret" et øjeblik og går tilbage', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<CopyButton label="Kopiér link" value={() => 'https://polyplan.dk/x'} />);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Kopiér link' })); });
    expect(writeText).toHaveBeenCalledWith('https://polyplan.dk/x');
    expect(screen.getByRole('button', { name: 'Kopieret' })).toBeTruthy();
    act(() => { vi.advanceTimersByTime(1800); });
    expect(screen.getByRole('button', { name: 'Kopiér link' })).toBeTruthy();
  });
  it('melder fejl, når kopiering ikke kan lade sig gøre', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => { throw new Error('nej'); } }, configurable: true });
    const onFailed = vi.fn();
    render(<CopyButton label="Kopiér" value="x" onFailed={onFailed} />);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Kopiér' })); });
    expect(onFailed).toHaveBeenCalled();
  });
});
