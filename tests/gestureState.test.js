import { describe, it, expect } from 'vitest';
import { GestureState } from '../src/input/gestureState.js';

describe('gesture state', () => {
  it('starts open', () => {
    const state = new GestureState();
    expect(state.open).toBe(true);
  });

  it('stays open while fingers are extended', () => {
    const state = new GestureState();
    for (let i = 0; i < 5; i += 1) {
      expect(state.update(4)).toBe(true);
    }
  });

  it('closes after a sustained fist', () => {
    const state = new GestureState();
    state.update(0);
    state.update(1);
    expect(state.open).toBe(true);
    state.update(0);
    expect(state.open).toBe(false);
  });

  it('ignores a brief fist', () => {
    const state = new GestureState();
    state.update(0);
    state.update(4);
    expect(state.open).toBe(true);
  });

  it('reopens when the fingers come back', () => {
    const state = new GestureState();
    for (let i = 0; i < 3; i += 1) {
      state.update(0);
    }
    expect(state.open).toBe(false);
    state.update(4);
    expect(state.open).toBe(false);
    state.update(4);
    expect(state.open).toBe(true);
  });

  it('does not reopen while only two fingers are seen', () => {
    const state = new GestureState();
    for (let i = 0; i < 3; i += 1) {
      state.update(0);
    }
    state.update(2);
    state.update(2);
    expect(state.open).toBe(false);
  });

  it('resets to open', () => {
    const state = new GestureState();
    for (let i = 0; i < 3; i += 1) {
      state.update(0);
    }
    state.reset();
    expect(state.open).toBe(true);
  });
});
