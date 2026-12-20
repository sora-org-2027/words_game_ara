/**
 * Instructions scene: the "let's get ready" step.
 *
 * The setup illustration from the client's design fills the screen. The
 * game moves on by itself once the camera sees the player's hand.
 */

import { DESIGN_HEIGHT, DESIGN_WIDTH, drawOutlinedText, drawText } from '../render/draw.js';

const STEP_WAIT_MS = 1200;

// The setup page's card cropped to fill the 16:9 screen edge to edge.
const SETUP = { sx: 177, sy: 88, sw: 1571, sh: 884 };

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
    if (!cursor) {
      this.seenSince = null;
      return false;
    }
    if (this.seenSince === null) {
      this.seenSince = now;
    }
    return now - this.seenSince >= STEP_WAIT_MS;
  },

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {Record<string, HTMLImageElement>} assets
   */
  draw(ctx, assets) {
    ctx.drawImage(
      assets.uiSetup,
      SETUP.sx,
      SETUP.sy,
      SETUP.sw,
      SETUP.sh,
      0,
      0,
      DESIGN_WIDTH,
      DESIGN_HEIGHT
    );
    drawOutlinedText(ctx, 'لنستعد', 720, 112, 52, '#fff9d5', '#5b1a12', 8);
    drawText(ctx, 'ضع الجهاز على الطاولة وابتعد خطوة إلى خطوتين', 720, 172, 24, '#d97706');
  },
};
