import React from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { da as daLocale } from 'date-fns/locale';
import { useTranslation } from '@/context/TranslationContext';
import type { EmployeeLoanMark } from '@/lib/employeeLoans';

/** "Lånt fra Afd. 06" / "Udlånt til Afd. 12" på medarbejderkort og -rækker. */
const LoanBadge: React.FC<{ loan?: EmployeeLoanMark }> = ({ loan }) => {
  const { currentLanguage } = useTranslation();
  if (!loan) return null;
  const da = currentLanguage === 'da';
  const until = format(parseISO(loan.endsOn), da ? 'd. MMM' : 'd MMM', { locale: da ? daLocale : undefined });
  const text = loan.kind === 'in'
    ? (da ? `Lånt fra ${loan.unitName}` : `Borrowed from ${loan.unitName}`)
    : (da ? `Udlånt til ${loan.unitName}` : `Lent to ${loan.unitName}`);
  return (
    <span
      title={da ? `${text} til og med ${until}` : `${text} until ${until}`}
      className="inline-flex max-w-full shrink-0 items-center gap-1 truncate rounded-full border border-info/30 bg-info-soft px-2 py-0.5 text-[11px] font-medium text-info-soft-foreground"
    >
      <ArrowLeftRight className="h-3 w-3 shrink-0" aria-hidden />
      <span className="truncate">{text}</span>
    </span>
  );
};

export default LoanBadge;
