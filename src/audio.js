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
const GAMEPLAY_MUSIC_URL = 'public/assets/audio/music/happy-vibes.mp3';
const CELEBRATION_MUSIC_URL = 'public/assets/audio/music/celebration.mp3';
const APPLAUSE_URL = 'public/assets/audio/sfx/applause.mp3';
const CORRECT_CLAP_URL = 'public/assets/audio/sfx/clap-correct.mp3';
const MUSIC_VOLUME = { gameplay: 0.2, celebration: 0.3 };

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
    /** @type {Map<string, AudioBuffer>} */
    this.musicBuffers = new Map();
    /** @type {'none' | 'gameplay' | 'celebration'} */
    this.musicMode = 'none';
    /** @type {AudioBufferSourceNode | null} */
    this.musicSource = null;
    /** @type {GainNode | null} */
    this.musicGain = null;
    this.musicMuted = false;
    /** @type {Map<string, AudioBuffer>} */
    this.samples = new Map();
    /** @type {Set<AudioBufferSourceNode>} */
    this.sampleSources = new Set();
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

  /** Load the two music loops and the clapping samples, then start gameplay music. */
  async startMusic() {
    if (!this.ctx || this.musicGain) {
      return;
    }
    const ctx = this.ctx;
    const gain = ctx.createGain();
    gain.gain.value = this.musicMuted ? 0 : MUSIC_VOLUME.gameplay;
    gain.connect(ctx.destination);
    this.musicGain = gain;

    /**
     * @param {string} url
     * @returns {Promise<AudioBuffer | null>}
     */
    const load = async (url) => {
      try {
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`${url}: ${response.status}`);
        }
        return await ctx.decodeAudioData(await response.arrayBuffer());
      } catch (error) {
        console.warn('Audio file failed to load', url, error);
        return null;
      }
    };

    const [gameplay, celebration, applause, clap] = await Promise.all([
      load(GAMEPLAY_MUSIC_URL),
      load(CELEBRATION_MUSIC_URL),
      load(APPLAUSE_URL),
      load(CORRECT_CLAP_URL),
    ]);
    if (gameplay) this.musicBuffers.set('gameplay', gameplay);
    if (celebration) this.musicBuffers.set('celebration', celebration);
    if (applause) this.samples.set('applause', applause);
    if (clap) this.samples.set('soloClap', clap);
    this.setMusicMode('gameplay');
  }

  /**
   * Switch between the gameplay loop and the celebration loop.
   * @param {'none' | 'gameplay' | 'celebration'} mode
   */
  setMusicMode(mode) {
    if (!this.ctx || !this.musicGain) {
      this.musicMode = mode;
      return;
    }
    if (this.musicMode === mode && (mode === 'none' || this.musicSource)) {
      return;
    }
    if (this.musicSource) {
      try {
        this.musicSource.stop();
      } catch {
        // The loop already stopped.
      }
      this.musicSource = null;
    }
    this.musicMode = mode;
    this.applyMusicVolume();
    if (mode === 'none') {
      return;
    }
    const buffer = this.musicBuffers.get(mode);
    if (!buffer) {
      return;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(this.musicGain);
    source.start();
    this.musicSource = source;
  }

  /** @returns {'none' | 'gameplay' | 'celebration'} */
  getMusicMode() {
    return this.musicMode;
  }

  applyMusicVolume() {
    if (!this.musicGain) {
      return;
    }
    if (this.musicMuted || this.musicMode === 'none') {
      this.musicGain.gain.value = 0;
      return;
    }
    this.musicGain.gain.value = MUSIC_VOLUME[this.musicMode] ?? MUSIC_VOLUME.gameplay;
  }

  /** Toggle the music (not the voices or effects). */
  toggleMusic() {
    this.musicMuted = !this.musicMuted;
    this.applyMusicVolume();
    return this.musicMuted;
  }

  /** @returns {boolean} */
  isMusicMuted() {
    return this.musicMuted;
  }

  /**
   * @param {string} name
   * @param {number} gain
   */
  playSample(name, gain) {
    if (!this.ctx) {
      return;
    }
    const buffer = this.samples.get(name);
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
      this.sampleSources.delete(source);
    };
    this.sampleSources.add(source);
    source.start();
  }

  /** Stop every applause/clap sample that is still playing. */
  stopSamples() {
    for (const source of this.sampleSources) {
      try {
        source.stop();
      } catch {
        // The clip already ended; nothing to stop.
      }
    }
    this.sampleSources.clear();
  }

  /** Play the recorded applause for level end and final. */
  playApplause() {
    this.playSample('applause', 0.85);
  }

  /** Play the short recorded claps for a correct letter. */
  playSoloClap() {
    this.playSample('soloClap', 0.55);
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
