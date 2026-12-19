import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, RefreshCw, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/context/TranslationContext';
import { cn } from '@/lib/utils';

export const BACK_ONLINE_MS = 2500;

/**
 * Forbindelsesbanner. Uden net glider et banner ned øverst, men appen kan stadig bruges, så
 * Min Dag kan vise de gemte opgaver ("kældertilstand"). Når nettet kommer igen, står
 * "Forbindelsen er tilbage" et øjeblik og glider væk.
 */
const OfflineFallback = () => {
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [backOnline, setBackOnline] = useState(false);
  const [checking, setChecking] = useState(false);
  const wasOffline = useRef(isOffline);

  let language: 'da' | 'en' = 'da';
  try {
    const { currentLanguage } = useTranslation();
    language = (currentLanguage === 'en' ? 'en' : 'da');
  } catch {
    // Translation provider may not be ready — default to Danish
  }

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // "Back online" only after having been offline, and only for a moment.
  useEffect(() => {
    if (isOffline) { wasOffline.current = true; setBackOnline(false); return; }
    if (!wasOffline.current) return;
    wasOffline.current = false;
    setBackOnline(true);
    const id = window.setTimeout(() => setBackOnline(false), BACK_ONLINE_MS);
    return () => window.clearTimeout(id);
  }, [isOffline]);

  const handleRetry = async () => {
    setChecking(true);
    try {
      // Small no-store HEAD request to confirm real connectivity
      await fetch(`${window.location.origin}/favicon.ico?_=${Date.now()}`, {
        method: 'HEAD',
        cache: 'no-store',
      });
      setIsOffline(false);
    } catch {
      setIsOffline(true);
    } finally {
      setChecking(false);
    }
  };

  const t = {
    da: {
      title: 'Du er offline',
      desc: 'Du ser det, der er gemt. Ændringer gemmes ikke, før forbindelsen er tilbage.',
      retry: 'Prøv igen',
      checking: 'Tjekker…',
      back: 'Forbindelsen er tilbage',
    },
    en: {
      title: 'You are offline',
      desc: 'You are seeing what was saved. Changes are not saved until you are back online.',
      retry: 'Try again',
      checking: 'Checking…',
      back: 'You are back online',
    },
  }[language];

  if (!isOffline && !backOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-0 z-[9999] flex justify-center px-3 pt-[calc(0.5rem+env(safe-area-inset-top))]"
    >
      <div
        key={isOffline ? 'offline' : 'online'}
        className={cn(
          'facet-net-banner pointer-events-auto flex w-full max-w-lg items-center gap-3 rounded-panel border px-3 py-2 shadow-flydende',
          isOffline ? 'border-warning/40 bg-warning-soft text-warning-soft-foreground' : 'facet-net-back border-success/40 bg-success-soft text-success-soft-foreground',
        )}
      >
        <span aria-hidden className="facet-pop flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-card/70">
          {isOffline ? <WifiOff className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
        </span>
        <span className="min-w-0 flex-1 text-sm">
          <span className="block font-semibold">{isOffline ? t.title : t.back}</span>
          {isOffline && <span className="block text-xs opacity-90">{t.desc}</span>}
        </span>
        {isOffline && (
          <Button onClick={handleRetry} disabled={checking} size="sm" variant="secondary" className="min-h-11 shrink-0 rounded-full">
            <RefreshCw className={cn('mr-1.5 h-4 w-4', checking && 'animate-spin')} aria-hidden />
            {checking ? t.checking : t.retry}
          </Button>
        )}
      </div>
    </div>
  );
};

export default OfflineFallback;
