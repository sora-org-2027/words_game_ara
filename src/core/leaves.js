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
 * Build the leaves of a level: shuffled letters, spread across the width
 * and staggered down the screen.
 * @param {string[]} letters
 * @param {() => number} random
 * @returns {Array<{ letter: string, x: number, y: number, speed: number }>}
 */
export function createLeaves(letters, random = Math.random) {
  const count = letters.length;
  const shuffled = shuffle(letters, random);
  const margin = 32;
  const usable = DESIGN_WIDTH - LEAF_W - margin * 2;
  const laneStep = count > 1 ? usable / (count - 1) : 0;
  const jitterLimit = Math.min(26, laneStep * 0.28);
  const ySpan = DESIGN_HEIGHT + LEAF_H;

  return shuffled.map((letter, index) => {
    const jitter = (random() - 0.5) * 2 * jitterLimit;
    const x = Math.max(
      margin,
      Math.min(DESIGN_WIDTH - LEAF_W - margin, margin + index * laneStep + jitter)
    );
    const y = -LEAF_H + ((index + 0.5) * ySpan) / count + (random() - 0.5) * 30;
    const speed = FALL_SPEED + (index % 3) * 7 + random() * 4;
    return { letter, x, y, speed };
  });
}
