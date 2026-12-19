import { describe, expect, it } from 'vitest';
import {
  DEFAULT_WORK_HOURS, bookedMinutes, classifyDayLoad, dayHours, defaultTimes, normMinutes, parseWorkHours, serializeWorkHours,
} from './workHours';

const afd05 = parseWorkHours(JSON.stringify({
  1: { start: '07:00', end: '15:00' }, 2: { start: '07:00', end: '15:00' }, 3: { start: '07:00', end: '15:00' },
  4: { start: '07:00', end: '15:00' }, 5: { start: '07:00', end: '14:30' }, 6: null, 7: null,
}));
// 14.–18. december 2026 = mandag–fredag
const MON = '2026-12-14', FRI = '2026-12-18', SAT = '2026-12-19';

describe('normtid pr. afdeling', () => {
  it('standard er 08–16 mandag–fredag, som planlæggeren foreslår i dag', () => {
    expect(dayHours(DEFAULT_WORK_HOURS, MON)).toEqual({ start: '08:00', end: '16:00' });
    expect(dayHours(DEFAULT_WORK_HOURS, FRI)).toEqual({ start: '08:00', end: '16:00' });
    expect(normMinutes(DEFAULT_WORK_HOURS, MON)).toBe(480);
  });

  it('afdeling 05: 07–15 og fredag 07–14:30', () => {
    expect(normMinutes(afd05, MON)).toBe(480);
    expect(normMinutes(afd05, FRI)).toBe(450);
    expect(normMinutes(afd05, SAT)).toBe(0);
  });

  it('ugyldige eller manglende indstillinger giver standard', () => {
    expect(parseWorkHours(null)).toEqual(DEFAULT_WORK_HOURS);
    expect(parseWorkHours('ikke json')).toEqual(DEFAULT_WORK_HOURS);
    expect(dayHours(parseWorkHours(JSON.stringify({ 1: { start: '15:00', end: '07:00' } })), MON)).toEqual(DEFAULT_WORK_HOURS[1]);
  });

  it('kan gemmes og læses igen', () => {
    expect(parseWorkHours(serializeWorkHours(afd05))).toEqual(afd05);
  });
});

describe('booket tid', () => {
  it('lægger opgaver sammen uanset mødetid', () => {
    expect(bookedMinutes([{ from: '07:00', to: '11:00' }, { from: '11:30', to: '15:00' }])).toBe(450);
  });
  it('tæller overlap kun én gang', () => {
    expect(bookedMinutes([{ from: '07:00', to: '15:00' }, { from: '10:00', to: '12:00' }])).toBe(480);
  });
  it('ignorerer opgaver uden gyldig tid', () => {
    expect(bookedMinutes([{ from: '15:00', to: '07:00' }, { from: null, to: '12:00' }])).toBe(0);
  });
});

describe('belastning', () => {
  it('07–15 er fuldt booket en mandag i 05', () => {
    expect(classifyDayLoad(480, 480)).toMatchObject({ level: 'full', freeMinutes: 0, overtimeMinutes: 0 });
  });
  it('fredag 07–14:30 er fuldt booket, når normtiden er 7,5 t', () => {
    expect(classifyDayLoad(450, 450).level).toBe('full');
  });
  it('08:01–16:00 (479 min) er fuldt booket takket være 15 minutters tolerance', () => {
    expect(classifyDayLoad(479, 480).level).toBe('full');
  });
  it('mindre end 2 timer fri er næsten fuld og ikke ledig', () => {
    expect(classifyDayLoad(390, 480)).toMatchObject({ level: 'nearlyFull', freeMinutes: 90 });
  });
  it('mindst 2 timer fri er delvist booket og ledig', () => {
    expect(classifyDayLoad(360, 480)).toMatchObject({ level: 'partial', freeMinutes: 120 });
  });
  it('ingen opgaver er ledig', () => {
    expect(classifyDayLoad(0, 480).level).toBe('free');
  });
  it('mere end normtiden er overarbejde', () => {
    expect(classifyDayLoad(540, 480)).toMatchObject({ level: 'full', overtimeMinutes: 60 });
  });
  it('en dag uden normtid (weekend) med opgaver er overarbejde', () => {
    expect(classifyDayLoad(240, 0)).toMatchObject({ level: 'full', overtimeMinutes: 240 });
  });
});

describe('standardtider for nye opgaver', () => {
  it('følger afdelingens normtid, også fredag', () => {
    expect(defaultTimes(afd05, MON)).toEqual({ fromTime: '07:00', toTime: '15:00' });
    expect(defaultTimes(afd05, FRI)).toEqual({ fromTime: '07:00', toTime: '14:30' });
  });
  it('bruger mandagens tider en dag uden normtid', () => {
    expect(defaultTimes(afd05, SAT)).toEqual({ fromTime: '07:00', toTime: '15:00' });
  });
});

describe('loadPercent', () => {
  it('regner belægning i procent af normtiden og er 0 på fridage', async () => {
    const { loadPercent, DEFAULT_WORK_HOURS } = await import('./workHours');
    expect(loadPercent([{ from: '08:00', to: '12:00' }], DEFAULT_WORK_HOURS, '2026-12-21')).toBe(50);
    expect(loadPercent([{ from: '07:00', to: '17:00' }], DEFAULT_WORK_HOURS, '2026-12-21')).toBe(125);
    expect(loadPercent([{ from: '08:00', to: '12:00' }], DEFAULT_WORK_HOURS, '2026-12-20')).toBe(0);
  });
});
