/**
 * Levels menu: the wooden signboard from the design.
 *
 * Six levels are shown. Levels 1 to 3 are open; levels 4 to 6 show a
 * padlock. Catching an open number starts that level.
 */

import { DESIGN_WIDTH, drawText } from '../render/draw.js';

const BOARD = { x: 420, y: 300, w: 600, h: 370 };
const SLOT = { w: 130, h: 110 };
const COLUMNS = 3;
const ROWS = 2;
const SHOWN_LEVELS = 6;

/**
 * Slot rectangle for a level index.
 * @param {number} index
 * @returns {{ x: number, y: number, w: number, h: number }}
 */
function slotRect(index) {
  const col = index % COLUMNS;
  const row = Math.floor(index / COLUMNS);
  const gapX = (BOARD.w - COLUMNS * SLOT.w) / (COLUMNS + 1);
  const gapY = 50;
  return {
    x: BOARD.x + gapX + col * (SLOT.w + gapX),
    y: BOARD.y + 50 + row * (SLOT.h + gapY),
    w: SLOT.w,
    h: SLOT.h,
  };
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} size
 */
function padlock(ctx, x, y, size) {
  ctx.strokeStyle = '#6b4a28';
  ctx.lineWidth = size * 0.16;
  ctx.beginPath();
  ctx.arc(x, y - size * 0.28, size * 0.32, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#6b4a28';
  ctx.beginPath();
  ctx.roundRect(x - size * 0.42, y - size * 0.05, size * 0.84, size * 0.62, size * 0.12);
  ctx.fill();
}

export const levelsMenuScene = {
  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {Record<string, HTMLImageElement>} assets
   * @param {{ unlockedLevels: number }} game
   * @param {{ x: number, y: number } | null} cursor
   */
  draw(ctx, assets, game, cursor) {
    const bg = assets.background;
    const scale = DESIGN_WIDTH / bg.width;
    ctx.drawImage(bg, 0, -156, DESIGN_WIDTH, bg.height * scale);

    ctx.fillStyle = 'rgba(20, 20, 20, 0.3)';
    ctx.fillRect(0, 0, DESIGN_WIDTH, 810);

    ctx.fillStyle = '#b5793f';
    ctx.beginPath();
    ctx.roundRect(BOARD.x, BOARD.y, BOARD.w, BOARD.h, 26);
    ctx.fill();
    ctx.strokeStyle = '#5b3a1e';
    ctx.lineWidth = 10;
    ctx.stroke();

    for (let i = 0; i < ROWS + 1; i += 1) {
      const y = BOARD.y + 30 + (i * (BOARD.h - 60)) / ROWS;
      ctx.strokeStyle = 'rgba(91, 58, 30, 0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(BOARD.x + 18, y);
      ctx.lineTo(BOARD.x + BOARD.w - 18, y);
      ctx.stroke();
    }

    drawText(ctx, 'اختر المستوى', DESIGN_WIDTH / 2, BOARD.y - 60, 60, '#fff');

    for (let i = 0; i < SHOWN_LEVELS; i += 1) {
      const rect = slotRect(i);
      const open = i < game.unlockedLevels;
      const hovered =
        open &&
        cursor !== null &&
        cursor.x >= rect.x &&
        cursor.x <= rect.x + rect.w &&
        cursor.y >= rect.y &&
        cursor.y <= rect.y + rect.h;

      ctx.fillStyle = open ? (hovered ? '#f4a02e' : '#f8e7c9') : 'rgba(248, 231, 201, 0.45)';
      ctx.beginPath();
      ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 18);
      ctx.fill();
      ctx.strokeStyle = '#5b3a1e';
      ctx.lineWidth = 4;
      ctx.stroke();

      drawText(
        ctx,
        String(i + 1),
        rect.x + rect.w / 2,
        rect.y + rect.h / 2,
        open ? 56 : 46,
        open ? '#5b3a1e' : 'rgba(91, 58, 30, 0.55)'
      );

      if (!open) {
        padlock(ctx, rect.x + rect.w - 26, rect.y + rect.h - 30, 26);
      }
    }
  },

  /**
   * @param {number} x
   * @param {number} y
   * @param {{ unlockedLevels: number }} game
   * @returns {number | null} the level index to start, or null
   */
  hit(x, y, game) {
    for (let i = 0; i < SHOWN_LEVELS; i += 1) {
      if (i >= game.unlockedLevels) {
        continue;
      }
      const rect = slotRect(i);
      if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) {
        return i;
      }
    }
    return null;
  },
};
