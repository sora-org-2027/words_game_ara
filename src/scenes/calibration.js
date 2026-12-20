/**
 * Calibration scene.
 *
 * Measures the player's own hand before the game starts:
 *  1. open hand held in the frame, which records the open reading;
 *  2. four corner stars, which record how far the hand can reach;
 *  3. a fist held in the frame, which records the closed reading;
 *  4. an open hand again, which proves the glove reopens.
 *
 * The result feeds the gesture thresholds and the reach mapping.
 */

import { computeReach, computeThresholds } from '../input/calibration.js';
import { DESIGN_HEIGHT, DESIGN_WIDTH, drawText } from '../render/draw.js';
import { drawGlove } from '../render/cursor.js';
import { drawBackButton, hitBackButton } from '../render/backButton.js';

const AREA = { x: 800, y: 320, w: 480, h: 280 };
const OPEN_HOLD_MS = 2000;
const FIST_HOLD_MS = 2000;
const CONFIRM_HOLD_MS = 1500;
const DOT_HOLD_MS = 500;
const DOT_RADIUS = 46;

/** @type {Array<{ x: number, y: number }>} */
const DOTS = [
  { x: AREA.x + 40, y: AREA.y + 40 },
  { x: AREA.x + AREA.w - 40, y: AREA.y + 40 },
  { x: AREA.x + 40, y: AREA.y + AREA.h - 40 },
  { x: AREA.x + AREA.w - 40, y: AREA.y + AREA.h - 40 },
];

export const calibrationScene = {
  phase: 'open',
  since: 0,
  openCounts: /** @type {number[]} */ ([]),
  fistCounts: /** @type {number[]} */ ([]),
  points: /** @type {Array<{ x: number, y: number }>} */ ([]),
  dotIndex: 0,
  dotSince: 0,
  result:
    /** @type {{ closedMax: number, openMin: number, reach: { x0: number, y0: number, x1: number, y1: number } | null } | null} */ (
      null
    ),

  reset() {
    this.phase = 'open';
    this.since = 0;
    this.openCounts = [];
    this.fistCounts = [];
    this.points = [];
    this.dotIndex = 0;
    this.dotSince = 0;
    this.result = null;
  },

  /**
   * @param {import('../input/controller.js').InputController} input
   * @param {number} now
   * @returns {boolean} whether calibration is complete
   */
  update(input, now) {
    const cursor = input.getCursor();
    if (!cursor || this.hitBack(cursor.x, cursor.y)) {
      this.since = 0;
      this.dotSince = 0;
      return false;
    }
    const fingers = input.getExtendedFingers();
    const inside = isInside(cursor, AREA, 80);

    if (this.phase === 'open') {
      if (inside && fingers >= 3) {
        this.openCounts.push(fingers);
        if (this.since === 0) {
          this.since = now;
        }
        if (now - this.since >= OPEN_HOLD_MS) {
          this.phase = 'reach';
          this.since = 0;
        }
      } else {
        this.since = 0;
      }
      return false;
    }

    if (this.phase === 'reach') {
      const palm = input.getPalmNormalized();
      if (palm) {
        this.points.push(palm);
      }
      const dot = DOTS[this.dotIndex];
      const nearDot = Math.hypot(cursor.x - dot.x, cursor.y - dot.y) <= DOT_RADIUS;
      if (nearDot && fingers >= 3) {
        if (this.dotSince === 0) {
          this.dotSince = now;
        }
        if (now - this.dotSince >= DOT_HOLD_MS) {
          this.dotIndex += 1;
          this.dotSince = 0;
          if (this.dotIndex >= DOTS.length) {
            this.phase = 'fist';
            this.since = 0;
          }
        }
      } else {
        this.dotSince = 0;
      }
      return false;
    }

    if (this.phase === 'fist') {
      if (fingers <= 1) {
        this.fistCounts.push(fingers);
        if (this.since === 0) {
          this.since = now;
        }
        if (now - this.since >= FIST_HOLD_MS) {
          this.phase = 'confirm';
          this.since = 0;
        }
      } else {
        this.since = 0;
      }
      return false;
    }

    if (this.phase === 'confirm') {
      if (fingers >= 3) {
        if (this.since === 0) {
          this.since = now;
        }
        if (now - this.since >= CONFIRM_HOLD_MS) {
          const thresholds = computeThresholds({
            openCounts: this.openCounts,
            fistCounts: this.fistCounts,
          });
          this.result = {
            closedMax: thresholds.closedMax,
            openMin: thresholds.openMin,
            reach: computeReach(this.points),
          };
          this.phase = 'done';
          return true;
        }
        return false;
      }
      this.since = 0;
      return false;
    }

    return false;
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
   * @param {number} now
   */
  draw(ctx, assets, now) {
    ctx.drawImage(assets.uiPosition, 0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
    drawText(ctx, 'ضع يدك أمام الكاميرا', 1080, 78, 44, '#fff9d5');
    drawText(ctx, 'اجلس أمام الكاميرا بوضوح', 400, 132, 24, '#5b1a12');
    drawText(ctx, 'وأرني يدك', 400, 178, 26, '#5b1a12');

    /** @type {Record<string, string>} */
    const titles = {
      open: 'افتح يدك وضعها داخل الإطار',
      reach: 'حرّك يدك إلى النجوم',
      fist: 'اقبض يدك',
      confirm: 'افتح يدك مرة أخرى',
      done: 'تمام!',
    };
    drawText(ctx, titles[this.phase] || '', AREA.x + AREA.w / 2, AREA.y - 72, 32, '#fff9d5');

    ctx.strokeStyle = 'rgba(255, 249, 213, 0.95)';
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 12]);
    ctx.beginPath();
    ctx.roundRect(AREA.x, AREA.y, AREA.w, AREA.h, 28);
    ctx.stroke();
    ctx.setLineDash([]);

    const redHand = this.phase === 'fist' ? assets.handFistRed : assets.handOpenRed;
    if (redHand) {
      const handH = this.phase === 'fist' ? 88 : 100;
      const handW = (redHand.width / redHand.height) * handH;
      ctx.save();
      ctx.shadowColor = 'rgba(255, 249, 213, 0.95)';
      ctx.shadowBlur = 18;
      ctx.drawImage(redHand, 520 - handW / 2, 684 - handH / 2, handW, handH);
      ctx.restore();
    }
    if (this.phase === 'reach') {
      DOTS.forEach((dot, index) => {
        const active = index === this.dotIndex;
        ctx.fillStyle = active ? '#ffd166' : 'rgba(255, 209, 102, 0.45)';
        star(ctx, dot.x, dot.y, active ? 26 : 18);
      });
    } else if (this.phase !== 'done') {
      ctx.globalAlpha = 0.85;
      drawGlove(ctx, AREA.x + AREA.w / 2, AREA.y + AREA.h / 2 - 30, this.phase !== 'fist', assets);
      ctx.globalAlpha = 1;
    }

    /** @type {Record<string, number>} */
    const holdPhases = { open: OPEN_HOLD_MS, fist: FIST_HOLD_MS, confirm: CONFIRM_HOLD_MS };
    const holdTotal = holdPhases[this.phase];
    if (holdTotal && this.since > 0) {
      const progress = Math.min(1, (now - this.since) / holdTotal);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.roundRect(AREA.x + AREA.w / 2 - 200, AREA.y - 46, 400, 16, 8);
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.roundRect(AREA.x + AREA.w / 2 - 200, AREA.y - 46, 400 * progress, 16, 8);
      ctx.fill();
    }
    drawBackButton(ctx);
  },
};

/**
 * @param {{ x: number, y: number }} point
 * @param {{ x: number, y: number, w: number, h: number }} rect
 * @param {number} tolerance
 */
function isInside(point, rect, tolerance) {
  return (
    point.x >= rect.x - tolerance &&
    point.x <= rect.x + rect.w + tolerance &&
    point.y >= rect.y - tolerance &&
    point.y <= rect.y + rect.h + tolerance
  );
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} radius
 */
function star(ctx, x, y, radius) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const r = i % 2 === 0 ? radius : radius * 0.45;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (i === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
  ctx.fill();
}
