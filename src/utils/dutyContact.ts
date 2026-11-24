import type { Duty } from '@/types/duty';

export interface DutyContact { id: string; name: string; phone?: string | null }

const normalize = (name: string) => name.toLowerCase().replace(/[^a-zæøå]/g, '');
const uniqueNameMatch = (name: string, contacts: readonly DutyContact[]) => {
  const matches = contacts.filter(c => normalize(c.name) === normalize(name));
  return matches.length === 1 ? matches[0] : undefined;
};

/** Resolve only already-authorized contacts; never guess between duplicate names. */
export function resolveDutyContact(duty: Duty, employees: readonly DutyContact[], contacts: readonly DutyContact[] = []) {
  const externalName = duty.notes?.startsWith('EKSTERN:')
    ? duty.notes.split('\n')[0].replace('EKSTERN: ', '').replace(/\s*\[.*?\]\s*/g, '').trim()
    : undefined;
  const employee = duty.employee_id
    ? employees.find(e => e.id === duty.employee_id)
    : externalName ? uniqueNameMatch(externalName, employees) : undefined;
  const contact = duty.employee_id
    ? contacts.find(c => c.id === duty.employee_id)
    : employee ? contacts.find(c => c.id === employee.id) : externalName ? uniqueNameMatch(externalName, contacts) : undefined;
  return {
    name: externalName || duty.employee?.name || employee?.name || contact?.name,
    phone: employee?.phone || duty.employee?.phone || contact?.phone || undefined,
  };
}