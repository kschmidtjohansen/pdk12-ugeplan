import React from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/context/TranslationContext', () => ({ useTranslation: () => ({ currentLanguage: 'da' }) }));
vi.mock('../../../CHANGELOG.md?raw', () => ({ default: '## 2026-12-19 – Ny opgave i trin\n- Trin på telefonen.\n\n## 2026-12-01 – Normtid\n- Pr. afdeling.\n' }));

import WhatsNewList from './WhatsNewList';
import { readSeen } from '@/lib/whatsNewSeen';

afterEach(() => { cleanup(); localStorage.clear(); });

describe('WhatsNewList', () => {
  it('markerer det nye siden sidste besøg og husker den nyeste dato', async () => {
    localStorage.setItem('whats_new_seen', '2026-12-10');
    render(<WhatsNewList />);
    await screen.findByText('Nyt', {}, { timeout: 3000 });
    const items = screen.getAllByRole('listitem');
    expect(items.map(li => li.getAttribute('data-new'))).toEqual(['true', null]);
    expect(items[0].textContent).toContain('Nyt');
    // markSeen runs in an effect, which can land a moment after the text shows under load.
    await waitFor(() => expect(readSeen()).toBe('2026-12-19'));
  });
  it('viser ingen "Nyt" ved første besøg', async () => {
    render(<WhatsNewList />);
    await screen.findByText('Normtid', {}, { timeout: 3000 });
    expect(screen.queryByText('Nyt')).toBeNull();
  });
});
