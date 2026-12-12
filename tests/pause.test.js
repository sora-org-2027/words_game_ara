import { describe, it, expect } from 'vitest';
import { LEVELS } from '../src/core/levels.js';
import {
  GameState,
  createGame,
  pauseGame,
  pickLetter,
  quitLevel,
  resumeGame,
  startLevel,
} from '../src/core/state.js';

describe('pause and quit', () => {
  it('pauses and resumes a running level', () => {
    const game = createGame();
    startLevel(game, 0);
    pauseGame(game);
    expect(game.state).toBe(GameState.PAUSED);
    resumeGame(game);
    expect(game.state).toBe(GameState.PLAYING);
  });

  it('ignores pause outside a running level', () => {
    const game = createGame();
    pauseGame(game);
    expect(game.state).toBe(GameState.SPLASH);
  });

  it('discards the level points when quitting', () => {
    const game = createGame();
    game.score = 40;
    startLevel(game, 0);
    pickLetter(game, LEVELS[0].word[0]);
    expect(game.score).toBe(45);
    quitLevel(game);
    expect(game.state).toBe(GameState.MENU);
    expect(game.score).toBe(40);
  });

  it('discards the level points when quitting from pause', () => {
    const game = createGame();
    game.score = 40;
    startLevel(game, 0);
    pickLetter(game, LEVELS[0].word[0]);
    pauseGame(game);
    quitLevel(game);
    expect(game.state).toBe(GameState.MENU);
    expect(game.score).toBe(40);
  });
});
