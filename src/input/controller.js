/**
 * The input controller.
 *
 * One facade for the game: it reports the cursor position, the number of
 * extended fingers, whether the hand is open, and catch events. The hand
 * comes from the camera, or from a simulated driver (the hidden test
 * driver in the game, or a fake in unit tests). A catch is reported once
 * on every close of the hand; the hand must open again before the next
 * catch.
 */

import { DEFAULT_CALIBRATION, mapPalm } from './calibration.js';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../render/draw.js';

export class InputController {
  /**
   * @param {{ readonly pointer: { x: number, y: number } | null, readonly open: boolean } | null} simulated
   */
  constructor(simulated = null) {
    this.simulated = simulated;
    /** @type {import('./handTracking.js').HandTracking | null} */
    this.tracking = null;
    this.lastOpen = true;
    this.catchQueued = false;
    /** @type {{ closedMax: number, openMin: number, reach: { x0: number, y0: number, x1: number, y1: number } | null }} */
    this.calibration = { ...DEFAULT_CALIBRATION };
  }

  /**
   * Start the camera tracking when no simulated driver is present.
   * @returns {Promise<void>}
   */
  async start() {
    if (!this.simulated) {
      const { HandTracking } = await import('./handTracking.js');
      this.tracking = new HandTracking();
      this.tracking.setThresholds({
        closedMax: this.calibration.closedMax,
        openMin: this.calibration.openMin,
      });
      await this.tracking.start();
    }
  }

  stop() {
    if (this.tracking) {
      this.tracking.stop();
    }
  }

  /**
   * Apply the values measured during calibration.
   * @param {{ closedMax: number, openMin: number, reach: { x0: number, y0: number, x1: number, y1: number } | null }} calibration
   */
  applyCalibration(calibration) {
    this.calibration = { ...calibration };
    if (this.tracking) {
      this.tracking.setThresholds(calibration);
    }
  }

  /**
   * Update the input state once per frame.
   * @param {number} now timestamp in milliseconds
   */
  update(now) {
    if (this.tracking) {
      this.tracking.update(now);
    }
    const open = this.isHandOpen();
    if (this.lastOpen && !open) {
      this.catchQueued = true;
    }
    this.lastOpen = open;
  }

  /**
   * The cursor in design coordinates, or null when no hand is seen.
   * @returns {{ x: number, y: number } | null}
   */
  getCursor() {
    if (this.simulated) {
      return this.simulated.pointer;
    }
    if (!this.tracking || !this.tracking.pointer) {
      return null;
    }
    const mapped = mapPalm(this.tracking.pointer, this.calibration.reach);
    return { x: mapped.x * DESIGN_WIDTH, y: mapped.y * DESIGN_HEIGHT };
  }

  /**
   * The palm position in normalized and mirrored coordinates, or null.
   * @returns {{ x: number, y: number } | null}
   */
  getPalmNormalized() {
    if (this.simulated) {
      const pointer = this.simulated.pointer;
      if (!pointer) {
        return null;
      }
      return { x: pointer.x / DESIGN_WIDTH, y: pointer.y / DESIGN_HEIGHT };
    }
    return this.tracking && this.tracking.pointer ? { ...this.tracking.pointer } : null;
  }

  /**
   * How many fingers the camera sees extended.
   * @returns {number}
   */
  getExtendedFingers() {
    if (this.simulated) {
      return this.simulated.open ? 4 : 0;
    }
    return this.tracking ? this.tracking.lastExtended : 4;
  }

  /** @returns {boolean} */
  isHandOpen() {
    if (this.simulated) {
      return this.simulated.open;
    }
    return this.tracking ? this.tracking.handOpen : true;
  }

  /** @returns {boolean} whether the camera is running */
  cameraAvailable() {
    if (this.simulated) {
      return true;
    }
    return !!(this.tracking && this.tracking.available);
  }

  /** @returns {boolean} whether a camera start was attempted */
  cameraStarted() {
    return !!(this.tracking && this.tracking.started);
  }

  /**
   * Returns true once for every completed close of the hand.
   * @returns {boolean}
   */
  consumeCatch() {
    const caught = this.catchQueued;
    this.catchQueued = false;
    return caught;
  }
}
