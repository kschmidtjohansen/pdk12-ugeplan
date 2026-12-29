import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ArrowLeft, Camera, ChevronDown, Check, CloudUpload, Footprints, Info, RotateCcw, Ruler, ScanLine, Smartphone, Trash2 } from 'lucide-react';
import PageHeader from '@/components/Layout/PageHeader';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SlidingSegments } from '@/components/ui/sliding-segments';
import RecordingHud from '@/components/Capture/RecordingHud';
import CapturePlanView from '@/components/Capture/CapturePlanView';
import { readPlan } from '@/lib/capture/planView';
import { useScanAccessState, SCANS_ROUTE } from '@/hooks/useScanAccess';
import { useDepartment } from '@/context/DepartmentContext';
import { arSupported, startArRecording } from '@/lib/capture/arRecorder';
import { requestMotionPermission, startVideoRecording, type Recorder, type RecorderTick, type RecordingResult } from '@/lib/capture/videoRecorder';
import {
  formatBytes, formatDuration, MODE_TEXT, NOT_TO_SCALE, parseMeasure, pickCaptureMode, PURPOSE_TEXT, STATUS_TEXT,
  totalBytes, type CaptureManifest, type CaptureMode, type CapturePurpose, type CaptureStatus,
} from '@/lib/capture/plan';
import { WARNING_TEXT, type CaptureWarning } from '@/lib/capture/warnings';
import { deleteCapture, listCaptures, saveCapture, type StoredCapture } from '@/lib/capture/store';
import { captureBackendReady, listMyCaptures, listTours, uploadCapture } from '@/lib/capture/upload';
import { haptic } from '@/lib/motion';
import { cn } from '@/lib/utils';

const NEW_ADDRESS = '__new__';

type Step = 'prepare' | 'recording' | 'review' | 'upload';

const TIPS = [
  { icon: Smartphone, text: 'Hold telefonen lodret i brysthøjde med kameraet ud i rummet.' },
  { icon: Footprints, text: 'Gå roligt rundt langs væggene, ca. en meter fra dem.' },
  { icon: RotateCcw, text: 'Drej ikke rundt på stedet. Gå i en bue, når du vender.' },
  { icon: ScanLine, text: 'Tryk "Nyt rum", hver gang du går ind i et nyt rum.' },
];

/** Detects what this phone can do: AR (Chrome on Android), video (iPhone) or nothing. */
function useCaptureMode(): CaptureMode | null {
  const [mode, setMode] = useState<CaptureMode | null>(null);
  useEffect(() => {
    let live = true;
    void arSupported().then(xrAr => {
      if (!live) return;
      const camera = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';
      setMode(pickCaptureMode({ xrAr, camera, motion: typeof window !== 'undefined' && 'DeviceMotionEvent' in window }));
    });
    return () => { live = false; };
  }, []);
  return mode;
}

const StatusChip: React.FC<{ status: CaptureStatus | 'local' }> = ({ status }) => (
  <span className={cn('inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
    status === 'done' ? 'bg-success-soft text-success-soft-foreground'
      : status === 'failed' ? 'bg-destructive-soft text-destructive-soft-foreground'
        : status === 'local' ? 'bg-warning-soft text-warning-soft-foreground'
          : 'bg-muted text-muted-foreground')}>
    {status === 'local' ? 'Ikke uploadet' : STATUS_TEXT[status]}
  </span>
);

/**
 * Ny optagelse til plantegning og 3D, i telefonens browser: AR med dybde på Android (Chrome),
 * video med bevægelsessensorer på iPhone. Optagelsen gemmes på telefonen, til den er uploadet.
 */
const CapturePage: React.FC = () => {
  const access = useScanAccessState();
  const mode = useCaptureMode();
  const { selectedDepartment, selectedDepartmentId } = useDepartment();
  const qc = useQueryClient();

  const backend = useQuery({ queryKey: ['capture-backend'], queryFn: captureBackendReady, staleTime: 5 * 60 * 1000, retry: false });
  const tours = useQuery({ queryKey: ['capture-tours', selectedDepartmentId], queryFn: () => listTours(selectedDepartmentId), enabled: access === 'granted', staleTime: 60 * 1000 });
  const remote = useQuery({ queryKey: ['capture-mine'], queryFn: listMyCaptures, enabled: backend.data === true, refetchInterval: 30 * 1000 });
  const local = useQuery({ queryKey: ['capture-local'], queryFn: listCaptures });

  const [step, setStep] = useState<Step>('prepare');
  const [tourChoice, setTourChoice] = useState<string>('');
  const [address, setAddress] = useState('');
  const [purpose, setPurpose] = useState<CapturePurpose>('both');
  const [tick, setTick] = useState<RecorderTick>({ elapsedMs: 0, warning: null, detail: null });
  const [rooms, setRooms] = useState(0);
  const [stopping, setStopping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RecordingResult | null>(null);
  const [captureId, setCaptureId] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState('');
  const [measure, setMeasure] = useState('');
  const [measureLabel, setMeasureLabel] = useState('');
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState(false);
  const [toDelete, setToDelete] = useState<StoredCapture | null>(null);
  const [openPlan, setOpenPlan] = useState<string | null>(null);

  const recorder = useRef<Recorder | null>(null);
  const preview = useRef<HTMLVideoElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const lastWarning = useRef<CaptureWarning | null>(null);

  const tour = tours.data?.find(t => t.id === tourChoice) ?? null;
  const newAddress = tourChoice === NEW_ADDRESS;
  const ready = mode === 'ar' || mode === 'video';
  const canStart = ready && (!!tour || (newAddress && address.trim().length >= 4));
  const recMode: Exclude<CaptureMode, 'none'> = mode === 'ar' ? 'ar' : 'video';

  const onTick = useCallback((t: RecorderTick) => {
    if (t.warning && t.warning !== lastWarning.current) haptic('warning');
    lastWarning.current = t.warning;
    setTick(t);
  }, []);

  const stop = useCallback(async () => {
    const r = recorder.current;
    if (!r) return;
    setStopping(true);
    try {
      const res = await r.stop();
      setResult(res);
      setStep('review');
      haptic('success');
    } catch {
      setError('Optagelsen kunne ikke gemmes. Prøv igen.');
      setStep('prepare');
    } finally {
      recorder.current = null;
      setStopping(false);
    }
  }, []);

  const start = async () => {
    setError(null);
    setRooms(0);
    setTick({ elapsedMs: 0, warning: null, detail: null });
    setCaptureId(crypto.randomUUID());
    setStartedAt(new Date().toISOString());
    // iPhone only asks for the motion sensors inside the tap itself
    const motionAllowed = recMode === 'video' ? requestMotionPermission() : Promise.resolve(true);
    setStep('recording');
    // let the recording layer mount before the camera or AR session takes over
    await new Promise(r => requestAnimationFrame(() => r(null)));
    try {
      recorder.current = recMode === 'ar'
        ? await startArRecording({ overlay: overlay.current!, onTick, onAutoStop: () => void stop(), onEnded: () => { if (recorder.current) void stop(); } })
        : await startVideoRecording({ preview: preview.current!, motionAllowed, onTick, onAutoStop: () => void stop() });
    } catch (e) {
      const name = (e as { name?: string })?.name;
      setError(name === 'NotAllowedError' || name === 'SecurityError'
        ? 'Kameraet er ikke tilladt. Giv siden adgang til kameraet i browserens indstillinger, og prøv igen.'
        : (e as Error)?.message || 'Optagelsen kunne ikke starte.');
      setStep('prepare');
    }
  };

  useEffect(() => () => recorder.current?.cancel(), []);

  // the recorded video, playable in the review; released again when it is no longer shown
  const videoUrl = useMemo(() => (result && recMode === 'video' && result.files[0] ? URL.createObjectURL(result.files[0].blob) : null), [result, recMode]);
  useEffect(() => () => { if (videoUrl) URL.revokeObjectURL(videoUrl); }, [videoUrl]);

  const manifest = useMemo<CaptureManifest | null>(() => {
    if (!result || !captureId) return null;
    const known = recMode === 'video' ? parseMeasure(measure) : null;
    return {
      version: 1, id: captureId, mode: recMode, purpose, startedAt, durationMs: result.durationMs,
      knownMeasureM: known, knownMeasureLabel: known ? measureLabel.trim() || null : null,
      roomMarks: result.roomMarks,
      warningSeconds: Object.fromEntries(Object.entries(result.warningSeconds).map(([k, v]) => [k, Math.round(v ?? 0)])),
      device: { userAgent: navigator.userAgent, screen: `${screen.width}x${screen.height}@${window.devicePixelRatio}` },
      files: result.files.map(f => ({ name: f.name, type: f.type, size: f.blob.size })),
    };
  }, [result, captureId, recMode, purpose, startedAt, measure, measureLabel]);

  const runUpload = async (stored: StoredCapture) => {
    setStep('upload');
    setUploaded(false);
    setUploadError(null);
    setProgress({ done: 0, total: totalBytes(stored.manifest.files) });
    try {
      await uploadCapture(stored, (done, total) => setProgress({ done, total }));
      await deleteCapture(stored.id);
      setUploaded(true);
      haptic('success');
    } catch (e) {
      setUploadError((e as Error).message);
    } finally {
      void qc.invalidateQueries({ queryKey: ['capture-local'] });
      void qc.invalidateQueries({ queryKey: ['capture-mine'] });
    }
  };

  const keep = async (thenUpload: boolean) => {
    if (!manifest || !result) return;
    const stored: StoredCapture = {
      id: manifest.id, manifest, blobs: Object.fromEntries(result.files.map(f => [f.name, f.blob])),
      tourId: tour?.id ?? null, address: tour ? (tour.address || tour.title) : address.trim(), dept: selectedDepartmentId, savedAt: Date.now(),
    };
    try {
      await saveCapture(stored);
    } catch {
      if (!thenUpload) { setError('Telefonen har ikke plads til at gemme optagelsen.'); return; }
    }
    void qc.invalidateQueries({ queryKey: ['capture-local'] });
    if (thenUpload) await runUpload(stored);
    else { setResult(null); setStep('prepare'); }
  };

  const reset = () => { setResult(null); setProgress(null); setUploaded(false); setUploadError(null); setMeasure(''); setMeasureLabel(''); setStep('prepare'); };

  if (access === 'loading') return <div className="mx-4 h-64 animate-pulse rounded-panel bg-muted/40" aria-label="Indlæser" />;
  if (access === 'denied') {
    return (
      <div className="facet-card mx-auto mt-16 max-w-md p-6 text-center">
        <Camera className="mx-auto mb-3 h-6 w-6 text-muted-foreground" aria-hidden />
        <h1 className="text-lg font-semibold">Du har ikke adgang til 3D-scanninger</h1>
        <p className="mt-1 text-sm text-muted-foreground">Din rolle giver ikke adgang. Spørg en administrator.</p>
      </div>
    );
  }

  // ---------- Recording: full screen over the camera ----------
  if (step === 'recording') {
    return (
      <div ref={overlay} className={cn('fixed inset-0 z-[80]', recMode === 'video' ? 'bg-black' : 'bg-transparent')} role="region" aria-label="Optagelse">
        {recMode === 'video' && <video ref={preview} className="absolute inset-0 h-full w-full object-cover" playsInline muted />}
        <RecordingHud mode={recMode} elapsedMs={tick.elapsedMs} warning={tick.warning} detail={tick.detail} rooms={rooms} stopping={stopping}
          onRoom={() => { recorder.current?.markRoom(); setRooms(n => n + 1); haptic('tap'); }} onStop={() => void stop()} />
      </div>
    );
  }

  const localList = (local.data ?? []).filter(c => c.id !== captureId || step !== 'upload');
  const shownWarnings = result ? (Object.entries(result.warningSeconds) as [CaptureWarning, number][]).filter(([, s]) => s >= 1) : [];

  return (
    <div className="mx-auto w-full max-w-2xl px-3 pb-28 sm:px-6">
      <Link to={SCANS_ROUTE} className="mb-3 inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft aria-hidden className="h-4 w-4" />3D-scanninger
      </Link>
      <PageHeader title="Ny optagelse" eyebrow={selectedDepartment?.name} description="Til plantegning og 3D. Gå rummene igennem med telefonen." />

      {error && (
        <p role="alert" className="facet-shake mb-4 flex items-start gap-2 rounded-card bg-destructive-soft px-4 py-3 text-sm text-destructive-soft-foreground">
          <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />{error}
        </p>
      )}

      {step === 'prepare' && (
        <div className="space-y-4">
          <section className="facet-card facet-rise p-4" aria-labelledby="cap-phone">
            <h2 id="cap-phone" className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">Telefonen</h2>
            {mode === null ? <div className="mt-2 h-12 animate-pulse rounded-card bg-muted/50" /> : (
              <div className="mt-2 flex items-start gap-3">
                <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full', ready ? 'bg-primary/10 text-primary' : 'bg-warning-soft text-warning-soft-foreground')}>
                  {mode === 'ar' ? <ScanLine aria-hidden className="h-5 w-5" /> : mode === 'video' ? <Camera aria-hidden className="h-5 w-5" /> : <AlertTriangle aria-hidden className="h-5 w-5" />}
                </span>
                <div className="min-w-0">
                  <p className="font-semibold">{MODE_TEXT[mode].title}</p>
                  <p className="text-sm text-muted-foreground">{MODE_TEXT[mode].body}</p>
                </div>
              </div>
            )}
          </section>

          <section className="facet-card facet-rise space-y-3 p-4 [--i:1]" aria-labelledby="cap-where">
            <h2 id="cap-where" className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">Hvor</h2>
            <div className="space-y-1.5">
              <Label htmlFor="cap-tour">Rundvisning</Label>
              <Select value={tourChoice} onValueChange={setTourChoice}>
                <SelectTrigger id="cap-tour" className="min-h-11"><SelectValue placeholder={tours.isPending ? 'Henter rundvisninger …' : 'Vælg rundvisning'} /></SelectTrigger>
                <SelectContent>
                  {(tours.data ?? []).map(t => (
                    <SelectItem key={t.id} value={t.id}>{[t.address || t.title, t.reference && `sag ${t.reference}`].filter(Boolean).join(' · ') || 'Uden navn'}</SelectItem>
                  ))}
                  <SelectItem value={NEW_ADDRESS}>Ingen rundvisning endnu – skriv adressen</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {newAddress && (
              <div className="facet-rise space-y-1.5">
                <Label htmlFor="cap-address">Adresse</Label>
                <Input id="cap-address" className="min-h-11" value={address} onChange={e => setAddress(e.target.value)} placeholder="Fx Skovvej 12, 6000 Kolding" autoComplete="street-address" />
                <p className="text-xs text-muted-foreground">Rundvisningen oprettes, når optagelsen er behandlet.</p>
              </div>
            )}
          </section>

          <section className="facet-card facet-rise space-y-3 p-4 [--i:2]" aria-labelledby="cap-use">
            <h2 id="cap-use" className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">Brug til</h2>
            <SlidingSegments ariaLabel="Brug optagelsen til" value={purpose} onChange={(v) => setPurpose(v as CapturePurpose)}
              segments={(['both', 'plan', 'model'] as const).map(k => ({ key: k, label: PURPOSE_TEXT[k] }))} className="w-full justify-between [&>button]:flex-1 [&>button]:justify-center" />
            {purpose !== 'model' && (
              <p className="flex items-start gap-2 rounded-card bg-warning-soft px-3 py-2 text-xs text-warning-soft-foreground">
                <Ruler aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />{NOT_TO_SCALE}
              </p>
            )}
          </section>

          <section className="facet-card facet-rise p-4 [--i:3]" aria-labelledby="cap-how">
            <h2 id="cap-how" className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">Sådan optager du</h2>
            <ul className="mt-2 space-y-2.5">
              {TIPS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-3 text-sm"><Icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{text}</li>
              ))}
            </ul>
            <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground"><Info aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />Personer og andet personligt bliver sløret, før noget gemmes. Den rå optagelse slettes, når plantegning og 3D er lavet.</p>
          </section>

          <div className="fixed inset-x-0 bottom-[calc(72px+env(safe-area-inset-bottom))] z-30 border-t border-border/60 bg-background/90 px-4 py-3 backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:p-0">
            <Button size="lg" className="h-12 w-full text-base" disabled={!canStart} onClick={() => void start()}>
              {mode === 'ar' ? <ScanLine aria-hidden /> : <Camera aria-hidden />}Start optagelse
            </Button>
          </div>
        </div>
      )}

      {step === 'review' && result && manifest && (
        <div className="space-y-4">
          <section className="facet-card facet-rise p-4" aria-labelledby="cap-review">
            <h2 id="cap-review" className="font-semibold">Optagelsen er færdig</h2>
            <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-card bg-muted/50 p-2"><dt className="text-xs text-muted-foreground">Tid</dt><dd className="font-mono text-lg font-semibold tabular-nums">{formatDuration(result.durationMs)}</dd></div>
              <div className="rounded-card bg-muted/50 p-2"><dt className="text-xs text-muted-foreground">Rum</dt><dd className="font-mono text-lg font-semibold tabular-nums">{result.roomMarks.length + 1}</dd></div>
              <div className="rounded-card bg-muted/50 p-2"><dt className="text-xs text-muted-foreground">Størrelse</dt><dd className="font-mono text-lg font-semibold tabular-nums">{formatBytes(totalBytes(manifest.files))}</dd></div>
            </dl>
            {videoUrl && <video src={videoUrl} controls playsInline muted className="mt-3 aspect-video w-full rounded-card bg-black object-contain" />}
            {recMode === 'ar' && (
              <p className="mt-3 text-sm text-muted-foreground">
                {manifest.files.filter(f => f.name.startsWith('frames/')).length} billeder og {manifest.files.some(f => f.name === 'depth.bin' && f.size > 0) ? 'dybdemålinger' : 'ingen dybdemålinger'} gemt.
              </p>
            )}
            {shownWarnings.length > 0 && (
              <ul className="mt-3 space-y-1 text-sm">
                {shownWarnings.map(([w, s]) => <li key={w} className="flex justify-between gap-3"><span>{WARNING_TEXT[w]}</span><span className="font-mono tabular-nums text-muted-foreground">{Math.round(s)} s</span></li>)}
              </ul>
            )}
          </section>

          {recMode === 'video' && purpose !== 'model' && (
            <section className="facet-card facet-rise space-y-3 p-4 [--i:1]" aria-labelledby="cap-measure">
              <h2 id="cap-measure" className="font-semibold">Ét kendt mål (anbefalet)</h2>
              <p className="text-sm text-muted-foreground">Mål fx bredden på en dør med en tommestok. Uden et kendt mål bliver plantegningen kun i omtrentlige mål.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="cap-m">Mål</Label>
                  <Input id="cap-m" inputMode="decimal" className="min-h-11" value={measure} onChange={e => setMeasure(e.target.value)} placeholder="Fx 0,80 m" aria-invalid={!!measure && !parseMeasure(measure)} />
                  {measure && !parseMeasure(measure) && <p className="text-xs text-destructive">Skriv målet i meter eller cm, fx 0,80 eller 80 cm.</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cap-ml">Hvad har du målt?</Label>
                  <Input id="cap-ml" className="min-h-11" value={measureLabel} onChange={e => setMeasureLabel(e.target.value)} placeholder="Fx døren til køkkenet" />
                </div>
              </div>
            </section>
          )}

          {backend.data === false && (
            <p className="flex items-start gap-2 rounded-card bg-muted px-4 py-3 text-sm text-muted-foreground">
              <Info aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />Upload er ikke slået til endnu. Gem optagelsen på telefonen; den kan sendes, når upload er klar.
            </p>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            {backend.data === true && <Button size="lg" className="h-12 flex-1" onClick={() => void keep(true)}><CloudUpload aria-hidden />Send til behandling</Button>}
            <Button size="lg" variant={backend.data === true ? 'outline' : 'default'} className={cn('h-12', backend.data !== true && 'flex-1')} onClick={() => void keep(false)}>Gem på telefonen</Button>
            <Button size="lg" variant="ghost" className="h-12" onClick={reset}><RotateCcw aria-hidden />Optag igen</Button>
          </div>
        </div>
      )}

      {step === 'upload' && progress && (
        <section className="facet-card facet-rise space-y-4 p-5 text-center" aria-live="polite">
          {uploaded ? (
            <>
              <span className="facet-pop mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success-soft text-success-soft-foreground"><Check aria-hidden className="h-7 w-7" /></span>
              <div>
                <h2 className="text-lg font-semibold">Sendt til behandling</h2>
                <p className="mt-1 text-sm text-muted-foreground">Du kan lukke siden. Status står under "Dine optagelser".</p>
              </div>
              <Button variant="outline" onClick={reset}>Ny optagelse</Button>
            </>
          ) : (
            <>
              <h2 className="text-lg font-semibold">{uploadError ? 'Uploaden blev afbrudt' : 'Uploader …'}</h2>
              <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((progress.done / Math.max(1, progress.total)) * 100)}>
                <div className="h-full rounded-full bg-primary transition-[width] duration-320 ease-facet" style={{ width: `${(progress.done / Math.max(1, progress.total)) * 100}%` }} />
              </div>
              <p className="font-mono text-sm tabular-nums text-muted-foreground">{formatBytes(progress.done)} af {formatBytes(progress.total)}</p>
              {uploadError ? (
                <>
                  <p className="text-sm text-destructive">{uploadError}</p>
                  <p className="text-xs text-muted-foreground">Optagelsen er gemt på telefonen og fortsætter, hvor den slap.</p>
                </>
              ) : <p className="text-xs text-muted-foreground">Hold siden åben, til uploaden er færdig.</p>}
            </>
          )}
        </section>
      )}

      {step !== 'upload' && step !== 'review' && (localList.length > 0 || (remote.data?.length ?? 0) > 0) && (
        <section className="mt-8" aria-labelledby="cap-mine">
          <h2 id="cap-mine" className="mb-2 text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">Dine optagelser</h2>
          <ul className="facet-card divide-y divide-border/60">
            {localList.map(c => (
              <li key={c.id} className="space-y-2.5 px-4 py-3">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{c.address || 'Uden adresse'}</p>
                    <p className="text-xs text-muted-foreground">{MODE_TEXT[c.manifest.mode].title} · {formatDuration(c.manifest.durationMs)} · {formatBytes(totalBytes(c.manifest.files))}</p>
                  </div>
                  <StatusChip status="local" />
                </div>
                <div className="flex gap-2">
                  <Button size="sm" className="min-h-10 flex-1" disabled={backend.data !== true} onClick={() => void runUpload(c)}>
                    <CloudUpload aria-hidden />{backend.data === true ? 'Fortsæt upload' : 'Upload er ikke slået til endnu'}
                  </Button>
                  <Button size="icon" variant="ghost" className="h-10 w-10" aria-label={`Slet optagelsen af ${c.address || 'uden adresse'}`}
                    onClick={() => setToDelete(c)}>
                    <Trash2 aria-hidden />
                  </Button>
                </div>
              </li>
            ))}
            {(remote.data ?? []).map(c => {
              const plan = c.status === 'done' || c.plan_done ? readPlan(c.result?.plan) : null;
              const shown = openPlan === c.id;
              return (
                <li key={c.id} className="space-y-3 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{c.address || 'Uden adresse'}</p>
                      <p className="text-xs text-muted-foreground">
                        {MODE_TEXT[c.mode].title} · {PURPOSE_TEXT[c.purpose]} · {new Date(c.created_at).toLocaleDateString('da-DK', { day: 'numeric', month: 'short' })}
                        {c.status === 'failed' && c.error ? ` · ${c.error}` : ''}
                      </p>
                    </div>
                    <StatusChip status={c.status} />
                  </div>
                  {plan && (
                    <Button size="sm" variant="outline" className="min-h-10 w-full justify-between" aria-expanded={shown} onClick={() => setOpenPlan(shown ? null : c.id)}>
                      {shown ? 'Skjul plantegning' : 'Vis plantegning'}
                      <ChevronDown aria-hidden className={cn('transition-transform duration-200 ease-facet', shown && 'rotate-180')} />
                    </Button>
                  )}
                  {plan && shown && <CapturePlanView plan={plan} address={c.address} />}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <AlertDialog open={!!toDelete} onOpenChange={open => { if (!open) setToDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Slet optagelsen fra telefonen?</AlertDialogTitle>
            <AlertDialogDescription>Optagelsen af {toDelete?.address || 'uden adresse'} er ikke uploadet. Den kan ikke gendannes.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Behold</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { const id = toDelete?.id; setToDelete(null); if (id) void deleteCapture(id).then(() => qc.invalidateQueries({ queryKey: ['capture-local'] })); }}>
              Slet
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default CapturePage;
