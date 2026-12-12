import { describe, it, expect } from 'vitest';
import { LEVELS } from '../src/core/levels.js';

describe('level data', () => {
  it('has three levels', () => {
    expect(LEVELS).toHaveLength(3);
  });

  it('each level contains every letter of its word', () => {
    for (const level of LEVELS) {
      for (const ch of level.word) {
        expect(level.letters, `level ${level.id} word ${level.word}`).toContain(ch);
      }
    }
  });

  it('each level has four or five extra letters', () => {
    for (const level of LEVELS) {
      const wordSet = new Set([...level.word]);
      const extras = level.letters.filter((letter) => !wordSet.has(letter));
      expect(extras.length).toBeGreaterThanOrEqual(4);
      expect(extras.length).toBeLessThanOrEqual(5);
    }
  });

  it('each level shows every letter once', () => {
    for (const level of LEVELS) {
      expect(new Set(level.letters).size).toBe(level.letters.length);
    }
  });
});
