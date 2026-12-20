/**
 * Shared overlay used by pause, level complete, game over, quit
 * confirmation and the final screen. It dims the scene and places the
 * client's level-menu wooden board, with the text and buttons on the wood.
 */

import { DESIGN_HEIGHT, DESIGN_WIDTH, drawText } from './draw.js';

// Wooden board from the levels screen, drawn at its design size.
const BANNER = { w: 973, y: 110 };
const CONTENT = { x: 320, y: 140, w: 800, h: 530 };

/**
 * Draw the dimmed scene and the wooden board.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Record<string, HTMLImageElement>} assets
 * @returns {{ x: number, y: number, w: number, h: number }} the content area
 */
export function drawOverlayBase(ctx, assets) {
  ctx.fillStyle = 'rgba(15, 10, 5, 0.64)';
  ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);

  const banner = assets.uiBanner;
  const h = (BANNER.w * banner.height) / banner.width;
  const x = (DESIGN_WIDTH - BANNER.w) / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 24;
  ctx.drawImage(banner, x, BANNER.y, BANNER.w, h);
  ctx.restore();
  return CONTENT;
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
