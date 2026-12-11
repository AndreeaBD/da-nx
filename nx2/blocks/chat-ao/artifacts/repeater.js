import { html, repeat } from 'da-lit';
import { registerArtifact, renderChildren } from './registry.js';
import { bindingPath } from './utils/data-layer.js';

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

function rows(items) {
  if (Array.isArray(items)) return items.map((item, index) => ({ item, key: String(index) }));
  if (isRecord(items)) return Object.entries(items).map(([key, item]) => ({ item, key }));
  return [];
}

registerArtifact('Repeater', ({ items, keyField = 'id', children }, ctx) => {
  if (items !== undefined && !Array.isArray(items) && !isRecord(items)) {
    throw new Error('Unsupported Repeater content.');
  }
  const base = bindingPath(ctx.record?.items, ctx);
  const entries = rows(items);
  const keyOf = ({ item, key }) => (isRecord(item) && item[keyField] !== undefined
    ? `${item[keyField]}` : key);
  return html`${repeat(entries, keyOf, ({ item, key }) => renderChildren(children, {
    ...ctx,
    scope: item,
    scopePath: base === undefined ? undefined : `${base}/${key.replace(/~/g, '~0').replace(/\//g, '~1')}`,
  }))}`;
});
