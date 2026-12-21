/**
 * Image sampling helpers for mapping the wall camera view into the
 * normalized game grid.
 */

import { applyHomography } from './homography.js';

/**
 * Bilinear sample of packed RGB data at continuous pixel coordinates.
 * @param {Uint8ClampedArray | Uint8Array} data
 * @param {number} width
 * @param {number} height
 * @param {number} x
 * @param {number} y
 * @param {number[]} out three-element output array
 * @param {number} [channels] 3 for RGB, 4 for RGBA
 */
export function sampleRgb(data, width, height, x, y, out, channels = 3) {
  const cx = Math.min(width - 1, Math.max(0, x));
  const cy = Math.min(height - 1, Math.max(0, y));
  const x0 = Math.floor(cx);
  const y0 = Math.floor(cy);
  const x1 = Math.min(width - 1, x0 + 1);
  const y1 = Math.min(height - 1, y0 + 1);
  const fx = cx - x0;
  const fy = cy - y0;
  const i00 = (y0 * width + x0) * channels;
  const i10 = (y0 * width + x1) * channels;
  const i01 = (y1 * width + x0) * channels;
  const i11 = (y1 * width + x1) * channels;
  for (let c = 0; c < 3; c += 1) {
    const top = data[i00 + c] * (1 - fx) + data[i10 + c] * fx;
    const bottom = data[i01 + c] * (1 - fx) + data[i11 + c] * fx;
    out[c] = top * (1 - fy) + bottom * fy;
  }
}

/**
 * Convert RGBA pixels to packed RGB.
 * @param {Uint8ClampedArray | Uint8Array} rgba
 * @returns {Uint8ClampedArray}
 */
export function rgbaToRgb(rgba) {
  const out = new Uint8ClampedArray((rgba.length / 4) * 3);
  for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
    out[j] = rgba[i];
    out[j + 1] = rgba[i + 1];
    out[j + 2] = rgba[i + 2];
  }
  return out;
}

/**
 * Sample a camera frame into a normalized grid in projected-game space.
 * @param {Uint8ClampedArray | Uint8Array} source packed RGB camera pixels
 * @param {number} sourceWidth
 * @param {number} sourceHeight
 * @param {number[]} gameToCamera homography mapping unit square to camera
 * @param {number} gridWidth
 * @param {number} gridHeight
 * @param {number} [channels] 3 for RGB source, 4 for RGBA source
 * @returns {Uint8ClampedArray} packed RGB grid
 */
export function cameraToGrid(
  source,
  sourceWidth,
  sourceHeight,
  gameToCamera,
  gridWidth,
  gridHeight,
  channels = 3
) {
  const out = new Uint8ClampedArray(gridWidth * gridHeight * 3);
  const rgb = [0, 0, 0];
  for (let gy = 0; gy < gridHeight; gy += 1) {
    const v = (gy + 0.5) / gridHeight;
    for (let gx = 0; gx < gridWidth; gx += 1) {
      const u = (gx + 0.5) / gridWidth;
      const p = applyHomography(gameToCamera, { x: u, y: v });
      const sx = p.x * sourceWidth - 0.5;
      const sy = p.y * sourceHeight - 0.5;
      sampleRgb(source, sourceWidth, sourceHeight, sx, sy, rgb, channels);
      const j = (gy * gridWidth + gx) * 3;
      out[j] = rgb[0];
      out[j + 1] = rgb[1];
      out[j + 2] = rgb[2];
    }
  }
  return out;
}
