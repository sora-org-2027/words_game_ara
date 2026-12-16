import { describe, it, expect } from 'vitest';
import { LEVELS } from '../src/core/levels.js';
import {
  GameState,
  completeLevel,
  createGame,
  nextNeededLetter,
  pickLetter,
  startLevel,
} from '../src/core/state.js';

describe('game state', () => {
  it('starts on the splash screen with only the first level open', () => {
    const game = createGame();
    expect(game.state).toBe(GameState.SPLASH);
    expect(game.unlockedLevels).toBe(1);
  });

  it('collects the word letters in order', () => {
    const game = createGame();
    startLevel(game, 0);
    const word = LEVELS[0].word;
    for (const ch of word) {
      expect(nextNeededLetter(game)).toBe(ch);
      const result = pickLetter(game, ch);
      expect(result.correct).toBe(true);
    }
    expect(game.state).toBe(GameState.LEVEL_COMPLETE);
  });

  it('rejects letters out of order', () => {
    const game = createGame();
    startLevel(game, 0);
    const word = LEVELS[0].word;
    const result = pickLetter(game, word[1]);
    expect(result.correct).toBe(false);
    expect(result.reason).toBe('wrong-order');
  });

  it('ignores letters that are not in the level set', () => {
    const game = createGame();
    startLevel(game, 0);
    const result = pickLetter(game, 'ع');
    expect(result.correct).toBe(false);
    expect(result.reason).toBe('not-in-set');
  });

  it('unlocks and starts the next level on completion', () => {
    const game = createGame();
    startLevel(game, 0);
    for (const ch of LEVELS[0].word) {
      pickLetter(game, ch);
    }
    completeLevel(game);
    expect(game.state).toBe(GameState.PLAYING);
    expect(game.currentLevel).toBe(1);
    expect(game.unlockedLevels).toBe(2);
    expect(startLevel(game, 1)).toBe(true);
  });

  it('unlocks level 3 after completing level 2', () => {
    const game = createGame();
    startLevel(game, 0);
    for (const ch of LEVELS[0].word) pickLetter(game, ch);
    completeLevel(game);
    for (const ch of LEVELS[1].word) pickLetter(game, ch);
    completeLevel(game);
    expect(game.currentLevel).toBe(2);
    expect(game.unlockedLevels).toBe(3);
  });

  it('blocks locked levels', () => {
    const game = createGame();
    expect(startLevel(game, 3)).toBe(false);
    expect(startLevel(game, 5)).toBe(false);
  });
});
