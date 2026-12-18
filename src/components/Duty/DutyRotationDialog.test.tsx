import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { DutyRotationDialog } from './DutyRotationDialog';

const createRotation = vi.fn(async (_entries: { date: string; employeeId: string }[], _label: string) => true);
const rotationData = { existingDates: [] as string[], absences: [] as { userId: string; start: string; end: string; pending?: boolean }[], loading: false, error: null };
vi.mock('@/hooks/duty/useDutyRotation', () => ({
  useDutyRotationData: () => rotationData,
  useCreateDutyRotation: () => ({ createRotation, loading: false }),
}));

const employees = [
  { id: 'n', name: 'Nicolai', role: 'servicemedarbejder' },
  { id: 'm', name: 'Mads', role: 'servicemedarbejder' },
  { id: 'h', name: 'Henrik', role: 'skadeleder' },
];
const next = () => fireEvent.click(screen.getByRole('button', { name: 'Næste' }));

const fillRotation = () => {
  fireEvent.change(screen.getByLabelText('Første dag'), { target: { value: '2027-01-04' } });
  fireEvent.change(screen.getByLabelText('Sidste dag'), { target: { value: '2027-01-17' } });
  next();
  fireEvent.change(screen.getByLabelText('Mandag, Uge 1'), { target: { value: 'n' } });
  fireEvent.change(screen.getByLabelText('Mandag, Uge 2'), { target: { value: 'm' } });
  next();
  fireEvent.change(screen.getByLabelText('Tilføj person'), { target: { value: 'h' } });
  next();
};

describe('Opret vagtrul', () => {
  beforeEach(() => { createRotation.mockClear(); rotationData.existingDates = []; rotationData.absences = []; });

  it('opretter hverdage på skift og weekenden fredag–søndag', async () => {
    const onSuccess = vi.fn();
    render(<DutyRotationDialog open onOpenChange={() => {}} employees={employees} onSuccess={onSuccess} />);
    fillRotation();
    fireEvent.click(await screen.findByRole('button', { name: 'Opret 8 vagter' }));
    await vi.waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(createRotation).toHaveBeenCalledWith([
      { date: '2027-01-04', employeeId: 'n' },
      { date: '2027-01-08', employeeId: 'h' }, { date: '2027-01-09', employeeId: 'h' }, { date: '2027-01-10', employeeId: 'h' },
      { date: '2027-01-11', employeeId: 'm' },
      { date: '2027-01-15', employeeId: 'h' }, { date: '2027-01-16', employeeId: 'h' }, { date: '2027-01-17', employeeId: 'h' },
    ], 'Kørevagt');
  });

  it('springer dage med eksisterende vagt over og markerer fravær', () => {
    rotationData.existingDates = ['2027-01-04'];
    rotationData.absences = [{ userId: 'm', start: '2027-01-11', end: '2027-01-11' }];
    render(<DutyRotationDialog open onOpenChange={() => {}} employees={employees} onSuccess={() => {}} />);
    fillRotation();
    expect(screen.getByRole('button', { name: 'Opret 7 vagter' })).toBeEnabled();
    expect(screen.getByText('Har vagt')).toBeInTheDocument();
    expect(within(screen.getByRole('status')).getByText('1 dage med fravær')).toBeInTheDocument();
  });

  it('en rettet dag i forhåndsvisningen sendes med den nye person', async () => {
    render(<DutyRotationDialog open onOpenChange={() => {}} employees={employees} onSuccess={() => {}} />);
    fillRotation();
    fireEvent.change(screen.getByLabelText('Tirsdag 5.1.'), { target: { value: 'm' } });
    fireEvent.click(screen.getByRole('button', { name: 'Opret 9 vagter' }));
    await vi.waitFor(() => expect(createRotation).toHaveBeenCalled());
    expect(createRotation.mock.calls[0][0]).toContainEqual({ date: '2027-01-05', employeeId: 'm' });
  });

  it('skadeledervagt tilbyder kun skadeledere og derover', () => {
    render(<DutyRotationDialog open onOpenChange={() => {}} employees={employees} onSuccess={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Skadeledervagt' }));
    fireEvent.change(screen.getByLabelText('Første dag'), { target: { value: '2027-01-04' } });
    fireEvent.change(screen.getByLabelText('Sidste dag'), { target: { value: '2027-01-17' } });
    next();
    const options = within(screen.getByLabelText('Mandag, Uge 1')).getAllByRole('option').map((o) => o.textContent);
    expect(options).toEqual(['Ingen vagt', 'Henrik']);
  });
});
