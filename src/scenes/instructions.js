/**
 * Instructions scene: short Arabic steps before the game starts.
 * The game moves on by itself once the camera sees the player's hand.
 */

import { DESIGN_WIDTH, drawText } from '../render/draw.js';
import { drawGlove } from '../render/cursor.js';

const STEPS = [
  'ضع الجهاز على طاولة ثابتة.',
  'ابتعد خطوة إلى خطوتين حتى ترى يدك كاملة.',
  'أرِ الكاميرا يدك لنبدأ.',
];

const STEP_WAIT_MS = 1200;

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
    const bg = assets.background;
    const scale = DESIGN_WIDTH / bg.width;
    ctx.drawImage(bg, 0, -156, DESIGN_WIDTH, bg.height * scale);

    ctx.fillStyle = 'rgba(255, 250, 235, 0.92)';
    ctx.beginPath();
    ctx.roundRect(220, 150, 1000, 520, 32);
    ctx.fill();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 4;
    ctx.stroke();

    drawText(ctx, 'لنستعد', DESIGN_WIDTH / 2, 235, 64, '#5b3a1e');
    STEPS.forEach((step, index) => {
      drawText(ctx, `${index + 1}. ${step}`, DESIGN_WIDTH / 2, 340 + index * 64, 36, '#5b3a1e');
    });

    drawGlove(ctx, DESIGN_WIDTH / 2, 620, true);
    drawText(ctx, 'حين ترى هذه اليد، ننتقل للخطوة التالية', DESIGN_WIDTH / 2, 706, 26, '#6b4a28');
  },
};
