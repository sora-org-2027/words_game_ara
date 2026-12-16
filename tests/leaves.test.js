import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/core/levels.js';
import { LEAF_W, createLeaves, shuffle } from '../src/core/leaves.js';
import { DESIGN_WIDTH } from '../src/render/draw.js';

/**
 * @param {number} seed
 * @returns {() => number}
 */
function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

describe('falling leaves', () => {
  it('shuffles without losing or adding letters', () => {
    const original = ['غ', 'ز', 'ا', 'ل', 'م'];
    const mixed = shuffle(original, seeded(7));
    expect(mixed).toHaveLength(original.length);
    expect([...mixed].sort()).toEqual([...original].sort());
    expect(mixed).not.toEqual(original);
  });

  it('creates one leaf per letter, spread across the screen width', () => {
    const letters = LEVELS[0].letters;
    const leaves = createLeaves(letters, seeded(11));
    expect(leaves).toHaveLength(letters.length);
    expect(leaves.map((leaf) => leaf.letter).sort()).toEqual([...letters].sort());
    for (const leaf of leaves) {
      expect(leaf.x).toBeGreaterThanOrEqual(32);
      expect(leaf.x).toBeLessThanOrEqual(DESIGN_WIDTH - LEAF_W - 32);
      expect(leaf.speed).toBeGreaterThan(0);
    }
    const xs = leaves.map((leaf) => leaf.x);
    expect(Math.min(...xs)).toBeLessThan(120);
    expect(Math.max(...xs)).toBeGreaterThan(DESIGN_WIDTH - LEAF_W - 120);
  });
});
