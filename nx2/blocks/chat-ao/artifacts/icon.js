import { html, nothing } from 'da-lit';
import { registerArtifact } from './registry.js';
import { createIcon } from './utils/icons.js';

const SIZES = { XS: 14, S: 16, M: 20, L: 24, XL: 28 };

registerArtifact('Icon', ({ name, label, size = 'M' }) => {
  const icon = createIcon(name, { size: SIZES[size] ?? SIZES.M });
  if (!icon || (label !== undefined && typeof label !== 'string')) {
    throw new Error('Unsupported Icon content.');
  }
  return html`
    <span class="ui-artifact-icon" role=${label ? 'img' : nothing}
      aria-label=${label || nothing} aria-hidden=${label ? nothing : 'true'}>${icon}</span>
  `;
});
