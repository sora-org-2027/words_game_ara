/**
 * Hands-free cursor.
 *
 * A natural flat-cartoon hand from the back, matching the player's view of
 * their own hand. Open while the player's hand is open, closed into a fist
 * when the hand closes. The image is centred on the palm point.
 */

const OPEN_HEIGHT = 104;
const FIST_HEIGHT = 96;

/**
 * Draw the hand cursor.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x palm point in design coordinates
 * @param {number} y palm point in design coordinates
 * @param {boolean} open
 * @param {Record<string, HTMLImageElement>} assets
 */
export function drawGlove(ctx, x, y, open, assets) {
  const image = open ? assets.handOpen : assets.handFist;
  if (!image) {
    return;
  }
  const height = open ? OPEN_HEIGHT : FIST_HEIGHT;
  const width = (image.width / image.height) * height;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 5;
  ctx.drawImage(image, x - width / 2, y - height / 2, width, height);
  ctx.restore();
}
