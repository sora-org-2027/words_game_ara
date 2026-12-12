import { describe, it, expect } from 'vitest';
import { LEVELS } from '../src/core/levels.js';
import {
  GameState,
  completeLevel,
  createGame,
  pickLetter,
  quitToMenu,
  repeatLevel,
  startLevel,
} from '../src/core/state.js';

/**
 * Play the current level correctly from the first try.
 * @param {ReturnType<typeof createGame>} game
 */
function playPerfect(game) {
  for (const letter of LEVELS[game.currentLevel].word) {
    pickLetter(game, letter);
  }
}

/**
 * A letter of level 0's set that is not the expected letter.
 * @param {number} wordIndex
 * @returns {string}
 */
function wrongLetterFor(wordIndex) {
  const expected = LEVELS[0].word[wordIndex];
  const wrong = LEVELS[0].letters.find((letter) => letter !== expected);
  if (!wrong) {
    throw new Error('level has no wrong letter');
  }
  return wrong;
}

describe('scoring and hearts', () => {
  it('awards 5 points for a first-try letter', () => {
    const game = createGame();
    startLevel(game, 0);
    const result = pickLetter(game, LEVELS[0].word[0]);
    expect(result.correct).toBe(true);
    expect(result.points).toBe(5);
    expect(game.score).toBe(5);
    expect(game.hearts).toBe(5);
  });

  it('awards 1 point and one heart for a letter caught after a wrong catch', () => {
    const game = createGame();
    startLevel(game, 0);
    const expected = LEVELS[0].word[0];
    const wrong = wrongLetterFor(0);
    const wrongResult = pickLetter(game, wrong);
    expect(wrongResult.correct).toBe(false);
    expect(game.hearts).toBe(4);
    const correct = pickLetter(game, expected);
    expect(correct.points).toBe(1);
    expect(game.score).toBe(1);
  });

  it('ends in game over when the hearts run out', () => {
    const game = createGame();
    startLevel(game, 0);
    const wrong = wrongLetterFor(0);
    for (let i = 0; i < 5; i += 1) {
      pickLetter(game, wrong);
    }
    expect(game.hearts).toBe(0);
    expect(game.state).toBe(GameState.GAME_OVER);
  });

  it('repeats the level with the level points discarded', () => {
    const game = createGame();
    startLevel(game, 0);
    game.score = 40;
    startLevel(game, 0);
    pickLetter(game, LEVELS[0].word[0]);
    expect(game.score).toBe(45);
    const wrong = wrongLetterFor(1);
    for (let i = 0; i < 5; i += 1) {
      pickLetter(game, wrong);
    }
    expect(game.state).toBe(GameState.GAME_OVER);
    repeatLevel(game);
    expect(game.state).toBe(GameState.PLAYING);
    expect(game.hearts).toBe(5);
    expect(game.score).toBe(40);
  });

  it('quits to the menu with the level points discarded', () => {
    const game = createGame();
    game.score = 40;
    startLevel(game, 0);
    pickLetter(game, LEVELS[0].word[0]);
    expect(game.score).toBe(45);
    const wrong = wrongLetterFor(1);
    for (let i = 0; i < 5; i += 1) {
      pickLetter(game, wrong);
    }
    quitToMenu(game);
    expect(game.state).toBe(GameState.MENU);
    expect(game.score).toBe(40);
  });

  it('reaches the final screen after the three levels', () => {
    const game = createGame();
    for (let level = 0; level < 3; level += 1) {
      startLevel(game, level);
      playPerfect(game);
      expect(game.state).toBe(GameState.LEVEL_COMPLETE);
      completeLevel(game);
    }
    expect(game.state).toBe(GameState.FINAL);
    expect(game.completedLevels).toHaveLength(3);
    expect(game.score).toBe(50);
    expect(game.unlockedLevels).toBe(3);
  });

  it('moves to the next level after a completed level', () => {
    const game = createGame();
    startLevel(game, 0);
    playPerfect(game);
    completeLevel(game);
    expect(game.state).toBe(GameState.PLAYING);
    expect(game.currentLevel).toBe(1);
    expect(game.hearts).toBe(5);
  });
});
