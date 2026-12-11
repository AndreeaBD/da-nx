// Remote images must be https; inline ones raster data URLs (SVG can carry script).
const DATA_IMAGE = /^data:image\/(png|jpe?g|gif|webp|avif);base64,[a-z0-9+/=\s]+$/i;

export function safeImageSrc(src) {
  if (typeof src !== 'string' || !src.trim()) return undefined;
  if (DATA_IMAGE.test(src)) return src;
  try {
    const url = new URL(src);
    return url.protocol === 'https:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

export function showImagePlaceholder({ target }) {
  if (target.dataset.broken !== undefined) return;
  target.dataset.broken = '';
  target.src = BLANK;
}
