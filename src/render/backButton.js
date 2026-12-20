/**
 * Shared back button drawn at the same top-left position on every screen
 * that has a back action.
 */
export const BACK_RECT = { x: 26, y: 40, w: 150, h: 76 };

/**
 * @param {CanvasRenderingContext2D} ctx
 */
export function drawBackButton(ctx) {
  const { x, y, w, h } = BACK_RECT;
  ctx.save();
  ctx.fillStyle = '#19b3c4';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 22);
  ctx.fill();
  ctx.strokeStyle = '#0b5f6b';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.62, y + h * 0.28);
  ctx.lineTo(x + w * 0.38, y + h * 0.5);
  ctx.lineTo(x + w * 0.62, y + h * 0.72);
  ctx.stroke();
  ctx.restore();
}

/**
 * @param {number} x
 * @param {number} y
 * @returns {boolean}
 */
export function hitBackButton(x, y) {
  return (
    x >= BACK_RECT.x &&
    x <= BACK_RECT.x + BACK_RECT.w &&
    y >= BACK_RECT.y &&
    y <= BACK_RECT.y + BACK_RECT.h
  );
}
