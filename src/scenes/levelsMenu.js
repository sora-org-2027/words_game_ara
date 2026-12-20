/**
 * Levels menu: the client's levels board.
 *
 * The board shows levels 1 to 6. Levels unlock in order: 1 is open at the
 * start, 2 opens after level 1, 3 after level 2; levels 4 to 6 stay locked.
 */

import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../render/draw.js';
import { drawBackButton, hitBackButton } from '../render/backButton.js';

/** Hit boxes for the three playable level numbers on the board. */
const LEVEL_BOXES = [
  { x: 405, y: 150, w: 125, h: 270 },
  { x: 655, y: 150, w: 125, h: 270 },
  { x: 928, y: 150, w: 125, h: 270 },
];

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ x: number, y: number, w: number, h: number }} box
 * @param {number} strength
 */
function numberGlow(ctx, box, strength) {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const rx = box.w * 0.95;
  const ry = box.h * 0.62;
  const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry));
  gradient.addColorStop(0, `rgba(255, 246, 190, ${Math.min(1, 0.55 * strength)})`);
  gradient.addColorStop(0.5, `rgba(255, 212, 90, ${Math.min(1, 0.35 * strength)})`);
  gradient.addColorStop(1, 'rgba(255, 190, 50, 0)');
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export const levelsMenuScene = {
  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {Record<string, HTMLImageElement>} assets
   * @param {{ unlockedLevels: number }} game
   * @param {{ x: number, y: number } | null} cursor
   */
  draw(ctx, assets, game, cursor) {
    const unlocked = Math.max(1, Math.min(3, game.unlockedLevels));
    ctx.drawImage(assets[`uiLevels${unlocked}`], 0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);

    for (let i = 0; i < unlocked; i += 1) {
      const box = LEVEL_BOXES[i];
      const hovered =
        cursor !== null &&
        cursor.x >= box.x &&
        cursor.x <= box.x + box.w &&
        cursor.y >= box.y &&
        cursor.y <= box.y + box.h;
      if (hovered) {
        numberGlow(ctx, box, 1.1);
      }
    }
    drawBackButton(ctx);
  },

  /**
   * @param {number} x
   * @param {number} y
   * @returns {boolean}
   */
  hitBack(x, y) {
    return hitBackButton(x, y);
  },

  /**
   * @param {number} x
   * @param {number} y
   * @param {{ unlockedLevels: number }} game
   * @returns {number | null} the level index to start, or null
   */
  hit(x, y, game) {
    const unlocked = Math.min(3, game.unlockedLevels);
    for (let i = 0; i < unlocked; i += 1) {
      const box = LEVEL_BOXES[i];
      if (x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h) {
        return i;
      }
    }
    return null;
  },
};
