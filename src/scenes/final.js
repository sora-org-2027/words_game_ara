/**
 * Final screen: wooden-banner overlay after the three levels.
 */

import { DESIGN_HEIGHT, DESIGN_WIDTH, drawOutlinedText } from '../render/draw.js';
import { drawOverlayBase, drawPanelButton } from '../render/overlay.js';

const MENU_BUTTON = { x: 430, y: 515, w: 270, h: 70 };
const EXIT_BUTTON = { x: 740, y: 515, w: 270, h: 70 };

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
    drawConfetti(ctx, now);

    const panel = drawOverlayBase(ctx, assets);
    const cx = panel.x + panel.w / 2;
    drawOutlinedText(ctx, 'أحسنت!', cx, panel.y + 82, 84, '#fff9d5', '#5b1a12', 10);
    drawOutlinedText(
      ctx,
      'أكملت المستويات الثلاثة',
      cx,
      panel.y + 160,
      30,
      '#fff3c4',
      '#5b1a12',
      5
    );
    drawOutlinedText(ctx, `النقاط: ${game.score}`, cx, panel.y + 225, 48, '#ffe08a', '#5b1a12', 6);
    drawPanelButton(ctx, MENU_BUTTON, 'ارجع للقائمة', 'gold', 27);
    drawPanelButton(ctx, EXIT_BUTTON, 'خروج من اللعبة', 'brown', 26);
  },

  /**
   * @param {number} x
   * @param {number} y
   * @returns {'menu' | 'exit' | null}
   */
  hit(x, y) {
    if (
      x >= MENU_BUTTON.x &&
      x <= MENU_BUTTON.x + MENU_BUTTON.w &&
      y >= MENU_BUTTON.y &&
      y <= MENU_BUTTON.y + MENU_BUTTON.h
    ) {
      return 'menu';
    }
    if (
      x >= EXIT_BUTTON.x &&
      x <= EXIT_BUTTON.x + EXIT_BUTTON.w &&
      y >= EXIT_BUTTON.y &&
      y <= EXIT_BUTTON.y + EXIT_BUTTON.h
    ) {
      return 'exit';
    }
    return null;
  },
};
