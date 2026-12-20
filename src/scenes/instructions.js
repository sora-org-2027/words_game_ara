/**
 * Instructions scene: the "let's get ready" step.
 *
 * The setup illustration from the client's design fills the screen and a
 * clear prompt tells the player to raise a hand. The game moves on after
 * the hand has been seen for a moment, with a visible progress bar.
 */

import { DESIGN_HEIGHT, DESIGN_WIDTH, drawOutlinedText, drawText } from '../render/draw.js';

const STEP_WAIT_MS = 1800;

// The setup page's card cropped to fill the 16:9 screen edge to edge.
const SETUP = { sx: 177, sy: 88, sw: 1571, sh: 884 };
const PROMPT = { x: 380, y: 636, w: 680, h: 118 };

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
   * @param {number} [now]
   */
  draw(ctx, assets, now = 0) {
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
    drawOutlinedText(ctx, 'لنستعد', 720, 108, 52, '#fff9d5', '#5b1a12', 8);
    drawText(ctx, 'ضع الجهاز على الطاولة وابتعد خطوة إلى خطوتين', 720, 165, 24, '#d97706');
    drawText(ctx, 'اجلس أمام الكاميرا بوضوح وأرني يدك', 720, 202, 27, '#5b1a12');

    const active = this.seenSince !== null;
    ctx.save();
    ctx.shadowColor = 'rgba(90, 50, 20, 0.28)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#8a4b1f';
    ctx.beginPath();
    ctx.roundRect(PROMPT.x, PROMPT.y, PROMPT.w, PROMPT.h, 32);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = active ? '#ffe08a' : '#f4b63f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(PROMPT.x, PROMPT.y, PROMPT.w, PROMPT.h, 32);
    ctx.stroke();

    const hand = assets.handOpen;
    const handX = 472;
    const handY = PROMPT.y + PROMPT.h / 2;
    if (!active) {
      const ring = (now / 650) % 1;
      ctx.save();
      ctx.globalAlpha = 0.65 * (1 - ring);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(handX, handY, 46 + 26 * ring, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (hand) {
      const height = 96;
      const width = (hand.width / hand.height) * height;
      const pulse = active ? 1 : 1 + 0.08 * Math.sin(now / 180);
      ctx.save();
      ctx.shadowColor = 'rgba(255, 209, 102, 0.8)';
      ctx.shadowBlur = 16;
      ctx.drawImage(
        hand,
        handX - (width * pulse) / 2,
        handY - (height * pulse) / 2,
        width * pulse,
        height * pulse
      );
      ctx.restore();
    }

    if (active && this.seenSince !== null) {
      const progress = Math.min(1, Math.max(0, (now - this.seenSince) / STEP_WAIT_MS));
      drawText(ctx, 'ممتاز! جاري البدء...', 776, PROMPT.y + 40, 28, '#fff9d5');
      ctx.fillStyle = 'rgba(255, 249, 213, 0.25)';
      ctx.beginPath();
      ctx.roundRect(550, PROMPT.y + 74, 452, 16, 8);
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.roundRect(550, PROMPT.y + 74, 452 * progress, 16, 8);
      ctx.fill();
    } else {
      drawText(ctx, 'ارفع يدك أمام الكاميرا للبدء', 776, PROMPT.y + PROMPT.h / 2, 28, '#fff9d5');
    }
  },
};
