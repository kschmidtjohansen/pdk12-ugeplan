import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Assignment } from '@/types/assignment';

// A small stand-in for Leaflet: records what the day map asks the map to do.
const lf = vi.hoisted(() => {
  const calls = { flyTo: [] as unknown[][], flyToBounds: 0, fitBounds: 0, routes: [] as string[] };
  const markers: { html: string; el: HTMLElement }[] = [];
  const group = { clearLayers: () => { markers.length = 0; }, addTo: () => group };
  const map = {
    setView: () => map, getZoom: () => 11, remove: () => {}, invalidateSize: () => {},
    fitBounds: () => { calls.fitBounds++; }, flyToBounds: () => { calls.flyToBounds++; },
    flyTo: (...a: unknown[]) => { calls.flyTo.push(a); },
    attributionControl: { setPrefix: () => {} },
  };
  const L = {
    map: () => map,
    control: { zoom: () => ({ addTo: () => {} }) },
    tileLayer: () => ({ addTo: () => {} }),
    layerGroup: () => group,
    latLng: (lat: number, lng: number) => ({ lat, lng }),
    latLngBounds: (pts: unknown) => pts,
    polyline: (_p: unknown, o: { className: string }) => { calls.routes.push(o.className); return { addTo: () => {} }; },
    divIcon: (o: { html: string }) => o,
    marker: (_ll: unknown, o: { icon: { html: string } }) => {
      const el = document.createElement('div');
      el.innerHTML = o.icon.html;
      const m = { bindTooltip: () => m, on: () => m, addTo: () => { markers.push({ html: o.icon.html, el }); return m; }, getElement: () => el };
      return m;
    },
  };
  return { L, calls, markers };
});
vi.mock('leaflet', () => ({ default: lf.L }));
vi.mock('leaflet/dist/leaflet.css', () => ({}));
vi.mock('@/context/TranslationContext', () => ({ useTranslation: () => ({ t: (k: string) => k }) }));

import DayMap from './DayMap';

class RO { observe() {} disconnect() {} }
beforeEach(() => { vi.stubGlobal('ResizeObserver', RO); lf.calls.flyTo = []; lf.calls.flyToBounds = 0; lf.calls.fitBounds = 0; lf.calls.routes = []; });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const task = (id: string, from: string, lat: number): Assignment =>
  ({ id, title: id, fromTime: from, toTime: '23:00', lat, lng: 9.5, cars: ['c1'] }) as unknown as Assignment;
const items = [{ assignment: task('a', '08:00', 55.5), n: 1 }, { assignment: task('b', '10:00', 55.6), n: 2 }];

describe('DayMap', () => {
  it('lader nålene falde ind og ruten tegne sig første gang, men ikke ved hvert minut', () => {
    const { rerender } = render(<DayMap items={items} nowMin={60} onOpen={vi.fn()} />);
    expect(lf.markers.every(m => m.html.includes('is-drop'))).toBe(true);
    expect(lf.calls.routes).toEqual(['facet-map-route is-in']);
    expect(lf.calls.fitBounds).toBe(1);
    rerender(<DayMap items={[...items]} nowMin={61} onOpen={vi.fn()} />);
    expect(lf.markers.some(m => m.html.includes('is-drop'))).toBe(false);
    expect(lf.calls.fitBounds).toBe(1);
  });

  it('flyver hen til den valgte opgave, lyser dens nål op og flyver tilbage bagefter', () => {
    const { rerender } = render(<DayMap items={items} nowMin={60} onOpen={vi.fn()} />);
    expect(lf.calls.flyToBounds).toBe(0);
    rerender(<DayMap items={items} nowMin={60} onOpen={vi.fn()} focusId="b" />);
    expect(lf.calls.flyTo[0][0]).toEqual({ lat: 55.6, lng: 9.5 });
    expect(lf.markers[1].el.querySelector('.facet-map-pin')!.classList.contains('is-focus')).toBe(true);
    rerender(<DayMap items={items} nowMin={60} onOpen={vi.fn()} focusId={null} />);
    expect(lf.calls.flyToBounds).toBe(1);
    expect(lf.markers[1].el.querySelector('.facet-map-pin')!.classList.contains('is-focus')).toBe(false);
  });
});
