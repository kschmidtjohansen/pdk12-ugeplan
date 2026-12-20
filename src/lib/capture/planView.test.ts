import { describe, expect, it } from 'vitest';
import { approxArea, labelPoint, readPlan, svgFrame, totalArea } from './planView';

const plan = {
  version: 1, unit: 'm', method: 'ar', scaleSource: 'ar', bounds: { w: 7, h: 3 }, ceilingHeightM: 2.5,
  walls: [[0, 0, 7, 0], [0, 3, 7, 3], [0, 0, 0, 3], [7, 0, 7, 3], [4, 0, 4, 1], [4, 1.9, 4, 3]],
  rooms: [
    { id: 1, name: 'Rum 1', polygon: [[0, 0], [4, 0], [4, 3], [0, 3]], areaM2: 12 },
    { id: 2, name: 'Rum 2', polygon: [[4, 0], [7, 0], [7, 3], [4, 3]], areaM2: 9.04 },
  ],
  doors: [{ x: 4, y: 1.45, widthM: 0.9, wall: 'v' }],
};

describe('plantegning fra optagelse', () => {
  it('læser planen og skriver arealer som "ca."', () => {
    const p = readPlan(plan)!;
    expect(p.rooms).toHaveLength(2);
    expect(approxArea(totalArea(p))).toBe('ca. 21,0 m²');
    expect(approxArea(9.04)).toBe('ca. 9,0 m²');
  });
  it('afviser noget, der ikke er en plan', () => {
    expect(readPlan(null)).toBeNull();
    expect(readPlan({ bounds: { w: -1, h: 2 }, walls: [], rooms: [] })).toBeNull();
    expect(readPlan({ ...plan, bounds: { w: 1e6, h: 3 } })).toBeNull();
    expect(readPlan({ ...plan, walls: [[0, 0, 'x', 1]], rooms: [{ polygon: [[0, 0]], areaM2: 1 }] })!.walls).toHaveLength(0);
  });
  it('vender y-aksen til SVG og placerer rummets navn i midten', () => {
    const f = svgFrame(readPlan(plan)!, 0.5);
    expect(f.viewBox).toBe('0 0 8.00 4.00');
    expect(f.y(0)).toBe(3.5);
    expect(f.y(3)).toBe(0.5);
    expect(labelPoint([[0, 0], [4, 0], [4, 3], [0, 3]])).toEqual([2, 1.5]);
  });
});
