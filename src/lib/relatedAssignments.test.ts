import { describe, expect, it } from 'vitest';
import { atSameAddress, byCloseness, likelyDuplicates, postcodeOf, relativeDay, sameAddress, similarText, streetQuery } from './relatedAssignments';

const row = (id: string, location: string, assignment_date: string) => ({ id, title: `Opgave ${id}`, location, case_number: null, assignment_date });

describe('relatedAssignments', () => {
  it('reads street, house number and postcode', () => {
    expect(streetQuery('Vestergade 12A, 7000 Fredericia')).toBe('Vestergade 12A');
    expect(streetQuery('  Skt.  Hans Gade 3 ')).toBe('Skt. Hans Gade 3');
    expect(streetQuery('Fredericia')).toBeNull();
    expect(streetQuery('12')).toBeNull();
    expect(postcodeOf('Vestergade 12, 1. tv, 7000 Fredericia')).toBe('7000');
    expect(postcodeOf('Vestergade 12')).toBeNull();
  });

  it('matches the same address, not the neighbour', () => {
    expect(sameAddress('Vestergade 12, 7000 Fredericia', 'vestergade 12')).toBe(true);
    expect(sameAddress('Vestergade 12 A, 7000 Fredericia', 'Vestergade 12A, 7000 Fredericia')).toBe(true);
    expect(sameAddress('Vestergade 12, 7000 Fredericia', 'Vestergade 120, 7000 Fredericia')).toBe(false);
    expect(sameAddress('Vestergade 12, 7000 Fredericia', 'Vestergade 12, 6000 Kolding')).toBe(false);
    expect(sameAddress('Fredericia', 'Fredericia')).toBe(false);
  });

  it('keeps other tasks at the address, newest first, without the task itself or its series', () => {
    const rows = [
      row('a', 'Vestergade 12, 7000 Fredericia', '2026-11-01'),
      row('b', 'Vestergade 120, 7000 Fredericia', '2026-12-01'),
      row('c', 'Vestergade 12, 7000 Fredericia', '2026-12-10'),
      row('self', 'Vestergade 12, 7000 Fredericia', '2026-12-20'),
      row('series', 'Vestergade 12, 7000 Fredericia', '2026-12-21'),
    ];
    expect(atSameAddress(rows, 'Vestergade 12, 7000 Fredericia', ['self', 'series']).map(r => r.id)).toEqual(['c', 'a']);
  });

  it('treats only recent and upcoming tasks as likely duplicates', () => {
    const rows = [row('old', 'x', '2026-10-01'), row('recent', 'x', '2026-12-01'), row('next', 'x', '2027-01-05')];
    expect(likelyDuplicates(rows, '2026-12-20').map(r => r.id)).toEqual(['recent', 'next']);
  });

  it('builds search text and readable days', () => {
    expect(similarText('Vandskade', 'Vestergade 12', '  Fugt i kælder ')).toBe('Vandskade · Vestergade 12 · Fugt i kælder');
    expect(similarText('Vandskade', '', null)).toBe('Vandskade');
    expect(relativeDay('2026-12-20', '2026-12-20')).toBe('i dag');
    expect(relativeDay('2026-12-21', '2026-12-20')).toBe('i morgen');
    expect(relativeDay('2026-12-19', '2026-12-20')).toBe('i går');
    expect(relativeDay('2026-11-03', '2026-12-20')).toBe('03-11-2026');
  });
});

describe('byCloseness', () => {
  it('puts the new task’s own days first, then the closest to today', () => {
    const r = (id: string, d: string) => ({ id, title: id, location: 'x', case_number: null, assignment_date: d });
    const rows = [r('far', '2026-12-29'), r('near', '2026-12-18'), r('own', '2027-01-04')];
    expect(byCloseness(rows, '2026-12-20', ['2027-01-04']).map(x => x.id)).toEqual(['own', 'near', 'far']);
  });
});
