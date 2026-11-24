import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { format } from 'date-fns';
import type { Duty } from '@/types/duty';
import CommandBar from './CommandBar';

const state = vi.hoisted(() => ({
  duties: [] as Duty[],
  dutyEmployees: [] as { id: string; name: string; phone: string }[],
}));
vi.mock('@/hooks/duty/useDutyData', () => ({ useDutyData: () => ({ duties: state.duties }) }));
vi.mock('@/hooks/duty/useDutyEmployees', () => ({ useDutyEmployees: () => ({ employees: state.dutyEmployees }) }));
// None of the partner-department people are in the ordinary department list.
vi.mock('@/hooks/useEmployees', () => ({ useEmployees: () => ({ employees: [] }) }));
vi.mock('@/context/AuthContext', () => ({ usePermissions: () => ({ isAdmin: false, isSkadeleder: false }) }));
vi.mock('@/hooks/useDateLocale', () => ({ useDateLocale: () => undefined }));
vi.mock('@/context/TranslationContext', () => ({ useTranslation: () => ({ currentLanguage: 'da', t: (key: string) => key }) }));
vi.mock('@/hooks/useDashboardMetrics', () => ({ useDashboardMetrics: () => ({
  metrics: {
    availableEmployees: { count: 0, total: 0, employees: [] },
    availableCars: { count: 0, total: 0, cars: [] },
    absentEmployees: { count: 0, employees: [] },
  }, assignments: [], vacations: [],
}) }));
vi.mock('./GlobalSearch', () => ({ default: () => null }));
vi.mock('./EmployeeAvailabilityDialog', () => ({ default: () => null }));
vi.mock('./CarAvailabilityModal', () => ({ default: () => null }));
vi.mock('./StatusDetailSheet', () => ({ default: ({ open, children }: { open: boolean; children: React.ReactNode }) => open ? <div role="dialog">{children}</div> : null }));

const duty = (id: string, employeeId: string): Duty => ({
  id, employee_id: employeeId, duty_type: 'kørevagt', duty_date: format(new Date(), 'yyyy-MM-dd'),
  notes: null, created_by: 'test', created_at: '', updated_at: '',
});
const openDuties = () => {
  render(<MemoryRouter><CommandBar /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: /Vagter i dag/ }));
};
afterEach(() => { cleanup(); state.duties = []; state.dutyEmployees = []; });

describe('Dashboard duty contact actions', () => {
  it('offers every partner employee phone from the same list as the duty page', () => {
    state.duties = [duty('d1', 'partner1'), duty('d2', 'partner2')];
    state.dutyEmployees = [
      { id: 'partner1', name: 'Testperson A', phone: '12 34 56 78' },
      { id: 'partner2', name: 'Testperson B', phone: '87 65 43 21' },
    ];
    openDuties();
    expect(screen.getAllByRole('link', { name: 'Ring' }).map(link => link.getAttribute('href'))).toEqual(['tel:12345678', 'tel:87654321']);
    expect(screen.getAllByRole('link', { name: 'SMS' }).map(link => link.getAttribute('href'))).toEqual(['sms:12345678', 'sms:87654321']);
  });

  it('uses the already authorized joined profile phone while the duty employee list is empty', () => {
    state.duties = [{ ...duty('d1', 'partner1'), employee: { id: 'partner1', name: 'Testperson A', email: '', avatar_url: null, phone: '12 34 56 78' } }];
    openDuties();
    expect(screen.getByRole('link', { name: 'Ring' })).toHaveAttribute('href', 'tel:12345678');
  });

  it('resolves an external name to the existing duty employee contact as on the duty page', () => {
    state.duties = [{ ...duty('d1', ''), notes: 'EKSTERN: Testperson A [partner]\nNotat' }];
    state.dutyEmployees = [{ id: 'partner1', name: 'Testperson A', phone: '12 34 56 78' }];
    openDuties();
    expect(screen.getByRole('link', { name: 'Ring' })).toHaveAttribute('href', 'tel:12345678');
  });

  it('does not offer a call to a different person when a stored contact has no number', () => {
    state.duties = [duty('d1', 'missing')];
    state.dutyEmployees = [{ id: 'other', name: 'Testperson A', phone: '12 34 56 78' }];
    openDuties();
    expect(screen.queryByRole('link', { name: 'Ring' })).not.toBeInTheDocument();
  });
});