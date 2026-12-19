import { describe, expect, it } from 'vitest';
import { fullAddress, navigationUrl } from './navigation';

describe('navigation', () => {
  it('samler adressen og springer tomme dele over', () => {
    expect(fullAddress({ location: 'Vestergade 12', zip_code: '6000', city: 'Kolding' })).toBe('Vestergade 12, 6000, Kolding');
    expect(fullAddress({ location: 'Havnen', zip_code: null, city: undefined } as never)).toBe('Havnen');
  });
  it('bruger Apple Maps på iPhone og Google Maps ellers', () => {
    expect(navigationUrl('Vestergade 12', 'Mozilla (iPhone)', false)).toBe('https://maps.apple.com/?daddr=Vestergade%2012');
    expect(navigationUrl('Vestergade 12', 'Mozilla (Linux; Android)', false)).toBe('https://www.google.com/maps/dir/?api=1&destination=Vestergade%2012');
  });
});
