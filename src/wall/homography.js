/**
 * Projective geometry for the projected-wall setup.
 *
 * The four corners of the projected picture are marked in the wall camera
 * view. A homography maps normalized game coordinates (0..1 across the
 * projected rectangle) to normalized camera coordinates.
 *
 * @typedef {{ x: number, y: number }} Point
 * @typedef {number[]} Homography 3x3 matrix in row-major order
 */

/**
 * Solve a homography mapping four source points to four target points.
 * @param {Point[]} src
 * @param {Point[]} dst
 * @returns {Homography | null}
 */
export function computeHomography(src, dst) {
  if (src.length !== 4 || dst.length !== 4) {
    return null;
  }
  /** @type {number[][]} */
  const rows = [];
  for (let i = 0; i < 4; i += 1) {
    const { x: sx, y: sy } = src[i];
    const { x: dx, y: dy } = dst[i];
    rows.push([sx, sy, 1, 0, 0, 0, -dx * sx, -dx * sy, dx]);
    rows.push([0, 0, 0, sx, sy, 1, -dy * sx, -dy * sy, dy]);
  }
  for (let col = 0; col < 8; col += 1) {
    let pivot = col;
    for (let row = col + 1; row < 8; row += 1) {
      if (Math.abs(rows[row][col]) > Math.abs(rows[pivot][col])) {
        pivot = row;
      }
    }
    if (Math.abs(rows[pivot][col]) < 1e-10) {
      return null;
    }
    [rows[col], rows[pivot]] = [rows[pivot], rows[col]];
    const scale = rows[col][col];
    for (let j = col; j < 9; j += 1) {
      rows[col][j] /= scale;
    }
    for (let row = 0; row < 8; row += 1) {
      if (row === col) {
        continue;
      }
      const factor = rows[row][col];
      if (factor === 0) {
        continue;
      }
      for (let j = col; j < 9; j += 1) {
        rows[row][j] -= factor * rows[col][j];
      }
    }
  }
  const h = [...rows.map((row) => row[8]), 1];
  const det =
    h[0] * (h[4] * h[8] - h[5] * h[7]) -
    h[1] * (h[3] * h[8] - h[5] * h[6]) +
    h[2] * (h[3] * h[7] - h[4] * h[6]);
  if (Math.abs(det) < 1e-8) {
    return null;
  }
  return h;
}

/**
 * Apply a homography to a point.
 * @param {Homography} h
 * @param {Point} p
 * @returns {Point}
 */
export function applyHomography(h, p) {
  const w = h[6] * p.x + h[7] * p.y + h[8];
  if (Math.abs(w) < 1e-12) {
    return { x: NaN, y: NaN };
  }
  return {
    x: (h[0] * p.x + h[1] * p.y + h[2]) / w,
    y: (h[3] * p.x + h[4] * p.y + h[5]) / w,
  };
}

/**
 * Build the homography mapping the unit square to a camera quad in
 * TL, TR, BR, BL order.
 * @param {Point[]} quad
 * @returns {Homography | null}
 */
export function unitSquareToQuad(quad) {
  return computeHomography(
    [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ],
    quad
  );
}

/**
 * Build the homography mapping a camera quad back to the unit square.
 * @param {Point[]} quad
 * @returns {Homography | null}
 */
export function quadToUnitSquare(quad) {
  return computeHomography(quad, [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ]);
}
