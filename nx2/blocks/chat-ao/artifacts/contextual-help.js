import { html, nothing } from 'da-lit';
import { registerArtifact } from './registry.js';
import { createIcon } from './utils/icons.js';

registerArtifact('ContextualHelp', ({
  variant = 'info', heading, content, isOpen = false,
}) => {
  if (typeof content !== 'string' || !content.trim()
    || (heading !== undefined && typeof heading !== 'string')) {
    throw new Error('Unsupported ContextualHelp content.');
  }
  const label = variant === 'help' ? 'Help' : 'Information';
  return html`
    <details class="ui-artifact-contextual-help" ?open=${!!isOpen}>
      <summary aria-label=${heading || label}>${createIcon('InfoCircle', { size: 16 })}</summary>
      <div class="ui-artifact-contextual-help-popover" role="note">
        ${heading ? html`<p class="ui-artifact-contextual-help-heading">${heading}</p>` : nothing}
        <p class="ui-artifact-contextual-help-content">${content}</p>
      </div>
    </details>
  `;
});
