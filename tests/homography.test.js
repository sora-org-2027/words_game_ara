import { describe, expect, it } from 'vitest';

import {
  applyHomography,
  computeHomography,
  quadToUnitSquare,
  unitSquareToQuad,
} from '../src/wall/homography.js';

describe('wall homography', () => {
  const quad = [
    { x: 0.12, y: 0.14 },
    { x: 0.88, y: 0.1 },
    { x: 0.92, y: 0.86 },
    { x: 0.08, y: 0.9 },
  ];
  const unit = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ];

  it('maps the unit square onto the calibrated quad and back', () => {
    const forward = unitSquareToQuad(quad);
    const inverse = quadToUnitSquare(quad);
    expect(forward).not.toBeNull();
    expect(inverse).not.toBeNull();
    if (!forward || !inverse) return;

    for (let i = 0; i < 4; i += 1) {
      const mapped = applyHomography(forward, unit[i]);
      expect(mapped.x).toBeCloseTo(quad[i].x, 6);
      expect(mapped.y).toBeCloseTo(quad[i].y, 6);
      const back = applyHomography(inverse, mapped);
      expect(back.x).toBeCloseTo(unit[i].x, 6);
      expect(back.y).toBeCloseTo(unit[i].y, 6);
    }

    const center = applyHomography(forward, { x: 0.5, y: 0.5 });
    const centerBack = applyHomography(inverse, center);
    expect(centerBack.x).toBeCloseTo(0.5, 6);
    expect(centerBack.y).toBeCloseTo(0.5, 6);
  });

  it('returns the identity when source and target match', () => {
    const h = computeHomography(unit, unit);
    expect(h).not.toBeNull();
    if (!h) return;
    const p = applyHomography(h, { x: 0.25, y: 0.7 });
    expect(p.x).toBeCloseTo(0.25, 6);
    expect(p.y).toBeCloseTo(0.7, 6);
  });

  it('rejects degenerate quads', () => {
    expect(
      computeHomography(unit, [
        { x: 0, y: 0 },
        { x: 0, y: 0 },
        { x: 1, y: 1 },
        { x: 0, y: 1 },
      ])
    ).toBeNull();
  });
});
