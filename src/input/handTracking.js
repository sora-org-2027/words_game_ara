/**
 * Hand tracking input based on MediaPipe Hand Landmarker.
 *
 * The cursor follows the center of the palm, which is steadier than a
 * fingertip, and is smoothed so it does not shake. The hand openness is
 * derived from the hands geometry with hysteresis, so a small wobble does
 * not switch between open and closed.
 */

import { FilesetResolver, HandLandmarker } from '../../public/mediapipe/vision_bundle.mjs';
import { GestureState } from './gestureState.js';

const SMOOTHING = 0.35;

export class HandTracking {
  constructor() {
    /** @type {HandLandmarker | null} */
    this.landmarker = null;
    /** @type {HTMLVideoElement | null} */
    this.video = null;
    /** @type {{ x: number, y: number } | null} */
    this.pointer = null;
    /** @type {GestureState} */
    this.gesture = new GestureState();
    /** @type {number} */
    this.lastExtended = 4;
    /** @type {boolean} */
    this.available = false;
    /** @type {boolean} */
    this.started = false;
  }

  /**
   * Open the camera and load the hand model.
   * @returns {Promise<void>}
   */
  async start() {
    try {
      this.video = document.createElement('video');
      this.video.muted = true;
      this.video.playsInline = true;
      this.video.srcObject = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
        audio: false,
      });
      await this.video.play();

      const fileset = await FilesetResolver.forVisionTasks('public/mediapipe/wasm');
      this.landmarker = await HandLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: 'public/mediapipe/models/hand_landmarker.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numHands: 1,
      });
      this.available = true;
    } catch {
      this.stop();
      this.available = false;
    }
    this.started = true;
  }

  /**
   * Release the camera and the model.
   */
  stop() {
    if (this.video) {
      const stream = this.video.srcObject;
      if (stream instanceof MediaStream) {
        for (const track of stream.getTracks()) {
          track.stop();
        }
      }
      this.video.srcObject = null;
      this.video = null;
    }
    if (this.landmarker) {
      this.landmarker.close();
      this.landmarker = null;
    }
    this.pointer = null;
    this.gesture = new GestureState();
    this.lastExtended = 4;
    this.available = false;
    this.started = false;
  }

  /**
   * Whether the hand is open. Open by default; closed only on a
   * confirmed fist.
   * @returns {boolean}
   */
  get handOpen() {
    return this.gesture.open;
  }

  /**
   * Apply the thresholds measured during calibration.
   * @param {{ closedMax: number, openMin: number }} thresholds
   */
  setThresholds(thresholds) {
    this.gesture.setThresholds(thresholds);
  }

  /**
   * Run one detection pass. Call once per frame.
   * @param {number} now timestamp in milliseconds
   */
  update(now) {
    if (!this.available || !this.landmarker || !this.video || this.video.readyState < 2) {
      this.pointer = null;
      return;
    }
    const result = this.landmarker.detectForVideo(this.video, now);
    if (!result.landmarks || result.landmarks.length === 0) {
      this.pointer = null;
      this.gesture.reset();
      return;
    }
    const hand = result.landmarks[0];
    const palm = hand[9];
    const targetX = 1 - palm.x;
    const targetY = palm.y;
    if (!this.pointer) {
      this.pointer = { x: targetX, y: targetY };
    } else {
      this.pointer.x += (targetX - this.pointer.x) * SMOOTHING;
      this.pointer.y += (targetY - this.pointer.y) * SMOOTHING;
    }

    const wrist = hand[0];
    const fingers = [
      [8, 6],
      [12, 10],
      [16, 14],
      [20, 18],
    ];
    let extended = 0;
    for (const [tip, pip] of fingers) {
      const tipDistance = Math.hypot(hand[tip].x - wrist.x, hand[tip].y - wrist.y);
      const pipDistance = Math.hypot(hand[pip].x - wrist.x, hand[pip].y - wrist.y);
      if (tipDistance > pipDistance * 1.1) {
        extended += 1;
      }
    }
    this.lastExtended = extended;
    this.gesture.update(extended);
  }
}
