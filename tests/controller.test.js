import { describe, it, expect } from 'vitest';
import { InputController } from '../src/input/controller.js';

function makeDriver() {
  const state = { x: 100, y: 200, open: true };
  return {
    state,
    get pointer() {
      return { x: state.x, y: state.y };
    },
    get open() {
      return state.open;
    },
  };
}

describe('input controller', () => {
  it('reports the driver cursor and hand state', () => {
    const driver = makeDriver();
    const input = new InputController(driver);
    expect(input.getCursor()).toEqual({ x: 100, y: 200 });
    expect(input.isHandOpen()).toBe(true);
    expect(input.cameraAvailable()).toBe(true);
  });

  it('queues one catch on closing the hand', () => {
    const driver = makeDriver();
    const input = new InputController(driver);
    input.update(0);
    expect(input.consumeCatch()).toBe(false);

    driver.state.open = false;
    input.update(16);
    expect(input.consumeCatch()).toBe(true);
    expect(input.consumeCatch()).toBe(false);
  });

  it('does not queue again while the hand stays closed', () => {
    const driver = makeDriver();
    const input = new InputController(driver);
    input.update(0);
    driver.state.open = false;
    input.update(16);
    input.consumeCatch();
    input.update(32);
    input.update(48);
    expect(input.consumeCatch()).toBe(false);
  });

  it('queues a new catch after opening again', () => {
    const driver = makeDriver();
    const input = new InputController(driver);
    input.update(0);
    driver.state.open = false;
    input.update(16);
    input.consumeCatch();

    driver.state.open = true;
    input.update(32);
    driver.state.open = false;
    input.update(48);
    expect(input.consumeCatch()).toBe(true);
  });
});
