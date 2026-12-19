import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { useTranslation } from '@/context/TranslationContext';
import { Button } from '@/components/ui/button';
import { Home, ArrowLeft, MapPinOff } from 'lucide-react';

/** 404 i Facet: et kort i glas med en nål, der leder, adressen man prøvede, og vejen hjem. */
const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useTranslation();

  useEffect(() => {
    if (import.meta.env.DEV) console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  return (
    <main className="facet-canvas facet-glow flex min-h-dvh items-center justify-center p-6">
      <section aria-labelledby="nf-title" className="facet-flow facet-card w-full max-w-md px-6 py-10 text-center">
        <div className="facet-empty-icon mx-auto" aria-hidden>
          <MapPinOff className="facet-search h-8 w-8" />
        </div>
        <p className="mt-5 font-display text-6xl font-bold tracking-tight text-primary-strong" aria-hidden>404</p>
        <h1 id="nf-title" className="mt-2 font-display text-xl font-bold text-foreground">
          {t('common.pageNotFound') || 'Page Not Found'}
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {t('common.pageNotFoundDescription') || 'The page you are looking for does not exist or has been moved.'}
        </p>
        <p className="mx-auto mt-3 inline-block max-w-full truncate rounded-full bg-muted px-3 py-1 font-mono text-xs text-muted-foreground">
          {location.pathname}
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button onClick={() => navigate('/dashboard')} className="facet-field-btn min-h-11">
            <Home className="h-4 w-4" aria-hidden />
            {t('common.goHome') || 'Go to Dashboard'}
          </Button>
          <Button onClick={() => navigate(-1)} variant="secondary" className="facet-field-btn min-h-11">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            {t('common.goBack') || 'Go Back'}
          </Button>
        </div>
      </section>
    </main>
  );
};

export default NotFound;
