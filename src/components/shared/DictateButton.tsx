import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, Square } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { transcribe, useAiStatus } from '@/lib/ai/aiClient';
import { formatDuration } from '@/lib/capture/plan';
import { haptic } from '@/lib/motion';
import { cn } from '@/lib/utils';

const MAX_MS = 3 * 60 * 1000;
const TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];

/**
 * "Indtal": optager en kort note og skriver den som dansk tekst (Røst på Polygons GPU-server).
 * Vises kun, når funktionen er slået til. Lyden gemmes ikke, hverken her eller på serveren.
 */
const DictateButton: React.FC<{ onText: (text: string) => void; className?: string; disabled?: boolean }> = ({ onText, className, disabled }) => {
  const { transcribe: enabled } = useAiStatus();
  const [state, setState] = useState<'idle' | 'recording' | 'working'>('idle');
  const [ms, setMs] = useState(0);
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<number>();

  useEffect(() => () => { window.clearInterval(timer.current); rec.current?.stream.getTracks().forEach(t => t.stop()); }, []);

  if (!enabled) return null;

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const type = TYPES.find(t => MediaRecorder.isTypeSupported(t));
      const r = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      const chunks: Blob[] = [];
      r.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      r.onstop = async () => {
        window.clearInterval(timer.current);
        stream.getTracks().forEach(t => t.stop());
        setState('working');
        try {
          const text = await transcribe(new Blob(chunks, { type: (type ?? 'audio/webm').split(';')[0] }));
          if (text) { onText(text); haptic('success'); } else toast.info('Der blev ikke hørt noget. Prøv igen tættere på telefonen.');
        } catch (e) {
          toast.error((e as Error).message);
        } finally {
          setState('idle');
        }
      };
      rec.current = r;
      r.start();
      const t0 = Date.now();
      setMs(0);
      setState('recording');
      haptic('tap');
      timer.current = window.setInterval(() => {
        const d = Date.now() - t0;
        setMs(d);
        if (d >= MAX_MS && r.state === 'recording') r.stop();
      }, 250);
    } catch {
      toast.error('Mikrofonen er ikke tilladt. Giv siden adgang i browserens indstillinger.');
    }
  };

  const stop = () => { if (rec.current?.state === 'recording') rec.current.stop(); };

  return (
    <Button type="button" size="sm" variant={state === 'recording' ? 'destructive' : 'ghost'} disabled={disabled || state === 'working'}
      onClick={() => (state === 'recording' ? stop() : void start())}
      aria-label={state === 'recording' ? 'Stop og skriv teksten' : 'Indtal en note'}
      className={cn('min-h-9 gap-1.5 px-2.5 transition-colors duration-200 ease-facet', className)}>
      {state === 'working' ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
        : state === 'recording' ? <Square aria-hidden className="h-3.5 w-3.5 fill-current" /> : <Mic aria-hidden className="h-4 w-4" />}
      <span aria-live="polite">
        {state === 'working' ? 'Skriver …' : state === 'recording' ? <span className="font-mono tabular-nums">{formatDuration(ms)}</span> : 'Indtal'}
      </span>
    </Button>
  );
};

export default DictateButton;
