import React from 'react';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';

const rt = vi.hoisted(() => ({ cb: null as null | ((table: string, payload: unknown) => void) }));
vi.mock('@/lib/realtimeChannels', () => ({ subscribeToTables: (_n: string, _t: unknown, cb: (table: string, payload: unknown) => void) => { rt.cb = cb; return () => {}; } }));
vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({ isDemoMode: false, user: { id: 'u1' } }) }));
vi.mock('@/context/DepartmentContext', () => ({ useDepartment: () => ({ selectedDepartmentId: 'd05' }) }));
vi.mock('@/context/TranslationContext', () => ({ useTranslation: () => ({ t: (k: string) => (k === 'common.refresh' ? 'Opdater' : k) }) }));

import { RealtimeChangeNotifier } from './RealtimeChangeNotifier';
import { resetChangeFlash, useFlashingIds } from '@/lib/changeFlash';

afterEach(() => { cleanup(); resetChangeFlash(); vi.useRealTimers(); });

const renderIt = () => render(<QueryClientProvider client={new QueryClient()}><RealtimeChangeNotifier /></QueryClientProvider>);

describe('RealtimeChangeNotifier', () => {
  it('lyser kollegaens opgave op efter "Opdater", men ikke opgaver fra andre afdelinger', () => {
    vi.useFakeTimers();
    renderIt();
    const flashing = renderHook(() => useFlashingIds());
    act(() => {
      rt.cb?.('assignments', { new: { id: 'a-other-dept', department_id: 'd02' } });
      rt.cb?.('assignments', { new: { id: 'a-mine', department_id: 'd05' } });
    });
    fireEvent.click(screen.getByRole('button', { name: 'Opdater' }));
    expect(flashing.result.current.size).toBe(0);
    act(() => { vi.advanceTimersByTime(600); });
    expect([...flashing.result.current]).toEqual(['a-mine']);
  });

  it('ignorerer brugerens egne ændringer', () => {
    renderIt();
    act(() => {
      window.dispatchEvent(new Event('supabase-own-action'));
      rt.cb?.('assignments', { new: { id: 'a1', department_id: 'd05' } });
    });
    expect(screen.queryByRole('button', { name: 'Opdater' })).toBeNull();
  });
});
