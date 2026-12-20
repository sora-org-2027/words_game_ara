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
  });
});
