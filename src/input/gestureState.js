/**
 * Open and closed hand state from the number of extended fingers.
 *
 * A finger counts as extended when its tip is clearly farther from the
 * wrist than its middle joint. This works for any hand size, and it does
 * not depend on the camera distance.
 *
 * The hand is open by default. It becomes closed only when at most one
 * finger is extended, and it stays closed only if that lasts for several
 * frames. It reopens when at least three fingers are extended for a
 * couple of frames.
 */

const CLOSED_FRAMES = 3;
const OPEN_FRAMES = 2;

export class GestureState {
  /**
   * @param {{ closedMax?: number, openMin?: number }} [thresholds]
   */
  constructor({ closedMax = 1, openMin = 3 } = {}) {
    this.open = true;
    this.closedMax = closedMax;
    this.openMin = openMin;
    this.closedFrames = 0;
    this.openFrames = 0;
  }

  /**
   * Set the thresholds measured during calibration.
   * @param {{ closedMax: number, openMin: number }} thresholds
   */
  setThresholds({ closedMax, openMin }) {
    this.closedMax = closedMax;
    this.openMin = Math.max(openMin, closedMax + 1);
  }

  /**
   * Feed one finger count.
   * @param {number} extendedFingers between 0 and 4
   * @returns {boolean} whether the hand is now open
   */
  update(extendedFingers) {
    if (this.open) {
      if (extendedFingers <= this.closedMax) {
        this.closedFrames += 1;
        if (this.closedFrames >= CLOSED_FRAMES) {
          this.open = false;
          this.closedFrames = 0;
          this.openFrames = 0;
        }
      } else {
        this.closedFrames = 0;
      }
    } else {
      if (extendedFingers >= this.openMin) {
        this.openFrames += 1;
        if (this.openFrames >= OPEN_FRAMES) {
          this.open = true;
          this.openFrames = 0;
          this.closedFrames = 0;
        }
      } else {
        this.openFrames = 0;
      }
    }
    return this.open;
  }

  /** Return to the open state the glove shows when no hand is seen. */
  reset() {
    this.open = true;
    this.closedFrames = 0;
    this.openFrames = 0;
  }
}
