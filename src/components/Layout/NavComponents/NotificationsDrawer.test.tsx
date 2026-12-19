import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const st = vi.hoisted(() => ({ unread: 1, del: vi.fn(async () => {}) }));
const rows = [{ id: 'n1', type: 'info', title: 'Ny opgave', message: 'Fugtmåling i Kolding', link: null, read: false, created_at: new Date().toISOString() }];
vi.mock('@/integrations/supabase/client', () => {
  const q: Record<string, unknown> = {};
  ['from', 'select', 'eq', 'order'].forEach(k => { q[k] = () => q; });
  q.range = async () => ({ data: rows, error: null });
  return { supabase: q };
});
vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }));
vi.mock('@/context/NotificationContext', () => ({ useNotifications: () => ({ unreadCount: st.unread, markAsRead: vi.fn(), markAllAsRead: vi.fn(), deleteNotification: st.del }) }));
vi.mock('@/context/TranslationContext', () => ({ useTranslation: () => ({ currentLanguage: 'da', t: (k: string) => ({ 'notifications.title': 'Notifikationer', 'ui.deleteNotification': 'Slet notifikation' } as Record<string, string>)[k] ?? k }) }));
vi.mock('@/hooks/useDateLocale', () => ({ useDateLocale: () => undefined }));

import NotificationsDrawer from './NotificationsDrawer';

class IO { observe() {} disconnect() {} }
beforeEach(() => { vi.stubGlobal('IntersectionObserver', IO); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); st.unread = 1; st.del.mockClear(); });

const renderIt = () => render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><NotificationsDrawer /></MemoryRouter></QueryClientProvider>);

describe('NotificationsDrawer', () => {
  it('ringer med klokken, når der kommer nye, men ikke når de bliver læst', () => {
    const { rerender } = renderIt();
    expect(screen.getByTestId('bell').getAttribute('class')).not.toContain('facet-bell');
    st.unread = 2;
    rerender(<QueryClientProvider client={new QueryClient()}><MemoryRouter><NotificationsDrawer /></MemoryRouter></QueryClientProvider>);
    expect(screen.getByTestId('bell').getAttribute('class')).toContain('facet-bell');
  });

  it('folder en slettet notifikation væk, før den slettes', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderIt();
    fireEvent.click(screen.getByRole('button', { name: 'Notifikationer' }));
    const del = await screen.findByRole('button', { name: 'Slet notifikation' });
    fireEvent.click(del);
    expect(del.closest('[data-leaving]')).toHaveAttribute('data-leaving', 'true');
    expect(st.del).not.toHaveBeenCalled();
    await act(async () => { vi.advanceTimersByTime(260); });
    await waitFor(() => expect(st.del).toHaveBeenCalledWith('n1'));
    vi.useRealTimers();
  });
});
