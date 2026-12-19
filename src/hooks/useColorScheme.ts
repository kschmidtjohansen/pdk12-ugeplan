import { useCallback, useEffect, useState } from 'react';

export type ColorScheme = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'color_scheme';

export const getStoredColorScheme = (): ColorScheme => {
  if (typeof window === 'undefined') return 'system';
  const stored = localStorage.getItem(STORAGE_KEY) as ColorScheme | null;
  if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
  return 'system';
};

export const applyColorScheme = (scheme: ColorScheme) => {
  if (typeof window === 'undefined') return;
  const isDark =
    scheme === 'dark' ||
    (scheme === 'system' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', isDark);
};

// Where the user last pressed, so the new theme can spread from there.
let lastPress = { x: 0, y: 0 };
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', e => { lastPress = { x: e.clientX, y: e.clientY }; }, { capture: true, passive: true });
}

type DocWithVT = Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };

/**
 * Skifter tema med en cirkel, der breder sig fra der, hvor man trykkede (View Transitions).
 * Uden understøttelse, ved "Reducer bevægelse" eller hvis temaet ikke ændrer sig, skiftes der bare.
 */
export const applyColorSchemeAnimated = (scheme: ColorScheme) => {
  const doc = document as DocWithVT;
  const wasDark = document.documentElement.classList.contains('dark');
  const willBeDark = scheme === 'dark' || (scheme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (wasDark === willBeDark || reduce || typeof doc.startViewTransition !== 'function') {
    applyColorScheme(scheme);
    return;
  }
  const root = document.documentElement;
  const r = Math.hypot(Math.max(lastPress.x, window.innerWidth - lastPress.x), Math.max(lastPress.y, window.innerHeight - lastPress.y));
  root.style.setProperty('--vt-x', `${lastPress.x}px`);
  root.style.setProperty('--vt-y', `${lastPress.y}px`);
  root.style.setProperty('--vt-r', `${Math.ceil(r)}px`);
  root.classList.add('facet-theme-vt');
  doc.startViewTransition(() => applyColorScheme(scheme)).finished.finally(() => root.classList.remove('facet-theme-vt'));
};

export const useColorScheme = () => {
  const [scheme, setSchemeState] = useState<ColorScheme>(() => getStoredColorScheme());

  const setScheme = useCallback((next: ColorScheme) => {
    localStorage.setItem(STORAGE_KEY, next);
    applyColorSchemeAnimated(next);
    setSchemeState(next);
  }, []);

  useEffect(() => {
    if (scheme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => applyColorScheme('system');
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [scheme]);

  return { scheme, setScheme };
};
