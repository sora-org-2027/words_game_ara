/**
 * Image loading helpers.
 */

/**
 * Load one image from a URL.
 * @param {string} src
 * @returns {Promise<HTMLImageElement>}
 */
export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    image.src = src;
  });
}

/**
 * Load a manifest of images keyed by name.
 * @param {Record<string, string>} manifest
 * @returns {Promise<Record<string, HTMLImageElement>>}
 */
export async function loadImages(manifest) {
  const entries = await Promise.all(
    Object.entries(manifest).map(async ([key, src]) => [key, await loadImage(src)])
  );
  return Object.fromEntries(entries);
}
