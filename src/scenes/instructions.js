/**
 * Welcome scene: greets the player before the hand calibration.
 *
 * The game greets the player with "مرحبا" and "أرني يدك!", shows a large
 * friendly hand and a clear prompt. Once the camera sees the hand for a
 * moment, the progress fills and calibration starts.
 */

import { DESIGN_HEIGHT, DESIGN_WIDTH, drawOutlinedText, drawText } from '../render/draw.js';

const STEP_WAIT_MS = 1800;
const CARD = { x: 280, y: 64, w: 880, h: 682 };
const PROMPT = { x: 400, y: 634, w: 640, h: 96 };

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} outer
 * @param {string} color
 */
function sparkle(ctx, x, y, outer, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const angle = (Math.PI / 4) * i;
    const r = i % 2 === 0 ? outer : outer * 0.32;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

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
    const bg = assets.background;
    const scale = DESIGN_WIDTH / bg.width;
    ctx.drawImage(bg, 0, -156, DESIGN_WIDTH, bg.height * scale);
    ctx.fillStyle = 'rgba(20, 15, 8, 0.28)';
    ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);

    const active = this.seenSince !== null;

    // Cream card with gold border.
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = '#fff9d5';
    ctx.beginPath();
    ctx.roundRect(CARD.x, CARD.y, CARD.w, CARD.h, 42);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#f4b63f';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(CARD.x, CARD.y, CARD.w, CARD.h, 42);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(CARD.x + 16, CARD.y + 16, CARD.w - 32, CARD.h - 32, 32);
    ctx.stroke();

    // Small leaves peeking from the corners.
    const leaf = assets.leaf;
    if (leaf) {
      ctx.save();
      ctx.translate(CARD.x + 34, CARD.y + 130);
      ctx.rotate(-0.55);
      ctx.globalAlpha = 0.95;
      ctx.drawImage(leaf, -40, -58, 80, 116);
      ctx.restore();
      ctx.save();
      ctx.translate(CARD.x + CARD.w - 34, CARD.y + CARD.h - 130);
      ctx.rotate(2.55);
      ctx.globalAlpha = 0.95;
      ctx.drawImage(leaf, -40, -58, 80, 116);
      ctx.restore();
    }

    drawOutlinedText(ctx, 'مرحبا', 720, 148, 92, '#ffb703', '#5b1a12', 10);
    drawText(ctx, 'أرني يدك!', 720, 232, 56, '#5b1a12');

    // Hero hand with a warm glow and sparkles.
    const cx = 720;
    const cy = 384;
    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 128);
    const glowAlpha = active ? 0.75 : 0.55 + 0.12 * Math.sin(now / 260);
    glow.addColorStop(0, `rgba(255, 209, 102, ${glowAlpha})`);
    glow.addColorStop(0.55, `rgba(244, 182, 63, ${glowAlpha * 0.45})`);
    glow.addColorStop(1, 'rgba(244, 182, 63, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 128, 0, Math.PI * 2);
    ctx.fill();

    const openHand = assets.handOpen;
    if (openHand) {
      const height = active ? 196 : 190 + 8 * Math.sin(now / 180);
      const width = (openHand.width / openHand.height) * height;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(now / 420) * 0.035);
      ctx.shadowColor = 'rgba(255, 224, 130, 0.95)';
      ctx.shadowBlur = 24;
      ctx.drawImage(openHand, -width / 2, -height / 2, width, height);
      ctx.restore();
    }
    sparkle(ctx, 598, 322, 16 + 4 * Math.sin(now / 300), '#ffd166');
    sparkle(ctx, 838, 348, 20 + 5 * Math.sin(now / 240 + 1), '#ffd166');
    sparkle(ctx, 808, 458, 12 + 3 * Math.sin(now / 280 + 2), '#f4a02e');
    sparkle(ctx, 620, 446, 12 + 3 * Math.sin(now / 360 + 3), '#f4a02e');

    drawText(ctx, 'ضع الجهاز على الطاولة وابتعد خطوة إلى خطوتين', 720, 536, 24, '#8a4b1f');
    drawText(ctx, 'اجلس أمام الكاميرا بوضوح وأرني يدك', 720, 572, 25, '#8a4b1f');

    // Prompt pill and progress.
    ctx.save();
    ctx.shadowColor = 'rgba(90, 50, 20, 0.28)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#8a4b1f';
    ctx.beginPath();
    ctx.roundRect(PROMPT.x, PROMPT.y, PROMPT.w, PROMPT.h, 30);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = active ? '#ffe08a' : '#f4b63f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(PROMPT.x, PROMPT.y, PROMPT.w, PROMPT.h, 30);
    ctx.stroke();

    const handX = 466;
    const handY = PROMPT.y + PROMPT.h / 2;
    if (!active) {
      const ring = (now / 650) % 1;
      ctx.save();
      ctx.globalAlpha = 0.6 * (1 - ring);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(handX, handY, 36 + 22 * ring, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (openHand) {
      const height = 64;
      const width = (openHand.width / openHand.height) * height;
      const pulse = active ? 1 : 1 + 0.08 * Math.sin(now / 170);
      ctx.save();
      ctx.shadowColor = 'rgba(255, 209, 102, 0.8)';
      ctx.shadowBlur = 12;
      ctx.drawImage(
        openHand,
        handX - (width * pulse) / 2,
        handY - (height * pulse) / 2,
        width * pulse,
        height * pulse
      );
      ctx.restore();
    }

    if (active && this.seenSince !== null) {
      const progress = Math.min(1, Math.max(0, (now - this.seenSince) / STEP_WAIT_MS));
      drawText(ctx, 'ممتاز! جاري البدء...', 782, PROMPT.y + 30, 26, '#fff9d5');
      ctx.fillStyle = 'rgba(255, 249, 213, 0.25)';
      ctx.beginPath();
      ctx.roundRect(520, PROMPT.y + 58, 500, 14, 7);
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.roundRect(520, PROMPT.y + 58, 500 * progress, 14, 7);
      ctx.fill();
    } else {
      drawText(ctx, 'ارفع يدك أمام الكاميرا للبدء', 782, PROMPT.y + PROMPT.h / 2, 27, '#fff9d5');
    }
  },
};
