import { expect, it } from 'vitest';
import { vacationStaffing } from './vacationStaffing';
const date = '2026-11-23';
const v = (user_id: string, status: 'pending' | 'approved' | 'rejected') => ({ user_id, status, start_date: date, end_date: date });
it('pending requests remain separate from confirmed absence', () => {
  expect(vacationStaffing(['a', 'b', 'c', 'd'], [v('a', 'approved'), v('b', 'pending')], date)).toEqual({ confirmed: 1, pending: 1, available: 3, ifApproved: 2 });
});
it('does not double count overlapping requests or approved plus pending for the same employee', () => {
  expect(vacationStaffing(['a', 'b'], [v('a', 'approved'), v('a', 'pending'), v('b', 'pending'), v('b', 'pending')], date)).toEqual({ confirmed: 1, pending: 2, available: 1, ifApproved: 0 });
});
it('ignores rejected requests, dates outside the day and employees outside visible scope', () => {
  expect(vacationStaffing(['a'], [v('a', 'rejected'), v('outside', 'approved'), { ...v('a', 'pending'), start_date: '2026-11-24', end_date: '2026-11-25' }], date)).toEqual({ confirmed: 0, pending: 0, available: 1, ifApproved: 1 });
});
it('accounts for training and manual absence without duplicates', () => {
  expect(vacationStaffing(['a', 'b', 'c'], [v('a', 'approved'), v('b', 'pending')], date, new Set(['a', 'c']))).toEqual({ confirmed: 2, pending: 1, available: 1, ifApproved: 0 });
});