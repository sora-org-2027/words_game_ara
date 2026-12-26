/**
 * Falling leaves for a level.
 *
 * The letters are shuffled so the word's letters are not placed in word
 * order, and every leaf gets its own lane across the full screen width.
 */

import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../render/draw.js';

export const LEAF_W = 116;
export const LEAF_H = 170;
export const FALL_SPEED = 34;
export const EXTRA_LEAVES = 4;
const EDGE_MARGIN = 90;

/**
 * Fisher-Yates shuffle.
 * @template T
 * @param {T[]} items
 * @param {() => number} random
 * @returns {T[]}
 */
export function shuffle(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * A random x position for a leaf, across the whole screen width.
 * @param {() => number} random
 * @returns {number}
 */
export function randomLeafX(random = Math.random) {
  return EDGE_MARGIN + random() * (DESIGN_WIDTH - LEAF_W - EDGE_MARGIN * 2);
}

/**
 * Build the leaves of a level: the letters plus a few extra shuffled
 * distractors, at random independent x and y positions spread over the
 * screen so they never form a line.
 * @param {string[]} letters
 * @param {() => number} random
 * @returns {Array<{ letter: string, x: number, y: number, speed: number }>}
 */
export function createLeaves(letters, random = Math.random) {
  const pool = [...letters];
  for (let i = 0; i < EXTRA_LEAVES; i += 1) {
    pool.push(letters[Math.floor(random() * letters.length)]);
  }
  const count = pool.length;
  const shuffled = shuffle(pool, random);
  const margin = EDGE_MARGIN;
  const usable = DESIGN_WIDTH - LEAF_W - margin * 2;
  const laneStep = count > 1 ? usable / (count - 1) : 0;
  const jitterLimit = Math.min(26, laneStep * 0.3);
  const ySpan = DESIGN_HEIGHT + LEAF_H;
  const lanes = shuffle(
    Array.from({ length: count }, (_, i) => i),
    random
  );
  const rows = shuffle(
    Array.from({ length: count }, (_, i) => i),
    random
  );

  return shuffled.map((letter, index) => {
    const jitter = (random() - 0.5) * 2 * jitterLimit;
    const x = Math.max(
      margin,
      Math.min(DESIGN_WIDTH - LEAF_W - margin, margin + lanes[index] * laneStep + jitter)
    );
    const y = -LEAF_H + ((rows[index] + 0.5) * ySpan) / count + (random() - 0.5) * 35;
    const speed = FALL_SPEED + random() * 12;
    return { letter, x, y, speed };
  });
}
