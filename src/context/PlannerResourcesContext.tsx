import { createContext, useContext } from 'react';
import type { Employee } from '@/types/employee';
import type { Assignment } from '@/types/assignment';
import type { Vacation } from '@/types/vacation';
import type { Car } from '@/types/car';

export interface PlannerResourcesData {
  employees: Employee[];
  assignments: Assignment[];
  vacations: Vacation[];
  cars: Car[];
  crossBusyByDate: Record<string, { employees: Set<string>; cars: Set<string> }>;
}
const Context = createContext<PlannerResourcesData | null>(null);
export const PlannerResourcesProvider = Context.Provider;
export const usePlannerResources = () => useContext(Context);