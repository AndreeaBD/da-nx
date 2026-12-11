import { registerArtifact } from './registry.js';
import { renderButton } from './utils/button.js';

const VARIANTS = new Set(['accent', 'genai', 'negative', 'premium', 'primary', 'secondary']);
const FILLS = new Set(['fill', 'outline']);

registerArtifact('Button', ({
  variant = 'primary', fillStyle = 'fill', ...props
}, ctx) => renderButton({
  ...props,
  className: 'ui-artifact-button',
  dataset: {
    variant: VARIANTS.has(variant) ? variant : 'primary',
    fill: FILLS.has(fillStyle) ? fillStyle : 'fill',
  },
}, ctx));
