import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import VacationTimeline from './VacationTimeline';
import type { Vacation } from '@/types/vacation';

afterEach(cleanup);

const vacation = {
  id: 'v1',
  user_id: 'u1',
  start_date: '2026-12-07',
  end_date: '2026-12-11',
  status: 'approved',
  reason: 'Ferie',
  profiles: { name: 'Anna Andersen' },
} as unknown as Vacation;

describe('VacationTimeline', () => {
  it('kan nås med tastatur, når tidslinjen ruller sidelæns (axe: scrollable-region-focusable)', () => {
    render(<VacationTimeline vacations={[vacation]} da today={new Date('2026-12-01T12:00:00')} />);
    const region = screen.getByRole('region', { name: 'Fravær uge for uge' });
    expect(region.getAttribute('tabindex')).toBe('0');
  });

  it('viser "I dag" i den rigtige uge og tegner fraværet op uge for uge', () => {
    const { container } = render(<VacationTimeline vacations={[{ ...vacation, user: { name: 'Anna Andersen' } } as unknown as Vacation]} da today={new Date('2026-12-01T12:00:00')} />);
    // 1. dec. 2026 er en tirsdag; tidslinjen starter mandag 30. nov. → uge 0 af 26.
    const line = screen.getByTestId('today-line');
    expect(line.style.left).toBe(`${(0.5 / 26) * 100}%`);
    expect(screen.getByText('I dag')).toBeTruthy();
    const filled = container.querySelectorAll('.facet-grow-x');
    expect(filled.length).toBeGreaterThan(0);
    expect((filled[0] as HTMLElement).style.getPropertyValue('--i')).toBe('1');
  });
});
