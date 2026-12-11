import { registerArtifact } from './registry.js';
import { renderButton } from './utils/button.js';

registerArtifact('ActionButton', ({ isQuiet = false, ...props }, ctx) => renderButton({
  ...props,
  href: undefined,
  className: 'ui-artifact-action-button',
  dataset: { variant: isQuiet ? 'quiet' : 'default' },
}, ctx));
