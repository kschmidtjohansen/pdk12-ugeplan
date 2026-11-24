import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { format } from 'date-fns';
import type { Duty } from '@/types/duty';
import CommandBar from './CommandBar';
import TodayGuardsWidget from './TodayGuardsWidget';
import TodayDutyCard from '@/components/Duty/TodayDutyCard';
import { writeFileSync } from 'node:fs';

const state = vi.hoisted(() => ({
  duties: [] as Duty[],
  dutyEmployees: [] as { id: string; name: string; phone: string }[],
  contacts: [] as { id: string; name: string; phone: string }[],
}));
vi.mock('@/hooks/duty/useDutyData', () => ({ useDutyData: () => ({ duties: state.duties }) }));
vi.mock('@/hooks/duty/useDutyEmployees', () => ({ useDutyEmployees: () => ({ employees: state.dutyEmployees }) }));
vi.mock('@/hooks/duty/useDutyContacts', () => ({ useDutyContacts: () => ({ contacts: state.contacts }) }));
// None of the partner-department people are in the ordinary department list.
vi.mock('@/hooks/useEmployees', () => ({ useEmployees: () => ({ employees: [] }) }));
vi.mock('@/context/AuthContext', () => ({ usePermissions: () => ({ isAdmin: false, isSkadeleder: false }) }));
vi.mock('@/hooks/useDateLocale', () => ({ useDateLocale: () => undefined }));
vi.mock('@/context/TranslationContext', async () => {
  const { ui } = await import('@/translations/da/ui');
  const { duty } = await import('@/translations/da/duty');
  const translations: Record<string, string> = Object.fromEntries([
    ...Object.entries(ui).filter((entry): entry is [string, string] => typeof entry[1] === 'string').map(([key, value]) => [`ui.${key}`, value]),
    ...Object.entries(duty).filter((entry): entry is [string, string] => typeof entry[1] === 'string').map(([key, value]) => [`duty.${key}`, value]),
  ]);
  return { useTranslation: () => ({ currentLanguage: 'da', t: (key: string) => translations[key] || key }) };
});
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
afterEach(() => { cleanup(); state.duties = []; state.dutyEmployees = []; state.contacts = []; });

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

  it('retains the joined phone in the duty page overview while employees load', () => {
    const d = { ...duty('d1', 'partner1'), employee: { id: 'partner1', name: 'Testperson A', email: '', avatar_url: null, phone: '12 34 56 78' } };
    render(<TodayDutyCard duties={[d]} employees={[]} todayStr={d.duty_date} />);
    expect(screen.getByRole('link')).toHaveAttribute('href', 'tel:12345678');
  });

  it('keeps external employee contacts in the alternate dashboard when the RPC has no match', () => {
    state.duties = [{ ...duty('d1', ''), notes: 'EKSTERN: Testperson A [partner]' }];
    state.dutyEmployees = [{ id: 'partner1', name: 'Testperson A', phone: '12 34 56 78' }];
    render(<MemoryRouter><TodayGuardsWidget /></MemoryRouter>);
    expect(screen.getByRole('link', { name: /Ring/ })).toHaveAttribute('href', 'tel:12345678');
  });

  it('uses the authorized RPC fallback consistently in all three contact overviews', () => {
    state.duties = [duty('d1', 'partner1')];
    state.contacts = [{ id: 'partner1', name: 'Testperson A', phone: '12 34 56 78' }];
    const view = render(<MemoryRouter><div className="bg-background p-4 text-foreground space-y-4"><CommandBar /><TodayGuardsWidget /><TodayDutyCard duties={state.duties} employees={[]} todayStr={state.duties[0].duty_date} /></div></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: /Vagter i dag/ }));
    const calls = screen.getAllByRole('link').filter(link => link.getAttribute('href')?.startsWith('tel:'));
    expect(calls).toHaveLength(3);
    expect(calls.map(link => link.getAttribute('href'))).toEqual(['tel:12345678', 'tel:12345678', 'tel:12345678']);
    if (process.env.POLYPLAN_CAPTURE_FIXTURE === '1') writeFileSync('/tmp/browser/duty-contacts.html', view.container.innerHTML);
  });
});