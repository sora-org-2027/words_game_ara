/**
 * Voice coverage tests.
 *
 * Every letter that can appear on a leaf must have a decoded voice clip,
 * and every clip the game asks for must exist in the project. Vite's glob
 * resolves the actual files at test time, so a missing clip fails here.
 */
import { describe, expect, it } from 'vitest';

import { LETTER_VOICE, VOICE_CLIPS, WORD_VOICE } from '../src/audio.js';
import { LEVELS } from '../src/core/levels.js';

// @ts-expect-error Vite provides import.meta.glob; TypeScript does not know it.
const voiceFiles = import.meta.glob('/public/assets/audio/voice/*.mp3');

describe('voice coverage', () => {
  it('has a voice clip for every letter of every level', () => {
    for (const level of LEVELS) {
      for (const letter of level.letters) {
        expect(LETTER_VOICE[letter], `letter ${letter} in level ${level.id}`).toBeTruthy();
      }
    }
  });

  it('has one word clip per level', () => {
    expect(WORD_VOICE).toHaveLength(LEVELS.length);
  });

  it('lists every clip once', () => {
    expect(new Set(VOICE_CLIPS).size).toBe(VOICE_CLIPS.length);
  });

  it('has a file for every clip', () => {
    const present = new Set(Object.keys(voiceFiles).map((path) => path.split('/').pop()));
    for (const name of VOICE_CLIPS) {
      expect(present.has(`${name}.mp3`), `${name}.mp3 missing`).toBe(true);
    }
  });
});
