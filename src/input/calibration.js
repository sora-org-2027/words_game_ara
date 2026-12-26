/**
 * Hand calibration.
 *
 * The calibration screen measures the player's own hand: how many fingers
 * the camera sees for an open hand and for a fist, and how far the hand
 * can comfortably reach. The game uses those measurements instead of
 * fixed guesses.
 */

export const DEFAULT_CALIBRATION = Object.freeze({
  closedMax: 1,
  openMin: 3,
  reach: null,
});

/**
 * Derive the gesture thresholds from the measured finger counts.
 * @param {{ openCounts: number[], fistCounts: number[] }} samples
 * @returns {{ closedMax: number, openMin: number }}
 */
export function computeThresholds(samples) {
  if (samples.openCounts.length === 0 && samples.fistCounts.length === 0) {
    return { closedMax: DEFAULT_CALIBRATION.closedMax, openMin: DEFAULT_CALIBRATION.openMin };
  }
  const openMinObserved = samples.openCounts.length
    ? Math.min(...samples.openCounts)
    : DEFAULT_CALIBRATION.openMin;
  const fistMaxObserved = samples.fistCounts.length
    ? Math.max(...samples.fistCounts)
    : DEFAULT_CALIBRATION.closedMax;
  const closedMax = Math.min(1, fistMaxObserved);
  const openMin = Math.max(closedMax + 1, Math.min(openMinObserved, 4) - 1);
  return { closedMax, openMin };
}

/**
 * Derive the comfortable reach area from palm positions seen during
 * calibration. Coordinates are normalized and mirrored so x grows to the
 * right of the player.
 * @param {Array<{ x: number, y: number }>} points
 * @returns {{ x0: number, y0: number, x1: number, y1: number } | null}
 */
export function computeReach(points) {
  if (points.length < 8) {
    return null;
  }
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  let x0 = Math.min(...xs);
  let x1 = Math.max(...xs);
  let y0 = Math.min(...ys);
  let y1 = Math.max(...ys);
  const width = x1 - x0;
  const height = y1 - y0;
  if (width < 0.08 || height < 0.08) {
    return null;
  }
  const padX = width * 0.15;
  const padY = height * 0.15;
  x0 = Math.max(0.02, x0 - padX);
  x1 = Math.min(0.98, x1 + padX);
  y0 = Math.max(0.02, y0 - padY);
  y1 = Math.min(0.98, y1 + padY);
  return { x0, y0, x1, y1 };
}

/**
 * Map a normalized palm position to the 0..1 screen area using the
 * calibrated reach, or the full frame when there is no calibration.
 * @param {{ x: number, y: number }} palm
 * @param {{ x0: number, y0: number, x1: number, y1: number } | null} reach
 * @returns {{ x: number, y: number }}
 */
export function mapPalm(palm, reach) {
  if (!reach) {
    // No calibration (for example a hub handoff): map the comfortable
    // centre of the camera frame onto the full screen so the edges are
    // reachable without moving the hand out of view.
    const margin = 0.25;
    const span = 1 - margin * 2;
    return {
      x: Math.min(1, Math.max(0, (palm.x - margin) / span)),
      y: Math.min(1, Math.max(0, (palm.y - margin) / span)),
    };
  }
  const nx = (palm.x - reach.x0) / (reach.x1 - reach.x0);
  const ny = (palm.y - reach.y0) / (reach.y1 - reach.y0);
  return { x: Math.min(1, Math.max(0, nx)), y: Math.min(1, Math.max(0, ny)) };
}
