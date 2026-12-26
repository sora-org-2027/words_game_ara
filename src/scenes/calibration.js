/**
 * Calibration scene.
 *
 * Measures the player's own hand before the game starts:
 *  1. open hand held in the frame, which records the open reading;
 *  2. four corner stars, which record how far the hand can reach;
 *  3. a fist held in the frame, which records the closed reading;
 *  4. an open hand again, which proves the glove reopens.
 *
 * Every successful step shows an encouraging message ("أحسنت!" or
 * "ممتاز!") with sparkles before the next step starts. The result feeds
 * the gesture thresholds and the reach mapping.
 */

import { computeReach, computeThresholds } from '../input/calibration.js';
import { DESIGN_HEIGHT, DESIGN_WIDTH, drawOutlinedText, drawText } from '../render/draw.js';

const CARD = { x: 270, y: 48, w: 900, h: 710 };
const AREA = { x: 450, y: 282, w: 540, h: 310 };
const OPEN_HOLD_MS = 2000;
const FIST_HOLD_MS = 2000;
const CONFIRM_HOLD_MS = 1500;
const DOT_HOLD_MS = 500;
const DOT_RADIUS = 46;
const PRAISE_MS = 850;
const FINAL_PRAISE_MS = 1300;

/** @type {Array<{ x: number, y: number }>} */
const DOTS = [
  { x: AREA.x + 56, y: AREA.y + 56 },
  { x: AREA.x + AREA.w - 56, y: AREA.y + 56 },
  { x: AREA.x + 56, y: AREA.y + AREA.h - 56 },
  { x: AREA.x + AREA.w - 56, y: AREA.y + AREA.h - 56 },
];

/** @type {Record<string, number>} */
const STEP_INDEX = { open: 0, reach: 1, fist: 2, confirm: 3, done: 4 };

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
  points: /** @type {Array<{ x: number, y: number }>} */ ([]),
  dotIndex: 0,
  dotSince: 0,
  /** @type {{ text: string, since: number, until: number, next: string } | null} */
  praise: null,
  praiseCount: 0,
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
    this.dotSince = 0;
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
      this.dotSince = 0;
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
          this.startPraise('أحسنت!', 'reach', now, PRAISE_MS);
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
            this.startPraise('ممتاز!', 'fist', now, PRAISE_MS);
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
          this.startPraise('أحسنت!', 'confirm', now, PRAISE_MS);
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
          this.startPraise('ممتاز!', 'done', now, FINAL_PRAISE_MS);
        }
        return false;
      }
      this.since = 0;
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

    drawText(ctx, 'ضع يدك أمام الكاميرا', 720, 112, 44, '#5b1a12');

    /** @type {Record<string, string>} */
    const titles = {
      open: 'افتح يدك وضعها داخل الإطار',
      reach: 'حرّك يدك إلى النجوم',
      fist: 'اقبض يدك',
      confirm: 'افتح يدك مرة أخرى',
      done: 'تمام!',
    };
    drawText(
      ctx,
      this.praise ? this.praise.text : titles[this.phase] || '',
      720,
      184,
      38,
      '#d97706'
    );

    // Progress bar (hold or star hold).
    let progress = 0;
    /** @type {Record<string, number>} */
    const holdPhases = { open: OPEN_HOLD_MS, fist: FIST_HOLD_MS, confirm: CONFIRM_HOLD_MS };
    const holdTotal = holdPhases[this.phase];
    if (this.phase === 'reach' && this.dotSince > 0) {
      progress = Math.min(1, (now - this.dotSince) / DOT_HOLD_MS);
    } else if (holdTotal && this.since > 0) {
      progress = Math.min(1, (now - this.since) / holdTotal);
    }
    ctx.fillStyle = 'rgba(138, 75, 31, 0.18)';
    ctx.beginPath();
    ctx.roundRect(470, 228, 500, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#f4b63f';
    ctx.beginPath();
    ctx.roundRect(470, 228, 500 * progress, 16, 8);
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

    // Corner stars.
    DOTS.forEach((dot, index) => {
      const active = this.phase === 'reach' && index === this.dotIndex;
      const done = this.phase === 'reach' ? index < this.dotIndex : STEP_INDEX[this.phase] > 1;
      const size = active ? 28 : index === this.dotIndex - 1 ? 23 : 19;
      ctx.save();
      if (active) {
        ctx.shadowColor = '#ffd166';
        ctx.shadowBlur = 18;
      }
      ctx.fillStyle = active || done ? '#f4a02e' : 'rgba(192, 122, 44, 0.35)';
      star(ctx, dot.x, dot.y, size);
      ctx.restore();
    });

    if (!this.praise && this.phase !== 'reach' && this.phase !== 'done') {
      const fist = this.phase === 'fist';
      const image = fist ? assets.handFist : assets.handOpen;
      if (image) {
        const height = fist ? 126 : 138;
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
    for (let i = 0; i < 4; i += 1) {
      const px = 720 + (i - 1.5) * 38;
      ctx.fillStyle = i < step ? '#f4a02e' : i === step ? '#ffd166' : 'rgba(138, 75, 31, 0.25)';
      ctx.beginPath();
      ctx.arc(px, 650, i === step ? 11 : 8, 0, Math.PI * 2);
      ctx.fill();
    }
    drawText(ctx, 'اجلس أمام الكاميرا بوضوح وأرني يدك', 720, 702, 25, '#8a4b1f');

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
    const appear = Math.min(1, elapsed / 180);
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
