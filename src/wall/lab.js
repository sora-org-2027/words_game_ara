/**
 * DataShow wall lab (no projector required).
 *
 * This page exercises the projector-independent parts of the projected
 * wall version of the game:
 * - wall camera device picker and preview;
 * - four-corner calibration mapping the camera view to game coordinates;
 * - color calibration and pixel comparison against the expected frame;
 * - patch tracking that turns short-lived occlusions inside a letter into
 *   a hit, while ignoring noise, arms and bodies;
 * - a synthetic camera/throw mode used to test the pipeline without a
 *   physical camera or projector.
 */

import { loadImage } from '../render/loader.js';
import { fitColorModel, createWallDetector } from './detector.js';
import { applyHomography, unitSquareToQuad } from './homography.js';
import { cameraToGrid, rgbaToRgb } from './imaging.js';
import { renderSyntheticCamera, SYNTHETIC_QUAD, SYNTHETIC_COLOR } from './synthetic.js';
import { drawCalibrationPattern, drawTestScene, WALL_TARGETS } from './testScene.js';

const GRID_W = 128;
const GRID_H = 72;
const CAM_W = 640;
const CAM_H = 360;
const REF_W = 720;
const REF_H = 405;
const FLIGHT_MS = 180;
const CONTACT_MS = 130;

const DEFAULT_CAMERA_CORNERS = [
  { x: 0.1, y: 0.12 },
  { x: 0.9, y: 0.12 },
  { x: 0.92, y: 0.86 },
  { x: 0.08, y: 0.86 },
];

/**
 * @template {HTMLElement} T
 * @param {string} id
 * @returns {T}
 */
function byId(id) {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`Missing #${id}`);
  }
  return /** @type {T} */ (element);
}

const expectedCanvas = /** @type {HTMLCanvasElement} */ (byId('expected'));
const expectedCtxRaw = expectedCanvas.getContext('2d');
const previewCanvas = /** @type {HTMLCanvasElement} */ (byId('preview'));
const previewCtxRaw = previewCanvas.getContext('2d');
if (!expectedCtxRaw || !previewCtxRaw) {
  throw new Error('Canvas 2D unavailable');
}
const expectedCtx = expectedCtxRaw;
const previewCtx = previewCtxRaw;
const sourceSelect = /** @type {HTMLSelectElement} */ (byId('source'));
const deviceWrap = byId('deviceWrap');
const deviceSelect = /** @type {HTMLSelectElement} */ (byId('device'));
const calibrateColorButton = /** @type {HTMLButtonElement} */ (byId('calibrateColor'));
const resetCornersButton = /** @type {HTMLButtonElement} */ (byId('resetCorners'));
const debugOverlay = /** @type {HTMLInputElement} */ (byId('debugOverlay'));
const armOccluder = /** @type {HTMLInputElement} */ (byId('armOccluder'));
const throwButtons = byId('throwButtons');
const autoTestButton = /** @type {HTMLButtonElement} */ (byId('autoTest'));
const resetStatsButton = /** @type {HTMLButtonElement} */ (byId('resetStats'));
const simTools = byId('simTools');
const statusEl = byId('status');
const statsEl = byId('stats');
const logEl = byId('log');

// Hidden canvases.
const scratchCanvas = document.createElement('canvas');
const scratchCtxRaw = scratchCanvas.getContext('2d', { willReadFrequently: true });
const cameraCanvas = document.createElement('canvas');
cameraCanvas.width = CAM_W;
cameraCanvas.height = CAM_H;
const cameraCtxRaw = cameraCanvas.getContext('2d', { willReadFrequently: true });
const syntheticCanvas = document.createElement('canvas');
syntheticCanvas.width = CAM_W;
syntheticCanvas.height = CAM_H;
const syntheticCtxRaw = syntheticCanvas.getContext('2d');
if (!scratchCtxRaw || !cameraCtxRaw || !syntheticCtxRaw) {
  throw new Error('Offscreen canvas 2D unavailable');
}
const scratchCtx = scratchCtxRaw;
const cameraCtx = cameraCtxRaw;
const syntheticCtx = syntheticCtxRaw;

/** @type {{ level1: HTMLImageElement, leaf: HTMLImageElement }} */
let assets;
/** @type {'sim' | 'camera'} */
let sourceMode = 'sim';
/** @type {'test' | 'calib'} */
let expectedMode = 'test';
/** @type {{ x: number, y: number }[]} */
let corners = SYNTHETIC_QUAD.map((point) => ({ ...point }));
/** @type {{ data: Uint8ClampedArray, width: number, height: number }} */
let expectedGrid = {
  data: new Uint8ClampedArray(GRID_W * GRID_H * 3),
  width: GRID_W,
  height: GRID_H,
};
/** @type {import('./detector.js').ColorModel | null} */
let colorModel = null;
const detector = createWallDetector();
let calibrationBusy = false;

/** @type {MediaStream | null} */
let stream = null;
let selectedDeviceId = '';
const video = document.createElement('video');
video.muted = true;
video.playsInline = true;

/** @type {Array<{ id: number, targetId: string, start: number, end: number, jx: number, jy: number }>} */
let throws = [];
let throwSeq = 1;
/** @type {Array<{ targetId: string, until: number }>} */
let hitFlashes = [];
/** @type {ReturnType<typeof detector.process>} */
let lastResult = { hits: [], patches: [], components: [], threshold: 0 };
/** @type {{ throws: number, hits: number, lastLatency: number | null }} */
let stats = { throws: 0, hits: 0, lastLatency: null };
/** @type {{ scheduled: Array<{ id: number, targetId: string, start: number, end: number }>, matched: Set<number>, finishedAt: number, done: boolean } | null} */
let autoRun = null;
let lastUiUpdate = 0;
let stdoutCount = 0;
let dragIndex = -1;

/**
 * @param {string} text
 */
function setStatus(text) {
  statusEl.textContent = text;
}

/**
 * @param {number} ms
 * @returns {Promise<void>}
 */
function delay(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {CanvasImageSource} source
 * @param {number} width
 * @param {number} height
 */
function drawScaled(ctx, source, width, height) {
  scratchCanvas.width = width;
  scratchCanvas.height = height;
  scratchCtx.imageSmoothingEnabled = true;
  scratchCtx.clearRect(0, 0, width, height);
  scratchCtx.drawImage(source, 0, 0, width, height);
  return scratchCtx.getImageData(0, 0, width, height);
}

/**
 * @returns {Uint8ClampedArray}
 */
function expectedRgbAtReference() {
  return rgbaToRgb(drawScaled(expectedCtx, expectedCanvas, REF_W, REF_H).data);
}

/**
 * Rebuild the expected grid and, in simulation mode, the synthetic camera
 * background for the current expected frame.
 */
function refreshExpected() {
  expectedGrid = {
    data: rgbaToRgb(drawScaled(expectedCtx, expectedCanvas, GRID_W, GRID_H).data),
    width: GRID_W,
    height: GRID_H,
  };
  if (sourceMode === 'sim') {
    const expectedRef = {
      data: expectedRgbAtReference(),
      width: REF_W,
      height: REF_H,
    };
    const base = renderSyntheticCamera(
      expectedRef,
      CAM_W,
      CAM_H,
      SYNTHETIC_QUAD,
      SYNTHETIC_COLOR,
      expectedMode === 'calib' ? 13 : 7
    );
    const image = syntheticCtx.createImageData(CAM_W, CAM_H);
    image.data.set(base.data);
    syntheticCtx.putImageData(image, 0, 0);
  }
}

/**
 * @param {'test' | 'calib'} mode
 */
function renderExpected(mode) {
  expectedMode = mode;
  if (mode === 'calib') {
    drawCalibrationPattern(expectedCtx);
  } else {
    drawTestScene(expectedCtx, assets);
  }
  refreshExpected();
  detector.reset();
  lastResult = { hits: [], patches: [], components: [], threshold: 0 };
}

/**
 * @returns {number[] | null}
 */
function gameToCamera() {
  return unitSquareToQuad(corners);
}

/**
 * Sample the camera canvas into the game grid using the current corners.
 * @returns {Uint8ClampedArray | null}
 */
function sampleCameraGrid() {
  const homography = gameToCamera();
  if (!homography) {
    return null;
  }
  const frame = cameraCtx.getImageData(0, 0, CAM_W, CAM_H);
  return cameraToGrid(frame.data, CAM_W, CAM_H, homography, GRID_W, GRID_H, 4);
}

/**
 * Decide where and when a simulated ball touches the projected wall.
 * @param {string} targetId
 * @param {number} clickTime
 */
function scheduleThrow(targetId, clickTime) {
  const target = WALL_TARGETS.find((item) => item.id === targetId);
  if (!target) {
    return 0;
  }
  const id = throwSeq++;
  const contactStart = clickTime + FLIGHT_MS;
  throws.push({
    id,
    targetId,
    start: contactStart,
    end: contactStart + CONTACT_MS,
    jx: (Math.random() - 0.5) * 0.45,
    jy: (Math.random() - 0.5) * 0.35,
  });
  stats.throws += 1;
  updateStats();
  return id;
}

/**
 * Draw simulated occluders (balls and optional fixed arm) on the camera
 * frame. The physical projection stays fixed at SYNTHETIC_QUAD, while the
 * sampled calibration uses the user-dragged corners.
 * @param {number} now
 */
function drawSyntheticOccluders(now) {
  if (sourceMode !== 'sim' || expectedMode !== 'test') {
    return;
  }
  const projection = unitSquareToQuad(SYNTHETIC_QUAD);
  if (!projection) {
    return;
  }
  for (const ball of throws) {
    if (now < ball.start || now > ball.end) {
      continue;
    }
    const target = WALL_TARGETS.find((item) => item.id === ball.targetId);
    if (!target) {
      continue;
    }
    const gamePoint = {
      x: target.x + target.w * (0.5 + ball.jx),
      y: target.y + target.h * (0.5 + ball.jy),
    };
    const cameraPoint = applyHomography(projection, gamePoint);
    const px = cameraPoint.x * CAM_W;
    const py = cameraPoint.y * CAM_H;
    cameraCtx.save();
    cameraCtx.fillStyle = '#232b22';
    cameraCtx.beginPath();
    cameraCtx.arc(px, py, 13, 0, Math.PI * 2);
    cameraCtx.fill();
    cameraCtx.restore();
  }
  if (armOccluder.checked) {
    cameraCtx.save();
    cameraCtx.fillStyle = '#2d2a28';
    cameraCtx.beginPath();
    cameraCtx.roundRect(CAM_W * 0.44, CAM_H * 0.52, CAM_W * 0.14, CAM_H * 0.75, 48);
    cameraCtx.fill();
    cameraCtx.beginPath();
    cameraCtx.arc(CAM_W * 0.51, CAM_H * 0.56, CAM_W * 0.06, 0, Math.PI * 2);
    cameraCtx.fill();
    cameraCtx.restore();
  }
}

/**
 * @param {number} now
 */
function drawCameraFrame(now) {
  if (sourceMode === 'sim') {
    cameraCtx.drawImage(syntheticCanvas, 0, 0, CAM_W, CAM_H);
    if (!calibrationBusy) {
      drawSyntheticOccluders(now);
    }
    return;
  }
  if (video.readyState >= 2) {
    cameraCtx.drawImage(video, 0, 0, CAM_W, CAM_H);
    return;
  }
  cameraCtx.fillStyle = '#17191c';
  cameraCtx.fillRect(0, 0, CAM_W, CAM_H);
}

/**
 * Fit the camera color transform from the calibration gradient.
 */
async function calibrateColors() {
  if (calibrationBusy) {
    return;
  }
  if (sourceMode === 'camera' && !stream) {
    setStatus('شغّل الكاميرا أولاً ثم أعد المعايرة.');
    return;
  }
  calibrationBusy = true;
  detector.reset();
  renderExpected('calib');
  setStatus('جارٍ معايرة الألوان...');
  try {
    /** @type {import('./detector.js').ColorModel} */
    let model;
    if (sourceMode === 'sim') {
      cameraCtx.drawImage(syntheticCanvas, 0, 0, CAM_W, CAM_H);
      const observed = sampleCameraGrid();
      if (!observed) {
        throw new Error('الزوايا الأربع غير صالحة.');
      }
      model = fitColorModel(expectedGrid, { data: observed, width: GRID_W, height: GRID_H });
    } else {
      await delay(350);
      const accumulator = new Uint32Array(GRID_W * GRID_H * 3);
      let samples = 0;
      for (let i = 0; i < 5; i += 1) {
        await delay(80);
        if (video.readyState < 2) {
          continue;
        }
        cameraCtx.drawImage(video, 0, 0, CAM_W, CAM_H);
        const observed = sampleCameraGrid();
        if (!observed) {
          throw new Error('الزوايا الأربع غير صالحة.');
        }
        for (let j = 0; j < observed.length; j += 1) {
          accumulator[j] += observed[j];
        }
        samples += 1;
      }
      if (samples === 0) {
        throw new Error('لم تصل صورة من الكاميرا.');
      }
      const averaged = new Uint8ClampedArray(accumulator.length);
      for (let j = 0; j < averaged.length; j += 1) {
        averaged[j] = Math.round(accumulator[j] / samples);
      }
      model = fitColorModel(expectedGrid, { data: averaged, width: GRID_W, height: GRID_H });
    }
    colorModel = model;
    renderExpected('test');
    setStatus(`تمت معايرة الألوان • عتبة الفرق ${Math.round(model.threshold)}`);
  } catch (error) {
    renderExpected('test');
    setStatus(`فشلت المعايرة: ${error instanceof Error ? error.message : String(error)}`);
  }
  calibrationBusy = false;
}

/**
 * @param {string} text
 */
function addLog(text) {
  const item = document.createElement('li');
  item.textContent = text;
  logEl.prepend(item);
  stdoutCount += 1;
  while (logEl.children.length > 8) {
    const last = logEl.lastElementChild;
    if (!last) {
      break;
    }
    logEl.removeChild(last);
  }
}

function updateStats() {
  const threshold = colorModel ? Math.round(colorModel.threshold) : '—';
  const latency = stats.lastLatency === null ? '—' : `${Math.round(stats.lastLatency)} ms`;
  statsEl.textContent = `الرميات: ${stats.throws} • الإصابات: ${stats.hits} • آخر استجابة: ${latency} • العتبة: ${threshold} • الرقع النشطة: ${lastResult.patches.length}`;
}

/**
 * @param {Array<{ targetId: string, x: number, y: number, area: number, latencyMs: number, ageMs: number }>} hits
 * @param {number} now
 */
function handleHits(hits, now) {
  if (hits.length === 0) {
    return;
  }
  let changed = false;
  for (const hit of hits) {
    const target = WALL_TARGETS.find((item) => item.id === hit.targetId);
    if (!target) {
      continue;
    }
    stats.hits += 1;
    stats.lastLatency = hit.latencyMs;
    hitFlashes.push({ targetId: hit.targetId, until: now + 500 });
    addLog(
      `إصابة على ${target.letter} • استجابة ${Math.round(hit.latencyMs)}ms • مساحة ${hit.area}`
    );
    if (autoRun && !autoRun.done) {
      for (let i = 0; i < autoRun.scheduled.length; i += 1) {
        const item = autoRun.scheduled[i];
        if (
          !autoRun.matched.has(i) &&
          item.targetId === hit.targetId &&
          now >= item.start - 40 &&
          now <= item.end + 650
        ) {
          autoRun.matched.add(i);
          break;
        }
      }
    }
    changed = true;
  }
  if (changed) {
    updateStats();
  }
}

function startAutoTest() {
  if (sourceMode !== 'sim' || calibrationBusy || (autoRun && !autoRun.done)) {
    return;
  }
  stats.throws = 0;
  stats.hits = 0;
  autoRun = { scheduled: [], matched: new Set(), finishedAt: 0, done: false };
  let time = performance.now() + 450;
  for (let i = 0; i < 10; i += 1) {
    const target = WALL_TARGETS[Math.floor(Math.random() * WALL_TARGETS.length)];
    const id = scheduleThrow(target.id, time);
    autoRun.scheduled.push({
      id,
      targetId: target.id,
      start: time + FLIGHT_MS,
      end: time + FLIGHT_MS + CONTACT_MS,
    });
    time += 480;
  }
  autoRun.finishedAt = time + 1000;
  addLog('بدأ اختبار 10 رميات...');
  setStatus('جارٍ اختبار 10 رميات...');
}

function resetLab() {
  stats = { throws: 0, hits: 0, lastLatency: null };
  throws = [];
  hitFlashes = [];
  autoRun = null;
  logEl.textContent = '';
  stdoutCount = 0;
  detector.reset();
  updateStats();
}

/**
 * Draw the debug overlay, calibration handles and hit flashes on the
 * preview canvas.
 * @param {number} now
 */
function drawPreview(now) {
  previewCtx.clearRect(0, 0, CAM_W, CAM_H);
  previewCtx.drawImage(cameraCanvas, 0, 0, CAM_W, CAM_H);
  const homography = gameToCamera();

  for (const flash of hitFlashes) {
    if (now > flash.until) {
      continue;
    }
    const target = WALL_TARGETS.find((item) => item.id === flash.targetId);
    if (!target || !homography) {
      continue;
    }
    const points = [
      { x: target.x, y: target.y },
      { x: target.x + target.w, y: target.y },
      { x: target.x + target.w, y: target.y + target.h },
      { x: target.x, y: target.y + target.h },
    ].map((point) => {
      const p = applyHomography(homography, point);
      return { x: p.x * CAM_W, y: p.y * CAM_H };
    });
    previewCtx.save();
    previewCtx.fillStyle = 'rgba(80, 255, 130, 0.16)';
    previewCtx.strokeStyle = '#67f28c';
    previewCtx.lineWidth = 4;
    previewCtx.beginPath();
    points.forEach((point, index) => {
      if (index === 0) {
        previewCtx.moveTo(point.x, point.y);
      } else {
        previewCtx.lineTo(point.x, point.y);
      }
    });
    previewCtx.closePath();
    previewCtx.fill();
    previewCtx.stroke();
    previewCtx.restore();
  }
  hitFlashes = hitFlashes.filter((flash) => flash.until > now);

  if (debugOverlay.checked && homography) {
    previewCtx.save();
    previewCtx.strokeStyle = 'rgba(130, 225, 255, 0.85)';
    previewCtx.lineWidth = 2;
    previewCtx.setLineDash([8, 6]);
    for (const target of WALL_TARGETS) {
      const points = [
        { x: target.x, y: target.y },
        { x: target.x + target.w, y: target.y },
        { x: target.x + target.w, y: target.y + target.h },
        { x: target.x, y: target.y + target.h },
      ].map((point) => {
        const p = applyHomography(homography, point);
        return { x: p.x * CAM_W, y: p.y * CAM_H };
      });
      previewCtx.beginPath();
      points.forEach((point, index) => {
        if (index === 0) {
          previewCtx.moveTo(point.x, point.y);
        } else {
          previewCtx.lineTo(point.x, point.y);
        }
      });
      previewCtx.closePath();
      previewCtx.stroke();
    }
    previewCtx.setLineDash([]);
    for (const patch of lastResult.patches) {
      const p = applyHomography(homography, { x: patch.x, y: patch.y });
      const px = p.x * CAM_W;
      const py = p.y * CAM_H;
      const radius = 9 + Math.sqrt(patch.area) * 1.4;
      previewCtx.fillStyle = 'rgba(255, 120, 70, 0.28)';
      previewCtx.strokeStyle = '#ff8a5b';
      previewCtx.lineWidth = 2;
      previewCtx.beginPath();
      previewCtx.arc(px, py, radius, 0, Math.PI * 2);
      previewCtx.fill();
      previewCtx.stroke();
    }
    previewCtx.restore();
  }

  // Calibration corners stay visible so they can be adjusted anytime.
  previewCtx.save();
  previewCtx.strokeStyle = '#ffd166';
  previewCtx.lineWidth = 2;
  previewCtx.beginPath();
  corners.forEach((point, index) => {
    const px = point.x * CAM_W;
    const py = point.y * CAM_H;
    if (index === 0) {
      previewCtx.moveTo(px, py);
    } else {
      previewCtx.lineTo(px, py);
    }
  });
  previewCtx.closePath();
  previewCtx.stroke();
  corners.forEach((point, index) => {
    const px = point.x * CAM_W;
    const py = point.y * CAM_H;
    previewCtx.fillStyle = index === dragIndex ? '#f7c04a' : '#fff9d5';
    previewCtx.strokeStyle = '#5b1a12';
    previewCtx.lineWidth = 2;
    previewCtx.beginPath();
    previewCtx.arc(px, py, 9, 0, Math.PI * 2);
    previewCtx.fill();
    previewCtx.stroke();
    previewCtx.fillStyle = '#3a2413';
    previewCtx.font = '700 11px sans-serif';
    previewCtx.textAlign = 'center';
    previewCtx.textBaseline = 'middle';
    previewCtx.fillText(String(index + 1), px, py + 0.5);
  });
  previewCtx.restore();
}

/**
 * @param {number} now
 */
function frame(now) {
  if (!expectedGrid) {
    requestAnimationFrame(frame);
    return;
  }
  drawCameraFrame(now);
  if (!calibrationBusy && colorModel) {
    const homography = gameToCamera();
    if (homography) {
      const observed = sampleCameraGrid();
      if (observed) {
        lastResult = detector.process(
          expectedGrid,
          { data: observed, width: GRID_W, height: GRID_H },
          colorModel,
          WALL_TARGETS,
          now
        );
        handleHits(lastResult.hits, now);
      }
    }
  }
  throws = throws.filter((ball) => ball.end + 450 > now || ball.start > now);
  if (autoRun && !autoRun.done && now >= autoRun.finishedAt) {
    autoRun.done = true;
    const score = autoRun.matched.size;
    setStatus(`نتيجة الاختبار: ${score}/10 إصابات صحيحة`);
    addLog(`انتهى اختبار 10 رميات: ${score}/10`);
  }
  drawPreview(now);
  if (now - lastUiUpdate > 250) {
    lastUiUpdate = now;
    updateStats();
  }
  requestAnimationFrame(frame);
}

/**
 * @param {string} targetId
 */
function addTargetButton(targetId) {
  const target = WALL_TARGETS.find((item) => item.id === targetId);
  if (!target) {
    return;
  }
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'throw-btn';
  button.textContent = target.letter;
  button.title = `رمي كرة على ${target.letter}`;
  button.addEventListener('click', () => {
    if (sourceMode !== 'sim' || calibrationBusy) {
      return;
    }
    scheduleThrow(target.id, performance.now());
  });
  throwButtons.append(button);
}

async function refreshDevices() {
  if (!navigator.mediaDevices?.enumerateDevices) {
    return;
  }
  const devices = (await navigator.mediaDevices.enumerateDevices()).filter(
    (device) => device.kind === 'videoinput'
  );
  deviceSelect.textContent = '';
  devices.forEach((device, index) => {
    const option = document.createElement('option');
    option.value = device.deviceId;
    option.textContent = device.label || `كاميرا ${index + 1}`;
    deviceSelect.append(option);
  });
  if (selectedDeviceId) {
    deviceSelect.value = selectedDeviceId;
  }
}

function stopCamera() {
  if (stream) {
    for (const track of stream.getTracks()) {
      track.stop();
    }
    stream = null;
  }
  video.srcObject = null;
}

async function startCamera() {
  stopCamera();
  if (!navigator.mediaDevices?.getUserMedia) {
    setStatus('الكاميرا غير متاحة في هذا المتصفح.');
    return;
  }
  const requestSource = sourceMode;
  try {
    const constraints = {
      audio: false,
      video: selectedDeviceId
        ? {
            deviceId: { exact: selectedDeviceId },
            width: { ideal: CAM_W },
            height: { ideal: CAM_H },
          }
        : {
            facingMode: { ideal: 'environment' },
            width: { ideal: CAM_W },
            height: { ideal: CAM_H },
          },
    };
    const opened = await navigator.mediaDevices.getUserMedia(constraints);
    if (sourceMode !== 'camera' || requestSource !== 'camera') {
      for (const track of opened.getTracks()) {
        track.stop();
      }
      return;
    }
    stream = opened;
    video.srcObject = stream;
    await video.play();
    const track = stream.getVideoTracks()[0];
    const settings = track ? track.getSettings() : {};
    if (settings.deviceId) {
      selectedDeviceId = settings.deviceId;
    }
    await refreshDevices();
    colorModel = null;
    detector.reset();
    setStatus('اختر الكاميرا، اضبط الزوايا الأربع على صورة العرض، ثم اضغط معايرة الألوان.');
  } catch (error) {
    if (sourceMode === 'camera') {
      stopCamera();
      setStatus(`تعذّر تشغيل الكاميرا: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}

/**
 * @param {string} mode
 * @returns {Promise<void>}
 */
async function switchSource(mode) {
  sourceMode = /** @type {'sim' | 'camera'} */ (mode === 'camera' ? 'camera' : 'sim');
  stopCamera();
  colorModel = null;
  detector.reset();
  resetLab();
  if (sourceMode === 'sim') {
    deviceWrap.hidden = true;
    simTools.hidden = false;
    corners = SYNTHETIC_QUAD.map((point) => ({ ...point }));
    await calibrateColors();
  } else {
    deviceWrap.hidden = false;
    simTools.hidden = true;
    corners = DEFAULT_CAMERA_CORNERS.map((point) => ({ ...point }));
    renderExpected('test');
    setStatus('جارٍ تشغيل الكاميرا...');
    await startCamera();
  }
}

function resetCorners() {
  const source = sourceMode === 'sim' ? SYNTHETIC_QUAD : DEFAULT_CAMERA_CORNERS;
  corners = source.map((point) => ({ ...point }));
  detector.reset();
  setStatus('تمت إعادة الزوايا الأربع.');
}

/**
 * @param {PointerEvent} event
 * @returns {{ x: number, y: number }}
 */
function pointerNormalized(event) {
  const rect = previewCanvas.getBoundingClientRect();
  return {
    x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
    y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
  };
}

function bindEvents() {
  sourceSelect.addEventListener('change', () => {
    void switchSource(sourceSelect.value);
  });
  deviceSelect.addEventListener('change', () => {
    selectedDeviceId = deviceSelect.value;
    colorModel = null;
    detector.reset();
    void startCamera();
  });
  calibrateColorButton.addEventListener('click', () => {
    void calibrateColors();
  });
  resetCornersButton.addEventListener('click', resetCorners);
  resetStatsButton.addEventListener('click', resetLab);
  autoTestButton.addEventListener('click', startAutoTest);

  previewCanvas.addEventListener('pointerdown', (event) => {
    const point = pointerNormalized(event);
    let best = -1;
    let bestDistance = 0.055;
    corners.forEach((corner, index) => {
      const distance = Math.hypot(corner.x - point.x, corner.y - point.y);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = index;
      }
    });
    if (best >= 0) {
      dragIndex = best;
      previewCanvas.setPointerCapture(event.pointerId);
      event.preventDefault();
    }
  });
  previewCanvas.addEventListener('pointermove', (event) => {
    if (dragIndex < 0) {
      return;
    }
    corners[dragIndex] = pointerNormalized(event);
    detector.reset();
  });
  /** @param {PointerEvent} event */
  const endDrag = (event) => {
    if (dragIndex >= 0) {
      dragIndex = -1;
      if (previewCanvas.hasPointerCapture(event.pointerId)) {
        previewCanvas.releasePointerCapture(event.pointerId);
      }
    }
  };
  previewCanvas.addEventListener('pointerup', endDrag);
  previewCanvas.addEventListener('pointercancel', endDrag);
}

async function boot() {
  assets = {
    level1: await loadImage('public/assets/art/levels/level1.webp'),
    leaf: await loadImage('public/assets/art/clean/leaf.webp'),
  };
  await document.fonts.load('700 96px Cairo');
  await document.fonts.load('700 40px Cairo');
  bindEvents();
  for (const target of WALL_TARGETS) {
    addTargetButton(target.id);
  }
  updateStats();
  await calibrateColors();
  requestAnimationFrame(frame);

  if (new URLSearchParams(window.location.search).has('test')) {
    /** @type {any} */ (window).__wallProbe = () => ({
      source: sourceMode,
      mode: expectedMode,
      threshold: colorModel ? Math.round(colorModel.threshold) : null,
      hits: stats.hits,
      throws: stats.throws,
      lastLatency: stats.lastLatency,
      patches: lastResult.patches.length,
      logCount: stdoutCount,
      auto: autoRun ? { matched: autoRun.matched.size, done: autoRun.done } : null,
    });
  }
}

boot().catch((error) => {
  setStatus(`تعذّر تشغيل صفحة الإعداد: ${error instanceof Error ? error.message : String(error)}`);
  throw error;
});
