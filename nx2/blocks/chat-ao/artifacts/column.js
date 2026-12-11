import { html, nothing } from 'da-lit';
import { registerArtifact, renderChildren } from './registry.js';
import { layoutStyle } from './utils/layout.js';

registerArtifact('Column', ({ children, ...props }, ctx) => html`
  <div class="ui-artifact-column" style=${layoutStyle(props) ?? nothing}>${renderChildren(children, ctx)}</div>
`);
