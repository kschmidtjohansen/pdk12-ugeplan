import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Text clamped to three lines that glides open to its full height. */
const FoldText: React.FC<{ id: string; open: boolean; text: string }> = ({ id, open, text }) => {
  const ref = useRef<HTMLParagraphElement>(null);
  const [full, setFull] = useState<number | null>(null);
  useEffect(() => { if (open && ref.current) setFull(ref.current.scrollHeight); }, [open, text]);
  return (
    <p
      id={id}
      ref={ref}
      className={cn('facet-fold overflow-hidden whitespace-pre-line leading-normal', !open && 'line-clamp-3')}
      style={{ maxHeight: open ? (full ?? undefined) : '4.5em' }}
    >
      {text}
    </p>
  );
};

/** Long descriptions are folded to three lines and can be folded out on the card itself. */
const NOTE_FOLD_CHARS = 140;
const TaskNote: React.FC<{ id: string; text: string; open: boolean; onToggle: () => void; isDa: boolean }> = ({ id, text, open, onToggle, isDa }) => {
  const long = text.length > NOTE_FOLD_CHARS;
  if (!long) {
    return <p className="mx-[18px] mb-4 rounded-[14px] bg-muted/70 px-3 py-2.5 text-[13px] text-muted-foreground">{text}</p>;
  }
  const regionId = `note-${id}`;
  return (
    <div className="mx-[18px] mb-4 rounded-[14px] bg-muted/70 px-3 py-2.5 text-[13px] text-muted-foreground">
      <FoldText id={regionId} open={open} text={text} />
      <button
        type="button"
        aria-expanded={open}
        aria-controls={regionId}
        onClick={e => { e.stopPropagation(); onToggle(); }}
        className="mt-1.5 flex min-h-8 items-center gap-1 text-xs font-semibold text-primary-strong"
      >
        <ChevronRight aria-hidden className={cn('h-3.5 w-3.5 motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-facet', open && 'rotate-90')} />
        {open ? (isDa ? 'Vis mindre' : 'Show less') : (isDa ? 'Vis hele beskrivelsen' : 'Show full description')}
      </button>
    </div>
  );
};

export default TaskNote;
