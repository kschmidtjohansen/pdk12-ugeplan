import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format, startOfWeek, endOfWeek } from 'date-fns';
import { useDateLocale } from '@/hooks/useDateLocale';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent } from '@/components/ui/collapsible';
import { Shield, ChevronDown } from 'lucide-react';
import { useDutyData } from '@/hooks/duty/useDutyData';
import { useDutyEmployees } from '@/hooks/duty/useDutyEmployees';
import { useTranslation } from '@/context/TranslationContext';
import EmployeeContactActions from '@/components/Shared/EmployeeContactActions';
import { useDutyContacts } from '@/hooks/duty/useDutyContacts';
import { resolveDutyContact } from '@/utils/dutyContact';
import type { Duty } from '@/types/duty';
import { useDepartment } from '@/context/DepartmentContext';

const dutyLabelKey = (type: string) => (type === 'skadeleder_vagt' ? 'ui.dutyLeader' : 'ui.drivingDuty');

const TodayGuardsWidget: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const dateLocale = useDateLocale();
  const [open, setOpen] = useState(false);
  const now = useMemo(() => new Date(), []);
  const todayStr = format(now, 'yyyy-MM-dd');
  const weekStart = useMemo(() => startOfWeek(now, { weekStartsOn: 1 }), [now]);
  const weekEnd = useMemo(() => endOfWeek(now, { weekStartsOn: 1 }), [now]);
  const { duties } = useDutyData(weekStart, weekEnd);
  const { employees } = useDutyEmployees();

  const { contacts } = useDutyContacts();
  const { departments, selectedDepartmentId } = useDepartment();
  const deptName = (id?: string | null) =>
    id && id !== selectedDepartmentId ? departments?.find(x => x.id === id)?.name ?? null : null;

  const resolve = (d: Duty) => {
    const contact = resolveDutyContact(d, employees, contacts);
    return {
      id: d.id,
      date: d.duty_date as string,
      type: t(dutyLabelKey(d.duty_type)),
      name: contact.name || t('ui.unknown'),
      phone: contact.phone,
      dept: deptName(d.department_id),
    };
  };

  const todayDuties = useMemo(
    () => duties.filter(d => d.duty_date === todayStr).map(resolve),
    [duties, employees, contacts, todayStr, t, departments, selectedDepartmentId]
  );

  const restOfWeek = useMemo(() => {
    const items = duties
      .filter(d => d.duty_date > todayStr)
      .sort((a, b) => a.duty_date.localeCompare(b.duty_date))
      .map(resolve);
    const groups: { date: string; items: ReturnType<typeof resolve>[] }[] = [];
    items.forEach(i => {
      const g = groups.find(x => x.date === i.date);
      if (g) g.items.push(i);
      else groups.push({ date: i.date, items: [i] });
    });
    return groups;
  }, [duties, employees, contacts, todayStr, t, departments, selectedDepartmentId]);

  return (
    <section className="rounded-lg border border-border border-l-[3px] border-l-success-soft-foreground bg-success-soft/40 p-4">
      <header className="flex items-center justify-between border-b border-success-soft-foreground/20 pb-3 mb-2">
        <h3 className="text-sm font-semibold">{t('ui.dutiesToday')}</h3>
        <Shield className="h-4 w-4 text-muted-foreground" />
      </header>
      <div className="divide-y divide-border">
        {todayDuties.length === 0 ? (
          <p className="py-1 text-xs text-muted-foreground">{t('ui.noDutiesToday')}</p>
        ) : (
          todayDuties.map(d => (
            <div key={d.id} className="flex items-start justify-between gap-2 py-3">
              <div className="min-w-0">
                <p className="break-words text-sm font-semibold leading-snug text-foreground">{d.name}</p>
                <p className="text-xs leading-snug text-muted-foreground">{d.type}{d.dept && ` · ${d.dept}`}</p>
              </div>
              <EmployeeContactActions phone={d.phone} name={d.name} size="sm" />
            </div>
          ))
        )}

        <Collapsible open={open} onOpenChange={setOpen}>
          <CollapsibleContent className="space-y-1 border-t border-border/40 pt-1">
            {restOfWeek.length === 0 ? (
              <p className="py-1 text-xs text-muted-foreground">{t('ui.noMoreDutiesThisWeek')}</p>
            ) : (
              restOfWeek.map(group => (
                <div key={group.date}>
                  <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    {format(new Date(group.date + 'T00:00:00'), 'EEE d/M', { locale: dateLocale })}
                  </p>
                  {group.items.map(i => (
                    <div key={i.id} className="flex items-center justify-between gap-2 py-2">
                      <p className="min-w-0 truncate text-xs">
                        <span className="font-medium text-foreground">{i.name}</span>
                        <span className="text-muted-foreground"> · {i.type}{i.dept && ` · ${i.dept}`}</span>
                      </p>
                      <EmployeeContactActions phone={i.phone} name={i.name} size="sm" />
                    </div>
                  ))}
                </div>
              ))
            )}
          </CollapsibleContent>
        </Collapsible>

        <div className="flex items-center justify-between border-t border-border/40 pt-1">
          <Button
            variant="ghost"
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            className="flex min-h-11 h-auto items-center gap-1 px-0 text-xs font-medium whitespace-normal text-muted-foreground hover:text-foreground"
          >
            {open ? t('ui.hideWeek') : t('ui.showWholeWeek')}
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
          </Button>
          <Button
            variant="ghost"
            type="button"
            onClick={() => navigate('/duty')}
            className="min-h-11 h-auto px-0 text-xs font-medium whitespace-normal text-muted-foreground hover:text-foreground"
          >
            {t('ui.openDutyPlan')}
          </Button>
        </div>
      </div>
    </section>
  );
};

export default TodayGuardsWidget;
