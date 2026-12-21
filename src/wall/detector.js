/**
 * Wall hit detection.
 *
 * The camera view is sampled into the same normalized grid as the expected
 * projected picture. After fitting a per-channel color transform from a
 * calibration pattern, each frame marks grid cells whose observed color
 * differs from the expected projected color. Connected patches are tracked;
 * a small, short-lived patch that appears inside a target letter and then
 * disappears counts as a hit. Long-lived or large patches (arms and bodies)
 * and tiny noise are ignored.
 */

/**
 * @typedef {{ data: Uint8ClampedArray | Uint8Array, width: number, height: number }} GridFrame
 * @typedef {{ id: string, letter?: string, x: number, y: number, w: number, h: number }} Target
 * @typedef {{ gain: number[], bias: number[], threshold: number, noise: number }} ColorModel
 * @typedef {{
 *   minArea: number,
 *   maxArea: number,
 *   maxMissedFrames: number,
 *   maxHitAgeMs: number,
 *   bottomStrip: number,
 *   matchDistance: number,
 *   minThreshold: number,
 * }} DetectorOptions
 */

/** @type {DetectorOptions} */
const DEFAULT_OPTIONS = {
  minArea: 10,
  maxArea: 180,
  maxMissedFrames: 2,
  maxHitAgeMs: 550,
  bottomStrip: 0.84,
  matchDistance: 5,
  minThreshold: 10,
};

/**
 * Fit a linear RGB transform from expected to observed colors using a
 * calibration frame, and derive a noise-aware difference threshold.
 * @param {GridFrame} expected
 * @param {GridFrame} observed
 * @param {{ minThreshold?: number }} [options]
 * @returns {ColorModel}
 */
export function fitColorModel(expected, observed, options = {}) {
  const count = expected.width * expected.height;
  const gain = [1, 1, 1];
  const bias = [0, 0, 0];
  for (let c = 0; c < 3; c += 1) {
    let n = 0;
    let sx = 0;
    let sy = 0;
    let sxx = 0;
    let sxy = 0;
    for (let i = c; i < count * 3; i += 3) {
      const x = expected.data[i];
      const y = observed.data[i];
      n += 1;
      sx += x;
      sy += y;
      sxx += x * x;
      sxy += x * y;
    }
    const denom = n * sxx - sx * sx;
    const variance = sxx / n - (sx / n) ** 2;
    if (Math.abs(denom) < 1e-6 || variance < 4) {
      gain[c] = 1;
      bias[c] = sy / n - sx / n;
    } else {
      let a = (n * sxy - sx * sy) / denom;
      let b = (sy - a * sx) / n;
      if (a < 0.1 || a > 3) {
        a = 1;
        b = sy / n - sx / n;
      }
      gain[c] = a;
      bias[c] = b;
    }
  }
  const residuals = new Float32Array(count);
  for (let p = 0; p < count; p += 1) {
    const i = p * 3;
    let diff = 0;
    for (let c = 0; c < 3; c += 1) {
      const pred = Math.min(255, Math.max(0, gain[c] * expected.data[i + c] + bias[c]));
      diff += Math.abs(observed.data[i + c] - pred);
    }
    residuals[p] = diff / 3;
  }
  const sorted = Float32Array.from(residuals).sort();
  const p995 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.995))];
  const threshold = Math.max(options.minThreshold ?? DEFAULT_OPTIONS.minThreshold, p995 * 1.6 + 6);
  return { gain, bias, threshold, noise: p995 };
}

/**
 * @typedef {{
 *   gx: number,
 *   gy: number,
 *   area: number,
 *   minX: number,
 *   maxX: number,
 *   minY: number,
 *   maxY: number,
 * }} Component
 */

/**
 * Find 8-connected components in a binary mask.
 * @param {Uint8Array} mask
 * @param {number} width
 * @param {number} height
 * @returns {Component[]}
 */
function findComponents(mask, width, height) {
  /** @type {Component[]} */
  const components = [];
  const stack = new Int32Array(width * height);
  for (let start = 0; start < mask.length; start += 1) {
    if (mask[start] !== 1) {
      continue;
    }
    let top = 0;
    stack[top++] = start;
    mask[start] = 2;
    let area = 0;
    let sumX = 0;
    let sumY = 0;
    let minX = width;
    let maxX = -1;
    let minY = height;
    let maxY = -1;
    while (top > 0) {
      const index = stack[--top];
      const x = index % width;
      const y = Math.floor(index / width);
      area += 1;
      sumX += x;
      sumY += y;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dy === 0) {
            continue;
          }
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) {
            continue;
          }
          const ni = ny * width + nx;
          if (mask[ni] === 1) {
            mask[ni] = 2;
            stack[top++] = ni;
          }
        }
      }
    }
    components.push({
      gx: sumX / area,
      gy: sumY / area,
      area,
      minX,
      maxX,
      minY,
      maxY,
    });
  }
  return components;
}

/**
 * Soften high-frequency detail so small camera resampling differences on
 * sharp game edges do not look like occlusions.
 * @param {Uint8ClampedArray | Uint8Array} source
 * @param {number} width
 * @param {number} height
 * @param {Uint8ClampedArray} out
 */
function blurRgb(source, width, height, out) {
  for (let y = 0; y < height; y += 1) {
    const y0 = Math.max(0, y - 1);
    const y1 = Math.min(height - 1, y + 1);
    for (let x = 0; x < width; x += 1) {
      const x0 = Math.max(0, x - 1);
      const x1 = Math.min(width - 1, x + 1);
      const o = (y * width + x) * 3;
      for (let c = 0; c < 3; c += 1) {
        let sum = 0;
        let weight = 0;
        for (let sy = y0; sy <= y1; sy += 1) {
          for (let sx = x0; sx <= x1; sx += 1) {
            const w = sx === x && sy === y ? 4 : sx === x || sy === y ? 2 : 1;
            sum += source[(sy * width + sx) * 3 + c] * w;
            weight += w;
          }
        }
        out[o + c] = sum / weight;
      }
    }
  }
}

/**
 * Create a stateful wall detector (patch tracker).
 * @param {Partial<DetectorOptions>} [options]
 */
export function createWallDetector(options = {}) {
  /** @type {DetectorOptions} */
  const config = { ...DEFAULT_OPTIONS, ...options };
  /** @type {Array<{
   *   id: number,
   *   gx: number,
   *   gy: number,
   *   area: number,
   *   firstSeen: number,
   *   lastSeen: number,
   *   missed: number,
   *   targetId: string | null,
   *   insideX: number,
   *   insideY: number,
   * }>} */
  let tracks = [];
  let nextId = 1;
  /** @type {Uint8Array} */
  let mask = new Uint8Array(0);
  /** @type {Uint8ClampedArray} */
  let expectedBlur = new Uint8ClampedArray(0);
  /** @type {Uint8ClampedArray} */
  let observedBlur = new Uint8ClampedArray(0);
  /**
   * Find the smallest target containing a normalized point.
   * @param {Target[]} targets
   * @param {number} x
   * @param {number} y
   * @returns {Target | null}
   */
  function targetAt(targets, x, y) {
    let best = null;
    let bestArea = Infinity;
    for (const target of targets) {
      if (x >= target.x && x <= target.x + target.w && y >= target.y && y <= target.y + target.h) {
        const area = target.w * target.h;
        if (area < bestArea) {
          bestArea = area;
          best = target;
        }
      }
    }
    return best;
  }

  return {
    config,
    reset() {
      tracks = [];
    },

    /**
     * Process one frame and return hits that completed on this frame.
     * @param {GridFrame} expected
     * @param {GridFrame} observed
     * @param {ColorModel} model
     * @param {Target[]} targets
     * @param {number} now
     */
    process(expected, observed, model, targets, now) {
      const width = expected.width;
      const height = expected.height;
      if (observed.width !== width || observed.height !== height) {
        return { hits: [], patches: [], components: [], threshold: model.threshold };
      }
      const pixelCount = width * height;
      if (mask.length !== pixelCount) {
        mask = new Uint8Array(pixelCount);
        expectedBlur = new Uint8ClampedArray(pixelCount * 3);
        observedBlur = new Uint8ClampedArray(pixelCount * 3);
      }
      blurRgb(expected.data, width, height, expectedBlur);
      blurRgb(observed.data, width, height, observedBlur);
      const threshold = model.threshold;
      for (let p = 0; p < pixelCount; p += 1) {
        const i = p * 3;
        let diff = 0;
        for (let c = 0; c < 3; c += 1) {
          const pred = Math.min(
            255,
            Math.max(0, model.gain[c] * expectedBlur[i + c] + model.bias[c])
          );
          diff += Math.abs(observedBlur[i + c] - pred);
        }
        mask[p] = diff / 3 > threshold ? 1 : 0;
      }
      const rawComponents = findComponents(mask, width, height);
      /** @type {Component[]} */
      const components = [];
      for (const comp of rawComponents) {
        if (comp.area < config.minArea || comp.area > config.maxArea) {
          continue;
        }
        const cy = (comp.gy + 0.5) / height;
        if (cy > config.bottomStrip) {
          continue;
        }
        components.push(comp);
      }

      const matchedTracks = new Set();
      const matchedComponents = new Set();
      const pairs = [];
      for (let ci = 0; ci < components.length; ci += 1) {
        const comp = components[ci];
        const cx = (comp.gx + 0.5) / width;
        const cy = (comp.gy + 0.5) / height;
        for (let ti = 0; ti < tracks.length; ti += 1) {
          const track = tracks[ti];
          const tx = (track.gx + 0.5) / width;
          const ty = (track.gy + 0.5) / height;
          const distance = Math.hypot((cx - tx) * width, (cy - ty) * height);
          if (distance <= config.matchDistance) {
            pairs.push({ distance, ci, ti });
          }
        }
      }
      pairs.sort((a, b) => a.distance - b.distance);
      for (const pair of pairs) {
        if (matchedComponents.has(pair.ci) || matchedTracks.has(pair.ti)) {
          continue;
        }
        matchedComponents.add(pair.ci);
        matchedTracks.add(pair.ti);
        const comp = components[pair.ci];
        const track = tracks[pair.ti];
        track.gx = comp.gx;
        track.gy = comp.gy;
        track.area = comp.area;
        track.lastSeen = now;
        track.missed = 0;
        const cx = (comp.gx + 0.5) / width;
        const cy = (comp.gy + 0.5) / height;
        const target = targetAt(targets, cx, cy);
        if (target) {
          track.targetId = target.id;
          track.insideX = cx;
          track.insideY = cy;
        }
      }
      for (let ci = 0; ci < components.length; ci += 1) {
        if (matchedComponents.has(ci)) {
          continue;
        }
        const comp = components[ci];
        const cx = (comp.gx + 0.5) / width;
        const cy = (comp.gy + 0.5) / height;
        const target = targetAt(targets, cx, cy);
        matchedTracks.add(tracks.length);
        tracks.push({
          id: nextId++,
          gx: comp.gx,
          gy: comp.gy,
          area: comp.area,
          firstSeen: now,
          lastSeen: now,
          missed: 0,
          targetId: target ? target.id : null,
          insideX: cx,
          insideY: cy,
        });
      }

      /** @type {Array<{ targetId: string, x: number, y: number, area: number, latencyMs: number, ageMs: number }>} */
      const hits = [];
      const remaining = [];
      for (let ti = 0; ti < tracks.length; ti += 1) {
        const track = tracks[ti];
        if (!matchedTracks.has(ti)) {
          track.missed += 1;
        }
        if (track.missed > config.maxMissedFrames) {
          const age = track.lastSeen - track.firstSeen;
          if (track.targetId && age <= config.maxHitAgeMs) {
            hits.push({
              targetId: track.targetId,
              x: track.insideX,
              y: track.insideY,
              area: track.area,
              latencyMs: now - track.firstSeen,
              ageMs: age,
            });
          }
          continue;
        }
        remaining.push(track);
      }
      tracks = remaining;

      const patches = tracks.map((track) => ({
        id: track.id,
        x: (track.gx + 0.5) / width,
        y: (track.gy + 0.5) / height,
        area: track.area,
        ageMs: now - track.firstSeen,
        targetId: track.targetId,
      }));
      return { hits, patches, components, threshold };
    },
  };
}
