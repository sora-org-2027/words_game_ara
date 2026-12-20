/**
 * Logical size of the game, matching the design pages.
 * The canvas is scaled to fit the window, letterboxed.
 */
export const DESIGN_WIDTH = 1440;
export const DESIGN_HEIGHT = 810;

const FONT = '"Cairo", sans-serif';

/**
 * Draw a centered text line with the Cairo font.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} text
 * @param {number} x
 * @param {number} y
 * @param {number} size
 * @param {string} [color]
 */
export function drawText(ctx, text, x, y, size, color = '#5b3a1e') {
  ctx.fillStyle = color;
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

/**
 * Draw centered text with a thick stroke for contrast on artwork.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} text
 * @param {number} x
 * @param {number} y
 * @param {number} size
 * @param {string} [fill]
 * @param {string} [stroke]
 * @param {number} [lineWidth]
 */
export function drawOutlinedText(
  ctx,
  text,
  x,
  y,
  size,
  fill = '#fff9d5',
  stroke = '#5b1a12',
  lineWidth = Math.max(4, size / 8)
) {
  ctx.save();
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/**
 * Draw an image centered in a rectangle, keeping aspect ratio.
 * @param {CanvasRenderingContext2D} ctx
 * @param {HTMLImageElement} image
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 */
export function drawCentered(ctx, image, x, y, w, h) {
  const scale = Math.min(w / image.width, h / image.height);
  const dw = image.width * scale;
  const dh = image.height * scale;
  ctx.drawImage(image, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}
