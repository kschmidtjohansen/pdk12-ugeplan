import { useAuth } from '@/context/AuthContext';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSidebar } from '@/components/ui/sidebar';
import { useTranslation } from '@/context/TranslationContext';
import { useUnreadMessagesContext } from '@/context/UnreadMessagesContext';
import { useDepartment } from '@/context/DepartmentContext';
import { buildMobileTabs } from '@/components/Layout/mobileNavTabs';

const MobileBottomNav: React.FC = () => {
  const { setOpenMobile, openMobile } = useSidebar();
  const location = useLocation();
  const { currentLanguage } = useTranslation();
  const { totalUnread } = useUnreadMessagesContext();
  const { isDutyEnabled } = useDepartment();
  const { canViewDuty } = useAuth();
  const isDa = currentLanguage === 'da';

  // Same feature flags as the desktop sidebar: /duty is hidden when the
  // department has the duty module disabled.
  const TABS = buildMobileTabs({ isDa, isDutyEnabled: isDutyEnabled && canViewDuty, totalUnread });

  // Routes that "Mere" surfaces in the drawer
  const moreRoutes = ['/warehouse', '/cars', '/employees', '/vacation', '/admin'];
  const moreActive = moreRoutes.some((r) => location.pathname.startsWith(r));

  // One pill that glides to the active tab (measured from the DOM, so it follows NavLink's own matching).
  const listRef = useRef<HTMLUListElement>(null);
  const [thumb, setThumb] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const tabKey = TABS.map((tab) => tab.to).join('|');
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const pill = list.querySelector<HTMLElement>('[aria-current="page"] .facet-tab-pill, [data-more-active="true"] .facet-tab-pill');
      if (!pill || !pill.offsetWidth) { setThumb(null); return; }
      const listBox = list.getBoundingClientRect();
      const box = pill.getBoundingClientRect();
      setThumb({ left: box.left - listBox.left, top: box.top - listBox.top, width: box.width, height: box.height });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [location.pathname, moreActive, tabKey]);

  return (
    <nav
      role="navigation"
      className={cn(
        'lg:hidden fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40',
        'facet-bottom-nav overflow-hidden rounded-[26px] p-1.5'
      )}
      aria-label="Mobil navigation"
      data-thumb={thumb ? 'true' : undefined}
    >
      <ul ref={listRef} className="relative isolate flex items-stretch justify-around min-h-[56px] gap-1">
        {thumb && (
          <span
            aria-hidden
            data-testid="nav-thumb"
            className="facet-nav-thumb pointer-events-none absolute left-0 top-0 -z-10 rounded-full"
            style={{ transform: `translate(${thumb.left}px, ${thumb.top}px)`, width: thumb.width, height: thumb.height }}
          />
        )}
        {TABS.map(({ to, label, icon: Icon, badge }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              className={({ isActive }) =>
                cn(
                  'group relative flex flex-col items-center justify-center gap-0.5 h-full w-full min-h-[56px] rounded-[20px] text-[11px]',
                  'motion-safe:transition-[color,transform] motion-safe:duration-140 motion-safe:ease-facet motion-safe:active:scale-95',
                  isActive ? 'facet-tab-active font-bold' : 'font-medium text-muted-foreground hover:text-foreground'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span className="facet-tab-pill relative flex items-center justify-center rounded-full px-3.5 py-1">
                    <span key={isActive ? 'on' : 'off'} className={cn('flex', isActive && 'facet-pop')}>
                      <Icon className={cn('h-[22px] w-[22px]', isActive && 'stroke-[2.25]')} />
                    </span>
                    {!!badge && badge > 0 && (
                      <span
                        key={badge}
                        aria-label={isDa ? `${badge} nye beskeder` : `${badge} new messages`}
                        className="facet-pop absolute -right-2 -top-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold tabular-nums text-destructive-foreground"
                      >
                        {badge > 9 ? '9+' : badge}
                      </span>
                    )}
                  </span>
                  <span className="leading-none">{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
        <li className="flex-1">
          <Button
            variant="ghost"
            type="button"
            aria-expanded={openMobile}
            data-more-active={moreActive ? 'true' : undefined}
            onClick={() => setOpenMobile(true)}
            className={cn(
              'relative flex flex-col items-center justify-center gap-0.5 h-full w-full min-h-[56px] rounded-[20px] text-[11px] hover:bg-transparent',
              'motion-safe:transition-[color,transform] motion-safe:duration-140 motion-safe:ease-facet motion-safe:active:scale-95',
              moreActive ? 'facet-tab-active font-bold' : 'font-medium text-muted-foreground hover:text-foreground'
            )}
            aria-label={isDa ? 'Mere' : 'More'}
          >
            <span className="facet-tab-pill flex items-center justify-center rounded-full px-3.5 py-1">
              <span key={moreActive ? 'on' : 'off'} className={cn('flex', moreActive && 'facet-pop')}><MoreHorizontal className="h-[22px] w-[22px]" /></span>
            </span>
            <span className="leading-none">{isDa ? 'Mere' : 'More'}</span>
          </Button>
        </li>
      </ul>
    </nav>
  );
};

export default MobileBottomNav;
