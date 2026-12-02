
import React, { memo } from 'react';
import { usePermissions } from '../../context/AuthContext';
import { useTranslation } from '../../context/TranslationContext';
import { TableRow, TableCell } from "@/components/ui/table";
import { Edit, Mail, Phone, Trash2, UserMinus, UserCheck, HardHat, Truck, Forklift, FlaskConical, GraduationCap, Thermometer, HeartPulse } from 'lucide-react';
import { StatusBadge } from '@/components/ui/status-badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Employee } from '@/types/employee';
import { Vacation } from '@/types/vacation';
import { getEmployeeAvailabilityStatus } from '@/utils/employeeAvailability';
import TempExpiryBadge from '@/components/Employees/TempExpiryBadge';
import LoanBadge from '@/components/Employees/loans/LoanBadge';
import RowActions from '@/components/shared/RowActions';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';


interface EmployeeTableRowProps {
  employee: Employee;
  vacations: Vacation[];
  onEdit: (employee: Employee) => void;
  onDelete: (employee: Employee) => void;
  onToggleLeave?: (employee: Employee) => void;
  onTraining?: (employee: Employee) => void;
  isOnTraining?: boolean;
  isSick?: boolean;
  canSeeSickReason?: boolean;
  onToggleSick?: (employee: Employee) => void;
}

const EmployeeTableRow: React.FC<EmployeeTableRowProps> = memo(({ employee, vacations, onEdit, onDelete, onToggleLeave, onTraining, isOnTraining, isSick, canSeeSickReason, onToggleSick }) => {
  const { isAdmin, isSkadeleder } = usePermissions();
  const { t, currentLanguage } = useTranslation();

  // Get role variant for status badge
  const getRoleVariant = (role: string) => {
    switch (role) {
      case 'super_admin':
        return 'warning';
      case 'administrator':
        return 'info';
      case 'skadeleder':
        return 'purple';
      case 'fugttekniker':
        return 'info';
      case 'servicemedarbejder':
        return 'success';
      default:
        return 'default';
    }
  };

  // Get role label using translation
  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'super_admin':
        return t('employees.super_admin');
      case 'administrator':
        return t('employees.administrator');
      case 'skadeleder':
        return t('employees.skadeleder');
      case 'fugttekniker':
        return t('employees.fugttekniker');
      case 'servicemedarbejder':
        return t('employees.servicemedarbejder');
      case 'vikar':
        return t('employees.vikar');
      default:
        return role;
    }
  };

  // Get initials for avatar fallback
  const getInitials = (name: string): string => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  // Get employee availability status including vacation status
  const availabilityInfo = getEmployeeAvailabilityStatus(
    employee, 
    new Date(), 
    [], // No assignments needed for employee page status 
    vacations, 
    t
  );

  return (
    <TableRow>
      <TableCell className="font-medium">
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarImage src={employee.avatar_url || undefined} />
            <AvatarFallback className="text-xs bg-muted text-foreground">
              {getInitials(employee.name)}
            </AvatarFallback>
          </Avatar>
          <span className="font-semibold">{employee.name}</span>
          <TempExpiryBadge employee={employee} />
          <LoanBadge loan={employee.loan} />
        </div>
        {(isAdmin || isSkadeleder) && employee.notes && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <p className="text-xs text-muted-foreground mt-1 cursor-help">
                  {t('employees.viewNotes')}
                </p>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <p className="text-sm">{employee.notes}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </TableCell>
      <TableCell>
        <div className="space-y-1">
          <div className="flex items-center text-sm">
            <Mail className="h-4 w-4 mr-2 text-muted-foreground" />
            {employee.email}
          </div>
          <div className="flex items-center text-sm">
            <Phone className="h-4 w-4 mr-2 text-muted-foreground" />
            {employee.phone}
          </div>
        </div>
      </TableCell>
      <TableCell>{employee.jobTitle}</TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          {employee.has_asbestos_certificate && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="text-primary-strong">
                    <HardHat className="h-4 w-4" />
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs">{t('employees.asbestosCertificate')}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}

          {employee.has_pcb_certificate && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="text-primary-strong">
                    <FlaskConical className="h-4 w-4" />
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs">{t('employees.pcbCertificate')}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          
          {employee.has_trailer_license && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="text-primary-strong">
                    <Truck className="h-4 w-4" />
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs">{t('employees.trailerLicense')}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          
          {employee.has_forklift_license && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="text-primary-strong">
                    <Forklift className="h-4 w-4" />
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs">{t('employees.forkliftLicense')}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          
        </div>
      </TableCell>
      
      {(isAdmin) && (
        <TableCell>
          <StatusBadge variant={getRoleVariant(employee.role)}>
            {getRoleLabel(employee.role)}
          </StatusBadge>
        </TableCell>
      )}
      <TableCell>
        {isSick ? (
          <StatusBadge variant={canSeeSickReason ? 'destructive' : 'warning'}>
            {canSeeSickReason ? t('ui.sick') : t('ui.absent')}
          </StatusBadge>
        ) : isOnTraining ? (
          <StatusBadge variant="warning">{currentLanguage === 'da' ? 'Kursus' : 'Training'}</StatusBadge>
        ) : (
          <StatusBadge variant={availabilityInfo.badgeVariant}>
            {availabilityInfo.statusText}
          </StatusBadge>
        )}
      </TableCell>
      {isAdmin && (
        <TableCell className="text-right">
          <RowActions
            subject={employee.name}
            primary={employee.loan?.kind === 'in' ? undefined : { key: 'edit', label: t('common.edit'), icon: Edit, onClick: () => onEdit(employee) }}
            items={[
              onTraining && { key: 'training', label: currentLanguage === 'da' ? 'Meld på kursus' : 'Register training', icon: GraduationCap, onClick: () => onTraining(employee) },
              onToggleSick && { key: 'sick', label: isSick ? (currentLanguage === 'da' ? 'Fjern sygemelding' : 'Remove sick leave') : (currentLanguage === 'da' ? 'Meld syg i dag' : 'Report sick today'), icon: isSick ? HeartPulse : Thermometer, onClick: () => onToggleSick(employee) },
              onToggleLeave && { key: 'leave', label: employee.onLeave ? t('employees.markAvailable') : t('employees.markOnLeave'), icon: employee.onLeave ? UserCheck : UserMinus, onClick: () => onToggleLeave(employee) },
              employee.loan?.kind !== 'in' && { key: 'delete', label: t('common.delete'), icon: Trash2, onClick: () => onDelete(employee), destructive: true },
            ]}
          />
        </TableCell>
      )}
    </TableRow>
  );
});

EmployeeTableRow.displayName = 'EmployeeTableRow';

export default EmployeeTableRow;
