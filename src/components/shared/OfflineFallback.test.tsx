import React from 'react';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/context/TranslationContext', () => ({ useTranslation: () => ({ currentLanguage: 'da' }), useOptionalTranslation: () => ({ currentLanguage: 'da' }) }));
import OfflineFallback, { BACK_ONLINE_MS } from './OfflineFallback';

afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('Forbindelsesbanneret', () => {
  it('viser et banner uden at spærre appen, og "Forbindelsen er tilbage" et øjeblik bagefter', () => {
    vi.useFakeTimers();
    render(<div><OfflineFallback /><button>Min Dag</button></div>);
    expect(screen.queryByRole('status')).toBeNull();
    act(() => { window.dispatchEvent(new Event('offline')); });
    expect(screen.getByRole('status').textContent).toContain('Du er offline');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Min Dag' })).toBeTruthy();
    act(() => { window.dispatchEvent(new Event('online')); });
    expect(screen.getByRole('status').textContent).toContain('Forbindelsen er tilbage');
    act(() => { vi.advanceTimersByTime(BACK_ONLINE_MS); });
    expect(screen.queryByRole('status')).toBeNull();
  });
});
