import React from 'react';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/context/TranslationContext', () => ({ useTranslation: () => ({ t: (k: string) => (k === 'profile.profilePictureUpdated' ? 'Profilbillede opdateret' : k) }) }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
vi.mock('./ImageCropper', () => ({ default: () => null }));

import ProfilePictureDialog from './ProfilePictureDialog';

afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('Profilbilledet', () => {
  it('viser et flueben et øjeblik, når billedet er skiftet, men ikke når dialogen åbner', () => {
    vi.useFakeTimers();
    const props = { open: true, onOpenChange: vi.fn(), userName: 'Kasper S', onAvatarUpdate: vi.fn() };
    const { rerender } = render(<ProfilePictureDialog {...props} currentAvatarUrl="https://x/a.jpg" />);
    expect(screen.queryByText('Profilbillede opdateret')).toBeNull();
    rerender(<ProfilePictureDialog {...props} currentAvatarUrl="https://x/b.jpg" />);
    expect(screen.getByText('Profilbillede opdateret')).toBeTruthy();
    act(() => { vi.advanceTimersByTime(1800); });
    expect(screen.queryByText('Profilbillede opdateret')).toBeNull();
  });
});
