import { useEffect, useState } from 'react';
import { usePresence } from '@/hooks/ui/usePresence';
import { shareLeft, timeLeft } from '@/lib/timeLeft';
import { haptic } from '@/lib/motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { format } from 'date-fns';
import { da, enUS } from 'date-fns/locale';
import { Phone, Car, ArrowLeftRight, X, CheckCircle2 } from 'lucide-react';
import { useTranslation } from '@/context/TranslationContext';
import { useDutyActions } from '@/hooks/duty/useDutyActions';
import type { DutySwapRequestWithDuty } from '@/hooks/duty/useDutySwapRequests';

interface Props {
  incoming: DutySwapRequestWithDuty[];
  outgoing: DutySwapRequestWithDuty[];
  onChanged?: () => void;
}

export function PendingSwapOffers({ incoming, outgoing, onChanged }: Props) {
  const { t, currentLanguage } = useTranslation();
  const locale = currentLanguage === 'da' ? da : enUS;
  const { acceptSwapRequest, cancelSwapRequest, declineSwapRequest, loading } = useDutyActions(onChanged);
  const [alreadyTakenOpen, setAlreadyTakenOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<string | null>(null);
  const [declineTarget, setDeclineTarget] = useState<DutySwapRequestWithDuty | null>(null);
  // Accepted offers stay a moment with "Vagten er din" before they fold away.
  const [accepted, setAccepted] = useState<Set<string>>(() => new Set());
  const shownIncoming = usePresence(incoming, r => r.id, 1200);
  // The countdown to when an offer expires is redrawn every 30 seconds.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const id = window.setInterval(() => setNow(new Date()), 30_000); return () => window.clearInterval(id); }, []);
  const isDa = currentLanguage !== 'en';

  if (shownIncoming.length === 0 && outgoing.length === 0) return null;

  const dutyIcon = (type: string) =>
    type === 'skadeleder_vagt' ? <Phone className="h-4 w-4" /> : <Car className="h-4 w-4" />;
  const dutyLabel = (type: string) =>
    type === 'skadeleder_vagt' ? t('duty.skadelederVagt') : t('duty.kørevagt');

  const handleAccept = async (id: string) => {
    const result = await acceptSwapRequest(id);
    if (result.status === 'accepted') { setAccepted(prev => new Set(prev).add(id)); haptic('success'); }
    if (result.status === 'already_taken' || result.status === 'expired' || result.status === 'not_invited') {
      setAlreadyTakenOpen(true);
    }
  };

  const handleDecline = async () => {
    const req = declineTarget;
    setDeclineTarget(null);
    if (!req) return;
    await declineSwapRequest(req.id, {
      requesterId: req.requested_by,
      dutyType: req.duty?.duty_type,
      dutyDate: req.duty?.duty_date,
    });
  };


  return (
    <div className="space-y-3">
      {shownIncoming.map(({ item: req, leaving }, i) => {
        const duty = req.duty;
        if (!duty) return null;
        const dateStr = format(new Date(duty.duty_date), 'EEEE d. MMMM', { locale });
        const left = timeLeft(req.expires_at, now, isDa);
        const share = shareLeft(req.created_at, req.expires_at, now);
        const soon = left.minutes > 0 && left.minutes < 120;
        return (
          <section key={req.id} aria-label={t('duty.pendingSwapOffers')} data-done={leaving ? 'true' : undefined} aria-hidden={leaving || undefined} style={{ ['--i' as string]: i }}
            className="facet-action facet-rise facet-card relative flex flex-col gap-3 overflow-hidden p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5">
            {leaving && (
              <span className="facet-action-done absolute inset-0 z-10 flex items-center justify-center gap-2 bg-success-soft/90 text-sm font-semibold text-success-soft-foreground">
                <CheckCircle2 aria-hidden className="facet-pop h-5 w-5" />
                {accepted.has(req.id) ? (isDa ? 'Vagten er din' : 'The duty is yours') : (isDa ? 'Klaret' : 'Done')}
              </span>
            )}
            {/* Ring: how much of the offer's time is left; turns amber in the last two hours. */}
            <span aria-hidden className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-warning-soft text-warning-soft-foreground">
              <svg viewBox="0 0 44 44" className="absolute inset-0 h-full w-full -rotate-90">
                <circle cx="22" cy="22" r="19" fill="none" strokeWidth="2.5" className="stroke-warning/20" />
                <circle cx="22" cy="22" r="19" fill="none" strokeWidth="2.5" strokeLinecap="round" className={soon ? 'stroke-warning' : 'stroke-primary'}
                  style={{ strokeDasharray: 119.4, strokeDashoffset: 119.4 * (1 - share), transition: 'stroke-dashoffset 600ms var(--ease-facet)' }} />
              </svg>
              <ArrowLeftRight className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold text-foreground">{t('duty.pendingSwapOffers')}</h2>
              <p className="text-sm text-muted-foreground">
                {t('duty.swapOfferFrom', { name: req.requester?.name ?? '—' })} · {dutyLabel(duty.duty_type)} {dateStr}
              </p>
              <p className={`text-xs font-semibold ${soon ? 'text-warning-soft-foreground' : 'text-muted-foreground'}`}>
                {left.minutes > 0 ? `${isDa ? 'Udløber' : 'Expires'} ${left.text}` : (isDa ? 'Tilbuddet er udløbet' : 'The offer has expired')}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button className="rounded-full" onClick={() => handleAccept(req.id)} disabled={loading}>
                {t('duty.acceptSwap')}
              </Button>
              <Button variant="outline" className="rounded-full" onClick={() => setDeclineTarget(req)} disabled={loading}>
                {t('duty.declineSwap')}
              </Button>
            </div>
          </section>
        );
      })}

      {outgoing.length > 0 && (
        <Card className="facet-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <ArrowLeftRight className="h-4 w-4" />
              {t('duty.myOpenSwapOffers')}
              <Badge variant="secondary">{outgoing.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {outgoing.map((req) => {
              const duty = req.duty;
              if (!duty) return null;
              const dateStr = format(new Date(duty.duty_date), 'EEEE d. MMMM yyyy', { locale });
              return (
                <div
                  key={req.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg border bg-card"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <Badge variant="outline" className="gap-1">
                      {dutyIcon(duty.duty_type)}
                      {dutyLabel(duty.duty_type)}
                    </Badge>
                    <div className="min-w-0">
                      <p className="font-medium truncate">{dateStr}</p>
                      <p className="text-xs text-muted-foreground">
                        {req.candidate_ids.length} {req.candidate_ids.length === 1 ? 'kandidat' : 'kandidater'}
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setCancelTarget(req.id)}
                    disabled={loading}
                  >
                    <X className="h-4 w-4 mr-1" />
                    {t('duty.cancelSwapOffer')}
                  </Button>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      <AlertDialog open={alreadyTakenOpen} onOpenChange={setAlreadyTakenOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('duty.swapAlreadyTaken')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('duty.swapAlreadyTaken')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setAlreadyTakenOpen(false)}>
              OK
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={!!cancelTarget} onOpenChange={(o) => !o && setCancelTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('duty.cancelSwapTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('duty.cancelSwapDescription')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={async () => { const id = cancelTarget; setCancelTarget(null); if (id) await cancelSwapRequest(id); }}>
              {t('duty.cancelSwapOffer')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={!!declineTarget} onOpenChange={(o) => !o && setDeclineTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('duty.declineSwapTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('duty.declineSwapDescription')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDecline}>
              {t('duty.declineSwap')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

