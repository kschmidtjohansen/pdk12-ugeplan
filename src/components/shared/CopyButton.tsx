import React, { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { haptic } from '@/lib/motion';

interface CopyButtonProps {
  /** The text to copy, or a function that builds it when pressed. */
  value: string | (() => string);
  label: string;
  copiedLabel?: string;
  onCopied?: () => void;
  onFailed?: () => void;
  className?: string;
}

/** Kopiér-knap, der skifter til et flueben og "Kopieret" et øjeblik, når teksten er kopieret. */
const CopyButton: React.FC<CopyButtonProps> = ({ value, label, copiedLabel = 'Kopieret', onCopied, onFailed, className }) => {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(id);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(typeof value === 'function' ? value() : value);
      setCopied(true);
      haptic('tap');
      onCopied?.();
    } catch {
      onFailed?.();
    }
  };

  return (
    <Button type="button" variant="outline" size="sm" onClick={() => void copy()}
      className={cn('min-w-[8.5rem] transition-colors duration-200 ease-facet', copied && 'border-success/40 bg-success-soft text-success-soft-foreground hover:bg-success-soft', className)}>
      {copied ? <Check key="ok" className="facet-pop h-4 w-4" aria-hidden /> : <Copy key="copy" className="h-4 w-4" aria-hidden />}
      <span aria-live="polite">{copied ? copiedLabel : label}</span>
    </Button>
  );
};

export default CopyButton;
