import React from 'react';
import { render, screen, cleanup, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Assignment } from '@/types/assignment';

vi.mock('@/context/TranslationContext', () => ({
  useTranslation: () => ({
    currentLanguage: 'da',
    t: (k: string, v?: Record<string, unknown>) => (k === 'screenDisplay.morePeople' ? `+${v?.n} flere` : k),
  }),
}));

import { ScreenOverview } from './ScreenFacet';

afterEach(cleanup);

const people = (n: number, prefix = 'Person') => Array.from({ length: n }, (_, i) => ({ id: `${prefix}${i}`, name: `${prefix} ${i + 1}`, email: '' }));
const task = (id: string, from: string, to: string, crew: ReturnType<typeof people>, car?: string): Assignment =>
  ({ id, title: id, date: '2026-12-16', fromTime: from, toTime: to, location: 'Ringsted', published: true, assignedEmployees: crew, cars: car ? [car] : [] } as unknown as Assignment);

// Afd. 05 den 16. december: en fællesopgave med 20 personer og syv almindelige opgaver.
const tasks = [
  task('ENCIRCLE', '07:00', '09:00', people(20)),
  ...['05-029852', '05-029870', '05-029872', '05-029435', '05-X', '05-029668', '05-028576'].map((id, i) => task(id, '09:00', '15:00', people(1, `Tekniker${i}`), `BIL ${i + 1}`)),
];
const renderOverview = () => render(
  <MemoryRouter>
    <ScreenOverview assignments={tasks} absentNames={[]} selectedDate={new Date('2026-12-16T07:00:00')} showMorningBadge nav={nav} />
  </MemoryRouter>,
);
const nav = { onPreviousDay: vi.fn(), onNextDay: vi.fn(), onToday: vi.fn() };

describe('ScreenOverview med en stor fællesopgave', () => {
  it('viser alle 8 opgaver og højst 6 navne på fællesopgaven', () => {
    renderOverview();
    for (const a of tasks) expect(screen.getByText(a.title)).toBeTruthy();
    const card = screen.getByText('ENCIRCLE').closest('article')!;
    expect(within(card).getAllByText(/^Person \d+$/)).toHaveLength(6);
    expect(within(card).getByText('+14 flere')).toBeTruthy();
  });

  it('afkorter også holdet "uden bil" i holdlisten', () => {
    renderOverview();
    const aside = screen.getByRole('complementary');
    expect(within(aside).queryByText('Person 20')).toBeNull();
    expect(within(aside).getByText(/\+\d+ flere/)).toBeTruthy();
  });
});
