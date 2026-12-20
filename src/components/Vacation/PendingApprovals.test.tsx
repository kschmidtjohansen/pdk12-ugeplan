import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PendingApprovals from './PendingApprovals';
import type { Vacation } from '@/types/vacation';

afterEach(() => { cleanup(); vi.useRealTimers(); });
const v = (id: string, name: string) => ({ id, user_id: id, start_date: '2026-12-28', end_date: '2026-12-30', status: 'pending', reason: 'Ferie', user: { name } }) as unknown as Vacation;

describe('PendingApprovals', () => {
  it('viser "har fået fri" ved godkendelse og "Afvist" ved afvisning, før rækken folder sig væk', () => {
    vi.useFakeTimers();
    const a = v('1', 'Anna Andersen'), b = v('2', 'Bo Berg');
    const { rerender } = render(<PendingApprovals pending={[a, b]} all={[a, b]} onApprove={vi.fn()} onReject={vi.fn()} da />);
    fireEvent.click(screen.getByRole('button', { name: 'Godkend Anna Andersen' }));
    fireEvent.click(screen.getByRole('button', { name: 'Afvis Bo Berg' }));
    rerender(<PendingApprovals pending={[]} all={[]} onApprove={vi.fn()} onReject={vi.fn()} da />);
    expect(screen.getByText('Anna har fået fri')).toBeTruthy();
    expect(screen.getByText('Afvist')).toBeTruthy();
    act(() => { vi.advanceTimersByTime(1100); });
    expect(screen.getByText('Ingen anmodninger venter.')).toBeTruthy();
  });
});
