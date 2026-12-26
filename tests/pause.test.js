import { describe, it, expect } from 'vitest';
import { LEVELS } from '../src/core/levels.js';
import { playScene } from '../src/scenes/play.js';
import { finalScene } from '../src/scenes/final.js';
import {
  GameState,
  createGame,
  pauseGame,
  pickLetter,
  quitLevel,
  resetGame,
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

  it('resets all progress when exiting the game', () => {
    const game = createGame();
    game.score = 40;
    game.unlockedLevels = 3;
    startLevel(game, 1);
    pauseGame(game);
    resetGame(game);
    expect(game.state).toBe(GameState.SPLASH);
    expect(game.score).toBe(0);
    expect(game.unlockedLevels).toBe(1);
    expect(game.currentLevel).toBe(0);
    expect(game.hearts).toBe(3);
    expect(game.collectedLetters).toEqual([]);
  });

  it('keeps menu and exit as separate actions on pause, game over and final screens', () => {
    playScene.confirmQuit = false;
    playScene.confirmExit = false;
    expect(playScene.hitPaused(580, 415)).toBe('resume');
    expect(playScene.hitPaused(850, 500)).toBe('exit');
    playScene.confirmExit = true;
    expect(playScene.hitPaused(590, 540)).toBe('confirm-yes');
    expect(playScene.hitGameOver(950, 500)).toBe('exit');
    expect(playScene.hitGameOver(720, 500)).toBeNull();
    expect(finalScene.hit(850, 550)).toBe('exit');
    expect(finalScene.hit(550, 550)).toBe('menu');
  });
});
