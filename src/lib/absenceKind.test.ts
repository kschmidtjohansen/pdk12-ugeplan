import { describe, expect, it } from 'vitest';
import { absenceKind } from './absenceKind';
describe('absence classification without changing stored reasons', () => {
  it('recognizes ferie', () => expect(absenceKind('Ferie – vinter')).toBe('Ferie'));
  it('recognizes feriefridag separately', () => expect(absenceKind('Feriefridag')).toBe('Feriefridag'));
  it('recognizes afspadsering', () => expect(absenceKind('Afspadsering – fredag')).toBe('Afspadsering'));
  it('recognizes kursus and uddannelse', () => { expect(absenceKind('Kursus')).toBe('Kursus'); expect(absenceKind('Uddannelse – PCB')).toBe('Kursus'); });
  it('recognizes sickness', () => { expect(absenceKind('Sygdom')).toBe('Sygdom'); expect(absenceKind('Syg')).toBe('Sygdom'); });
  it('keeps child sickness separate', () => expect(absenceKind('Barn syg')).toBe('Barn syg'));
  it('recognizes care days', () => expect(absenceKind('Omsorgsdag')).toBe('Omsorgsdag'));
});