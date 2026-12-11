import { html } from 'da-lit';
import { registerArtifact, renderChildren } from './registry.js';

registerArtifact('Disclosure', ({
  title, isExpanded = false, isDisabled = false, children,
}, ctx) => {
  if (typeof title !== 'string' || !title.trim()) throw new Error('Unsupported Disclosure content.');
  return html`
    <details class="ui-artifact-disclosure" ?open=${!!isExpanded} ?data-disabled=${!!isDisabled}
      @click=${(e) => { if (isDisabled && e.target.closest('summary')) e.preventDefault(); }}>
      <summary class="ui-artifact-disclosure-title">${title}</summary>
      <div class="ui-artifact-disclosure-body">${renderChildren(children, ctx)}</div>
    </details>
  `;
});
