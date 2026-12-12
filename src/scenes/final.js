/**
 * Final screen: shown after the three levels are completed.
 * Congratulates the player, shows the total score and celebrates.
 */

import { DESIGN_HEIGHT, DESIGN_WIDTH, drawText } from '../render/draw.js';

const BUTTON = { x: 570, y: 640, w: 300, h: 76 };

const CONFETTI = ['#ffd166', '#f4a02e', '#ef476f', '#06d6a0', '#8ecae6'];

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} now
 */
function drawConfetti(ctx, now) {
  for (let i = 0; i < 70; i += 1) {
    const x = (i * 191 + 60) % DESIGN_WIDTH;
    const drift = Math.sin(now / 900 + i) * 26;
    const y = ((now / 9 + i * 83) % (DESIGN_HEIGHT + 60)) - 30;
    ctx.save();
    ctx.translate(x + drift, y);
    ctx.rotate(now / 600 + i);
    ctx.fillStyle = CONFETTI[i % CONFETTI.length];
    ctx.fillRect(-7, -4, 14, 8);
    ctx.restore();
  }
}

export const finalScene = {
  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {Record<string, HTMLImageElement>} assets
   * @param {{ score: number }} game
   * @param {number} now
   */
  draw(ctx, assets, game, now) {
    const bg = assets.background;
    const scale = DESIGN_WIDTH / bg.width;
    ctx.drawImage(bg, 0, -156, DESIGN_WIDTH, bg.height * scale);

    ctx.fillStyle = 'rgba(20, 20, 20, 0.45)';
    ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);

    drawConfetti(ctx, now);

    drawText(ctx, 'أحسنت!', DESIGN_WIDTH / 2, 260, 120, '#ffe9a8');
    drawText(ctx, 'أكملت المستويات الثلاثة', DESIGN_WIDTH / 2, 380, 52, '#fff');
    drawText(ctx, `النقاط: ${game.score}`, DESIGN_WIDTH / 2, 500, 72, '#ffd166');

    ctx.fillStyle = '#f4a02e';
    ctx.beginPath();
    ctx.roundRect(BUTTON.x, BUTTON.y, BUTTON.w, BUTTON.h, 30);
    ctx.fill();
    drawText(ctx, 'ارجع للقائمة', BUTTON.x + BUTTON.w / 2, BUTTON.y + BUTTON.h / 2, 36, '#fff');
  },

  /**
   * @param {number} x
   * @param {number} y
   * @returns {boolean} whether the button was caught
   */
  hit(x, y) {
    return x >= BUTTON.x && x <= BUTTON.x + BUTTON.w && y >= BUTTON.y && y <= BUTTON.y + BUTTON.h;
  },
};
