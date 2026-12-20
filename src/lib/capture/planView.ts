/**
 * Plantegning fra en optagelse (lavet på GPU-serveren, services/gpu-worker/worker/floorplan.py) til
 * noget, der kan tegnes som SVG. Planen er altid ikke målfast: arealer vises med "ca.".
 */

export interface CapturePlan {
  version: 1;
  unit: 'm';
  method: 'ar' | 'video';
  scaleSource: 'ar' | 'model' | 'known-measure';
  bounds: { w: number; h: number };
  ceilingHeightM: number;
  walls: [number, number, number, number][];
  rooms: { id: number; name: string; polygon: [number, number][]; areaM2: number }[];
  doors: { x: number; y: number; widthM: number; wall: 'h' | 'v' }[];
  source?: 'capture';
  measured?: false;
  notToScale?: true;
}

/** Validates the JSON from the server; anything unexpected gives null (nothing is drawn). */
export function readPlan(value: unknown): CapturePlan | null {
  const p = value as Partial<CapturePlan> | null;
  if (!p || typeof p !== 'object' || !p.bounds || !Array.isArray(p.walls) || !Array.isArray(p.rooms)) return null;
  const finite = (n: unknown) => typeof n === 'number' && Number.isFinite(n);
  if (!finite(p.bounds.w) || !finite(p.bounds.h) || p.bounds.w <= 0 || p.bounds.h <= 0 || p.bounds.w > 500 || p.bounds.h > 500) return null;
  const walls = p.walls.filter(w => Array.isArray(w) && w.length === 4 && w.every(finite));
  const rooms = p.rooms.filter(r => r && Array.isArray(r.polygon) && r.polygon.length >= 3 && finite(r.areaM2));
  const doors = Array.isArray(p.doors) ? p.doors.filter(d => d && finite(d.x) && finite(d.y) && finite(d.widthM)) : [];
  return { ...(p as CapturePlan), walls, rooms, doors };
}

const fmt = (n: number, digits = 1) => n.toLocaleString('da-DK', { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** "ca. 12,4 m²" — plans from a recording are never to scale. */
export const approxArea = (m2: number) => `ca. ${fmt(m2)} m²`;

export const totalArea = (p: CapturePlan) => p.rooms.reduce((s, r) => s + r.areaM2, 0);

export const SCALE_TEXT: Record<CapturePlan['scaleSource'], string> = {
  ar: 'Målestok fra telefonens AR',
  model: 'Målestok beregnet ud fra billederne',
  'known-measure': 'Målestok rettet med dit kendte mål',
};

/** Centre of a polygon (average of its corners) for the room label. */
export function labelPoint(poly: [number, number][]): [number, number] {
  const [sx, sy] = poly.reduce(([ax, ay], [x, y]) => [ax + x, ay + y], [0, 0]);
  return [sx / poly.length, sy / poly.length];
}

/**
 * SVG coordinates: the plan's y axis points up (north), SVG's points down, so y is flipped.
 * A margin of 0.4 m leaves room for labels at the edge.
 */
export function svgFrame(p: CapturePlan, margin = 0.4) {
  const w = p.bounds.w + margin * 2;
  const h = p.bounds.h + margin * 2;
  const x = (v: number) => v + margin;
  const y = (v: number) => h - (v + margin);
  return { viewBox: `0 0 ${fmt(w, 2).replace(',', '.')} ${fmt(h, 2).replace(',', '.')}`, w, h, x, y };
}
