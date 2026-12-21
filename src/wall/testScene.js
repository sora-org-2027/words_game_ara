/**
 * Projected-wall test scene.
 *
 * The lab shows large leaf letters in the upper safe zone (away from the
 * bottom strip where players stand) and a smooth full-frame color
 * calibration pattern. The real wall layout will reuse these rules.
 */

import { DESIGN_HEIGHT, DESIGN_WIDTH, drawOutlinedText, drawText } from '../render/draw.js';

/** @type {Array<{ id: string, letter: string, x: number, y: number, w: number, h: number }>} */
export const WALL_TARGETS = [
  { id: 'ghain', letter: 'غ', x: 0.08, y: 0.18, w: 0.16, h: 0.42 },
  { id: 'zay', letter: 'ز', x: 0.31, y: 0.18, w: 0.16, h: 0.42 },
  { id: 'alef', letter: 'ا', x: 0.54, y: 0.18, w: 0.16, h: 0.42 },
  { id: 'lam', letter: 'ل', x: 0.77, y: 0.18, w: 0.16, h: 0.42 },
];

/**
 * Draw the expected projected test frame.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ level1: HTMLImageElement, leaf: HTMLImageElement }} assets
 */
export function drawTestScene(ctx, assets) {
  ctx.drawImage(assets.level1, 0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
  drawOutlinedText(
    ctx,
    'اختبار الجدار: ارمِ الكرة على الحرف',
    DESIGN_WIDTH / 2,
    62,
    40,
    '#fff9d5',
    '#5b1a12',
    6
  );
  for (const target of WALL_TARGETS) {
    const px = target.x * DESIGN_WIDTH;
    const py = target.y * DESIGN_HEIGHT;
    const pw = target.w * DESIGN_WIDTH;
    const ph = target.h * DESIGN_HEIGHT;
    ctx.drawImage(assets.leaf, px, py, pw, ph);
    drawText(ctx, target.letter, px + pw / 2, py + ph * 0.45, 96, '#fff');
  }
}

/**
 * Draw a smooth RGB calibration gradient used to fit the camera colors.
 * Each channel sweeps its full range without clipping.
 * @param {CanvasRenderingContext2D} ctx
 */
export function drawCalibrationPattern(ctx) {
  ctx.save();
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
  ctx.globalCompositeOperation = 'lighter';

  const red = ctx.createLinearGradient(0, 0, DESIGN_WIDTH, 0);
  red.addColorStop(0, 'rgb(0, 0, 0)');
  red.addColorStop(1, 'rgb(255, 0, 0)');
  ctx.fillStyle = red;
  ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);

  const green = ctx.createLinearGradient(0, 0, 0, DESIGN_HEIGHT);
  green.addColorStop(0, 'rgb(0, 0, 0)');
  green.addColorStop(1, 'rgb(0, 255, 0)');
  ctx.fillStyle = green;
  ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);

  const blue = ctx.createLinearGradient(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
  blue.addColorStop(0, 'rgb(0, 0, 0)');
  blue.addColorStop(1, 'rgb(0, 0, 255)');
  ctx.fillStyle = blue;
  ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
  ctx.restore();
}
