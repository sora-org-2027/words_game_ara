import { describe, it, expect } from 'vitest';
import {
  computeReach,
  computeThresholds,
  mapPalm,
  DEFAULT_CALIBRATION,
} from '../src/input/calibration.js';

describe('calibration', () => {
  it('keeps safe defaults when no samples exist', () => {
    expect(computeThresholds({ openCounts: [], fistCounts: [] })).toEqual({
      closedMax: 1,
      openMin: 3,
    });
  });

  it('derives thresholds from the measurements', () => {
    expect(computeThresholds({ openCounts: [4, 4, 3], fistCounts: [0, 1, 0] })).toEqual({
      closedMax: 1,
      openMin: 2,
    });
  });

  it('never sets the open threshold below the closed one', () => {
    const result = computeThresholds({ openCounts: [2], fistCounts: [1] });
    expect(result.openMin).toBeGreaterThan(result.closedMax);
  });

  it('computes a padded reach area', () => {
    const points = [
      { x: 0.2, y: 0.3 },
      { x: 0.8, y: 0.3 },
      { x: 0.2, y: 0.7 },
      { x: 0.8, y: 0.7 },
      { x: 0.5, y: 0.5 },
      { x: 0.3, y: 0.4 },
      { x: 0.7, y: 0.6 },
      { x: 0.5, y: 0.4 },
      { x: 0.4, y: 0.6 },
    ];
    const reach = computeReach(points);
    expect(reach).not.toBeNull();
    if (reach) {
      expect(reach.x0).toBeLessThan(0.2);
      expect(reach.x1).toBeGreaterThan(0.8);
    }
  });

  it('ignores a reach that is too small', () => {
    const points = Array.from({ length: 9 }, () => ({ x: 0.5, y: 0.5 }));
    expect(computeReach(points)).toBeNull();
  });

  it('maps the palm through the reach area', () => {
    const reach = { x0: 0.2, y0: 0.2, x1: 0.8, y1: 0.8 };
    expect(mapPalm({ x: 0.5, y: 0.5 }, reach).x).toBeCloseTo(0.5);
    expect(mapPalm({ x: 0.5, y: 0.5 }, reach).y).toBeCloseTo(0.5);
    expect(mapPalm({ x: 0.1, y: 0.9 }, reach)).toEqual({ x: 0, y: 1 });
  });

  it('maps the palm directly without a reach area', () => {
    expect(mapPalm({ x: 0.3, y: 0.7 }, null)).toEqual({ x: 0.3, y: 0.7 });
  });

  it('exposes defaults', () => {
    expect(DEFAULT_CALIBRATION.reach).toBeNull();
    expect(DEFAULT_CALIBRATION.openMin).toBeGreaterThan(DEFAULT_CALIBRATION.closedMax);
  });
});
