import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/context/TranslationContext', () => ({ useTranslation: () => ({ currentLanguage: 'da', t: (k: string) => k }) }));
vi.mock('./FalckSubscriptionButton', () => ({ default: () => null }));
vi.mock('./VWAssistanceButton', () => ({ default: () => null }));

import CarCardGrid from './CarCardGrid';
import type { CarTrip } from '@/lib/carToday';
import type { CarData } from './types';

afterEach(cleanup);

const car = { id: 'c1', name: 'VW Crafter', car_number: '07', number_plate: 'DK 12 345', is_available: true } as unknown as CarData;
const trips = new Map<string, CarTrip[]>([['c1', [
  { id: 'a1', from: '07:00', to: '10:00', place: 'Kolding', names: ['Mogens'], now: false, done: true },
  { id: 'a2', from: '11:00', to: '14:00', place: 'Fredericia', names: [], now: true, done: false },
]]]);

describe('Bilkortet der vender', () => {
  it('vender om til dagens ture og tilbage, og kun den synlige side kan nås', () => {
    const { container } = render(<CarCardGrid cars={[car]} today={new Map()} trips={trips} isAdmin={false} onEdit={vi.fn()} onDelete={vi.fn()} onToggleAvailability={vi.fn()} />);
    const li = container.querySelector('li.facet-flip')!;
    expect(li).toHaveAttribute('data-flipped', 'false');
    fireEvent.click(screen.getByRole('button', { name: 'Dagens ture (2), BIL 07' }));
    expect(li).toHaveAttribute('data-flipped', 'true');
    expect(screen.getByText('Fredericia')).toBeTruthy();
    expect(screen.getByText('Intet hold endnu')).toBeTruthy();
    expect(container.querySelector('.facet-flip-face:not(.facet-flip-back)')).toHaveAttribute('inert');
    fireEvent.click(screen.getByRole('button', { name: 'Vend tilbage' }));
    expect(li).toHaveAttribute('data-flipped', 'false');
    expect(container.querySelector('.facet-flip-back')).toHaveAttribute('inert');
  });
  it('viser ingen vende-knap uden ture', () => {
    render(<CarCardGrid cars={[car]} today={new Map()} trips={new Map()} isAdmin={false} onEdit={vi.fn()} onDelete={vi.fn()} onToggleAvailability={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /Dagens ture/ })).toBeNull();
  });
});

describe('Bilkortets nummer og nummerplade', () => {
  it('viser bilnummer og nummerplade på forsiden og bagsiden', () => {
    render(<CarCardGrid cars={[car]} today={new Map()} trips={trips} isAdmin={false} onEdit={vi.fn()} onDelete={vi.fn()} onToggleAvailability={vi.fn()} />);
    expect(screen.getByLabelText('Nummerplade DK 12 345').textContent).toBe('DK 12 345');
    expect(screen.getAllByText(/BIL 07/).length).toBeGreaterThan(0);
    expect(screen.getByText('· DK 12 345')).toBeTruthy();
  });
});
