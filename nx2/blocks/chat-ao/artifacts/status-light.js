import { html } from 'da-lit';
import { registerArtifact } from './registry.js';

const VARIANTS = new Set([
  'neutral', 'informative', 'positive', 'notice', 'negative', 'accent',
  'blue', 'celery', 'chartreuse', 'cyan', 'fuchsia', 'green', 'indigo', 'magenta',
  'orange', 'purple', 'red', 'seafoam', 'turquoise', 'yellow', 'pink', 'gray',
]);

registerArtifact('StatusLight', ({ label = '', variant = 'neutral' }) => {
  if (typeof label !== 'string') throw new Error('Unsupported StatusLight content.');
  const tone = VARIANTS.has(variant) ? variant : 'neutral';
  return html`
    <span class="ui-artifact-status-light" data-variant=${tone}
      role=${label ? 'status' : 'presentation'}>
      <span class="ui-artifact-status-light-dot" aria-hidden="true"></span>${label}
    </span>
  `;
});
