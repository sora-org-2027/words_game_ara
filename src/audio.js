/**
 * Audio for the game.
 *
 * The voice clips are generated files (see tools/voice/build_voice.py).
 * The sound effects are synthesized in the browser with the Web Audio
 * API, so they need no files and no licences.
 *
 * Browsers keep the audio context suspended until the page is allowed to
 * play sound. The launcher starts the browser with that permission, so
 * the game has sound from the first second without any click.
 */

const VOICE_BASE = 'public/assets/audio/voice';
const MUSIC_URL = 'public/assets/audio/music/happy-vibes.mp3';
const MUSIC_VOLUME = 0.22;

/** Arabic letter to its voice clip. @type {Record<string, string>} */
export const LETTER_VOICE = {
  غ: 'letter_ghain',
  ز: 'letter_zay',
  ا: 'letter_alef',
  ل: 'letter_lam',
  م: 'letter_mim',
  س: 'letter_sin',
  ن: 'letter_nun',
  و: 'letter_waw',
  ك: 'letter_kaf',
  ق: 'letter_qaf',
  ر: 'letter_ra',
  د: 'letter_dal',
  ب: 'letter_ba',
};

/** Level index to its word clip. */
export const WORD_VOICE = ['word_ghazal', 'word_qird', 'word_kalb'];

export class AudioBus {
  constructor() {
    /** @type {AudioContext | null} */
    this.ctx = null;
    /** @type {Map<string, AudioBuffer>} */
    this.voice = new Map();
    /** @type {Set<AudioBufferSourceNode>} */
    this.voices = new Set();
    /** @type {AudioBufferSourceNode | null} */
    this.musicSource = null;
    /** @type {GainNode | null} */
    this.musicGain = null;
    this.musicMuted = false;
  }

  /**
   * Create the audio context and decode every voice clip.
   * Failures are logged and leave the game silent instead of stopping it.
   * @param {string[]} names
   */
  async init(names) {
    try {
      this.ctx = new AudioContext();
    } catch (error) {
      console.warn('Audio unavailable', error);
      return;
    }
    const ctx = this.ctx;
    await Promise.all(
      names.map(async (name) => {
        try {
          const response = await fetch(`${VOICE_BASE}/${name}.mp3`);
          if (!response.ok) {
            throw new Error(`voice clip ${name}: ${response.status}`);
          }
          const data = await response.arrayBuffer();
          const buffer = await ctx.decodeAudioData(data);
          this.voice.set(name, buffer);
        } catch (error) {
          console.warn('Voice clip failed to load', name, error);
        }
      })
    );
  }

  /** Load and start the looping background music. */
  async startMusic() {
    if (!this.ctx || this.musicSource) {
      return;
    }
    try {
      const response = await fetch(MUSIC_URL);
      if (!response.ok) {
        throw new Error(`music: ${response.status}`);
      }
      const buffer = await this.ctx.decodeAudioData(await response.arrayBuffer());
      const gain = this.ctx.createGain();
      gain.gain.value = this.musicMuted ? 0 : MUSIC_VOLUME;
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(gain).connect(this.ctx.destination);
      source.start();
      this.musicGain = gain;
      this.musicSource = source;
    } catch (error) {
      console.warn('Background music failed to load', error);
    }
  }

  /** Toggle the music (not the voices or effects). */
  toggleMusic() {
    this.musicMuted = !this.musicMuted;
    if (this.musicGain) {
      this.musicGain.gain.value = this.musicMuted ? 0 : MUSIC_VOLUME;
    }
    return this.musicMuted;
  }

  /** @returns {boolean} */
  isMusicMuted() {
    return this.musicMuted;
  }

  /** Play a short round of synthesized claps. */
  playClap(count = 7) {
    if (!this.ctx) {
      return;
    }
    this.resume();
    const now = this.ctx.currentTime;
    for (let i = 0; i < count; i += 1) {
      const start = now + i * 0.085 + Math.random() * 0.03;
      const duration = 0.08;
      const length = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let j = 0; j < length; j += 1) {
        data[j] = (Math.random() * 2 - 1) * (1 - j / length);
      }
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1400 + Math.random() * 500;
      filter.Q.value = 0.8;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.18 + Math.random() * 0.08, start + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      source.connect(filter).connect(gain).connect(this.ctx.destination);
      source.start(start);
      source.stop(start + duration + 0.01);
    }
  }

  /** Try to start the audio context; harmless when already running. */
  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  /**
   * Play a decoded voice clip.
   * @param {string} name
   * @param {number} gain
   */
  playVoice(name, gain = 1) {
    if (!this.ctx) {
      return;
    }
    const buffer = this.voice.get(name);
    if (!buffer) {
      return;
    }
    this.resume();
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const volume = this.ctx.createGain();
    volume.gain.value = gain;
    source.connect(volume).connect(this.ctx.destination);
    source.onended = () => {
      this.voices.delete(source);
    };
    this.voices.add(source);
    source.start();
  }

  /** Stop every voice clip that is still playing. */
  stopVoices() {
    for (const source of this.voices) {
      try {
        source.stop();
      } catch {
        // The clip already ended; nothing to stop.
      }
    }
    this.voices.clear();
  }

  /**
   * Speak the name of a letter.
   * @param {string} letter
   */
  playLetter(letter) {
    const name = LETTER_VOICE[letter];
    if (name) {
      this.playVoice(name, 0.9);
    }
  }

  /**
   * Speak the word of a level.
   * @param {number} levelIndex
   */
  playWord(levelIndex) {
    const name = WORD_VOICE[levelIndex];
    if (name) {
      this.playVoice(name, 1);
    }
  }

  /**
   * Play a short phrase clip: well_done or try_again.
   * @param {'well_done' | 'try_again'} name
   */
  playPhrase(name) {
    this.playVoice(`phrase_${name}`, 1);
  }

  /**
   * Play a synthesized effect.
   * @param {'catch' | 'correct' | 'wrong' | 'level' | 'game_over' | 'final'} name
   */
  playEffect(name) {
    if (!this.ctx) {
      return;
    }
    this.resume();
    const now = this.ctx.currentTime;
    if (name === 'catch') {
      this.tone(now, 560, 880, 0.09, 'sine', 0.22);
    } else if (name === 'correct') {
      this.tone(now, 659, 659, 0.1, 'triangle', 0.24);
      this.tone(now + 0.1, 880, 880, 0.14, 'triangle', 0.24);
    } else if (name === 'wrong') {
      this.tone(now, 170, 120, 0.24, 'sawtooth', 0.18);
    } else if (name === 'level') {
      this.tone(now, 523, 523, 0.12, 'triangle', 0.26);
      this.tone(now + 0.12, 659, 659, 0.12, 'triangle', 0.26);
      this.tone(now + 0.24, 784, 784, 0.12, 'triangle', 0.26);
      this.tone(now + 0.36, 1047, 1047, 0.3, 'triangle', 0.26);
    } else if (name === 'game_over') {
      this.tone(now, 392, 392, 0.16, 'triangle', 0.24);
      this.tone(now + 0.16, 330, 330, 0.16, 'triangle', 0.24);
      this.tone(now + 0.32, 262, 262, 0.36, 'triangle', 0.24);
    } else if (name === 'final') {
      this.tone(now, 523, 523, 0.14, 'triangle', 0.26);
      this.tone(now + 0.14, 659, 659, 0.14, 'triangle', 0.26);
      this.tone(now + 0.28, 784, 784, 0.14, 'triangle', 0.26);
      this.tone(now + 0.42, 1047, 1047, 0.2, 'triangle', 0.26);
      this.tone(now + 0.62, 1319, 1319, 0.4, 'triangle', 0.24);
    }
  }

  /**
   * One synthesized tone with a short attack and a smooth decay.
   * @param {number} start
   * @param {number} fromHz
   * @param {number} toHz
   * @param {number} duration
   * @param {OscillatorType} type
   * @param {number} peak
   */
  tone(start, fromHz, toHz, duration, type, peak) {
    if (!this.ctx) {
      return;
    }
    const oscillator = this.ctx.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(fromHz, start);
    if (toHz !== fromHz) {
      oscillator.frequency.linearRampToValueAtTime(toHz, start + duration);
    }
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain).connect(this.ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }
}

/** Every voice clip the game needs. */
export const VOICE_CLIPS = [
  ...Object.values(LETTER_VOICE),
  ...WORD_VOICE,
  'phrase_well_done',
  'phrase_try_again',
];
