import { usePermissions } from '@/context/AuthContext';
import { useTranslation } from '@/context/TranslationContext';
import { dashboardAbsenceRows, type DashboardAbsentEmployee, type DashboardAbsenceReason } from '@/utils/dashboardAbsence';

export default function AbsentEmployeesList({ employees }: { employees: readonly DashboardAbsentEmployee[] }) {
  const { isAdmin } = usePermissions();
  const { t, currentLanguage } = useTranslation();
  const rows = dashboardAbsenceRows(employees, isAdmin);
  const da = currentLanguage === 'da';
  const reasonLabel = (reason: DashboardAbsenceReason) => {
    if (reason.detail) return reason.detail;
    switch (reason.kind) {
      case 'sickness': return da ? 'Sygdom' : 'Sickness';
      case 'training': return da ? 'Kursus' : 'Training';
      case 'vacation': return t('employees.status.onVacation');
      default: return da ? 'Andet fravær' : 'Other absence';
    }
  };

  if (rows.length === 0) return <p className="py-6 text-center text-sm text-muted-foreground">{t('employees.noEmployees')}</p>;
  return (
    <ul className="divide-y divide-border">
      {rows.map(row => (
        <li key={row.id} className="space-y-1 py-3">
          <p className="break-words text-sm font-medium text-foreground">{row.name}</p>
          {row.reason && <p className="break-words text-sm text-muted-foreground">{reasonLabel(row.reason)}</p>}
        </li>
      ))}
    </ul>
  );
}