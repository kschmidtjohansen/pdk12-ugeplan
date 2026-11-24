import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useVacationActions } from './useVacationActions';

const mocks = vi.hoisted(() => ({
  from: vi.fn(), insert: vi.fn(), toast: vi.fn(), refresh: vi.fn(),
  notify: vi.fn(), securityLog: vi.fn(),
}));
vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({
  user: { id: 'applicant', role: 'administrator' }, isAdmin: true,
  isSkadeleder: false, isDemoMode: false, canManageVacations: true,
}) }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: mocks.toast }) }));
vi.mock('@/context/TranslationContext', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/context/NotificationContext', () => ({ useNotifications: () => ({ addNotification: vi.fn() }) }));
vi.mock('@/utils/securityLogger', () => ({ logSecurityEvent: vi.fn() }));
vi.mock('@/lib/realtimeUtils', () => ({ notifyOwnAction: mocks.notify }));
vi.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({ invalidateQueries: vi.fn() }) }));
vi.mock('./useVacationSecurity', () => ({ useVacationSecurity: () => ({
  logVacationSecurityEvent: mocks.securityLog, canEditVacation: vi.fn(), canDeleteVacation: vi.fn(),
}) }));
vi.mock('@/integrations/supabase/demoSchemaClient', () => ({ getSchemaClient: () => ({ from: mocks.from }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: mocks.from } }));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.from.mockImplementation((table: string) => table === 'user_access'
    ? { select: () => ({ eq: () => ({ limit: () => ({ single: async () => ({ data: { department_id: '12' } }) }) }) }) }
    : { insert: mocks.insert });
  mocks.insert.mockReturnValue({ select: () => ({ single: async () => ({ data: { id: 'request' }, error: null }) }) });
});
afterEach(cleanup);

const request = {
  dateRange: { from: new Date(2026, 11, 1), to: new Date(2026, 11, 2) },
  requestType: 'full_day' as const,
};

describe('mandatory leave type on applications', () => {
  it.each([false, true])('rejects missing or other types before any write (on behalf: %s)', async onBehalf => {
    const { result } = renderHook(() => useVacationActions(mocks.refresh));
    for (const reason of ['', ' ', 'Fri', 'Kursus', 'Sygdom', 'Sommerferie']) {
      await act(async () => {
        expect(await result.current.submitVacationRequest({ ...request, reason }, onBehalf, 'employee')).toBe(false);
      });
    }
    expect(mocks.from).not.toHaveBeenCalled();
    expect(mocks.insert).not.toHaveBeenCalled();
    expect(mocks.notify).not.toHaveBeenCalled();
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it.each(['Ferie', 'Feriefridag', 'Afspadsering'])('accepts %s for own and employee applications', async type => {
    const { result } = renderHook(() => useVacationActions(mocks.refresh));
    for (const onBehalf of [false, true]) {
      const reason = `${type} – Valgfri bemærkning`;
      await act(async () => {
        expect(await result.current.submitVacationRequest({ ...request, reason }, onBehalf, 'employee')).toBe(true);
      });
      expect(mocks.insert).toHaveBeenLastCalledWith(expect.objectContaining({
        reason, status: 'pending', user_id: onBehalf ? 'employee' : 'applicant',
      }));
    }
  });
});