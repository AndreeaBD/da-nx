import { html, nothing } from 'da-lit';
import { registerArtifact } from './registry.js';
import { safeImageSrc, showImagePlaceholder } from './utils/media.js';

const FITS = new Set(['contain', 'cover', 'fill', 'none', 'scale-down']);
const size = (value) => (Number.isFinite(value) && value > 0 ? `${value}px` : undefined);

registerArtifact('Image', ({
  src, alt = '', fit = 'cover', width, height,
}) => {
  const href = safeImageSrc(src);
  if (!href || typeof alt !== 'string' || !FITS.has(fit)) throw new Error('Unsupported Image content.');
  const style = [size(width) && `width:${size(width)}`, size(height) && `height:${size(height)}`,
    `object-fit:${fit}`].filter(Boolean).join(';');
  return html`<img class="ui-artifact-image" src=${href} alt=${alt} loading="lazy"
    referrerpolicy="no-referrer" style=${style || nothing} @error=${showImagePlaceholder}>`;
});
