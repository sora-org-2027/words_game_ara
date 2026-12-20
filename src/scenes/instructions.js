/**
 * Instructions scene: the "let's get ready" step.
 *
 * The setup illustration from the client's design sits in its cream card
 * over the zoo background, so the step belongs to the game instead of
 * feeling like a separate page. The game moves on by itself once the
 * camera sees the player's hand.
 */

import { DESIGN_HEIGHT, DESIGN_WIDTH, drawOutlinedText, drawText } from '../render/draw.js';
import { drawBackButton, hitBackButton } from '../render/backButton.js';

const STEP_WAIT_MS = 1200;

// The cream card cropped from the 1920x1080 setup page, scaled to fit.
const CARD = { sx: 5, sy: 88, sw: 1914, sh: 883, x: 80, y: 110, w: 1280, h: 590 };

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
    return hitBackButton(x, y);
  },

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {Record<string, HTMLImageElement>} assets
   */
  draw(ctx, assets) {
    const bg = assets.background;
    const scale = DESIGN_WIDTH / bg.width;
    ctx.drawImage(bg, 0, -156, DESIGN_WIDTH, bg.height * scale);
    ctx.fillStyle = 'rgba(20, 15, 8, 0.4)';
    ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);

    ctx.drawImage(
      assets.uiSetup,
      CARD.sx,
      CARD.sy,
      CARD.sw,
      CARD.sh,
      CARD.x,
      CARD.y,
      CARD.w,
      CARD.h
    );

    drawOutlinedText(ctx, 'لنستعد', 730, 150, 52, '#fff9d5', '#5b1a12', 8);
    drawText(ctx, 'ضع الجهاز على الطاولة وابتعد خطوة إلى خطوتين', 730, 198, 24, '#d97706');
    drawBackButton(ctx);
  },
};
