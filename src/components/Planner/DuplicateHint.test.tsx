import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { format } from 'date-fns';

const rpc = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a) } }));
const ai = { transcribe: false, search: false };
const semanticSearch = vi.fn();
vi.mock('@/lib/ai/aiClient', async (orig) => ({
  ...(await orig<typeof import('@/lib/ai/aiClient')>()),
  useAiStatus: () => ai,
  semanticSearch: (...a: unknown[]) => semanticSearch(...a),
}));
const open = vi.fn();
vi.mock('@/stores/assignmentDetailsStore', () => ({ openAssignmentDetails: (id: string) => open(id) }));

import DuplicateHint from './DuplicateHint';
import RelatedAssignmentsSection from '@/components/Assignment/RelatedAssignmentsSection';

const today = format(new Date(), 'yyyy-MM-dd');
const ago = (days: number) => { const d = new Date(); d.setDate(d.getDate() - days); return format(d, 'yyyy-MM-dd'); };
const ADDR = 'Vestergade 12, 7000 Fredericia';

const wrap = (ui: React.ReactElement) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
const settle = async () => { await act(async () => { await vi.advanceTimersByTimeAsync(1000); }); await act(async () => { await vi.runOnlyPendingTimersAsync(); }); };

afterEach(() => { vi.useRealTimers(); rpc.mockReset(); semanticSearch.mockReset(); open.mockReset(); ai.search = false; });

describe('DuplicateHint', () => {
  it('warns about a task at the same address the same day and opens it', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    rpc.mockResolvedValue({ data: [
      { id: 'a', title: 'Vandskade køkken', location: ADDR, case_number: 'S-1', assignment_date: today },
      { id: 'b', title: 'Nabo', location: 'Vestergade 120, 7000 Fredericia', case_number: null, assignment_date: today },
      { id: 'c', title: 'Gammel', location: ADDR, case_number: null, assignment_date: ago(90) },
    ], error: null });
    wrap(<DuplicateHint title="Vandskade" location={ADDR} dates={[today]} departmentId="d1" />);
    await settle();

    expect(rpc).toHaveBeenCalledWith('search_assignments', { query: 'Vestergade 12', dept_id: 'd1' });
    expect(await screen.findByText(/allerede en opgave på denne adresse samme dag/)).toBeInTheDocument();
    expect(screen.getByText('Samme dag')).toBeInTheDocument();
    expect(screen.queryByText('Nabo')).not.toBeInTheDocument();
    expect(screen.queryByText('Gammel')).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('Vandskade køkken'));
    expect(open).toHaveBeenCalledWith('a');
  });

  it('stays quiet without a house number or matches', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    rpc.mockResolvedValue({ data: [], error: null });
    const { container, rerender } = wrap(<DuplicateHint title="x" location="Fredericia" dates={[]} departmentId="d1" />);
    await settle();
    expect(rpc).not.toHaveBeenCalled();
    rerender(<QueryClientProvider client={new QueryClient()}><DuplicateHint title="x" location={ADDR} dates={[]} departmentId="d1" /></QueryClientProvider>);
    await settle();
    expect(container).toBeEmptyDOMElement();
  });

  it('adds similar tasks when search by meaning is on', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    ai.search = true;
    rpc.mockResolvedValue({ data: [], error: null });
    semanticSearch.mockResolvedValue([{ id: 's', title: 'Fugt i kælderrum', location: 'Søndergade 4, 7000 Fredericia', case_number: null, assignment_date: today, similarity: 0.82 }]);
    wrap(<DuplicateHint title="Vandskade i kælder" location={ADDR} dates={[]} departmentId="d1" />);
    await settle();
    expect(await screen.findByText('Fugt i kælderrum')).toBeInTheDocument();
    expect(screen.getByText('Der er opgaver, der minder om denne.')).toBeInTheDocument();
  });
});

describe('RelatedAssignmentsSection', () => {
  it('lists earlier and upcoming tasks at the address without the series', async () => {
    rpc.mockResolvedValue({ data: [
      { id: 'self', title: 'Denne', location: ADDR, case_number: null, assignment_date: '2026-12-20' },
      { id: 'sib', title: 'Dag 2', location: ADDR, case_number: null, assignment_date: '2026-12-21' },
      { id: 'e1', title: 'Stormskade', location: ADDR, case_number: null, assignment_date: '2025-02-10' },
      { id: 'l1', title: 'Opfølgning', location: ADDR, case_number: null, assignment_date: '2027-01-15' },
    ], error: null });
    wrap(<RelatedAssignmentsSection id="self" date="2026-12-20" title="Denne" location={ADDR} departmentId="d1" exclude={['sib']} />);
    expect(await screen.findByText('Tidligere opgaver her')).toBeInTheDocument();
    expect(screen.getByText('Stormskade')).toBeInTheDocument();
    expect(screen.getByText('Kommende på adressen')).toBeInTheDocument();
    expect(screen.getByText('Opfølgning')).toBeInTheDocument();
    expect(screen.queryByText('Dag 2')).not.toBeInTheDocument();
    expect(screen.queryByText('Lignende opgaver')).not.toBeInTheDocument();
  });

  it('renders nothing when there is nothing to show', async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    const { container } = wrap(<RelatedAssignmentsSection id="self" date="2026-12-20" title="x" location={ADDR} departmentId="d1" />);
    await act(async () => {});
    expect(container).toBeEmptyDOMElement();
  });
});
