import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import AbsentEmployeesList from './AbsentEmployeesList';
import type { DashboardAbsentEmployee } from '@/utils/dashboardAbsence';
import { format } from 'date-fns';

interface AbsentEmployeesModalProps {
  isOpen: boolean;
  onClose: () => void;
  employees: DashboardAbsentEmployee[];
  title: string;
  selectedDate?: string;
}

const AbsentEmployeesModal: React.FC<AbsentEmployeesModalProps> = ({ isOpen, onClose, employees, title, selectedDate }) => (
  <Dialog open={isOpen} onOpenChange={onClose}>
    <DialogContent aria-describedby={undefined} className="flex max-h-[85dvh] max-w-2xl flex-col">
      <DialogHeader>
        <DialogTitle className="flex items-center justify-between gap-3">
          <span>{title}</span>
          {selectedDate && (
            <Badge variant="default" size="sm" className="font-normal">
              {format(new Date(`${selectedDate}T00:00:00`), 'dd.MM.yyyy')}
            </Badge>
          )}
        </DialogTitle>
      </DialogHeader>
      <div className="min-h-0 overflow-y-auto">
        <AbsentEmployeesList employees={employees} />
      </div>
    </DialogContent>
  </Dialog>
);

export default AbsentEmployeesModal;
