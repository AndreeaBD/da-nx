import { html, nothing } from 'da-lit';
import { registerArtifact, renderChildren } from './registry.js';
import { layoutStyle } from './utils/layout.js';

registerArtifact('Row', ({ children, ...props }, ctx) => html`
  <div class="ui-artifact-row" style=${layoutStyle(props) ?? nothing}>${renderChildren(children, ctx)}</div>
`);
