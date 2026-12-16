/**
 * Shared wooden-banner overlay used by pause, level complete, game over,
 * quit confirmation and the final screen. It dims the scene and places the
 * client's wooden banner with a cream panel for the text and buttons.
 */

import { DESIGN_HEIGHT, DESIGN_WIDTH, drawText } from './draw.js';

/**
 * Draw the dimmed background, the wooden banner and the cream panel.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Record<string, HTMLImageElement>} assets
 * @returns {{ x: number, y: number, w: number, h: number }} the cream panel
 */
export function drawOverlayBase(ctx, assets) {
  ctx.fillStyle = 'rgba(15, 10, 5, 0.62)';
  ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);

  const banner = assets.uiBanner;
  const w = 1040;
  const h = (w * banner.height) / banner.width;
  const x = (DESIGN_WIDTH - w) / 2;
  const y = (DESIGN_HEIGHT - h) / 2;
  ctx.drawImage(banner, x, y, w, h);

  const panel = { x: x + 120, y: y + 105, w: w - 240, h: h - 165 };
  ctx.fillStyle = '#fff9d5';
  ctx.beginPath();
  ctx.roundRect(panel.x, panel.y, panel.w, panel.h, 30);
  ctx.fill();
  ctx.strokeStyle = '#f4b63f';
  ctx.lineWidth = 7;
  ctx.stroke();
  return panel;
}

/**
 * A rounded button in the design's cream/gold style.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ x: number, y: number, w: number, h: number }} rect
 * @param {string} label
 * @param {'gold' | 'brown' | 'red'} tone
 * @param {number} fontSize
 */
export function drawPanelButton(ctx, rect, label, tone = 'gold', fontSize = 30) {
  const fills = { gold: '#f7c04a', brown: '#8a4b1f', red: '#d9534f' };
  const texts = { gold: '#4a2a12', brown: '#fff9d5', red: '#fff9d5' };
  ctx.fillStyle = fills[tone];
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 22);
  ctx.fill();
  ctx.strokeStyle = tone === 'gold' ? '#a85f2a' : '#f7c04a';
  ctx.lineWidth = 4;
  ctx.stroke();
  drawText(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2, fontSize, texts[tone]);
}
