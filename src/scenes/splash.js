/**
 * Splash screen: the game's own title card.
 * Shown briefly, then the game moves on by itself.
 */

import { DESIGN_HEIGHT, DESIGN_WIDTH, drawText } from '../render/draw.js';

const SPLASH_MS = 2400;

export const splashScene = {
  started: 0,

  /**
   * @param {number} now
   */
  reset(now) {
    this.started = now;
  },

  /**
   * @param {number} now
   * @returns {boolean} whether the splash is over
   */
  update(now) {
    return now - this.started >= SPLASH_MS;
  },

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {Record<string, HTMLImageElement>} assets
   */
  draw(ctx, assets) {
    const bg = assets.background;
    const scale = DESIGN_WIDTH / bg.width;
    ctx.drawImage(bg, 0, -156, DESIGN_WIDTH, bg.height * scale);

    ctx.fillStyle = 'rgba(20, 20, 20, 0.25)';
    ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);

    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.roundRect(DESIGN_WIDTH / 2 - 380, 300, 760, 210, 28);
    ctx.fill();
    ctx.strokeStyle = '#5b3a1e';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.fillStyle = '#e9cfa4';
    ctx.beginPath();
    ctx.roundRect(DESIGN_WIDTH / 2 - 360, 320, 720, 170, 20);
    ctx.fill();

    drawText(ctx, 'أسماء الحيوانات', DESIGN_WIDTH / 2, 405, 92, '#5b3a1e');
    drawText(ctx, 'العب بيدك، والتقط الحروف', DESIGN_WIDTH / 2, 570, 34, '#fff');
  },
};
