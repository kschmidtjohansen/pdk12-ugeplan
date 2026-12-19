import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from '@/context/TranslationContext';
import { subscribeToTables } from '@/lib/realtimeChannels';
import { useAuth } from '@/context/AuthContext';
import { useDepartment } from '@/context/DepartmentContext';
import { useQueryClient } from '@tanstack/react-query';
import { RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { noteChange, releaseChanges } from '@/lib/changeFlash';

const TABLES_WITH_DEPT = ['assignments', 'cars', 'warehouse_items', 'on_call_duties', 'vacations'] as const;

export const RealtimeChangeNotifier: React.FC = () => {
  const { t } = useTranslation();
  const { isDemoMode, user } = useAuth();
  const { selectedDepartmentId } = useDepartment();
  const queryClient = useQueryClient();
  const [hasChanges, setHasChanges] = useState(false);
  const lastOwnAction = useRef<number>(0);
  const deptRef = useRef<string | null>(selectedDepartmentId ?? null);

  useEffect(() => {
    deptRef.current = selectedDepartmentId ?? null;
  }, [selectedDepartmentId]);

  useEffect(() => {
    const handler = () => { lastOwnAction.current = Date.now(); };
    window.addEventListener('supabase-own-action', handler);
    return () => window.removeEventListener('supabase-own-action', handler);
  }, []);

  useEffect(() => {
    if (isDemoMode || !user) return;

    const matchesDept = (payload: any, hasDept: boolean): boolean => {
      const dept = deptRef.current;
      if (!hasDept || !dept) return true;
      const newDept = payload?.new?.department_id ?? null;
      const oldDept = payload?.old?.department_id ?? null;
      // If neither side has dept info, allow through
      if (newDept == null && oldDept == null) return true;
      return newDept === dept || oldDept === dept;
    };

    const onTable = (table: string, payload: any) => {
      // Own changes (within 3 s) and other departments neither notify nor light up.
      if (Date.now() - lastOwnAction.current < 3000) return;
      if (!matchesDept(payload, table !== 'profiles')) return;
      if (table === 'assignments') noteChange(payload?.new?.id ?? payload?.old?.id);
      setHasChanges(true);
    };

    return subscribeToTables(
      'global-change-notifier',
      [...TABLES_WITH_DEPT.map((t) => ({ table: t })), { table: 'profiles' }],
      onTable
    );
  }, [isDemoMode, user?.id]);

  if (!hasChanges) return null;

  return (
    <div role="status" className="facet-rise fixed inset-x-3 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-40 sm:inset-x-auto sm:right-4 sm:max-w-xs lg:bottom-4">
      <div className="facet-glass flex items-center gap-2 rounded-card px-3 py-2 text-card-foreground shadow-flydende">
        <span aria-hidden className="facet-pop flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-primary-strong"><RefreshCw className="h-3.5 w-3.5" /></span>
        <span className="text-xs font-medium flex-1 min-w-0">
          Ændringer i denne afdeling
        </span>
        <Button
          size="sm"
          variant="default"
          onClick={() => {
            // Scoped refresh instead of a full page reload: refetch the data
            // the current view actually shows, keep scroll position and state.
            ['assignments', 'employees', 'cars', 'vacations', 'duties', 'warehouse'].forEach((key) =>
              queryClient.invalidateQueries({ queryKey: [key], refetchType: 'active' })
            );
            setHasChanges(false);
            // Light up what colleagues changed once the fresh data has had a moment to arrive.
            window.setTimeout(() => releaseChanges(), 600);
          }}
          className="h-9 text-xs px-3"
        >
          {t('common.refresh')}
        </Button>
        <button
          onClick={() => setHasChanges(false)}
          className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted"
          aria-label={t('common.close')}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
