import { describe, expect, it } from 'vitest';
import { accessUntilByUser } from './departmentAccess';
import { isTemporaryExpiredOn } from '@/utils/employeeAvailability';

describe('accessUntilByUser', () => {
  it('giver slutdato for medarbejdere, der kun er i afdelingen via lån', () => {
    const m = accessUntilByUser([
      { user_id: 'fast' },
      { user_id: 'laant', loan_id: 'l1', loan_until: '2026-12-05' },
    ]);
    expect(m.get('fast')).toBeNull();
    expect(m.get('laant')).toBe('2026-12-05');
  });

  it('fast adgang vinder over lån', () => {
    const m = accessUntilByUser([
      { user_id: 'x', loan_id: 'l1', loan_until: '2026-12-05' },
      { user_id: 'x', loan_id: null },
    ]);
    expect(m.get('x')).toBeNull();
  });

  it('bruger den seneste slutdato ved flere lån', () => {
    const m = accessUntilByUser([
      { user_id: 'x', loan_id: 'l1', loan_until: '2026-12-05' },
      { user_id: 'x', loan_id: 'l2', loan_until: '2026-12-12' },
    ]);
    expect(m.get('x')).toBe('2026-12-12');
  });

  it('lån uden slutdato (før databasen har kolonnen) behandles som fast', () => {
    expect(accessUntilByUser([{ user_id: 'x', loan_id: 'l1' }]).get('x')).toBeNull();
  });
});

describe('isTemporaryExpiredOn med lån', () => {
  const laant = { accessUntil: '2026-12-05' };
  it('er tilgængelig til og med lånets sidste dag', () => {
    expect(isTemporaryExpiredOn(laant, '2026-12-05')).toBe(false);
    expect(isTemporaryExpiredOn(laant, '2026-12-02')).toBe(false);
  });
  it('er væk efter lånets slutdato', () => {
    expect(isTemporaryExpiredOn(laant, '2026-12-07')).toBe(true);
    expect(isTemporaryExpiredOn(laant, new Date('2026-12-08T09:00:00'))).toBe(true);
  });
  it('rører ikke medarbejdere uden lån', () => {
    expect(isTemporaryExpiredOn({}, '2030-01-01')).toBe(false);
  });
});
