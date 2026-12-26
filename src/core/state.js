/**
 * Game state machine.
 *
 * States: splash, instructions, calibration, menu, playing,
 * level-complete, game-over, final.
 *
 * Rules:
 * - The player starts each level with three hearts.
 * - Each letter of the word is a separate chance: a correct catch on the
 *   first try for that letter earns 5 points, otherwise 1 point.
 * - Each wrong catch costs one heart. At zero hearts it is game over, and
 *   the player may repeat the level or quit to the menu.
 * - Completing the three levels leads to the final screen with the score.
 */

import { LEVELS } from './levels.js';

export const GameState = Object.freeze({
  SPLASH: 'splash',
  INSTRUCTIONS: 'instructions',
  CALIBRATION: 'calibration',
  MENU: 'menu',
  PLAYING: 'playing',
  LEVEL_COMPLETE: 'level-complete',
  GAME_OVER: 'game-over',
  PAUSED: 'paused',
  FINAL: 'final',
});

export const HEARTS_PER_LEVEL = 3;

/**
 * Create a fresh game.
 * @returns {{
 *   state: string,
 *   currentLevel: number,
 *   unlockedLevels: number,
 *   collectedLetters: string[],
 *   hearts: number,
 *   score: number,
 *   levelStartScore: number,
 *   missedCurrent: boolean,
 *   completedLevels: number[],
 *   pausedFrom: string
 * }}
 */
export function createGame() {
  return {
    state: GameState.SPLASH,
    currentLevel: 0,
    unlockedLevels: 1,
    collectedLetters: [],
    hearts: HEARTS_PER_LEVEL,
    score: 0,
    levelStartScore: 0,
    missedCurrent: false,
    completedLevels: [],
    pausedFrom: GameState.PLAYING,
  };
}

/**
 * Clear all progress and return to a fresh splash state.
 * @param {ReturnType<typeof createGame>} game
 */
export function resetGame(game) {
  Object.assign(game, createGame());
}

/**
 * Pause a running level.
 * @param {{ state: string, pausedFrom: string }} game
 */
export function pauseGame(game) {
  if (game.state === GameState.PLAYING) {
    game.pausedFrom = GameState.PLAYING;
    game.state = GameState.PAUSED;
  }
}

/**
 * Resume a paused level.
 * @param {{ state: string, pausedFrom: string }} game
 */
export function resumeGame(game) {
  if (game.state === GameState.PAUSED) {
    game.state = game.pausedFrom || GameState.PLAYING;
  }
}

/**
 * Leave the current level. The level points are discarded; earlier
 * levels keep their points.
 * @param {{ state: string, score: number, levelStartScore: number }} game
 */
export function quitLevel(game) {
  if (game.state !== GameState.PLAYING && game.state !== GameState.PAUSED) {
    return;
  }
  game.score = game.levelStartScore;
  game.state = GameState.MENU;
}

/**
 * The letter the player must collect next in the current level.
 * @param {{ currentLevel: number, collectedLetters: string[] }} game
 * @returns {string | undefined}
 */
export function nextNeededLetter(game) {
  const level = LEVELS[game.currentLevel];
  return level.word[game.collectedLetters.length];
}

/**
 * Handle a picked letter while playing.
 * @param {{
 *   state: string,
 *   currentLevel: number,
 *   collectedLetters: string[],
 *   hearts: number,
 *   score: number,
 *   missedCurrent: boolean,
 * }} game
 * @param {string} letter
 * @returns {{ correct: boolean, done?: boolean, points?: number, gameOver?: boolean, reason?: string }}
 */
export function pickLetter(game, letter) {
  if (game.state !== GameState.PLAYING) {
    return { correct: false, reason: 'not-playing' };
  }
  const level = LEVELS[game.currentLevel];
  if (!level.letters.includes(letter)) {
    return { correct: false, reason: 'not-in-set' };
  }
  if (letter !== nextNeededLetter(game)) {
    game.missedCurrent = true;
    game.hearts -= 1;
    if (game.hearts <= 0) {
      game.hearts = 0;
      game.state = GameState.GAME_OVER;
      return { correct: false, reason: 'wrong-order', gameOver: true };
    }
    return { correct: false, reason: 'wrong-order' };
  }
  game.collectedLetters.push(letter);
  const points = game.missedCurrent ? 1 : 5;
  game.score += points;
  game.missedCurrent = false;
  const done = game.collectedLetters.length === level.word.length;
  if (done) {
    game.state = GameState.LEVEL_COMPLETE;
  }
  return { correct: true, done, points };
}

/**
 * Complete the current level. After a successful level the game moves to
 * the next level; after the third completed level it moves to the final
 * screen.
 * @param {{
 *   state: string,
 *   currentLevel: number,
 *   unlockedLevels: number,
 *   completedLevels: number[],
 *   collectedLetters: string[],
 *   hearts: number,
 *   score: number,
 *   levelStartScore: number,
 *   missedCurrent: boolean,
 * }} game
 */
export function completeLevel(game) {
  if (game.state !== GameState.LEVEL_COMPLETE) {
    return;
  }
  if (!game.completedLevels.includes(game.currentLevel)) {
    game.completedLevels.push(game.currentLevel);
  }
  game.unlockedLevels = Math.min(
    LEVELS.length,
    Math.max(game.unlockedLevels, game.currentLevel + 2)
  );
  if (game.completedLevels.length >= LEVELS.length) {
    game.state = GameState.FINAL;
    return;
  }
  const next = game.currentLevel + 1;
  if (next < LEVELS.length && !game.completedLevels.includes(next)) {
    startLevel(game, next);
    return;
  }
  game.state = GameState.MENU;
}

/**
 * Start a level by its index, when it is unlocked.
 * @param {{
 *   state: string,
 *   unlockedLevels: number,
 *   currentLevel: number,
 *   collectedLetters: string[],
 *   hearts: number,
 *   score: number,
 *   levelStartScore: number,
 *   missedCurrent: boolean,
 * }} game
 * @param {number} levelIndex
 * @returns {boolean} whether the level started
 */
export function startLevel(game, levelIndex) {
  if (levelIndex < 0 || levelIndex >= game.unlockedLevels || levelIndex >= LEVELS.length) {
    return false;
  }
  game.currentLevel = levelIndex;
  game.collectedLetters = [];
  game.hearts = HEARTS_PER_LEVEL;
  game.missedCurrent = false;
  game.levelStartScore = game.score;
  game.state = GameState.PLAYING;
  return true;
}

/**
 * Repeat the current level after a game over. The points earned in this
 * level are discarded; earlier levels keep their points.
 * @param {{
 *   state: string,
 *   currentLevel: number,
 *   collectedLetters: string[],
 *   hearts: number,
 *   score: number,
 *   levelStartScore: number,
 *   missedCurrent: boolean,
 *   unlockedLevels: number,
 * }} game
 * @returns {boolean} whether the level restarted
 */
export function repeatLevel(game) {
  if (game.state !== GameState.GAME_OVER) {
    return false;
  }
  game.score = game.levelStartScore;
  return startLevel(game, game.currentLevel);
}

/**
 * Quit to the menu after a game over. The points earned in this level
 * are discarded; earlier levels keep their points.
 * @param {{ state: string, score: number, levelStartScore: number }} game
 */
export function quitToMenu(game) {
  if (game.state !== GameState.GAME_OVER) {
    return;
  }
  game.score = game.levelStartScore;
  game.state = GameState.MENU;
}
