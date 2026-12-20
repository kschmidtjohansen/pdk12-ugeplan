import React, { lazy, Suspense, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider, MutationCache } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";

// /3d (old address): links shared with insurers (#l-...) and e-mail recovery links stay on the public page in
// public/3d/; everything else opens 3D-scanninger inside PolyPlan.
const ScansRedirect = () => {
  if (typeof window !== "undefined") {
    const h = window.location.hash;
    window.location.replace(/^#l-|type=recovery|access_token=|error_description=/.test(h) ? "/3d/index.html" + window.location.search + h : "/3d-scanninger" + h);
  }
  return null;
};
import { ThemeProvider } from "./components/theme-provider";
import { SecurityProvider } from "./context/SecurityContext";
import { AuthProvider } from "./context/AuthContext";
import { DepartmentProvider } from "./context/DepartmentContext";
import { TranslationProvider, useTranslation } from "./context/TranslationContext";
import { NotificationProvider } from "./context/NotificationContext";
import { ChangeLogProvider } from "./context/ChangeLogContext";
import RouteLoadingFallback from "./components/shared/RouteLoadingFallback";
import OfflineFallback from "./components/shared/OfflineFallback";
import { GlobalErrorBoundary } from "./components/ErrorBoundary/GlobalErrorBoundary";
import MainLayout from "./components/Layout/MainLayout";
import ListSkeleton from "./components/shared/ListSkeleton";
// Lazy load pages for better code splitting with retry logic
const lazyWithRetry = (importFn: () => Promise<any>) => {
  return lazy(() =>
    importFn().catch((error) => {
      if (import.meta.env.DEV) console.error('Failed to load module, retrying...', error);
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve(importFn());
        }, 1000);
      });
    })
  );
};

const Index = lazyWithRetry(() => import("./pages/Index"));
const LoginPage = lazyWithRetry(() => import("./pages/LoginPage"));
const DashboardPage = lazyWithRetry(() => import("./pages/DashboardPage"));
const PlannerPage = lazyWithRetry(() => import("./pages/PlannerPage"));
const EmployeesPage = lazyWithRetry(() => import("./pages/EmployeesPage"));
const CarsPage = lazyWithRetry(() => import("./pages/CarsPage"));
const VacationPage = lazyWithRetry(() => import("./pages/VacationPage"));
const DutyPage = lazyWithRetry(() => import("./pages/DutyPage"));
const WarehousePage = lazyWithRetry(() => import("./pages/WarehousePage"));
const ChangeLogPage = lazyWithRetry(() => import("./pages/ChangeLogPage"));
const AdminPage = lazyWithRetry(() => import("./pages/AdminPage"));
const ScansPage = lazyWithRetry(() => import("./pages/ScansPage"));
const CapturePage = lazyWithRetry(() => import("./pages/CapturePage"));
const PasswordResetPage = lazyWithRetry(() => import("./pages/PasswordResetPage"));
const ScreenDisplayPage = lazyWithRetry(() => import("./pages/ScreenDisplayPage"));
const NotFound = lazyWithRetry(() => import("./pages/NotFound"));

// Optimized QueryClient configuration
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
      refetchOnWindowFocus: false,
      retry: 1,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000)
    }
  },
  mutationCache: new MutationCache({
    onError: (error) => {
      if (import.meta.env.DEV) console.error('[MutationCache] Unhandled mutation error:', error);
    }
  })
});

const App = () => {
  // Initialize performance monitoring (dev only, dynamic import)
  useEffect(() => {
    if (import.meta.env.DEV) {
      import('./utils/performanceMonitor').then(({ performanceMonitor }) => {
        if (import.meta.env.DEV) console.log('[Performance] Monitoring initialized');
        setTimeout(() => {
          const metrics = performanceMonitor.getAllMetrics();
          if (import.meta.env.DEV) console.log('[Performance] Current metrics:', metrics);
        }, 10000);
      });
    }
    // Initialize Web Vitals reporting (dev console + Supabase persistence)
    import('./utils/webVitals').then(({ initWebVitals }) => initWebVitals());
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="ui-theme">
        <TranslationProvider>
          <SecurityProvider>
            <AuthProvider>
              <DepartmentProvider>
                <NotificationProvider>
                  <ChangeLogProvider>
                    <TooltipProvider>
                      <GlobalErrorBoundary>
                        <AppContent />
                      </GlobalErrorBoundary>
                    </TooltipProvider>
                  </ChangeLogProvider>
                </NotificationProvider>
              </DepartmentProvider>
            </AuthProvider>
          </SecurityProvider>
        </TranslationProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

const AppContent = () => {
  // Safely check if translation is initialized
  let isInitialized = false;
  try {
    const { isInitialized: translationReady } = useTranslation();
    isInitialized = translationReady;
  } catch (error) {
    // Translation provider not ready yet
    if (import.meta.env.DEV) console.warn('Translation provider not ready:', error);
    isInitialized = false;
  }
  
  // Don't render routes until translation is initialized
  if (!isInitialized) {
    // Use browser language detection for loading screen
    const getBrowserLanguage = () => {
      const lang = navigator.language || (navigator as Navigator & { userLanguage?: string }).userLanguage || '';
      return lang.startsWith('da') ? 'da' : 'en';
    };
    
    const loadingText = getBrowserLanguage() === 'da'
      ? 'Indlæser applikation...'
      : 'Loading application...';
    
    return (
      <div className="min-h-dvh bg-background" aria-label={loadingText}>
        <ListSkeleton />
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Toaster />
      <SonnerToaster position="bottom-center" richColors visibleToasts={3} toastOptions={{ classNames: { toast: "facet-toast" } }} />
      <OfflineFallback />
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/" element={<Index />} />
          
          {/* Authentication routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/password-reset" element={<PasswordResetPage />} />
          
          {/* Protected routes wrapped in MainLayout */}
          <Route path="/dashboard" element={<MainLayout><DashboardPage /></MainLayout>} />
          <Route path="/planner" element={<MainLayout><PlannerPage /></MainLayout>} />
          <Route path="/planner/:assignmentId" element={<MainLayout><PlannerPage /></MainLayout>} />
          <Route path="/employees" element={<MainLayout><EmployeesPage /></MainLayout>} />
          <Route path="/cars" element={<MainLayout><CarsPage /></MainLayout>} />
          <Route path="/vacation" element={<MainLayout><VacationPage /></MainLayout>} />
          <Route path="/duty" element={<MainLayout><DutyPage /></MainLayout>} />
          <Route path="/warehouse" element={<MainLayout><WarehousePage /></MainLayout>} />
          <Route path="/changelog" element={<MainLayout><ChangeLogPage /></MainLayout>} />
          <Route path="/admin" element={<MainLayout><AdminPage /></MainLayout>} />
          <Route path="/3d-scanninger" element={<MainLayout><ScansPage /></MainLayout>} />
          <Route path="/3d-scanninger/optag" element={<MainLayout><CapturePage /></MainLayout>} />
          
          {/* Special routes */}
          <Route path="/screen-display" element={<ScreenDisplayPage />} />
          
          {/* Catch all other routes */}
          <Route path="/3d" element={<ScansRedirect />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};

export default App;
