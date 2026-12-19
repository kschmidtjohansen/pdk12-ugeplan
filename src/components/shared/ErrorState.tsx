import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/context/TranslationContext';

interface ErrorStateProps {
  /** Short headline. Defaults to the shared "could not load data" text. */
  title?: string;
  /** Optional detail line (e.g. the error message). */
  description?: string;
  /** When provided, a retry button is rendered. */
  onRetry?: () => void;
  /** Disables the retry button and shows the retrying label. */
  retrying?: boolean;
  className?: string;
}

/**
 * Shared error state for data-heavy pages.
 * Keeps "no data" (EmptyState) and "load failed" visually distinct.
 */
const ErrorState: React.FC<ErrorStateProps> = ({
  title,
  description,
  onRetry,
  retrying = false,
  className,
}) => {
  const { t } = useTranslation();

  return (
    <div
      role="alert"
      className={`facet-rise flex flex-col items-center justify-center gap-3 rounded-card border border-destructive/30 bg-destructive-soft/60 px-4 py-10 text-center ${className ?? ''}`}
    >
      <span aria-hidden="true" className="facet-shake flex h-14 w-14 items-center justify-center rounded-[1.1rem] bg-card text-destructive shadow-flade">
        <AlertTriangle className="h-7 w-7" />
      </span>
      <div className="space-y-1">
        <h3 className="font-display text-base font-semibold text-foreground">
          {title || t('common.errorLoadingData')}
        </h3>
        {description && (
          <p className="text-sm text-muted-foreground break-words max-w-md">{description}</p>
        )}
      </div>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry} disabled={retrying} className="min-h-11 rounded-full">
          <RefreshCw className={`h-4 w-4 mr-2 ${retrying ? 'animate-spin' : ''}`} aria-hidden="true" />
          {retrying ? t('common.retrying') : t('common.retry')}
        </Button>
      )}
    </div>
  );
};

export default ErrorState;
