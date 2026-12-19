import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { SidebarProvider } from '@/components/ui/sidebar';
import AppSidebar from './AppSidebar';
import AppTopBar from './AppTopBar';
import MobileBottomNav from './MobileBottomNav';
import { applyColorScheme, getStoredColorScheme } from '@/hooks/useColorScheme';
import AssignmentDetailsDialog from '@/components/Planner/AssignmentDetailsDialog';
import CommandPalette from './CommandPalette';
import { UnreadMessagesProvider } from '@/context/UnreadMessagesContext';
import { SwapOfferGate } from '@/components/Duty/SwapOfferGate';

interface AppShellProps {
  children: React.ReactNode;
}

const AppShell: React.FC<AppShellProps> = ({ children }) => {
  useEffect(() => {
    applyColorScheme(getStoredColorScheme());
  }, []);

  // Sideskift: indholdet toner blødt frem, når man går til en anden side (ikke ved /planner/:id).
  const { pathname } = useLocation();
  const section = pathname.split('/')[1] ?? '';
  const mainRef = useRef<HTMLElement>(null);
  const firstSection = useRef(section);
  useEffect(() => {
    if (firstSection.current === section) return;
    firstSection.current = section;
    const el = mainRef.current;
    if (!el || typeof el.animate !== 'function' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    el.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(0.2, 0, 0, 1)' });
  }, [section]);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-3 focus:py-2 focus:bg-background focus:text-foreground focus:rounded-md focus:shadow-md focus:outline-none focus:ring-2 focus:ring-ring"
      >
        Gå til indhold
      </a>
      <UnreadMessagesProvider>
        <SidebarProvider defaultOpen={true} className="operations-shell">
          <div className="flex min-h-dvh w-full facet-canvas">
            <AppSidebar />
            <div className="flex-1 flex flex-col min-w-0">
              <AppTopBar />
              <main
                ref={mainRef}
                id="main-content"
                role="main"
                tabIndex={-1}
                className="flex-1 w-full pt-4 pb-[calc(72px+env(safe-area-inset-bottom))] lg:pb-4"
              >
                {children}
              </main>
            </div>
          </div>
          <MobileBottomNav />
          <AssignmentDetailsDialog />
          <CommandPalette />
          <SwapOfferGate />
        </SidebarProvider>
      </UnreadMessagesProvider>
    </>
  );
};

export default AppShell;
