import { describe, expect, it } from 'vitest';
import { absenceOn, buildRotationPlan, generateRotation, groupPlanByWeek, summarizePlan, type DutyRotationConfig } from './dutyRotation';

// Kørevagt Fredericia 2027: mandag 4. januar er uge 1.
const config: DutyRotationConfig = {
  startDate: '2027-01-04',
  endDate: '2027-03-28', // 12 uger
  weekendStartsOn: 5,
  weekdays: {
    1: { a: 'nicolai', b: 'madsf' },
    2: { a: 'phillip', b: 'ronnie' },
    3: { a: 'lars', b: 'martin' },
    4: { a: 'henrik', b: 'mark' },
  },
  weekend: ['henrik', 'mark', 'lars', 'ronnie', 'phillip', 'martin', 'madsf', 'nicolai'],
};
const byDate = (cfg = config) => Object.fromEntries(generateRotation(cfg).map((d) => [d.date, d.employeeId]));

describe('vagtrul', () => {
  it('hverdage skifter mellem to personer hver anden uge', () => {
    const r = byDate();
    expect(r['2027-01-04']).toBe('nicolai'); // mandag uge 1
    expect(r['2027-01-11']).toBe('madsf');   // mandag uge 2
    expect(r['2027-01-18']).toBe('nicolai'); // mandag uge 3
    expect(r['2027-01-07']).toBe('henrik');  // torsdag uge 1
    expect(r['2027-01-14']).toBe('mark');    // torsdag uge 2
  });

  it('weekenden (fredag–søndag) går på omgang og starter forfra efter sidste person', () => {
    const r = byDate();
    expect([r['2027-01-08'], r['2027-01-09'], r['2027-01-10']]).toEqual(['henrik', 'henrik', 'henrik']);
    expect(r['2027-01-16']).toBe('mark');
    expect(r['2027-02-28']).toBe('nicolai'); // søndag uge 8
    expect(r['2027-03-05']).toBe('henrik');  // fredag uge 9: forfra
  });

  it('weekend fra lørdag lader fredag følge hverdagsmønstret', () => {
    const r = byDate({ ...config, weekendStartsOn: 6, weekdays: { ...config.weekdays, 5: { a: 'lars', b: 'martin' } } });
    expect(r['2027-01-08']).toBe('lars');
    expect(r['2027-01-09']).toBe('henrik');
  });

  it('uge-skiftet fortsætter hen over et år med 53 uger', () => {
    const r = byDate({ ...config, startDate: '2026-12-21', endDate: '2027-01-10' }); // uge 52, 53, 1
    expect([r['2026-12-21'], r['2026-12-28'], r['2027-01-04']]).toEqual(['nicolai', 'madsf', 'nicolai']);
  });

  it('en periode, der starter midt i ugen, opretter kun dage i perioden', () => {
    const days = generateRotation({ ...config, startDate: '2027-01-06', endDate: '2027-01-08' });
    expect(days.map((d) => d.date)).toEqual(['2027-01-06', '2027-01-07', '2027-01-08']);
    expect(days[0].employeeId).toBe('lars');
  });

  it('omvendte eller manglende datoer giver intet rul', () => {
    expect(generateRotation({ ...config, startDate: '2027-02-01', endDate: '2027-01-01' })).toEqual([]);
    expect(generateRotation({ ...config, endDate: '' })).toEqual([]);
  });

  it('dage med en eksisterende vagt springes over og tælles ikke med', () => {
    const days = generateRotation({ ...config, endDate: '2027-01-10' });
    const plan = buildRotationPlan(days, {}, new Set(['2027-01-04', '2027-01-05']), []);
    const s = summarizePlan(plan);
    expect(plan[0].status).toBe('existing');
    expect(s.skippedExisting).toBe(2);
    expect(s.toCreate).toBe(5);
  });

  it('manuel rettelse af en dag vinder over rullet, og en tom dag oprettes ikke', () => {
    const days = generateRotation({ ...config, endDate: '2027-01-10' });
    const plan = buildRotationPlan(days, { '2027-01-04': 'mark', '2027-01-05': null }, new Set(), []);
    expect(plan[0].employeeId).toBe('mark');
    expect(plan[1].status).toBe('empty');
    expect(summarizePlan(plan).toCreate).toBe(6);
  });

  it('fravær markeres som konflikt, men blokerer ikke; godkendt vinder over afventende', () => {
    const absences = [
      { userId: 'nicolai', start: '2027-01-01', end: '2027-01-04', pending: true },
      { userId: 'nicolai', start: '2027-01-04', end: '2027-01-04' },
      { userId: 'phillip', start: '2027-01-05', end: '2027-01-05', pending: true },
    ];
    expect(absenceOn(absences, 'nicolai', '2027-01-04')).toBe('approved');
    expect(absenceOn(absences, 'nicolai', '2027-01-05')).toBeNull();
    const plan = buildRotationPlan(generateRotation({ ...config, endDate: '2027-01-10' }), {}, new Set(), absences);
    expect(plan[1].absence).toBe('pending');
    const s = summarizePlan(plan);
    expect(s.absenceConflicts).toBe(2);
    expect(s.toCreate).toBe(7);
  });

  it('forhåndsvisningen grupperer i hele uger mandag–søndag', () => {
    const plan = buildRotationPlan(generateRotation({ ...config, startDate: '2027-01-06', endDate: '2027-01-12' }), {}, new Set(), []);
    const weeks = groupPlanByWeek(plan);
    expect(weeks.map((w) => w.isoWeek)).toEqual([1, 2]);
    expect(weeks[0].days[0]).toBeNull();
    expect(weeks[0].days[2]?.date).toBe('2027-01-06');
  });
});
