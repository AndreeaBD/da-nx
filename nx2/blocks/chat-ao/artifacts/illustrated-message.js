import { html, nothing } from 'da-lit';
import { registerArtifact } from './registry.js';
import { createIcon } from './utils/icons.js';

const ILLUSTRATIONS = {
  empty: 'Folder',
  noResults: 'ViewList',
  notFound: 'AlertTriangle',
  error: 'AlertDiamond',
  FolderOpen: 'Folder',
  NoSearchResults: 'ViewList',
  Error: 'AlertDiamond',
  CloudUpload: 'Download',
  DropToUpload: 'Download',
  Upload: 'Download',
};

registerArtifact('IllustratedMessage', ({ illustration = 'empty', title, description }) => {
  if (typeof title !== 'string' || !title.trim()
    || (description !== undefined && typeof description !== 'string')) {
    throw new Error('Unsupported IllustratedMessage content.');
  }
  const icon = createIcon(ILLUSTRATIONS[illustration] ?? ILLUSTRATIONS.empty, { size: 48 });
  return html`
    <div class="ui-artifact-illustrated-message">
      <span class="ui-artifact-illustrated-message-art" aria-hidden="true">${icon}</span>
      <p class="ui-artifact-illustrated-message-title">${title}</p>
      ${description ? html`<p class="ui-artifact-illustrated-message-description">${description}</p>` : nothing}
    </div>
  `;
});
