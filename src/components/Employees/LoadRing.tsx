import React from 'react';
import { cn } from '@/lib/utils';

const R = 25;
const C = 2 * Math.PI * R;

/**
 * Ring om avataren: hvor meget af dagens normtid der er booket. Tegner sig op, når kortet vises.
 * Over 100 % (overarbejde) bliver ringen gul og lukket.
 */
const LoadRing: React.FC<{ percent: number; label: string; children: React.ReactNode; className?: string }> = ({ percent, label, children, className }) => {
  const p = Math.max(0, percent);
  const over = p > 100;
  const shown = Math.min(p, 100);
  return (
    <span role="img" aria-label={label} className={cn('relative inline-flex h-[54px] w-[54px] shrink-0 items-center justify-center', className)}>
      <svg aria-hidden viewBox="0 0 54 54" className="absolute inset-0 h-full w-full -rotate-90">
        <circle cx="27" cy="27" r={R} fill="none" strokeWidth="3" className="stroke-muted" />
        {shown > 0 && (
          <circle
            cx="27" cy="27" r={R} fill="none" strokeWidth="3" strokeLinecap="round"
            className={cn('facet-ring', over ? 'stroke-warning' : 'stroke-primary')}
            style={{ strokeDasharray: C, strokeDashoffset: C * (1 - shown / 100), ['--ring-from' as string]: C }}
          />
        )}
      </svg>
      {children}
    </span>
  );
};

export default LoadRing;
