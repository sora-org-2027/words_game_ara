/**
 * Play scene.
 *
 * The scene is the client's own design for the level: zoo background, the
 * animal, and the word board. Leaves carrying the letters fall from the
 * top of the screen and return at the top. The word on the board glows:
 * collected letters glow softly and the next letter pulses more brightly.
 */

import { LEVELS } from '../core/levels.js';
import { FALL_SPEED, LEAF_H, LEAF_W, createLeaves, randomLeafX } from '../core/leaves.js';
import { GameState, HEARTS_PER_LEVEL } from '../core/state.js';
import { DESIGN_HEIGHT, DESIGN_WIDTH, drawOutlinedText, drawText } from '../render/draw.js';
import { drawOverlayBase, drawPanelButton } from '../render/overlay.js';

const PAUSE_BUTTON = { x: DESIGN_WIDTH - 96, y: 18, w: 64, h: 64 };
const INTRO_MS = 3000;
const PAUSE_BUTTONS = {
  resume: { x: 458, y: 380, w: 250, h: 72 },
  mute: { x: 732, y: 380, w: 250, h: 72 },
  quit: { x: 458, y: 468, w: 250, h: 72 },
  exit: { x: 732, y: 468, w: 250, h: 72 },
};
const CONFIRM_BUTTONS = {
  yes: { x: 500, y: 480, w: 180, h: 84 },
  no: { x: 760, y: 480, w: 180, h: 84 },
};
const GAME_OVER_BUTTONS = {
  repeat: { x: 440, y: 470, w: 230, h: 80 },
  exit: { x: 770, y: 470, w: 230, h: 80 },
};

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
  confirmExit: false,
  introSince: 0,
  introUntil: 0,
  demoSeen: false,
  lastNow: 0,

  reset() {
    this.feedback = null;
    this.level = -1;
    this.leaves = [];
    this.flying = null;
    this.shake = null;
    this.confirmQuit = false;
    this.confirmExit = false;
    this.introSince = 0;
    this.introUntil = 0;
  },

  /**
   * Show the short in-game demo once per session before the first level.
   * @param {number} now
   * @returns {number} how long the demo will run in milliseconds
   */
  startIntro(now) {
    if (this.demoSeen) {
      return 0;
    }
    this.demoSeen = true;
    this.introSince = now;
    this.introUntil = now + INTRO_MS;
    return INTRO_MS;
  },

  /**
   * @param {number} now
   * @returns {boolean}
   */
  inIntro(now) {
    return now < this.introUntil;
  },

  /**
   * Advance the leaves.
   * @param {number} now
   * @param {{ currentLevel: number, state: string }} game
   */
  update(now, game) {
    if (game.currentLevel !== this.level) {
      this.level = game.currentLevel;
      this.leaves = createLeaves(LEVELS[game.currentLevel].letters);
      this.flying = null;
      this.shake = null;
      this.confirmQuit = false;
      this.confirmExit = false;
      this.lastNow = now;
      return;
    }
    const dt = Math.min(50, now - this.lastNow);
    this.lastNow = now;
    if (game.state !== GameState.PLAYING || now < this.introUntil) {
      return;
    }
    for (const leaf of this.leaves) {
      leaf.y += (leaf.speed * dt) / 1000;
      if (leaf.y > DESIGN_HEIGHT) {
        leaf.y = -LEAF_H;
        leaf.x = randomLeafX();
        leaf.speed = FALL_SPEED + Math.random() * 12;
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
   * @returns {'resume' | 'exit' | null}
   */
  hitGameOver(x, y) {
    if (
      x >= GAME_OVER_BUTTONS.repeat.x &&
      x <= GAME_OVER_BUTTONS.repeat.x + GAME_OVER_BUTTONS.repeat.w &&
      y >= GAME_OVER_BUTTONS.repeat.y &&
      y <= GAME_OVER_BUTTONS.repeat.y + GAME_OVER_BUTTONS.repeat.h
    ) {
      return 'resume';
    }
    if (
      x >= GAME_OVER_BUTTONS.exit.x &&
      x <= GAME_OVER_BUTTONS.exit.x + GAME_OVER_BUTTONS.exit.w &&
      y >= GAME_OVER_BUTTONS.exit.y &&
      y <= GAME_OVER_BUTTONS.exit.y + GAME_OVER_BUTTONS.exit.h
    ) {
      return 'exit';
    }
    return null;
  },

  /**
   * @param {number} x
   * @param {number} y
   * @returns {'resume' | 'mute' | 'quit' | 'exit' | 'confirm-yes' | 'confirm-no' | null}
   */
  hitPaused(x, y) {
    if (this.confirmQuit || this.confirmExit) {
      for (const [name, rect] of Object.entries(CONFIRM_BUTTONS)) {
        if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) {
          return name === 'yes' ? 'confirm-yes' : 'confirm-no';
        }
      }
      return null;
    }
    for (const [name, rect] of Object.entries(PAUSE_BUTTONS)) {
      if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) {
        return /** @type {'resume' | 'mute' | 'quit' | 'exit'} */ (name);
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
   * @param {boolean} musicMuted
   */
  draw(ctx, assets, game, cursor, now, musicMuted) {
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

    drawWordProgress(ctx, level, game, now);
    drawHud(ctx, game);

    if (this.feedback) {
      drawText(ctx, this.feedback, DESIGN_WIDTH / 2, 400, 58, '#c0392b');
    }

    if (game.state === GameState.LEVEL_COMPLETE) {
      const panel = drawOverlayBase(ctx, assets);
      const cx = panel.x + panel.w / 2;
      drawOutlinedText(ctx, 'أحسنت!', cx, panel.y + 205, 96, '#fff9d5', '#5b1a12', 10);
      drawOutlinedText(ctx, 'اقبض يدك للمتابعة', cx, panel.y + 320, 34, '#fff3c4', '#5b1a12', 5);
    }

    if (game.state === GameState.GAME_OVER) {
      drawGameOver(ctx, assets);
    }

    if (game.state === GameState.PAUSED) {
      drawPaused(ctx, assets, this.confirmQuit, this.confirmExit, musicMuted);
    }

    if (game.state === GameState.PLAYING && now < this.introUntil) {
      drawIntro(ctx, assets, this.introSince, this.introUntil, now);
    }
  },
};

/**
 * Short visual demo shown once before the first level starts.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Record<string, HTMLImageElement>} assets
 * @param {number} start
 * @param {number} until
 * @param {number} now
 */
function drawIntro(ctx, assets, start, until, now) {
  const t = Math.min(1, Math.max(0, (now - start) / Math.max(1, until - start)));
  ctx.fillStyle = 'rgba(15, 10, 5, 0.42)';
  ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
  const card = { x: 400, y: 220, w: 640, h: 350 };
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#fff9d5';
  ctx.beginPath();
  ctx.roundRect(card.x, card.y, card.w, card.h, 36);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#f4b63f';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(card.x, card.y, card.w, card.h, 36);
  ctx.stroke();

  drawText(ctx, 'كيف تلعب؟', 720, 282, 40, '#5b1a12');
  drawText(ctx, 'حرّك يدك المفتوحة ثم اقبض على الحرف', 720, 334, 25, '#8a4b1f');

  const leafX = 590;
  const leafY = 500;
  const grabbing = t > 0.68;
  const leaf = assets.leaf;
  if (leaf) {
    ctx.save();
    if (grabbing) {
      ctx.shadowColor = '#ffd166';
      ctx.shadowBlur = 26;
    }
    const wobble = grabbing ? Math.sin(now / 45) * 3 : 0;
    ctx.drawImage(leaf, leafX - 46 + wobble, leafY - 68, 92, 136);
    ctx.restore();
  }

  const hand = grabbing ? assets.handFist : assets.handOpen;
  if (hand) {
    const move = Math.min(1, t / 0.68);
    const ease = 1 - (1 - move) * (1 - move);
    const handX = 805 - 160 * ease;
    const handY = 500;
    const height = 92;
    const width = (hand.width / hand.height) * height;
    ctx.save();
    ctx.shadowColor = 'rgba(255, 209, 102, 0.8)';
    ctx.shadowBlur = 14;
    ctx.drawImage(hand, handX - width / 2, handY - height / 2, width, height);
    ctx.restore();
  }
}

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
 * Highlight the progress on the word that is painted on the board with a
 * soft golden glow instead of boxes. Collected letters glow steadily; the
 * next letter pulses more brightly. The boxes come from the design.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ letterBoxes: number[][] }} level
 * @param {{ collectedLetters: string[] }} game
 * @param {number} now
 */
function drawWordProgress(ctx, level, game, now) {
  const collected = game.collectedLetters.length;
  for (let i = 0; i < level.letterBoxes.length; i += 1) {
    if (i < collected) {
      drawGlow(ctx, level.letterBoxes[i], 0.9);
    } else if (i === collected) {
      const pulse = 1.05 + 0.3 * Math.sin(now / 240);
      drawGlow(ctx, level.letterBoxes[i], pulse);
    }
  }
}

/**
 * Soft golden radial glow over one letter box.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number[]} box
 * @param {number} strength
 */
function drawGlow(ctx, box, strength) {
  const [x0, y0, x1, y1] = box;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const rx = Math.max(4, (x1 - x0) / 2 - 2.5);
  const ry = Math.max(8, (y1 - y0) / 2 - 5);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(0, `rgba(255, 246, 190, ${Math.min(1, 0.9 * strength)})`);
  gradient.addColorStop(0.55, `rgba(255, 212, 90, ${Math.min(1, 0.58 * strength)})`);
  gradient.addColorStop(1, 'rgba(255, 190, 50, 0)');
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.translate(cx, cy);
  ctx.scale(rx, ry);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ x: number, y: number, w: number, h: number }} rect
 */
function woodPlank(ctx, rect) {
  ctx.fillStyle = '#8a4b1f';
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 18);
  ctx.fill();
  ctx.strokeStyle = '#f4b63f';
  ctx.lineWidth = 5;
  ctx.stroke();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ score: number, hearts: number }} game
 */
function drawHud(ctx, game) {
  woodPlank(ctx, { x: 20, y: 18, w: 245, h: 64 });
  drawText(ctx, `النقاط: ${game.score}`, 142, 50, 30, '#fff9d5');

  woodPlank(ctx, { x: DESIGN_WIDTH - 330, y: 18, w: 200, h: 64 });
  const heartCenter = DESIGN_WIDTH - 230;
  for (let i = 0; i < HEARTS_PER_LEVEL; i += 1) {
    heart(ctx, heartCenter + 52 - i * 52, 50, 36, i < game.hearts);
  }

  woodPlank(ctx, PAUSE_BUTTON);
  ctx.strokeStyle = '#fff9d5';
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
 * @param {Record<string, HTMLImageElement>} assets
 */
function drawGameOver(ctx, assets) {
  const panel = drawOverlayBase(ctx, assets);
  const cx = panel.x + panel.w / 2;
  drawOutlinedText(ctx, 'انتهت المحاولات', cx, panel.y + 90, 70, '#fff9d5', '#5b1a12', 9);
  drawOutlinedText(ctx, 'ماذا تريد أن تفعل؟', cx, panel.y + 170, 32, '#fff3c4', '#5b1a12', 5);
  drawPanelButton(ctx, GAME_OVER_BUTTONS.repeat, 'أعد المستوى', 'gold', 26);
  drawPanelButton(ctx, GAME_OVER_BUTTONS.exit, 'خروج من اللعبة', 'brown', 25);
}

/**
 * Draw a speaker icon inside a button; a red slash marks muted music.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ x: number, y: number, w: number, h: number }} rect
 * @param {boolean} muted
 */
function drawSpeakerIcon(ctx, rect, muted) {
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  ctx.save();
  ctx.fillStyle = '#fff9d5';
  ctx.strokeStyle = '#fff9d5';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 30, cy - 10);
  ctx.lineTo(cx - 16, cy - 10);
  ctx.lineTo(cx + 2, cy - 26);
  ctx.lineTo(cx + 2, cy + 26);
  ctx.lineTo(cx - 16, cy + 10);
  ctx.lineTo(cx - 30, cy + 10);
  ctx.closePath();
  ctx.fill();
  if (!muted) {
    ctx.beginPath();
    ctx.arc(cx + 4, cy, 13, -0.85, 0.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 4, cy, 24, -0.85, 0.85);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#ef476f';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx + 10, cy - 17);
    ctx.lineTo(cx + 28, cy + 17);
    ctx.moveTo(cx + 28, cy - 17);
    ctx.lineTo(cx + 10, cy + 17);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Record<string, HTMLImageElement>} assets
 * @param {boolean} confirmQuit
 * @param {boolean} confirmExit
 * @param {boolean} musicMuted
 */
function drawPaused(ctx, assets, confirmQuit, confirmExit, musicMuted) {
  const panel = drawOverlayBase(ctx, assets);
  const cx = panel.x + panel.w / 2;
  if (!confirmQuit && !confirmExit) {
    drawOutlinedText(ctx, 'اللعبة متوقفة', cx, panel.y + 78, 72, '#fff9d5', '#5b1a12', 9);
    drawOutlinedText(ctx, 'أعد يدك واقبض للمتابعة', cx, panel.y + 158, 30, '#fff3c4', '#5b1a12', 5);
    drawPanelButton(ctx, PAUSE_BUTTONS.resume, 'متابعة', 'gold', 28);
    drawPanelButton(ctx, PAUSE_BUTTONS.mute, '', 'brown', 28);
    drawSpeakerIcon(ctx, PAUSE_BUTTONS.mute, musicMuted);
    drawPanelButton(ctx, PAUSE_BUTTONS.quit, 'القائمة', 'brown', 28);
    drawPanelButton(ctx, PAUSE_BUTTONS.exit, 'خروج من اللعبة', 'brown', 26);
    return;
  }
  if (confirmExit) {
    drawOutlinedText(
      ctx,
      'هل تريد الخروج من اللعبة؟',
      cx,
      panel.y + 80,
      58,
      '#fff9d5',
      '#5b1a12',
      9
    );
    drawOutlinedText(ctx, 'ستفقد تقدمك في اللعبة', cx, panel.y + 160, 32, '#fff3c4', '#5b1a12', 5);
  } else {
    drawOutlinedText(ctx, 'هل تريد الخروج؟', cx, panel.y + 80, 72, '#fff9d5', '#5b1a12', 9);
    drawOutlinedText(ctx, 'ستفقد نقاط هذا المستوى', cx, panel.y + 160, 30, '#fff3c4', '#5b1a12', 5);
  }
  drawPanelButton(ctx, CONFIRM_BUTTONS.yes, 'نعم', 'red');
  drawPanelButton(ctx, CONFIRM_BUTTONS.no, 'لا', 'brown');
}
