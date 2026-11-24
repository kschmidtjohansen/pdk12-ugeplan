import React from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { writeFileSync } from 'node:fs';
import { derivePermissions } from '@/context/auth/permissions';
import type { UserRole } from '@/context/auth/types';
import CommandBar from './CommandBar';
import CompactKpiStack from './CompactKpiStack';

const state = vi.hoisted(() => ({ role: 'skadeleder' as UserRole }));
vi.mock('@/context/AuthContext', async () => {
  const { derivePermissions } = await import('@/context/auth/permissions');
  return { usePermissions: () => derivePermissions(state.role, state.role, false) };
});
vi.mock('@/context/TranslationContext', () => ({ useTranslation: () => ({ currentLanguage: 'da', t: (key: string) => key }) }));
vi.mock('@/context/DepartmentContext', () => ({ useDepartment: () => ({ isWarehouseEnabled: false }) }));
vi.mock('@/hooks/useDateLocale', () => ({ useDateLocale: () => undefined }));
vi.mock('@/hooks/duty/useDutyData', () => ({ useDutyData: () => ({ duties: [] }) }));
vi.mock('@/hooks/duty/useDutyEmployees', () => ({ useDutyEmployees: () => ({ employees: [] }) }));
vi.mock('@/hooks/duty/useDutyContacts', () => ({ useDutyContacts: () => ({ contacts: [] }) }));
vi.mock('@/hooks/useEmployees', () => ({ useEmployees: () => ({ employees: [] }) }));
vi.mock('@/hooks/useDashboardMetrics', () => ({ useDashboardMetrics: () => ({
  loading: false, error: null, assignments: [], vacations: [],
  metrics: {
    availableEmployees: { count: 1, total: 4, employees: [{ id: 'available', name: 'Disponible Testperson' }] },
    availableCars: { count: 0, total: 0, cars: [] },
    absentEmployees: { count: 3, employees: [
      { id: 'sick', name: 'Anna Test', isSick: true },
      { id: 'vacation', name: 'Bo Test', vacation: { reason: 'Privat årsag A' } },
      { id: 'training', name: 'Cecilie Test', onTraining: true, training: { title: 'Kursusoplysning B' } },
    ] },
  },
}) }));
vi.mock('./GlobalSearch', () => ({ default: () => null }));
vi.mock('./EmployeeAvailabilityDialog', () => ({ default: () => null }));
vi.mock('./CarAvailabilityModal', () => ({ default: () => null }));
vi.mock('./StatusDetailSheet', () => ({ default: ({ open, children }: { open: boolean; children: React.ReactNode }) => open ? <div role="dialog">{children}</div> : null }));

afterEach(cleanup);

describe.each(['main', 'compact'] as const)('%s dashboard absence entry', entry => {
  it.each(['administrator', 'super_admin', 'skadeleder', 'fugttekniker', 'servicemedarbejder', 'vikar'] as const)('opens only absent people with the correct reason visibility for %s', role => {
    state.role = role;
    render(<MemoryRouter>{entry === 'main' ? <CommandBar /> : <CompactKpiStack />}</MemoryRouter>);
    const trigger = screen.getByRole('button', { name: entry === 'main' ? /Fraværende/ : /dashboard.metrics.absentEmployees/ });
    fireEvent.click(trigger);
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getAllByRole('listitem')).toHaveLength(3);
    for (const name of ['Anna Test', 'Bo Test', 'Cecilie Test']) expect(within(dialog).getByText(name)).toBeInTheDocument();
    expect(within(dialog).queryByText('Disponible Testperson')).not.toBeInTheDocument();
    const canSeeReasons = derivePermissions(role, role, false).isAdmin;
    for (const detail of ['Privat årsag A', 'Kursusoplysning B']) {
      if (canSeeReasons) expect(within(dialog).getByText(detail)).toBeInTheDocument();
      else expect(within(dialog).queryByText(detail)).not.toBeInTheDocument();
    }
    if (process.env.POLYPLAN_CAPTURE_FIXTURE === '1') {
      writeFileSync(`/tmp/browser/absence-${entry}-${role}.html`, `<div class="bg-background p-4 text-foreground">${trigger.outerHTML}${dialog.outerHTML}</div>`);
    }
  });
});