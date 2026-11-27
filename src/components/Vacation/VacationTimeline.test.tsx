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
});
