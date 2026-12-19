import React, { useState, useRef, ReactNode } from 'react';
import { ArrowDown, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export const PULL_THRESHOLD = 80; // Pixels (after resistance) to pull before triggering refresh
const PULL_MAX = 120;

/** Rubber band: the further you pull, the less it moves (feels like iOS), never past PULL_MAX. */
export const pullResistance = (raw: number): number =>
  raw <= 0 ? 0 : Math.round(PULL_MAX * (1 - Math.exp(-raw / (PULL_MAX * 1.1))));
import { useIsMobile } from '@/hooks/use-mobile';
import { useTranslation } from '@/context/TranslationContext';

interface PullToRefreshProps {
  onRefresh: () => Promise<void>;
  children: ReactNode;
  disabled?: boolean;
}

export const PullToRefresh: React.FC<PullToRefreshProps> = ({ 
  onRefresh, 
  children,
  disabled = false 
}) => {
  const [isPulling, setIsPulling] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const startY = useRef(0);
  const isMobile = useIsMobile();
  const { t } = useTranslation();

  // Only enable on mobile
  if (!isMobile || disabled) {
    return <>{children}</>;
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    // Skip if touch originates inside a Drawer, overlay, or dialog
    const target = e.target as HTMLElement;
    if (target.closest('[data-vaul-drawer]') || target.closest('[data-vaul-overlay]') || target.closest('[role="dialog"]')) {
      return;
    }
    if (window.scrollY === 0) {
      startY.current = e.touches[0].clientY;
      setIsPulling(true);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isPulling || isRefreshing || window.scrollY > 0) return;

    const currentY = e.touches[0].clientY;
    const distance = currentY - startY.current;

    setPullDistance(pullResistance(distance));
  };

  const handleTouchEnd = async () => {
    if (!isPulling || isRefreshing) return;

    if (pullDistance >= PULL_THRESHOLD) {
      setIsRefreshing(true);
      try {
        await onRefresh();
      } catch (error) {
        if (import.meta.env.DEV) console.error('Refresh failed:', error);
      }
      setIsRefreshing(false);
    }

    setIsPulling(false);
    setPullDistance(0);
  };

  const pullPercentage = Math.min((pullDistance / PULL_THRESHOLD) * 100, 100);
  const ready = pullPercentage >= 100;
  const RING = 2 * Math.PI * 15;

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="relative"
    >
      {/* Pull indicator: a glass ring that fills as you pull, the arrow turns when you can let go */}
      {(isPulling || isRefreshing) && (pullDistance > 0 || isRefreshing) && (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-50 flex flex-col items-center gap-1"
          style={{ transform: `translateY(${isRefreshing ? 12 : Math.max(pullDistance - 44, 0)}px)`, opacity: isRefreshing ? 1 : Math.min(1, pullPercentage / 60) }}
          role="status"
        >
          <span className={cn('facet-ptr relative', ready && !isRefreshing && 'facet-pop')}>
            <svg aria-hidden viewBox="0 0 36 36" className="absolute inset-0 h-full w-full -rotate-90">
              <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="2.5" />
              {!isRefreshing && (
                <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
                  strokeDasharray={RING} strokeDashoffset={RING * (1 - pullPercentage / 100)} />
              )}
            </svg>
            {isRefreshing
              ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              : <ArrowDown aria-hidden className={cn('h-4 w-4 motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-facet', ready && 'rotate-180')} />}
          </span>
          <span className="text-xs font-medium text-muted-foreground">
            {isRefreshing ? t('common.updating') : ready ? t('ui.releaseToRefresh') : t('ui.pullDown')}
          </span>
        </div>
      )}

      {/* Content follows the finger; no transform at rest, so fixed elements inside keep working */}
      <div
        style={{
          transform: pullDistance > 0 && !isRefreshing ? `translateY(${pullDistance}px)` : undefined,
          transition: isPulling ? 'none' : 'transform var(--dur-slow) var(--ease-facet)',
        }}
      >
        {children}
      </div>
    </div>
  );
};
