import React, { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Assignment } from '@/types/assignment';

const env = vi.hoisted(() => ({ mobile: true }));
vi.mock('@/hooks/use-mobile', () => ({ useIsMobile: () => env.mobile }));
vi.mock('@/context/AuthContext', () => ({ usePermissions: () => ({ canEdit: true, canPublishTasks: false }), useAuth: () => ({ isDemoMode: true }) }));
vi.mock('@/context/DepartmentContext', () => ({ useDepartment: () => ({ userSubDepartments: [], selectedDepartmentId: 'd05', selectedSubDepartmentId: null }) }));
vi.mock('@/context/TranslationContext', () => ({ useTranslation: () => ({ currentLanguage: 'da', t: (k: string) => k }) }));
vi.mock('@/hooks/useWorkHours', async () => { const { DEFAULT_WORK_HOURS } = await import('@/lib/workHours'); return { useWorkHours: () => ({ workHours: DEFAULT_WORK_HOURS }) }; });
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
vi.mock('@/services/data/unifiedDataService', () => ({ unifiedDataService: {} }));
// The real fields need DAWA, calendars and selectors; this stand-in shows which step is on screen.
vi.mock('./AssignmentFormFields', () => ({
  default: (p: { step?: number; title: string; setTitle: (v: string) => void; location: string; setLocation: (v: string) => void }) => (
    <div data-testid="fields" data-step={p.step ?? 'all'}>
      <label>Titel<input value={p.title} onChange={e => p.setTitle(e.target.value)} /></label>
      <label>Adresse<input value={p.location} onChange={e => p.setLocation(e.target.value)} /></label>
    </div>
  ),
}));

import AssignmentForm from './AssignmentForm';

afterEach(() => { cleanup(); env.mobile = true; });

const Harness: React.FC<{ current?: Assignment | null; onSubmit?: (d: Partial<Assignment>) => void }> = ({ current = null, onSubmit = vi.fn() }) => {
  const [data, setData] = useState<Partial<Assignment>>({ date: '2026-12-21', fromTime: '08:00', toTime: '11:00', employees: [], cars: [] });
  return (
    <QueryClientProvider client={new QueryClient()}>
      <AssignmentForm currentAssignment={current} formData={data} setFormData={setData} onSubmit={onSubmit} onDelete={vi.fn()} onPublish={vi.fn()}
        assignments={[]} cars={[]} employees={[]} vacations={[]} selectedDay="2026-12-21" onPublishDay={vi.fn()} onEmployeeToggle={vi.fn()} />
    </QueryClientProvider>
  );
};

describe('Ny opgave i trin på telefonen', () => {
  it('går ikke videre uden titel og adresse, og viser hvad der mangler', () => {
    render(<Harness />);
    expect(screen.getByText(/Trin 1 af 4/)).toBeTruthy();
    expect(screen.getByTestId('fields')).toHaveAttribute('data-step', '1');
    fireEvent.click(screen.getByRole('button', { name: /Næste/ }));
    expect(screen.getByRole('alert').textContent).toContain('planner.validation.titleRequired');
    expect(screen.getByText(/Trin 1 af 4/)).toBeTruthy();
  });

  it('går gennem trinene til Tjek, hvor "Ret" hopper tilbage, og opretter først til sidst', () => {
    const onSubmit = vi.fn();
    render(<Harness onSubmit={onSubmit} />);
    fireEvent.change(screen.getByLabelText('Titel'), { target: { value: 'Fugtmåling' } });
    fireEvent.change(screen.getByLabelText('Adresse'), { target: { value: 'Vestergade 12, 6000 Kolding' } });
    fireEvent.submit(screen.getByLabelText('Titel').closest('form')!); // Enter i et felt
    expect(screen.getByText(/Trin 2 af 4/)).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Næste/ }));
    fireEvent.click(screen.getByRole('button', { name: /Næste/ }));
    expect(screen.getByText(/Trin 4 af 4/)).toBeTruthy();
    expect(screen.getByText('Fugtmåling')).toBeTruthy();
    expect(screen.getByText('08:00–11:00')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Ret Adresse' }));
    expect(screen.getByText(/Trin 1 af 4/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Hvad/ })).toBeDisabled();
  });

  it('viser hele formularen på computer og ved redigering', () => {
    env.mobile = false;
    render(<Harness />);
    expect(screen.queryByText(/Trin 1 af 4/)).toBeNull();
    expect(screen.getByTestId('fields')).toHaveAttribute('data-step', 'all');
    cleanup();
    env.mobile = true;
    render(<Harness current={{ id: 'a1' } as Assignment} />);
    expect(screen.queryByText(/Trin 1 af 4/)).toBeNull();
  });
});
