import React, { useEffect } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { haptic } from '@/lib/motion';

/** How long the celebration stays (the animation itself is shorter). */
export const CELEBRATION_MS = 2200;
const DOTS = 14;

/**
 * En lille fejring (fx når en dag eller hele ugen er publiceret, eller indbo er afleveret): et flueben der fjedrer og prikker i
 * Polygon-blå, der spreder sig. Ved "Reducer bevægelse" vises kun fluebenet og teksten.
 */
const Celebration: React.FC<{ message: string | null; onDone: () => void }> = ({ message, onDone }) => {
  useEffect(() => {
    if (!message) return;
    haptic('success');
    const id = window.setTimeout(onDone, CELEBRATION_MS);
    return () => window.clearTimeout(id);
  }, [message, onDone]);
  if (!message) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[28%] z-[90] flex justify-center" role="status" aria-live="polite">
      <div className="facet-celebrate relative flex flex-col items-center gap-2">
        <span aria-hidden className="absolute left-1/2 top-7 h-0 w-0">
          {Array.from({ length: DOTS }, (_, i) => (
            <span key={i} className="facet-confetti" style={{ ['--a' as string]: `${(360 / DOTS) * i}deg`, ['--d' as string]: `${54 + (i % 3) * 14}px`, ['--s' as string]: `${i % 2 ? 6 : 8}px` }} />
          ))}
        </span>
        <span className="facet-glass facet-pop flex h-14 w-14 items-center justify-center rounded-full text-success-soft-foreground shadow-flydende">
          <CheckCircle2 aria-hidden className="h-8 w-8" />
        </span>
        <span className="facet-glass rounded-full px-4 py-1.5 font-display text-sm font-bold text-foreground shadow-flydende">{message}</span>
      </div>
    </div>
  );
};

export default Celebration;
