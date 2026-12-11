import { html, nothing } from 'da-lit';
import {
  isFlatRecord, renderArtifactNode, renderFallback,
} from './registry.js';
import './surface.js';
import './markdown.js';
import './row.js';
import './column.js';
import './card.js';
import './tile.js';
import './card-view.js';
import './table-view.js';
import './metric-card.js';
import './page-evaluation.js';
import './code-block.js';
import './inline-alert.js';
import './text.js';
import './link.js';
import './badge.js';
import './icon.js';
import './image.js';
import './status-light.js';
import './disclosure.js';
import './repeater.js';
import './checkbox.js';
import './button.js';
import './action-button.js';
import './illustrated-message.js';
import './contextual-help.js';

export { getRegisteredArtifactTypes } from './registry.js';

// Legacy nested surfaces render every top-level node.
function renderLegacy(components, textFallback) {
  return components.map((c) => renderArtifactNode(c, textFallback));
}

export function renderUiArtifact(uiArtifact) {
  if (!uiArtifact) return nothing;
  const { components, textFallback, title } = uiArtifact;
  if (!components?.length) {
    return textFallback ? renderFallback(textFallback) : nothing;
  }
  if (components.some(isFlatRecord)) {
    return html`<nx-a2ui-surface .artifact=${uiArtifact}></nx-a2ui-surface>`;
  }
  return html`
    <div class="ui-artifact">
      ${title ? html`<span class="ui-artifact-title">${title}</span>` : nothing}
      ${renderLegacy(components, textFallback)}
    </div>
  `;
}
