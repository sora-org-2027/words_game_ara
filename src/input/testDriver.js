/**
 * Hidden test driver.
 *
 * Active only when the page address carries the test marker. It lets an
 * automated test report simulated hand positions and gestures. Players
 * never see it and cannot reach it.
 */

/**
 * Install the driver and return its simulated hand state.
 * @returns {{ readonly pointer: { x: number, y: number }, readonly open: boolean }}
 */
export function installTestDriver() {
  const state = { x: 720, y: 405, open: true };
  const target = /** @type {{ __handTest?: object }} */ (window);
  target.__handTest = {
    /**
     * Move the simulated hand.
     * @param {number} x
     * @param {number} y
     */
    move(x, y) {
      state.x = x;
      state.y = y;
    },
    open() {
      state.open = true;
    },
    close() {
      state.open = false;
    },
    state() {
      return { x: state.x, y: state.y, open: state.open };
    },
  };
  return {
    get pointer() {
      return { x: state.x, y: state.y };
    },
    get open() {
      return state.open;
    },
  };
}
