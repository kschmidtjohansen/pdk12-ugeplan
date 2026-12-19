import React, { useEffect, useRef, useState } from 'react';
import { Bell, BellOff, Trash2, Loader2 } from 'lucide-react';
import EmptyState from '@/components/shared/EmptyState';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow, isToday, isThisWeek } from 'date-fns';
import { useDateLocale } from '@/hooks/useDateLocale';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/context/NotificationContext';
import { NotificationType } from '@/types/notification';
import { safeNotificationLink } from '@/utils/notificationDelivery';
import { useTranslation } from '@/context/TranslationContext';

const PAGE_SIZE = 20;

type Row = NotificationType;

const fetchPage = async (userId: string, pageIndex: number): Promise<Row[]> => {
  const from = pageIndex * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .range(from, to);
  if (error) throw error;
  return (data ?? []).map((n) => ({
    id: n.id,
    type: n.type,
    title: n.title,
    message: n.message,
    link: n.link ?? undefined,
    read: n.read,
    date: new Date(n.created_at),
  }));
};

const groupNotifications = (rows: Row[]) => {
  const today: Row[] = [];
  const week: Row[] = [];
  const older: Row[] = [];
  for (const r of rows) {
    if (isToday(r.date)) today.push(r);
    else if (isThisWeek(r.date, { weekStartsOn: 1 })) week.push(r);
    else older.push(r);
  }
  return { today, week, older };
};

const LEAVE_MS = 240;

const NotificationsDrawer: React.FC = () => {
  const { user } = useAuth();
  const { unreadCount, markAsRead, markAllAsRead, deleteNotification } = useNotifications();
  const navigate = useNavigate();
  const { t, currentLanguage } = useTranslation();
  const da = currentLanguage === 'da';
  const dateLocale = useDateLocale();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const userId = user?.id;
  const queryKey = ['notifications', 'infinite', userId];

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    refetch,
    isError,
  } = useInfiniteQuery({
    queryKey,
    enabled: !!userId && open,
    initialPageParam: 0,
    queryFn: ({ pageParam }) => { if (!userId) return Promise.resolve([]); return fetchPage(userId, pageParam as number); },
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length === PAGE_SIZE ? allPages.length : undefined,
  });

  // Refetch when opening to pick up newly-arrived notifications.
  useEffect(() => {
    if (open && userId) refetch();
  }, [open, userId, refetch]);

  // Intersection observer for infinite scroll.
  useEffect(() => {
    if (!sentinelRef.current || !hasNextPage) return;
    const el = sentinelRef.current;
    const obs = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !isFetchingNextPage) fetchNextPage();
    }, { rootMargin: '100px' });
    obs.observe(el);
    return () => obs.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, data]);

  const rows: Row[] = Array.from(new Map((data?.pages.flat() ?? []).map(n => [n.id, n])).values());
  const groups = groupNotifications(rows);

  const invalidate = () => queryClient.invalidateQueries({ queryKey });

  const handleRowClick = async (n: Row) => {
    if (!n.read) {
      await markAsRead(n.id);
      invalidate();
    }
    const link = safeNotificationLink(n.link);
    if (link) {
      setOpen(false);
      navigate(link);
    }
  };

  // A deleted notification folds away first, then it is removed (straight away with "Reduce motion").
  // The bell rings once when new notifications arrive (not when they are read).
  const prevUnread = useRef(unreadCount);
  const [rings, setRings] = useState(0);
  useEffect(() => {
    if (unreadCount > prevUnread.current) setRings(r => r + 1);
    prevUnread.current = unreadCount;
  }, [unreadCount]);

  const [leaving, setLeaving] = useState<Set<string>>(() => new Set());
  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setLeaving(prev => new Set(prev).add(id));
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduce) await new Promise(r => setTimeout(r, LEAVE_MS));
    try {
      await deleteNotification(id);
      invalidate();
    } finally {
      setLeaving(prev => { const next = new Set(prev); next.delete(id); return next; });
    }
  };

  const handleMarkAll = async () => {
    await markAllAsRead();
    invalidate();
  };

  const renderRow = (n: Row) => (
    <div
      key={n.id}
      data-leaving={leaving.has(n.id) ? 'true' : undefined}
      className={cn('facet-notice w-full text-left flex items-start gap-3 p-3 rounded-card transition-[background-color,box-shadow,opacity] duration-200 ease-facet group hover:bg-card hover:shadow-flade', !n.read && 'bg-sidebar-accent/60', n.read && 'opacity-80')}
    >
      <span
        className={cn(
          'mt-1.5 h-2 w-2 rounded-full shrink-0 transition-[background-color,box-shadow,transform] duration-320 ease-facet',
          !n.read && 'scale-110',
          n.read ? 'bg-muted-foreground/40' : 'bg-primary shadow-[0_0_8px_hsl(var(--primary)/0.8)]'
        )}
        aria-label={n.read ? t('ui.read') : t('ui.unread')}
      />
      <button type="button" onClick={() => void handleRowClick(n)} className="flex-1 min-w-0 min-h-11 whitespace-normal text-left block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <div className={cn('text-sm', !n.read && 'font-semibold')}>{n.title}</div>
        {n.message && (
          <div className="mt-0.5 text-sm leading-snug text-muted-foreground line-clamp-2">{n.message}</div>
        )}
        <div className="text-xs text-muted-foreground mt-1">
          {formatDistanceToNow(n.date, { addSuffix: true, locale: dateLocale })}
        </div>
      </button>
      <Button
        variant="ghost"
        size="icon"
        className="h-11 w-11 shrink-0"
        onClick={(e) => handleDelete(e, n.id)}
        aria-label={t('ui.deleteNotification')}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
    </div>
  );

  const renderGroup = (label: string, items: Row[]) => {
    if (items.length === 0) return null;
    return (
      <div className="mb-2">
        <div className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
        </div>
        <div className="space-y-1">{items.map(renderRow)}</div>
      </div>
    );
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative h-11 min-w-11 gap-1.5 overflow-visible rounded-full border border-border/70 bg-card/80 px-3 shadow-flade md:h-9 md:min-w-9"
          aria-label={t('notifications.title')}
        >
          <Bell key={rings} data-testid="bell" className={cn('h-[15px] w-[15px]', rings > 0 && 'facet-bell')} />
          {unreadCount > 0 && (
            <span key={`n${unreadCount}`} className="facet-pop flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-bold leading-none text-destructive-foreground">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-md p-0 flex flex-col facet-canvas">
        <SheetHeader className="facet-topbar px-4 py-3 flex-row items-center justify-between space-y-0">
          <SheetTitle className="font-display text-lg">{t('notifications.title')}</SheetTitle>
          <Button
            variant="ghost"
            size="sm"
            className="text-xs min-h-11 px-2 mr-7 whitespace-normal"
            onClick={handleMarkAll}
            disabled={unreadCount === 0}
          >
            {t('notifications.markAllAsRead')}
          </Button>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-2">
          {isLoading ? (
            <div className="space-y-2 p-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex gap-3 p-3">
                  <Skeleton className="h-2 w-2 rounded-full mt-1.5" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-2/3" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : isError ? (
            <div role="alert" className="p-4 text-sm"><p>{t('common.errorLoadingData')}</p><Button variant="outline" onClick={() => void refetch()}>{da ? 'Prøv igen' : 'Retry'}</Button></div>
          ) : rows.length === 0 ? (
            <EmptyState compact icon={<BellOff />} title={t('notifications.noNotifications')} />
          ) : (
            <>
              {renderGroup(t('common.today'), groups.today)}
              {renderGroup(da ? 'Denne uge' : 'This week', groups.week)}
              {renderGroup(da ? 'Tidligere' : 'Earlier', groups.older)}
              <div ref={sentinelRef} className="h-8 flex items-center justify-center">
                {isFetchingNextPage && (
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                )}
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default NotificationsDrawer;
