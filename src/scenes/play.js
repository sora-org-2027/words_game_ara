/**
 * Play scene.
 *
 * The scene is the client's own design for the level: zoo background, the
 * animal, and the word board. Leaves carrying the letters fall from the
 * top of the screen and return at the top. The word on the board is
 * highlighted in place: collected letters get a marker and the next
 * letter gets a golden frame.
 */

import { LEVELS } from '../core/levels.js';
import { GameState } from '../core/state.js';
import { DESIGN_HEIGHT, DESIGN_WIDTH, drawText } from '../render/draw.js';

const LEAF_W = 116;
const LEAF_H = 170;
const LEAF_XS = [455, 632, 789, 951, 1120, 1265, 520, 700, 880];
const FALL_SPEED = 34;

const PAUSE_BUTTON = { x: DESIGN_WIDTH - 96, y: 24, w: 64, h: 64 };
const PAUSE_BUTTONS = {
  resume: { x: 530, y: 470, w: 190, h: 84 },
  quit: { x: 760, y: 470, w: 190, h: 84 },
};
const CONFIRM_BUTTONS = {
  yes: { x: 500, y: 500, w: 180, h: 84 },
  no: { x: 760, y: 500, w: 180, h: 84 },
};
const GAME_OVER_BUTTONS = { repeat: PAUSE_BUTTONS.resume, quit: PAUSE_BUTTONS.quit };

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} size
 * @param {boolean} filled
 */
function heart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 100, size / 100);
  ctx.beginPath();
  ctx.moveTo(0, 30);
  ctx.bezierCurveTo(-55, -15, -20, -55, 0, -25);
  ctx.bezierCurveTo(20, -55, 55, -15, 0, 30);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = '#ef476f';
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 8;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ x: number, y: number, w: number, h: number }} rect
 * @param {string} label
 * @param {string} color
 */
function button(ctx, rect, label, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 22);
  ctx.fill();
  drawText(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2, 32, '#fff');
}

export const playScene = {
  /** @type {string | null} */
  feedback: null,
  level: -1,
  /** @type {Array<{ letter: string, x: number, y: number, speed: number }>} */
  leaves: [],
  /** @type {{ letter: string, fromX: number, fromY: number, start: number } | null} */
  flying: null,
  /** @type {{ letter: string, until: number } | null} */
  shake: null,
  confirmQuit: false,
  lastNow: 0,

  reset() {
    this.feedback = null;
    this.level = -1;
    this.leaves = [];
    this.flying = null;
    this.shake = null;
    this.confirmQuit = false;
  },

  /**
   * Advance the leaves.
   * @param {number} now
   * @param {{ currentLevel: number, state: string }} game
   */
  update(now, game) {
    if (game.currentLevel !== this.level) {
      this.level = game.currentLevel;
      this.leaves = LEVELS[game.currentLevel].letters.map((letter, i) => ({
        letter,
        x: LEAF_XS[i % LEAF_XS.length],
        y: -LEAF_H + ((i * 97) % 700),
        speed: FALL_SPEED + (i % 3) * 6,
      }));
      this.flying = null;
      this.shake = null;
      this.confirmQuit = false;
      this.lastNow = now;
      return;
    }
    const dt = Math.min(50, now - this.lastNow);
    this.lastNow = now;
    if (game.state !== GameState.PLAYING) {
      return;
    }
    for (const leaf of this.leaves) {
      leaf.y += (leaf.speed * dt) / 1000;
      if (leaf.y > DESIGN_HEIGHT) {
        leaf.y = -LEAF_H;
      }
    }
  },

  /**
   * The leaf under the cursor, preferring the closest centre.
   * @param {number} x
   * @param {number} y
   * @returns {{ letter: string, x: number, y: number } | null}
   */
  leafAt(x, y) {
    let best = null;
    let bestDistance = Infinity;
    for (const leaf of this.leaves) {
      if (x >= leaf.x && x <= leaf.x + LEAF_W && y >= leaf.y && y <= leaf.y + LEAF_H) {
        const distance = Math.hypot(x - (leaf.x + LEAF_W / 2), y - (leaf.y + LEAF_H / 2));
        if (distance < bestDistance) {
          bestDistance = distance;
          best = leaf;
        }
      }
    }
    return best ? { letter: best.letter, x: best.x, y: best.y } : null;
  },

  /**
   * @param {number} x
   * @param {number} y
   * @returns {boolean}
   */
  hitPauseButton(x, y) {
    return (
      x >= PAUSE_BUTTON.x &&
      x <= PAUSE_BUTTON.x + PAUSE_BUTTON.w &&
      y >= PAUSE_BUTTON.y &&
      y <= PAUSE_BUTTON.y + PAUSE_BUTTON.h
    );
  },

  /**
   * @param {number} x
   * @param {number} y
   * @returns {'repeat' | 'resume' | 'quit' | 'confirm-yes' | 'confirm-no' | null}
   */
  hitPaused(x, y) {
    if (this.confirmQuit) {
      for (const [name, rect] of Object.entries(CONFIRM_BUTTONS)) {
        if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) {
          return name === 'yes' ? 'confirm-yes' : 'confirm-no';
        }
      }
      return null;
    }
    for (const [name, rect] of Object.entries(PAUSE_BUTTONS)) {
      if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) {
        return /** @type {'resume' | 'quit'} */ (name);
      }
    }
    return null;
  },

  /**
   * @param {string} letter
   * @param {number} fromX
   * @param {number} fromY
   * @param {number} now
   */
  onCorrect(letter, fromX, fromY, now) {
    this.flying = { letter, fromX, fromY, start: now };
    this.shake = null;
    this.feedback = null;
  },

  /**
   * @param {string} letter
   * @param {number} now
   */
  onWrong(letter, now) {
    this.shake = { letter, until: now + 450 };
    this.feedback = 'حاول مرة أخرى';
  },

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {Record<string, HTMLImageElement>} assets
   * @param {{ currentLevel: number, collectedLetters: string[], state: string, score: number, hearts: number }} game
   * @param {{ x: number, y: number } | null} cursor
   * @param {number} now
   */
  draw(ctx, assets, game, cursor, now) {
    const level = LEVELS[game.currentLevel];
    const scene = assets[`level${game.currentLevel + 1}`];
    ctx.drawImage(scene, 0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);

    const hovered = cursor ? this.leafAt(cursor.x, cursor.y) : null;
    for (const leaf of this.leaves) {
      const isHovered = hovered !== null && hovered.letter === leaf.letter && hovered.x === leaf.x;
      const shaking =
        this.shake !== null && this.shake.letter === leaf.letter && now < this.shake.until;
      const wobble = shaking ? Math.sin(now / 22) * 8 : 0;
      const grow = isHovered ? 1.08 : 1;
      ctx.save();
      ctx.translate(leaf.x + LEAF_W / 2 + wobble, leaf.y + LEAF_H / 2);
      ctx.scale(grow, grow);
      if (isHovered) {
        ctx.shadowColor = '#ffd166';
        ctx.shadowBlur = 28;
      }
      ctx.drawImage(assets.leaf, -LEAF_W / 2, -LEAF_H / 2, LEAF_W, LEAF_H);
      ctx.shadowBlur = 0;
      drawText(ctx, leaf.letter, 0, -8, 44, '#fff');
      ctx.restore();
    }

    if (this.flying) {
      const targetBox =
        level.letterBoxes[Math.max(0, game.collectedLetters.length - 1)] || level.letterBoxes[0];
      drawFlyingLeaf(ctx, assets, this.flying, targetBox, now);
    }

    drawWordProgress(ctx, level, game);
    drawHud(ctx, game);

    if (this.feedback) {
      drawText(ctx, this.feedback, DESIGN_WIDTH / 2, 400, 58, '#c0392b');
    }

    if (game.state === GameState.LEVEL_COMPLETE) {
      ctx.fillStyle = 'rgba(20, 20, 20, 0.45)';
      ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
      drawText(ctx, 'أحسنت!', DESIGN_WIDTH / 2, DESIGN_HEIGHT / 2 - 40, 110, '#ffe9a8');
      drawText(ctx, 'اقبض يدك للمتابعة', DESIGN_WIDTH / 2, DESIGN_HEIGHT / 2 + 60, 36, '#fff');
    }

    if (game.state === GameState.GAME_OVER) {
      drawGameOver(ctx);
    }

    if (game.state === GameState.PAUSED) {
      drawPaused(ctx, this.confirmQuit);
    }
  },
};

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Record<string, HTMLImageElement>} assets
 * @param {{ letter: string, fromX: number, fromY: number, start: number }} flying
 * @param {number[]} targetBox
 * @param {number} now
 */
function drawFlyingLeaf(ctx, assets, flying, targetBox, now) {
  const t = Math.min(1, (now - flying.start) / 520);
  if (t >= 1) {
    return;
  }
  const targetX = (targetBox[0] + targetBox[2]) / 2;
  const targetY = (targetBox[1] + targetBox[3]) / 2;
  const ease = 1 - (1 - t) * (1 - t);
  const x = flying.fromX + (targetX - flying.fromX) * ease;
  const y = flying.fromY + (targetY - flying.fromY) * ease;
  const size = 1 - 0.5 * ease;
  ctx.save();
  ctx.globalAlpha = 1 - 0.7 * t;
  ctx.translate(x + LEAF_W / 2, y + LEAF_H / 2);
  ctx.scale(size, size);
  ctx.drawImage(assets.leaf, -LEAF_W / 2, -LEAF_H / 2, LEAF_W, LEAF_H);
  drawText(ctx, flying.letter, 0, -8, 44, '#fff');
  ctx.restore();
}

/**
 * Highlight the progress on the word that is already painted on the
 * board: collected letters get a marker, the next letter gets a golden
 * frame. The boxes come from the design, right to left.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ letterBoxes: number[][] }} level
 * @param {{ collectedLetters: string[] }} game
 */
function drawWordProgress(ctx, level, game) {
  for (let i = 0; i < level.letterBoxes.length; i += 1) {
    const [x0, y0, x1, y1] = level.letterBoxes[i];
    if (i < game.collectedLetters.length) {
      ctx.fillStyle = 'rgba(255, 249, 214, 0.45)';
      ctx.beginPath();
      ctx.roundRect(x0 - 3, y0 - 3, x1 - x0 + 6, y1 - y0 + 6, 10);
      ctx.fill();
    } else if (i === game.collectedLetters.length) {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(x0 - 5, y0 - 5, x1 - x0 + 10, y1 - y0 + 10, 12);
      ctx.stroke();
    }
  }
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ score: number, hearts: number }} game
 */
function drawHud(ctx, game) {
  drawText(ctx, `النقاط: ${game.score}`, 140, 52, 30, '#fff');
  for (let i = 0; i < 5; i += 1) {
    heart(ctx, DESIGN_WIDTH - 160 - i * 46, 52, 34, i < game.hearts);
  }

  ctx.fillStyle = 'rgba(20, 20, 20, 0.35)';
  ctx.beginPath();
  ctx.roundRect(PAUSE_BUTTON.x, PAUSE_BUTTON.y, PAUSE_BUTTON.w, PAUSE_BUTTON.h, 16);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(PAUSE_BUTTON.x + 24, PAUSE_BUTTON.y + 18);
  ctx.lineTo(PAUSE_BUTTON.x + 24, PAUSE_BUTTON.y + 46);
  ctx.moveTo(PAUSE_BUTTON.x + 40, PAUSE_BUTTON.y + 18);
  ctx.lineTo(PAUSE_BUTTON.x + 40, PAUSE_BUTTON.y + 46);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

/**
 * @param {CanvasRenderingContext2D} ctx
 */
function drawGameOver(ctx) {
  ctx.fillStyle = 'rgba(20, 20, 20, 0.55)';
  ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
  drawText(ctx, 'انتهت المحاولات', DESIGN_WIDTH / 2, 330, 80, '#ffe9a8');
  drawText(ctx, 'ماذا تريد أن تفعل؟', DESIGN_WIDTH / 2, 420, 38, '#fff');
  button(ctx, GAME_OVER_BUTTONS.repeat, 'أعد المستوى', '#f4a02e');
  button(ctx, GAME_OVER_BUTTONS.quit, 'اختر مستوى', '#5b3a1e');
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {boolean} confirmQuit
 */
function drawPaused(ctx, confirmQuit) {
  ctx.fillStyle = 'rgba(20, 20, 20, 0.6)';
  ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
  if (!confirmQuit) {
    drawText(ctx, 'اللعبة متوقفة', DESIGN_WIDTH / 2, 330, 84, '#ffe9a8');
    drawText(ctx, 'أعد يدك واقبض للمتابعة', DESIGN_WIDTH / 2, 420, 34, '#fff');
    button(ctx, PAUSE_BUTTONS.resume, 'متابعة', '#f4a02e');
    button(ctx, PAUSE_BUTTONS.quit, 'الخروج إلى القائمة', '#5b3a1e');
    return;
  }
  drawText(ctx, 'هل تريد الخروج؟', DESIGN_WIDTH / 2, 330, 84, '#ffe9a8');
  drawText(ctx, 'ستفقد نقاط هذا المستوى', DESIGN_WIDTH / 2, 420, 34, '#fff');
  button(ctx, CONFIRM_BUTTONS.yes, 'نعم', '#ef476f');
  button(ctx, CONFIRM_BUTTONS.no, 'لا', '#5b3a1e');
}
