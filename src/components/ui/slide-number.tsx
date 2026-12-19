import React, { useRef } from 'react';
import { cn } from '@/lib/utils';

/**
 * Et tal, der glider op (større) eller ned (mindre), når det skifter – fx ugenummeret.
 * `order` afgør retningen, når tallet "vender" (uge 52 → uge 1 er fremad).
 */
export const SlideNumber: React.FC<{ value: React.ReactNode; order: number; className?: string }> = ({ value, order, className }) => {
  // Direction of the last change; idempotent, so a second render of the same value keeps it.
  const last = useRef(order);
  const dirRef = useRef(0);
  if (order !== last.current) { dirRef.current = order > last.current ? 1 : -1; last.current = order; }
  const dir = dirRef.current;
  return (
    <span className={cn('inline-flex overflow-hidden align-bottom', className)}>
      <span key={order} className={cn('inline-block', dir > 0 && 'facet-num-up', dir < 0 && 'facet-num-down')}>{value}</span>
    </span>
  );
};
