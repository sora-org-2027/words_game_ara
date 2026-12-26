/**
 * Calibration scene.
 *
 * Measures the player's own hand before the game starts:
 *  1. open hand held in the frame, which records the open reading;
 *  2. a fist held in the frame, which records the closed reading;
 *  3. an open hand again, which proves the glove reopens.
 *
 * Every step requires the hand to be inside the dashed frame as prompted.
 * The reach-stars screen was removed by client request. Without a measured
 * reach area the input uses the central camera-frame mapping so the edges
 * stay reachable. Every successful step shows a short encouraging message
 * with sparkles and a chime.
 */

import { computeThresholds } from '../input/calibration.js';
import { DESIGN_HEIGHT, DESIGN_WIDTH, drawOutlinedText, drawText } from '../render/draw.js';

const CARD = { x: 270, y: 48, w: 900, h: 710 };
const AREA = { x: 450, y: 282, w: 540, h: 310 };
const OPEN_HOLD_MS = 500;
const FIST_HOLD_MS = 420;
const CONFIRM_HOLD_MS = 300;
const PRAISE_MS = 320;
const FINAL_PRAISE_MS = 420;

/** @type {Record<string, number>} */
const STEP_INDEX = { open: 0, fist: 1, confirm: 2, done: 3 };

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} outer
 * @param {string} color
 * @param {number} [rotation]
 */
function sparkle(ctx, x, y, outer, color, rotation = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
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

export const calibrationScene = {
  phase: 'open',
  since: 0,
  openCounts: /** @type {number[]} */ ([]),
  fistCounts: /** @type {number[]} */ ([]),
  /** @type {{ text: string, since: number, until: number, next: string } | null} */
  praise: null,
  praiseCount: 0,
  result: /** @type {{ closedMax: number, openMin: number, reach: null } | null} */ (null),

  reset() {
    this.phase = 'open';
    this.since = 0;
    this.openCounts = [];
    this.fistCounts = [];
    this.praise = null;
    this.praiseCount = 0;
    this.result = null;
  },

  /**
   * @param {string} text
   * @param {string} next
   * @param {number} now
   * @param {number} duration
   */
  startPraise(text, next, now, duration) {
    this.praise = { text, since: now, until: now + duration, next };
    this.praiseCount += 1;
    this.since = 0;
  },

  /**
   * @param {import('../input/controller.js').InputController} input
   * @param {number} now
   * @returns {boolean} whether calibration is complete
   */
  update(input, now) {
    if (this.praise) {
      if (now < this.praise.until) {
        return false;
      }
      const next = this.praise.next;
      this.praise = null;
      this.since = 0;
      if (next === 'done') {
        this.phase = 'done';
        return true;
      }
      this.phase = next;
      return false;
    }

    const cursor = input.getCursor();
    if (!cursor) {
      this.since = 0;
      return false;
    }
    const inside =
      cursor.x >= AREA.x &&
      cursor.x <= AREA.x + AREA.w &&
      cursor.y >= AREA.y &&
      cursor.y <= AREA.y + AREA.h;
    if (!inside) {
      this.since = 0;
      return false;
    }
    const fingers = input.getExtendedFingers();

    if (this.phase === 'open') {
      if (fingers >= 3) {
        this.openCounts.push(fingers);
        if (this.since === 0) {
          this.since = now;
        }
        if (now - this.since >= OPEN_HOLD_MS) {
          this.startPraise('أحسنت!', 'fist', now, PRAISE_MS);
        }
      } else {
        this.since = 0;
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
          this.startPraise('أحسنت!', 'confirm', now, PRAISE_MS);
        }
      } else {
        this.since = 0;
      }
      return false;
    }

    if (this.phase === 'confirm') {
      if (fingers >= 3) {
        this.openCounts.push(fingers);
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
            reach: null,
          };
          this.startPraise('ممتاز!', 'done', now, FINAL_PRAISE_MS);
        }
      } else {
        this.since = 0;
      }
      return false;
    }

    return false;
  },

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {Record<string, HTMLImageElement>} assets
   * @param {number} now
   */
  draw(ctx, assets, now) {
    const bg = assets.background;
    const scale = DESIGN_WIDTH / bg.width;
    ctx.drawImage(bg, 0, -156, DESIGN_WIDTH, bg.height * scale);
    ctx.fillStyle = 'rgba(20, 15, 8, 0.32)';
    ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);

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

    /** @type {Record<string, string>} */
    const titles = {
      open: 'افتح يدك وضعها داخل الإطار',
      fist: 'اقبض يدك داخل الإطار',
      confirm: 'افتح يدك مرة أخرى داخل الإطار',
      done: 'تمام!',
    };
    drawText(
      ctx,
      this.praise ? this.praise.text : titles[this.phase] || '',
      720,
      142,
      42,
      '#d97706'
    );

    // Progress bar (hold).
    let progress = 0;
    /** @type {Record<string, number>} */
    const holdPhases = { open: OPEN_HOLD_MS, fist: FIST_HOLD_MS, confirm: CONFIRM_HOLD_MS };
    const holdTotal = holdPhases[this.phase];
    if (holdTotal && this.since > 0) {
      progress = Math.min(1, (now - this.since) / holdTotal);
    }
    ctx.fillStyle = 'rgba(138, 75, 31, 0.18)';
    ctx.beginPath();
    ctx.roundRect(470, 196, 500, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#f4b63f';
    ctx.beginPath();
    ctx.roundRect(470, 196, 500 * progress, 16, 8);
    ctx.fill();

    // Capture frame.
    ctx.fillStyle = 'rgba(244, 182, 63, 0.12)';
    ctx.beginPath();
    ctx.roundRect(AREA.x, AREA.y, AREA.w, AREA.h, 32);
    ctx.fill();
    ctx.strokeStyle = '#c07a2c';
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 12]);
    ctx.beginPath();
    ctx.roundRect(AREA.x, AREA.y, AREA.w, AREA.h, 32);
    ctx.stroke();
    ctx.setLineDash([]);

    if (!this.praise && this.phase !== 'done') {
      const fist = this.phase === 'fist';
      const image = fist ? assets.handFist : assets.handOpen;
      if (image) {
        const height = fist ? 130 : 148;
        const width = (image.width / image.height) * height;
        const cx = AREA.x + AREA.w / 2;
        const cy = AREA.y + AREA.h / 2;
        ctx.save();
        ctx.shadowColor = 'rgba(255, 209, 102, 0.85)';
        ctx.shadowBlur = 20;
        ctx.globalAlpha = 0.94;
        ctx.drawImage(image, cx - width / 2, cy - height / 2, width, height);
        ctx.restore();
      }
    }

    // Step pips.
    const step = STEP_INDEX[this.phase] ?? 0;
    for (let i = 0; i < 3; i += 1) {
      const px = 720 + (i - 1) * 38;
      ctx.fillStyle = i < step ? '#f4a02e' : i === step ? '#ffd166' : 'rgba(138, 75, 31, 0.25)';
      ctx.beginPath();
      ctx.arc(px, 660, i === step ? 12 : 9, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.praise) {
      this.drawPraise(ctx, now);
    }
  },

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} now
   */
  drawPraise(ctx, now) {
    if (!this.praise) {
      return;
    }
    const elapsed = Math.max(0, now - this.praise.since);
    const appear = Math.min(1, elapsed / 150);
    const scale = 0.72 + 0.28 * appear;
    const cx = 720;
    const cy = 420;
    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 260);
    glow.addColorStop(0, 'rgba(255, 226, 140, 0.92)');
    glow.addColorStop(0.55, 'rgba(255, 205, 80, 0.55)');
    glow.addColorStop(1, 'rgba(255, 205, 80, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 260, 0, Math.PI * 2);
    ctx.fill();

    const colors = ['#ffd166', '#f4a02e', '#ef8c3a', '#ffe08a'];
    for (let i = 0; i < 12; i += 1) {
      const angle = (Math.PI * 2 * i) / 12 + now / 700;
      const radius = 150 + 24 * Math.sin(now / 180 + i);
      sparkle(
        ctx,
        cx + Math.cos(angle) * radius * 1.35,
        cy + Math.sin(angle) * radius * 0.85,
        11 + 5 * Math.sin(now / 150 + i * 2),
        colors[i % colors.length],
        angle
      );
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    drawOutlinedText(ctx, this.praise.text, 0, 0, 112, '#ffb703', '#5b1a12', 12);
    ctx.restore();
  },
};
