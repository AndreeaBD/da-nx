import { html, nothing, render } from 'da-lit';
import { renderArtifactNode } from './registry.js';
import { collectWritablePaths, isWritable, setAt } from './utils/data-layer.js';

const DEFAULT_FALLBACK = 'Some of this content can’t be displayed here.';

/**
 * Hosts one flat A2UI artifact: owns its local data model (seeded from `dataModel`,
 * updated by `setValue`) and re-renders itself when the model changes.
 * Renders into light DOM so the chat's artifact styles apply.
 */
class A2uiSurface extends HTMLElement {
  get artifact() {
    return this._artifact;
  }

  set artifact(value) {
    if (value === this._artifact) return;
    this._artifact = value;
    const components = value?.components ?? [];
    this._model = value?.dataModel ?? {};
    this._recordsById = new Map(components.map((c) => [c.id, c]));
    this._writablePaths = collectWritablePaths(components);
    this._uiState = new Map();
    this._render();
  }

  get model() {
    return this._model;
  }

  _setValue = ({ path, value }) => {
    if (!isWritable({ path, writablePaths: this._writablePaths })) return;
    this._model = setAt(this._model, path, value);
    this._render();
  };

  // Ephemeral view state (sort order, selected row) that isn't part of the agent's data model.
  _getUiState = (id) => this._uiState.get(id) ?? {};

  _setUiState = (id, patch) => {
    this._uiState.set(id, { ...this._getUiState(id), ...patch });
    this._render();
  };

  _emit = (detail) => {
    this.dispatchEvent(new CustomEvent('nx-a2ui-action', {
      detail: { ...detail, artifactId: this._artifact?.id },
      bubbles: true,
      composed: true,
    }));
  };

  _render() {
    const { components = [], textFallback, title } = this._artifact ?? {};
    const failed = new Set();
    const root = this._recordsById.get('root') ?? components[0];
    const body = root ? renderArtifactNode(root, textFallback, {
      recordsById: this._recordsById,
      model: this._model,
      setValue: this._setValue,
      emit: this._emit,
      getUiState: this._getUiState,
      setUiState: this._setUiState,
      onFallback: (type) => failed.add(type),
    }) : nothing;
    render(html`
      <div class="ui-artifact">
        ${title ? html`<span class="ui-artifact-title">${title}</span>` : nothing}
        ${body}
        ${failed.size ? html`<p class="ui-artifact-fallback">${textFallback || DEFAULT_FALLBACK}</p>` : nothing}
      </div>
    `, this);
  }
}

if (!customElements.get('nx-a2ui-surface')) customElements.define('nx-a2ui-surface', A2uiSurface);
