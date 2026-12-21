import { describe, expect, it } from 'vitest';

import { createWallDetector, fitColorModel } from '../src/wall/detector.js';
import { cameraToGrid } from '../src/wall/imaging.js';
import { unitSquareToQuad } from '../src/wall/homography.js';

const W = 128;
const H = 72;
const FPS = 30;
const FRAME_MS = 1000 / FPS;

const TRUE_GAIN = [0.82, 0.78, 0.7];
const TRUE_BIAS = [10, 12, 16];
const BALL_RADIUS = 2.2;

const TARGETS = [
  { id: 'ghain', x: 0.08, y: 0.18, w: 0.16, h: 0.42 },
  { id: 'zay', x: 0.31, y: 0.18, w: 0.16, h: 0.42 },
  { id: 'alef', x: 0.54, y: 0.18, w: 0.16, h: 0.42 },
  { id: 'lam', x: 0.77, y: 0.18, w: 0.16, h: 0.42 },
];

/**
 * @param {number} seed
 */
function rng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

/**
 * @param {number} value
 */
function clamp(value) {
  return Math.min(255, Math.max(0, value));
}

/**
 * @param {Uint8ClampedArray} expected
 * @param {number} noiseAmount
 * @param {() => number} random
 */
function simulateCamera(expected, noiseAmount, random) {
  const observed = new Uint8ClampedArray(expected.length);
  for (let i = 0; i < expected.length; i += 1) {
    const channel = i % 3;
    const noise = (random() - 0.5) * 2 * noiseAmount;
    observed[i] = clamp(TRUE_GAIN[channel] * expected[i] + TRUE_BIAS[channel] + noise);
  }
  return observed;
}

/**
 * @param {Uint8ClampedArray} observed
 * @param {number} centerX
 * @param {number} centerY
 */
function blockWithBall(observed, centerX, centerY) {
  const radius = BALL_RADIUS;
  const minX = Math.max(0, Math.floor(centerX - radius - 1));
  const maxX = Math.min(W - 1, Math.ceil(centerX + radius + 1));
  const minY = Math.max(0, Math.floor(centerY - radius - 1));
  const maxY = Math.min(H - 1, Math.ceil(centerY + radius + 1));
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      if (Math.hypot(x - centerX, y - centerY) <= radius) {
        const i = (y * W + x) * 3;
        observed[i] = 28;
        observed[i + 1] = 34;
        observed[i + 2] = 27;
      }
    }
  }
}

function buildCalibrationFrame() {
  const data = new Uint8ClampedArray(W * H * 3);
  const bars = [
    [25, 25, 25],
    [245, 245, 245],
    [225, 45, 40],
    [45, 205, 70],
    [40, 80, 230],
    [235, 210, 55],
    [40, 215, 225],
    [190, 190, 190],
  ];
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const bar = bars[Math.floor((x / W) * bars.length)];
      const shade = 0.75 + (y / H) * 0.25;
      const i = (y * W + x) * 3;
      data[i] = bar[0] * shade;
      data[i + 1] = bar[1] * shade;
      data[i + 2] = bar[2] * shade;
    }
  }
  return data;
}

function buildTestScene() {
  const data = new Uint8ClampedArray(W * H * 3);
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const i = (y * W + x) * 3;
      const wave = Math.sin(x / 9) * 22 + Math.cos(y / 7) * 18;
      data[i] = clamp(105 + wave);
      data[i + 1] = clamp(145 + wave * 0.6);
      data[i + 2] = clamp(88 + wave * 0.4);
      const u = (x + 0.5) / W;
      const v = (y + 0.5) / H;
      for (const target of TARGETS) {
        if (
          u >= target.x &&
          u <= target.x + target.w &&
          v >= target.y &&
          v <= target.y + target.h
        ) {
          data[i] = 236;
          data[i + 1] = 226;
          data[i + 2] = 176;
        }
      }
    }
  }
  return data;
}

function makeHarness(seed = 11) {
  const random = rng(seed);
  const calibrationExpected = buildCalibrationFrame();
  const calibrationObserved = simulateCamera(calibrationExpected, 6, random);
  const model = fitColorModel(
    { data: calibrationExpected, width: W, height: H },
    { data: calibrationObserved, width: W, height: H }
  );
  const sceneExpected = buildTestScene();
  const sceneBase = simulateCamera(sceneExpected, 6, random);
  const detector = createWallDetector();
  const expected = { data: sceneExpected, width: W, height: H };
  const targets = TARGETS;
  return {
    model,
    detector,
    expected,
    sceneBase,
    random,
    targets,
    observed: new Uint8ClampedArray(sceneBase.length),
  };
}

/**
 * @param {ReturnType<typeof makeHarness>} harness
 * @param {number} frame
 * @param {Array<{ x: number, y: number, targetId: string }>} balls
 * @param {{ arm?: boolean, blip?: boolean }} [extra]
 */
function runFrame(harness, frame, balls = [], extra = {}) {
  harness.observed.set(harness.sceneBase);
  const flicker = Math.round(Math.sin(frame / 5) * 2);
  if (flicker !== 0) {
    for (let i = 0; i < harness.observed.length; i += 1) {
      harness.observed[i] = clamp(harness.observed[i] + flicker);
    }
  }
  for (const ball of balls) {
    blockWithBall(harness.observed, ball.x, ball.y);
  }
  if (extra.arm) {
    for (let y = 10; y < 70; y += 1) {
      for (let x = 34; x < 86; x += 1) {
        const i = (y * W + x) * 3;
        harness.observed[i] = 32;
        harness.observed[i + 1] = 38;
        harness.observed[i + 2] = 30;
      }
    }
  }
  if (extra.blip) {
    const i = (30 * W + 50) * 3;
    harness.observed[i] = 20;
    harness.observed[i + 1] = 20;
    harness.observed[i + 2] = 20;
  }
  return harness.detector.process(
    harness.expected,
    { data: harness.observed, width: W, height: H },
    harness.model,
    harness.targets,
    frame * FRAME_MS
  );
}

describe('wall hit detector', () => {
  it('fits the camera color transform and keeps a noise-aware threshold', () => {
    const harness = makeHarness();
    expect(harness.model.gain[0]).toBeCloseTo(TRUE_GAIN[0], 2);
    expect(harness.model.gain[1]).toBeCloseTo(TRUE_GAIN[1], 2);
    expect(harness.model.gain[2]).toBeCloseTo(TRUE_GAIN[2], 2);
    expect(harness.model.threshold).toBeGreaterThan(8);
    expect(harness.model.threshold).toBeLessThan(40);
  });

  it('ignores noise, flicker, tiny blips, a large arm patch and a lingering hand', () => {
    const harness = makeHarness(23);
    const allHits = [];
    for (let frame = 0; frame < 300; frame += 1) {
      const result = runFrame(harness, frame, [], {
        arm: frame >= 90 && frame < 200,
        blip: frame % 25 === 0,
      });
      allHits.push(...result.hits);
    }
    expect(allHits).toHaveLength(0);
  });

  it('scores ten throws, including simultaneous balls, within a third of a second', () => {
    const harness = makeHarness(31);
    const random = rng(5);
    /** @type {Array<{ targetId: string, start: number, end: number, x: number, y: number }>} */
    const throws = [];
    for (let i = 0; i < 10; i += 1) {
      const target = TARGETS[i % TARGETS.length];
      const start = 20 + i * 14;
      const x = (target.x + target.w * (0.35 + random() * 0.3)) * W;
      const y = (target.y + target.h * (0.35 + random() * 0.3)) * H;
      throws.push({ targetId: target.id, start, end: start + 2, x, y });
    }
    // Two balls at once at different letters.
    const simultaneous = { start: 200, end: 202 };
    const balls = [
      { targetId: TARGETS[0].id, x: 0.16 * W, y: 0.39 * H },
      { targetId: TARGETS[3].id, x: 0.85 * W, y: 0.39 * H },
    ];

    /** @type {Array<{ targetId: string, latencyMs: number, frame: number }>} */
    const hits = [];
    for (let frame = 0; frame < 230; frame += 1) {
      const active = [];
      for (const ball of throws) {
        if (frame >= ball.start && frame <= ball.end) {
          active.push({ x: ball.x, y: ball.y, targetId: ball.targetId });
        }
      }
      if (frame >= simultaneous.start && frame <= simultaneous.end) {
        active.push(...balls);
      }
      const result = runFrame(harness, frame, active);
      hits.push(...result.hits.map((hit) => ({ ...hit, frame })));
    }

    expect(hits).toHaveLength(12);
    for (const ball of throws) {
      const matched = hits.find((hit) => hit.targetId === ball.targetId);
      expect(matched, `throw ${ball.targetId}`).toBeTruthy();
      if (matched) {
        expect(matched.latencyMs).toBeLessThanOrEqual(333);
      }
    }
    const frameOfSingle = throws[0];
    expect(hits.some((hit) => hit.targetId === frameOfSingle.targetId)).toBe(true);
    // The simultaneous pair yields both letters in the same frame.
    const doubleFrame = hits.filter((hit) => hit.frame === hits[hits.length - 1].frame);
    expect(doubleFrame.length).toBe(2);
  });

  it('ignores a small patch that lingers too long inside a letter', () => {
    const harness = makeHarness(41);
    let hits = 0;
    const target = TARGETS[1];
    const x = (target.x + target.w / 2) * W;
    const y = (target.y + target.h / 2) * H;
    for (let frame = 0; frame < 40; frame += 1) {
      const active = frame >= 5 && frame <= 30 ? [{ x, y, targetId: target.id }] : [];
      hits += runFrame(harness, frame, active).hits.length;
    }
    expect(hits).toBe(0);
  });

  it('maps a calibrated camera view into the detector grid', () => {
    const quad = [
      { x: 0.1, y: 0.12 },
      { x: 0.9, y: 0.1 },
      { x: 0.92, y: 0.88 },
      { x: 0.08, y: 0.9 },
    ];
    const h = unitSquareToQuad(quad);
    expect(h).not.toBeNull();
    if (!h) return;
    const source = new Uint8ClampedArray(200 * 120 * 3);
    for (let i = 0; i < source.length; i += 3) {
      source[i] = 200;
      source[i + 1] = 100;
      source[i + 2] = 50;
    }
    const grid = cameraToGrid(source, 200, 120, h, 32, 18);
    expect(grid).toHaveLength(32 * 18 * 3);
    expect(grid[0]).toBe(200);
    expect(grid[1]).toBe(100);
    expect(grid[2]).toBe(50);
  });
});
