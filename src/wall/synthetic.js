/**
 * Synthetic wall camera for building and testing the wall detector
 * without a projector or a physical camera.
 *
 * It renders what a camera beside a projector would see: the expected
 * projected frame warped into a nearby quadrilateral, dimmed and tinted
 * by the projector/wall/camera response, with fixed sensor noise, and a
 * dark room wall around the projected rectangle.
 */

import { computeHomography, applyHomography } from './homography.js';
import { sampleRgb } from './imaging.js';

/** Normalized corners of the synthetic projection in the camera view (TL, TR, BR, BL). */
export const SYNTHETIC_QUAD = [
  { x: 0.12, y: 0.13 },
  { x: 0.88, y: 0.11 },
  { x: 0.91, y: 0.86 },
  { x: 0.09, y: 0.88 },
];

export const SYNTHETIC_COLOR = {
  gain: [0.82, 0.78, 0.7],
  bias: [10, 12, 16],
  noise: 7,
};

/**
 * Deterministic pseudo-random value in 0..1.
 * @param {number} x
 * @param {number} y
 * @param {number} seed
 */
function hashNoise(x, y, seed) {
  let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ seed;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 0xffffffff;
}

/**
 * @param {number} value
 */
function clamp(value) {
  return Math.min(255, Math.max(0, value));
}

/**
 * Warp an expected projected frame into a synthetic camera RGBA image.
 * @param {{ data: Uint8ClampedArray, width: number, height: number }} expected packed RGB
 * @param {number} cameraWidth
 * @param {number} cameraHeight
 * @param {Array<{ x: number, y: number }>} quad normalized corners TL, TR, BR, BL
 * @param {{ gain: number[], bias: number[], noise: number }} color
 * @param {number} [seed]
 * @returns {{ data: Uint8ClampedArray, width: number, height: number }} RGBA image
 */
export function renderSyntheticCamera(expected, cameraWidth, cameraHeight, quad, color, seed = 7) {
  const cameraToGame = computeHomography(quad, [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ]);
  const out = new Uint8ClampedArray(cameraWidth * cameraHeight * 4);
  const rgb = [0, 0, 0];
  for (let y = 0; y < cameraHeight; y += 1) {
    const ny = (y + 0.5) / cameraHeight;
    for (let x = 0; x < cameraWidth; x += 1) {
      const nx = (x + 0.5) / cameraWidth;
      const o = (y * cameraWidth + x) * 4;
      const grain = (hashNoise(x, y, seed) - 0.5) * 2;
      if (!cameraToGame) {
        out[o] = 32;
        out[o + 1] = 29;
        out[o + 2] = 26;
        out[o + 3] = 255;
        continue;
      }
      const p = applyHomography(cameraToGame, { x: nx, y: ny });
      if (p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1) {
        const wall = 34 + Math.round(ny * 14 + nx * 6 + grain * 3);
        out[o] = wall;
        out[o + 1] = wall - 2;
        out[o + 2] = wall - 5;
        out[o + 3] = 255;
        continue;
      }
      sampleRgb(
        expected.data,
        expected.width,
        expected.height,
        p.x * expected.width - 0.5,
        p.y * expected.height - 0.5,
        rgb
      );
      for (let c = 0; c < 3; c += 1) {
        out[o + c] = clamp(color.gain[c] * rgb[c] + color.bias[c] + grain * color.noise);
      }
      out[o + 3] = 255;
    }
  }
  return { data: out, width: cameraWidth, height: cameraHeight };
}
