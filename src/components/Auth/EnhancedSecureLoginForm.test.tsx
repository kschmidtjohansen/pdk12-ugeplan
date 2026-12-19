import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({ login: vi.fn(), loginWithPasskey: vi.fn() }));
vi.mock('@/context/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('@/context/TranslationContext', () => ({ useTranslation: () => ({ currentLanguage: 'da', t: (k: string) => k }) }));
vi.mock('@/components/Profile/BiometricLoginDialog', () => ({ isPasskeyAvailable: () => false }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { EnhancedSecureLoginForm, looksLikeEmail } from './EnhancedSecureLoginForm';

class RO { observe() {} unobserve() {} disconnect() {} }
vi.stubGlobal('ResizeObserver', RO);

afterEach(() => { cleanup(); vi.clearAllMocks(); localStorage.clear(); });
const renderForm = () => render(<MemoryRouter><EnhancedSecureLoginForm /></MemoryRouter>);

describe('looksLikeEmail', () => {
  it('genkender en almindelig e-mail og afviser halve', () => {
    expect(looksLikeEmail('kasper@polygon.dk')).toBe(true);
    expect(looksLikeEmail(' kasper@polygon.dk ')).toBe(true);
    expect(looksLikeEmail('kasper@polygon')).toBe(false);
    expect(looksLikeEmail('kasper')).toBe(false);
  });
});

describe('Login-formularens små animationer', () => {
  it('viser fluebenet i e-mailfeltet, når adressen ser rigtig ud', () => {
    renderForm();
    const tick = screen.getByTestId('email-ok');
    expect(tick).toHaveAttribute('data-show', 'false');
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'kasper@polygon.dk' } });
    expect(tick).toHaveAttribute('data-show', 'true');
  });

  it('advarer, når Caps Lock er slået til i adgangskodefeltet', () => {
    renderForm();
    const pw = screen.getByLabelText('common.password');
    fireEvent.keyDown(pw, { key: 'A', modifierCapsLock: true });
    expect(screen.getByText('Caps Lock er slået til')).toBeTruthy();
    fireEvent.blur(pw);
    expect(screen.queryByText('Caps Lock er slået til')).toBeNull();
  });

  it('ryster igen ved hvert forkert forsøg og viser "Logget ind" ved succes', async () => {
    auth.login.mockResolvedValueOnce({ error: { message: 'Invalid login credentials' } });
    const { container } = renderForm();
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'kasper@polygon.dk' } });
    fireEvent.change(screen.getByLabelText('common.password'), { target: { value: 'forkert' } });
    fireEvent.click(screen.getByRole('button', { name: /login.button/ }));
    const form = container.querySelector('form')!;
    await waitFor(() => expect(form.className).toContain('login-shake'));
    await waitFor(() => expect(form.className).not.toContain('login-shake'));

    auth.login.mockResolvedValueOnce({ error: null });
    fireEvent.change(screen.getByLabelText('common.password'), { target: { value: 'rigtig' } });
    fireEvent.click(screen.getByRole('button', { name: /login.button/ }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Logget ind/ })).toBeDisabled());
  });
});
