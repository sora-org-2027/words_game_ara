/**
 * Game 1: Arabic animal words.
 * Entry point: loads the artwork, starts the camera input, draws the
 * scenes and routes catch gestures to the current scene.
 *
 * Input is camera only. A hidden test driver activates when the page
 * address carries the test marker.
 */

import { ART } from './assets.js';
import { AudioBus, VOICE_CLIPS } from './audio.js';
import {
  GameState,
  completeLevel,
  createGame,
  pauseGame,
  pickLetter,
  quitLevel,
  repeatLevel,
  resetGame,
  resumeGame,
  startLevel,
} from './core/state.js';
import { InputController } from './input/controller.js';
import { installTestDriver } from './input/testDriver.js';
import { DESIGN_HEIGHT, DESIGN_WIDTH, drawText } from './render/draw.js';
import { drawGlove } from './render/cursor.js';
import { loadImages } from './render/loader.js';
import { calibrationScene } from './scenes/calibration.js';
import { finalScene } from './scenes/final.js';
import { levelsMenuScene } from './scenes/levelsMenu.js';
import { playScene } from './scenes/play.js';
import { splashScene } from './scenes/splash.js';

async function boot() {
  const canvas = document.querySelector('#stage');
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('Missing #stage canvas');
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const fit = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  window.addEventListener('resize', fit);
  fit();

  const scaleCanvas = () => {
    // Fill the whole viewport so no empty bars appear on non-16:9 windows.
    const scaleX = canvas.width / DESIGN_WIDTH;
    const scaleY = canvas.height / DESIGN_HEIGHT;
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  };

  const drawLoading = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#123';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    scaleCanvas();
    drawText(ctx, 'جارٍ التحميل...', DESIGN_WIDTH / 2, DESIGN_HEIGHT / 2, 48, '#fff');
  };
  drawLoading();

  const params = new URLSearchParams(window.location.search);
  const testMode = params.has('test');
  /** @type {any} */
  let handoff = null;
  try {
    const raw = sessionStorage.getItem('sora_hub_handoff');
    if (raw) {
      handoff = JSON.parse(raw);
      sessionStorage.removeItem('sora_hub_handoff');
    }
  } catch {
    handoff = null;
  }
  const fromHub = params.get('from') === 'hub' || Boolean(handoff);
  const hubUrl =
    params.get('hub') ||
    (handoff && typeof handoff.hubUrl === 'string' ? handoff.hubUrl : null) ||
    (window.location.pathname.startsWith('/arabic')
      ? new URL('/', window.location.href).href
      : null);

  const audio = new AudioBus();
  const assets = await loadImages(ART);
  void audio.init(VOICE_CLIPS);
  audio.startMusic();
  const game = createGame();
  const input = new InputController(testMode ? installTestDriver() : null);
  if (testMode) {
    /** @type {{ __testProbe?: () => object }} */ (window).__testProbe = () => ({
      state: game.state,
      level: game.currentLevel,
      collected: [...game.collectedLetters],
      unlocked: game.unlockedLevels,
      hearts: game.hearts,
      score: game.score,
      camera: input.calibration,
      phase: calibrationScene.phase,
      praise: calibrationScene.praise ? calibrationScene.praise.text : null,
      confirmExit: playScene.confirmExit,
      fromHub,
      hubUrl,
      audioClips: audio.voice.size,
      musicMuted: audio.isMusicMuted(),
      musicMode: audio.getMusicMode(),
      musicKey: audio.getMusicKey(),
      musicChannels: audio.musicChannels.size,
      musicBuffers: audio.musicBuffers.size,
      sampleClips: audio.samples.size,
      leaves: playScene.leaves.map((leaf) => ({
        letter: leaf.letter,
        x: leaf.x + 58,
        y: leaf.y + 85,
      })),
    });
  }

  void input.start();
  await document.fonts.load('700 44px Cairo');
  await document.fonts.load('700 84px Cairo');
  let lastCursorAt = 0;
  let lastCalibrationPraise = 0;

  // Audio sequencing: a new state stops the previous voice, then each
  // clip is scheduled after the previous one has had room to finish.
  const AUDIO_DELAY_MS = Object.freeze({
    levelStart: 400,
    nextLevel: 900,
    levelEffect: 700,
    levelVoice: 1400,
    wrongVoice: 300,
    gameOver: 2000,
    final: 1200,
  });
  /** @type {Set<number>} */
  const audioTimers = new Set();
  const clearAudioTimers = () => {
    for (const timer of audioTimers) {
      window.clearTimeout(timer);
    }
    audioTimers.clear();
  };
  /**
   * Run an audio action after a delay, unless the state has moved on.
   * @param {number} delay
   * @param {() => void} play
   */
  const playLater = (delay, play) => {
    const timer = window.setTimeout(() => {
      audioTimers.delete(timer);
      play();
    }, delay);
    audioTimers.add(timer);
  };

  /**
   * Reset the whole session and return to the splash screen.
   * @param {number} now
   */
  const exitGame = (now) => {
    clearAudioTimers();
    audio.stopVoices();
    audio.stopSamples();
    if (hubUrl) {
      window.location.assign(hubUrl);
      return;
    }
    playScene.reset();
    calibrationScene.reset();
    splashScene.started = 0;
    lastCursorAt = now;
    lastCalibrationPraise = 0;
    resetGame(game);
    audio.setMusicMode('gameplay', 0);
  };

  /**
   * Route a catch at the given position to the current scene.
   * @param {number} x
   * @param {number} y
   * @param {number} now
   */
  const handleCatch = (x, y, now) => {
    if (game.state === GameState.CALIBRATION) {
      return;
    }
    if (game.state === GameState.PLAYING && now < playScene.introUntil) {
      return;
    }
    if (game.state === GameState.MENU) {
      const level = levelsMenuScene.hit(x, y, game);
      if (level !== null) {
        clearAudioTimers();
        audio.stopVoices();
        audio.stopSamples();
        audio.setMusicMode('gameplay', level);
        playScene.reset();
        startLevel(game, level);
        const introMs = playScene.startIntro(now);
        playLater(AUDIO_DELAY_MS.levelStart + introMs, () => {
          if (game.state === GameState.PLAYING && game.currentLevel === level) {
            audio.playWord(level);
          }
        });
      }
      return;
    }
    if (game.state === GameState.LEVEL_COMPLETE) {
      clearAudioTimers();
      audio.stopVoices();
      audio.stopSamples();
      completeLevel(game);
      playScene.reset();
      const nextState = /** @type {string} */ (game.state);
      if (nextState === GameState.PLAYING) {
        audio.setMusicMode('gameplay', game.currentLevel);
        playLater(AUDIO_DELAY_MS.nextLevel, () => {
          if (game.state === GameState.PLAYING) {
            audio.playWord(game.currentLevel);
          }
        });
      } else if (nextState === GameState.FINAL) {
        playLater(AUDIO_DELAY_MS.final, () => {
          if (game.state === GameState.FINAL) {
            audio.playApplause();
          }
        });
      }
      return;
    }
    if (game.state === GameState.GAME_OVER) {
      const option = playScene.hitGameOver(x, y);
      if (option === 'resume') {
        clearAudioTimers();
        audio.stopVoices();
        audio.stopSamples();
        repeatLevel(game);
        audio.setMusicMode('gameplay', game.currentLevel);
        playScene.reset();
        playLater(AUDIO_DELAY_MS.levelStart, () => {
          if (game.state === GameState.PLAYING) {
            audio.playWord(game.currentLevel);
          }
        });
      } else if (option === 'exit') {
        exitGame(now);
      }
      return;
    }
    if (game.state === GameState.PAUSED) {
      clearAudioTimers();
      audio.stopVoices();
      const choice = playScene.hitPaused(x, y);
      if (choice === 'resume') {
        playScene.confirmQuit = false;
        playScene.confirmExit = false;
        resumeGame(game);
      } else if (choice === 'quit') {
        playScene.confirmQuit = true;
        playScene.confirmExit = false;
      } else if (choice === 'exit') {
        playScene.confirmQuit = false;
        playScene.confirmExit = true;
      } else if (choice === 'mute') {
        audio.toggleMusic();
      } else if (choice === 'confirm-yes') {
        if (playScene.confirmExit) {
          exitGame(now);
        } else {
          quitLevel(game);
          playScene.reset();
        }
      } else if (choice === 'confirm-no') {
        playScene.confirmQuit = false;
        playScene.confirmExit = false;
      }
      return;
    }
    if (game.state === GameState.FINAL) {
      const choice = finalScene.hit(x, y);
      if (choice === 'menu') {
        clearAudioTimers();
        audio.stopVoices();
        audio.stopSamples();
        audio.setMusicMode('gameplay', 0);
        game.state = GameState.MENU;
      } else if (choice === 'exit') {
        exitGame(now);
      }
      return;
    }
    if (playScene.hitPauseButton(x, y)) {
      clearAudioTimers();
      audio.stopVoices();
      pauseGame(game);
      return;
    }
    const leaf = playScene.leafAt(x, y);
    if (leaf) {
      const result = pickLetter(game, leaf.letter);
      if (result.correct) {
        clearAudioTimers();
        audio.stopVoices();
        audio.stopSamples();
        audio.playEffect('catch');
        audio.playLetter(leaf.letter);
        playScene.onCorrect(leaf.letter, leaf.x, leaf.y, now);
        if (result.done) {
          audio.setMusicMode('celebration');
          audio.playApplause();
          playLater(AUDIO_DELAY_MS.levelVoice, () => {
            if (game.state === GameState.LEVEL_COMPLETE) {
              audio.playPhrase('well_done');
            }
          });
        } else {
          playLater(220, () => {
            if (game.state === GameState.PLAYING) {
              audio.playClap();
            }
          });
        }
      } else if (result.reason === 'wrong-order') {
        clearAudioTimers();
        audio.stopVoices();
        audio.stopSamples();
        audio.playEffect('wrong');
        playLater(AUDIO_DELAY_MS.wrongVoice, () => {
          if (game.state === GameState.PLAYING || game.state === GameState.GAME_OVER) {
            audio.playPhrase('try_again');
          }
        });
        if (result.gameOver) {
          audio.setMusicMode('gameover');
          playLater(AUDIO_DELAY_MS.gameOver, () => {
            if (game.state === GameState.GAME_OVER) {
              audio.playEffect('game_over');
            }
          });
        }
        playScene.onWrong(leaf.letter, now);
      }
    }
  };

  /**
   * Render loop.
   * @param {number} now
   */
  const loop = (now) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    scaleCanvas();

    input.update(now);
    const cursor = input.getCursor();

    if (game.state === GameState.SPLASH) {
      if (splashScene.started === 0) {
        splashScene.reset(now);
      }
      splashScene.draw(ctx, assets);
      if (splashScene.update(now)) {
        calibrationScene.reset();
        calibrationScene.since = now;
        lastCalibrationPraise = 0;
        game.state = GameState.CALIBRATION;
      }
    } else if (game.state === GameState.CALIBRATION) {
      calibrationScene.draw(ctx, assets, now);
      if (calibrationScene.update(input, now) && calibrationScene.result) {
        input.applyCalibration(calibrationScene.result);
        game.state = GameState.MENU;
      }
      if (calibrationScene.praise && calibrationScene.praiseCount !== lastCalibrationPraise) {
        lastCalibrationPraise = calibrationScene.praiseCount;
        audio.playEffect('correct');
      }
    } else if (game.state === GameState.MENU) {
      levelsMenuScene.draw(ctx, assets, game, cursor);
    } else if (game.state === GameState.FINAL) {
      finalScene.draw(ctx, assets, game, now);
    } else {
      playScene.update(now, game);
      playScene.draw(ctx, assets, game, cursor, now, audio.isMusicMuted());
      if (input.cameraStarted() && !input.cameraAvailable()) {
        ctx.fillStyle = '#8a4b1f';
        ctx.beginPath();
        ctx.roundRect(DESIGN_WIDTH - 280, DESIGN_HEIGHT - 78, 265, 52, 16);
        ctx.fill();
        ctx.strokeStyle = '#f4b63f';
        ctx.lineWidth = 4;
        ctx.stroke();
        drawText(ctx, 'الكاميرا غير متاحة', DESIGN_WIDTH - 148, DESIGN_HEIGHT - 52, 22, '#fff9d5');
      }
    }

    if (cursor) {
      lastCursorAt = now;
    } else if (game.state === GameState.PLAYING && now - lastCursorAt > 1500) {
      clearAudioTimers();
      audio.stopVoices();
      pauseGame(game);
    }

    if (cursor) {
      drawGlove(ctx, cursor.x, cursor.y, input.isHandOpen(), assets);
      if (input.consumeCatch()) {
        handleCatch(cursor.x, cursor.y, now);
      }
    }

    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

boot().catch((error) => {
  const canvas = document.querySelector('#stage');
  if (canvas instanceof HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#300';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#fff';
      ctx.font = '20px sans-serif';
      ctx.fillText(`خطأ: ${error.message}`, 20, 40);
    }
  }
  throw error;
});
