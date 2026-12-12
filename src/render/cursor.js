/**
 * The glove cursor.
 *
 * A white cartoon glove drawn with canvas paths. The glove is open while
 * the hand is open and closes into a fist when the hand closes. The point
 * the player aims with is the top of the glove, where the fingertip is.
 */

const OUTLINE = '#4a2c14';
const FILL = '#ffffff';

/**
 * Draw the glove cursor.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x aim point, at the fingertip
 * @param {number} y aim point, at the fingertip
 * @param {boolean} open
 */
export function drawGlove(ctx, x, y, open) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 3;
  ctx.strokeStyle = OUTLINE;
  ctx.fillStyle = FILL;
  ctx.lineJoin = 'round';

  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.beginPath();
  ctx.ellipse(2, 46, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = FILL;

  if (open) {
    drawOpenGlove(ctx);
  } else {
    drawFist(ctx);
  }
  ctx.restore();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 */
function drawOpenGlove(ctx) {
  ctx.beginPath();
  ctx.roundRect(-16, 6, 32, 34, 9);
  ctx.fill();
  ctx.stroke();

  const fingers = [
    { x: -12, top: -26, h: 34 },
    { x: -4, top: -34, h: 42 },
    { x: 4, top: -32, h: 40 },
    { x: 12, top: -22, h: 30 },
  ];
  for (const finger of fingers) {
    ctx.beginPath();
    ctx.roundRect(finger.x - 4, finger.top, 8, finger.h + 12, 4);
    ctx.fill();
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.roundRect(-28, 8, 12, 24, 6);
  ctx.fill();
  ctx.stroke();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 */
function drawFist(ctx) {
  ctx.beginPath();
  ctx.roundRect(-17, -14, 34, 50, 12);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(-25, 2, 12, 22, 6);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-14, -6);
  ctx.lineTo(14, -6);
  ctx.moveTo(-14, 6);
  ctx.lineTo(14, 6);
  ctx.moveTo(-14, 18);
  ctx.lineTo(14, 18);
  ctx.stroke();
}
