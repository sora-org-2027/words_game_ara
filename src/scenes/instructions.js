/**
 * Instructions scene: the "let's get setup" page from the design.
 * The illustration shows the child how to place the device and step back.
 * The game moves on by itself once the camera sees the player's hand.
 */

import { DESIGN_HEIGHT, DESIGN_WIDTH, drawText } from '../render/draw.js';

const STEP_WAIT_MS = 1200;
const BACK = { x: 28, y: 42, w: 136, h: 104 };

export const instructionsScene = {
  /** @type {number | null} */
  seenSince: null,

  reset() {
    this.seenSince = null;
  },

  /**
   * @param {import('../input/controller.js').InputController} input
   * @param {number} now
   * @returns {boolean} whether the game should move on
   */
  update(input, now) {
    const cursor = input.getCursor();
    if (!cursor || this.hitBack(cursor.x, cursor.y)) {
      this.seenSince = null;
      return false;
    }
    if (this.seenSince === null) {
      this.seenSince = now;
    }
    return now - this.seenSince >= STEP_WAIT_MS;
  },

  /**
   * @param {number} x
   * @param {number} y
   * @returns {boolean}
   */
  hitBack(x, y) {
    return x >= BACK.x && x <= BACK.x + BACK.w && y >= BACK.y && y <= BACK.y + BACK.h;
  },

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {Record<string, HTMLImageElement>} assets
   */
  draw(ctx, assets) {
    ctx.drawImage(assets.uiSetup, 0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
    drawText(ctx, 'لنستعد', 735, 112, 58, '#5b1a12');
    drawText(ctx, 'ضع الجهاز على الطاولة وابتعد خطوة إلى خطوتين', 735, 168, 26, '#e07a00');
  },
};
