import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/context/TranslationContext', () => ({ useTranslation: () => ({ currentLanguage: 'da', t: (k: string) => k }) }));

import EmployeeCardGrid from './EmployeeCardGrid';
import type { Employee } from '@/types/employee';

afterEach(cleanup);

const mogens = { id: '1', name: 'Mogens Holm', jobTitle: 'Servicetekniker', role: 'servicemedarbejder', phone: '20 30 40 50', email: 'mogens@polygon.dk' } as unknown as Employee;
const julie = { id: '2', name: 'Julie Hansen', role: 'servicemedarbejder', email: '' } as unknown as Employee;

describe('Medarbejderkortets kontaktoplysninger', () => {
  it('viser telefon og e-mail som links uden at åbne kortet', () => {
    const onSelect = vi.fn();
    render(<EmployeeCardGrid employees={[mogens, julie]} info={new Map()} selectedId={null} onSelect={onSelect} />);
    const tel = screen.getByRole('link', { name: 'Ring til Mogens Holm: 20 30 40 50' });
    expect(tel).toHaveAttribute('href', 'tel:20304050');
    expect(screen.getByRole('link', { name: 'Skriv til Mogens Holm: mogens@polygon.dk' })).toHaveAttribute('href', 'mailto:mogens@polygon.dk');
    fireEvent.click(tel);
    expect(onSelect).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Mogens Holm/ }));
    expect(onSelect).toHaveBeenCalledWith(mogens);
  });
  it('viser ingen kontaktlinje uden oplysninger, og kan slås fra', () => {
    const { rerender } = render(<EmployeeCardGrid employees={[julie]} info={new Map()} selectedId={null} onSelect={vi.fn()} />);
    expect(screen.queryByRole('link')).toBeNull();
    rerender(<EmployeeCardGrid employees={[mogens]} info={new Map()} selectedId={null} onSelect={vi.fn()} showContact={false} />);
    expect(screen.queryByRole('link')).toBeNull();
  });
});
