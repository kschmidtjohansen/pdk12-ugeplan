import React, { useEffect, useState } from 'react';
import { isNewSince, markSeen, readSeen } from '@/lib/whatsNewSeen';
import { format, parseISO } from 'date-fns';
import { da as daLocale } from 'date-fns/locale';
import { CalendarDays, Monitor, Package, ScanLine, Shield, Smartphone, Sparkles, Sun, Users, Car, LayoutDashboard } from 'lucide-react';
import { parseWhatsNew, type WhatsNewEntry } from '@/lib/whatsNew';
import ListSkeleton from '@/components/shared/ListSkeleton';
import { useTranslation } from '@/context/TranslationContext';

const iconFor = (title: string) => {
  const s = title.toLowerCase();
  if (s.includes('3d')) return ScanLine;
  if (s.includes('vagt')) return Shield;
  if (s.includes('skærm')) return Monitor;
  if (s.includes('lager')) return Package;
  if (s.includes('min dag') || s.includes('felten') || s.includes('mobil')) return Smartphone;
  if (s.includes('fridag') || s.includes('fravær') || s.includes('ferie')) return Sun;
  if (s.includes('medarbejder')) return Users;
  if (s.includes('bil')) return Car;
  if (s.includes('dashboard')) return LayoutDashboard;
  if (s.includes('ugeplan') || s.includes('kalender')) return CalendarDays;
  return Sparkles;
};

/** Lærredets "Hvad er nyt": the newest CHANGELOG.md entries as cards. The file is loaded only when this tab opens. */
const WhatsNewList: React.FC = () => {
  const { currentLanguage } = useTranslation();
  const [entries, setEntries] = useState<WhatsNewEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  // What was new since last time is read once, then the newest date is remembered for next visit.
  const [seen] = useState(readSeen);
  useEffect(() => { if (entries?.length) markSeen(entries[0].date); }, [entries]);

  useEffect(() => {
    let alive = true;
    import('../../../CHANGELOG.md?raw')
      .then((m) => { if (alive) setEntries(parseWhatsNew(m.default, 30)); })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, []);

  if (failed) return <p className="text-sm text-muted-foreground">{currentLanguage === 'en' ? 'Could not load the news.' : 'Nyhederne kunne ikke hentes.'}</p>;
  if (!entries) return <ListSkeleton variant="card" rowCount={3} />;

  return (
    <ol className="facet-news-rail relative flex max-w-3xl flex-col gap-3 pl-6">
      {entries.map((e, i) => {
        const Icon = iconFor(e.title);
        const isNew = isNewSince(e.date, seen);
        return (
          <li key={`${e.date}-${i}`} data-new={isNew ? 'true' : undefined} className="facet-news-item facet-card relative grid overflow-visible sm:grid-cols-[8.5rem_minmax(0,1fr)]">
            <span aria-hidden className="facet-news-dot" />
            <div aria-hidden className="facet-news-art hidden items-center justify-center sm:flex">
              <span className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-card text-primary-strong shadow-flydende">
                <Icon className="h-5 w-5" />
              </span>
            </div>
            <div className="flex flex-col gap-1 px-5 py-4">
              <span className="flex items-center gap-2">
              {isNew && <span className="facet-new-badge rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-primary-foreground">{currentLanguage === 'en' ? 'New' : 'Nyt'}</span>}
              <time dateTime={e.date} className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                {format(parseISO(e.date), e.date.startsWith(String(new Date().getFullYear())) ? 'd. MMMM' : 'd. MMMM yyyy', { locale: currentLanguage === 'en' ? undefined : daLocale })}
              </time>
              </span>
              <h2 className="font-display text-lg font-bold leading-tight tracking-tight text-foreground">{e.title}</h2>
              {e.summary && <p className="line-clamp-2 text-sm text-muted-foreground">{e.summary}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
};

export default WhatsNewList;
