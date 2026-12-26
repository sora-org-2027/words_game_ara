import { describe, it, expect } from 'vitest';
import {
  computeReach,
  computeThresholds,
  mapPalm,
  DEFAULT_CALIBRATION,
} from '../src/input/calibration.js';
import { calibrationScene } from '../src/scenes/calibration.js';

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

  it('maps the central camera area onto the full screen without a reach area', () => {
    expect(mapPalm({ x: 0.5, y: 0.5 }, null)).toEqual({ x: 0.5, y: 0.5 });
    expect(mapPalm({ x: 0.25, y: 0.75 }, null)).toEqual({ x: 0, y: 1 });
    expect(mapPalm({ x: 0.1, y: 0.9 }, null)).toEqual({ x: 0, y: 1 });
    expect(mapPalm({ x: 0.75, y: 0.25 }, null)).toEqual({ x: 1, y: 0 });
  });

  it('exposes defaults', () => {
    expect(DEFAULT_CALIBRATION.reach).toBeNull();
    expect(DEFAULT_CALIBRATION.openMin).toBeGreaterThan(DEFAULT_CALIBRATION.closedMax);
  });
});

describe('calibration scene', () => {
  /**
   * @param {number} x
   * @param {number} y
   * @param {number} fingers
   */
  const handAt = (x, y, fingers) =>
    /** @type {any} */ ({
      getCursor: () => ({ x, y }),
      getExtendedFingers: () => fingers,
    });

  it('does not advance while the hand is outside the dashed frame', () => {
    calibrationScene.reset();
    const outsideOpen = handAt(100, 100, 4);
    calibrationScene.update(outsideOpen, 0);
    calibrationScene.update(outsideOpen, 1000);
    expect(calibrationScene.phase).toBe('open');
    expect(calibrationScene.praise).toBeNull();
  });

  it('runs open hand, fist and reopen with the hand inside the frame', () => {
    calibrationScene.reset();
    const open = handAt(720, 405, 4);
    calibrationScene.update(open, 1000);
    calibrationScene.update(open, 1500);
    expect(calibrationScene.praise?.text).toBe('أحسنت!');
    calibrationScene.update(open, 1821);
    expect(calibrationScene.phase).toBe('fist');

    const fist = handAt(720, 405, 0);
    calibrationScene.update(fist, 2000);
    calibrationScene.update(fist, 2421);
    expect(calibrationScene.praise?.text).toBe('أحسنت!');
    calibrationScene.update(fist, 2742);
    expect(calibrationScene.phase).toBe('confirm');

    const reopen = handAt(720, 405, 4);
    calibrationScene.update(reopen, 3000);
    calibrationScene.update(reopen, 3301);
    expect(calibrationScene.praise?.text).toBe('ممتاز!');
    expect(calibrationScene.result).toEqual({ closedMax: 0, openMin: 3, reach: null });
    expect(calibrationScene.update(reopen, 3722)).toBe(true);
    expect(calibrationScene.phase).toBe('done');
  });
});
