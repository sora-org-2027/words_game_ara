import { describe, expect, it } from 'vitest';

import { AudioBus } from '../src/audio.js';

describe('music channels', () => {
  it('routes level indices to gameplay tracks and celebration separately', () => {
    const audio = new AudioBus();
    audio.setMusicMode('gameplay', 0);
    expect(audio.getMusicMode()).toBe('gameplay');
    expect(audio.getMusicKey()).toBe('gameplay-0');

    audio.setMusicMode('gameplay', 1);
    expect(audio.getMusicKey()).toBe('gameplay-1');

    audio.setMusicMode('gameplay', 2);
    expect(audio.getMusicKey()).toBe('gameplay-0');

    audio.setMusicMode('celebration');
    expect(audio.getMusicMode()).toBe('celebration');
    expect(audio.getMusicKey()).toBe('celebration');

    audio.setMusicMode('gameover');
    expect(audio.getMusicMode()).toBe('gameover');
    expect(audio.getMusicKey()).toBe('gameover');
  });

  it('fades the old music out while fading the new music in', () => {
    /** @type {Array<Array<string | number>>} */
    const events = [];
    class FakeParam {
      constructor() {
        this.value = 0;
      }
      /** @param {number} value @param {number} time */
      setValueAtTime(value, time) {
        this.value = value;
        events.push(['set', value, time]);
      }
      /** @param {number} value @param {number} time */
      linearRampToValueAtTime(value, time) {
        this.value = value;
        events.push(['ramp', value, time]);
      }
      /** @param {number} time */
      cancelAndHoldAtTime(time) {
        events.push(['hold', time]);
      }
    }
    class FakeGain {
      constructor() {
        this.gain = new FakeParam();
      }
      /** @param {unknown} target */
      connect(target) {
        return target;
      }
      disconnect() {
        events.push(['disconnect']);
      }
    }
    class FakeSource {
      constructor() {
        /** @type {((event?: unknown) => void) | null} */
        this.onended = null;
      }
      /** @param {unknown} target */
      connect(target) {
        return target;
      }
      /** @param {number} time */
      start(time) {
        events.push(['start', time]);
      }
      /** @param {number} time */
      stop(time) {
        events.push(['stop', time]);
      }
    }
    const ctx = {
      currentTime: 1,
      destination: {},
      createGain: () => new FakeGain(),
      createBufferSource: () => new FakeSource(),
    };
    const audio = new AudioBus();
    audio.ctx = /** @type {AudioContext} */ (ctx);
    audio.musicGain = /** @type {GainNode} */ (/** @type {unknown} */ (new FakeGain()));
    audio.musicBuffers.set('gameplay-0', /** @type {AudioBuffer} */ ({}));
    audio.musicBuffers.set('celebration', /** @type {AudioBuffer} */ ({}));
    audio.musicBuffers.set('gameover', /** @type {AudioBuffer} */ ({}));

    audio.setMusicMode('gameplay', 0);
    const gameplay = audio.currentMusic;
    expect(audio.musicChannels.size).toBe(1);
    if (!gameplay) throw new Error('Gameplay channel missing');

    ctx.currentTime = 5;
    audio.setMusicMode('celebration');
    expect(audio.musicChannels.size).toBe(2);
    expect(gameplay.stopping).toBe(true);
    const stopEvent = events.find((e) => e[0] === 'stop');
    expect(stopEvent?.[1]).toBeCloseTo(5.4);
    const fadeOutEvent = events.find((e) => e[0] === 'ramp' && e[1] === 0);
    expect(fadeOutEvent?.[2]).toBeCloseTo(5.35);
    const fadeInEvent = events.find((e) => e[0] === 'ramp' && e[1] === 0.36);
    expect(fadeInEvent?.[2]).toBeCloseTo(5.25);

    /** @type {any} */ (gameplay.source).onended?.();
    expect(audio.musicChannels.size).toBe(1);
    expect(audio.getMusicKey()).toBe('celebration');
  });
});
