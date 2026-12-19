import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DutySwapRequestWithDuty } from '@/hooks/duty/useDutySwapRequests';

const actions = vi.hoisted(() => ({ accept: vi.fn(async () => ({ status: 'accepted' })) }));
vi.mock('@/hooks/duty/useDutyActions', () => ({ useDutyActions: () => ({ acceptSwapRequest: actions.accept, cancelSwapRequest: vi.fn(), declineSwapRequest: vi.fn(), loading: false }) }));
vi.mock('@/context/TranslationContext', () => ({ useTranslation: () => ({ currentLanguage: 'da', t: (k: string) => ({ 'duty.acceptSwap': 'Godkend bytte', 'duty.declineSwap': 'Afslå' } as Record<string, string>)[k] ?? k }) }));

import { PendingSwapOffers } from './PendingSwapOffers';

afterEach(() => { cleanup(); vi.useRealTimers(); });

const offer = (expires: string): DutySwapRequestWithDuty => ({
  id: 's1', duty_id: 'd1', requested_by: 'u2', candidate_ids: ['u1'], status: 'pending', accepted_by: null, accepted_at: null,
  department_id: null, created_at: '2026-12-19T08:00:00Z', updated_at: '2026-12-19T08:00:00Z', expires_at: expires,
  duty: { id: 'd1', duty_date: '2026-12-24', duty_type: 'kørevagt' } as never, requester: { id: 'u2', name: 'Mogens', avatar_url: null },
});

describe('PendingSwapOffers', () => {
  it('viser hvornår tilbuddet udløber', () => {
    vi.useFakeTimers({ now: new Date('2026-12-19T12:00:00Z') });
    render(<PendingSwapOffers incoming={[offer('2026-12-19T13:30:00Z')]} outgoing={[]} />);
    expect(screen.getByText('Udløber om 1 t 30 min')).toBeTruthy();
  });

  it('viser "Vagten er din", når byttet er godkendt, og folder kortet væk', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-19T12:00:00Z'), shouldAdvanceTime: true });
    const { rerender } = render(<PendingSwapOffers incoming={[offer('2026-12-20T12:00:00Z')]} outgoing={[]} />);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Godkend bytte' })); });
    rerender(<PendingSwapOffers incoming={[]} outgoing={[]} />);
    expect(screen.getByText('Vagten er din')).toBeTruthy();
    await act(async () => { vi.advanceTimersByTime(1300); });
    expect(screen.queryByText('Vagten er din')).toBeNull();
  });
});
