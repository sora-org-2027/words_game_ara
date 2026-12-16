/**
 * Splash screen: the wooden title board from the client's design.
 * Shown briefly, then the game moves on by itself.
 */

import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../render/draw.js';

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
    ctx.drawImage(assets.uiSplash, 0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
  },
};
