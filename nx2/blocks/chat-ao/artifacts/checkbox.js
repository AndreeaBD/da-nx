import { html } from 'da-lit';
import { registerArtifact } from './registry.js';
import { bindingPath } from './utils/data-layer.js';

registerArtifact('Checkbox', ({
  label = '', isSelected = false, isDisabled = false, isRequired = false,
}, ctx) => {
  if (typeof label !== 'string') throw new Error('Unsupported Checkbox content.');
  const path = bindingPath(ctx.record?.isSelected, ctx);
  const onChange = (e) => {
    if (path) ctx.setValue?.({ path, value: e.target.checked });
  };
  return html`
    <label class="ui-artifact-checkbox">
      <input type="checkbox" .checked=${!!isSelected} ?disabled=${!!isDisabled || !path}
        ?required=${!!isRequired} @change=${onChange}>
      <span>${label}</span>
    </label>
  `;
});
