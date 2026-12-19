import type { Assignment } from '@/types/assignment';

/** "Vestergade 12, 6000, Kolding" from the assignment's address parts. */
export const fullAddress = (a: Pick<Assignment, 'location' | 'zip_code' | 'city'>): string =>
  [a.location, a.zip_code, a.city].filter(Boolean).join(', ');

/** Route link to the address: Apple Maps on iPhone/iPad, Google Maps elsewhere. */
export function navigationUrl(address: string, ua = typeof navigator !== 'undefined' ? navigator.userAgent : '', touchMac = typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1): string {
  const ios = /iPad|iPhone|iPod/.test(ua) || touchMac;
  const q = encodeURIComponent(address);
  return ios ? `https://maps.apple.com/?daddr=${q}` : `https://www.google.com/maps/dir/?api=1&destination=${q}`;
}
