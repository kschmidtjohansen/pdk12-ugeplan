import { renderHook, act, waitFor, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useVacationNotifications } from './vacationNotifications';
import type { AppUser } from '@/context/auth/types';
const fixture = vi.hoisted(() => ({ notifications: [] as Record<string, unknown>[], eq: vi.fn(), fail: false }));
vi.mock('@/context/TranslationContext', () => ({ useTranslation: () => ({ currentLanguage: 'da', t: translate }) }));
function translate(key: string, params?: Record<string, string>) { return key + JSON.stringify(params || {}); }
vi.mock('@/context/DepartmentContext', () => ({ useDepartment: () => ({ selectedDepartmentId: 'dept12' }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: (table: string) => {
  const filters: Record<string, unknown> = {}; let fields = '';
  const query = {
    select: (value: string) => { fields = value; return query; },
    eq: (key: string, value: unknown) => { fixture.eq(table, key, value); filters[key] = value; return query; },
    in: () => query, lte: () => query, gte: () => query,
    then: (resolve: (value: unknown) => void) => {
      let data: Record<string, unknown>[] = [];
      if (table === 'vacations') data = [{ id: 'request1', user_id: 'staff1', start_date: '2026-11-23', end_date: '2026-11-27', reason: 'Ferie', status: filters.status }];
      if (table === 'profiles') data = fields === 'id' ? [{ id: 'staff1' }] : [{ id: 'staff1', name: 'Fixture Medarbejder' }];
      if (table === 'user_roles' || table === 'user_access') data = [{ user_id: 'staff1' }];
      if (table === 'notifications') data = fixture.notifications.filter(n => filters.read === undefined || n.read === filters.read);
      return Promise.resolve({ data, error: fixture.fail && table === 'notifications' ? { message: 'fixture error' } : null }).then(resolve);
    },
  }; return query;
} } }));
const user = { id: 'approver1', role: 'administrator' } as AppUser;
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-11-23T12:00:00Z')); fixture.notifications = []; fixture.fail = false; vi.clearAllMocks(); });
afterEach(() => { cleanup(); vi.useRealTimers(); });
for (const read of [true, false]) {
  it(`does not recreate a ${read ? 'read' : 'unread'} vacation request on refresh`, async () => {
    fixture.notifications = [{ read, message: 'Fixture Medarbejder 23.11.2026 27.11.2026' }, { read, message: 'Uge 48' }];
    const add = vi.fn(async () => 'id');
    const first = renderHook(() => useVacationNotifications(user, add));
    await act(async () => { await first.result.current.createNotificationsForPendingRequests(); await first.result.current.checkHighVacationWeeks(); });
    first.unmount();
    const second = renderHook(() => useVacationNotifications(user, add));
    await act(async () => { await second.result.current.createNotificationsForPendingRequests(); await second.result.current.checkHighVacationWeeks(); });
    expect(add).not.toHaveBeenCalled();
    expect(fixture.eq).toHaveBeenCalledWith('notifications', 'user_id', 'approver1');
    expect(fixture.eq).not.toHaveBeenCalledWith('notifications', 'read', false);
  });
}
it('still creates genuinely missing request and coverage notifications', async () => {
  const add = vi.fn(async () => 'id'); renderHook(() => useVacationNotifications(user, add));
  await waitFor(() => expect(add).toHaveBeenCalledTimes(2));
});
it('does not recreate anything when checking notification history fails', async () => {
  fixture.fail = true;
  const add = vi.fn(async () => 'id');
  const view = renderHook(() => useVacationNotifications(user, add));
  await act(async () => { await view.result.current.createNotificationsForPendingRequests(); await view.result.current.checkHighVacationWeeks(); });
  expect(add).not.toHaveBeenCalled();
});