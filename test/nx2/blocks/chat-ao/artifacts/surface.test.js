import { expect } from '@esm-bundle/chai';
import { html, render } from 'da-lit';
import { renderUiArtifact } from '../../../../../nx2/blocks/chat-ao/artifacts/index.js';
import { registerArtifact } from '../../../../../nx2/blocks/chat-ao/artifacts/registry.js';
import { runAction } from '../../../../../nx2/blocks/chat-ao/artifacts/utils/actions.js';

// Test-only components that exercise the surface's action and view-state plumbing.
registerArtifact('TestAction', ({ label, action }, ctx) => html`
  <button type="button" class="test-action" @click=${() => runAction({ action, ctx })}>${label}</button>
`);
registerArtifact('TestViewState', (props, ctx) => {
  const { clicks = 0 } = ctx.getUiState(ctx.componentId);
  return html`<button type="button" class="test-view-state"
    @click=${() => ctx.setUiState(ctx.componentId, { clicks: clicks + 1 })}>${clicks}</button>`;
});

const D = '/tiles/root/draft';
const call = (name, args) => ({ call: name, args });

// Hand-written surface in the shape AO emits: flat records, a Tile-scoped draft model
// and the functions the resolver supports.
const surface = () => ({
  id: 'artifact-1',
  title: 'Synthetic surface',
  textFallback: 'Fallback text',
  dataModel: {
    tiles: {
      root: {
        draft: {
          heading: 'Review',
          total: 2,
          rows: [
            { id: 'r1', title: 'Hero', selected: true },
            { id: 'r2', title: 'Teaser', selected: false },
          ],
        },
      },
    },
  },
  components: [
    { id: 'root', component: 'Tile', title: { path: `${D}/heading` }, writablePaths: [D], child: 'body' },
    {
      id: 'body',
      component: 'Column',
      children: ['heading', 'meta', 'hidden', 'total', 'select', 'send', 'event', 'view'],
    },
    {
      id: 'heading',
      component: 'Text',
      text: call('template', {
        pattern: '{n, plural, one {# row} other {# rows}}',
        value: { n: call('count', { value: { path: `${D}/rows` } }) },
      }),
    },
    { id: 'meta', component: 'Row', children: ['badge', 'link'] },
    {
      id: 'badge',
      component: 'Badge',
      label: call('branch', {
        value: { path: `${D}/total` },
        cases: [[call('gte', { bound: 2 }), 'Many'], ['default', 'Few']],
      }),
      variant: 'positive',
    },
    { id: 'link', component: 'Link', label: 'Docs', href: 'https://experience.adobe.com/' },
    { id: 'hidden', component: 'Text', text: 'Hidden', visible: call('equals', { value: { path: `${D}/heading` }, to: 'Other' }) },
    { id: 'total', component: 'Text', text: call('stringify', { value: { path: `${D}/rows/1/selected` } }) },
    {
      id: 'select',
      component: 'TestAction',
      label: 'Select',
      action: call('setValue', { path: `${D}/rows/1/selected`, value: true }),
    },
    {
      id: 'send',
      component: 'TestAction',
      label: 'Apply',
      action: call('sendToChat', {
        message: call('template', {
          pattern: 'Apply {value}',
          value: call('stringify', { value: call('pipe', { value: { path: `${D}/rows` }, steps: [call('count')] }) }),
        }),
      }),
    },
    { id: 'event', component: 'TestAction', label: 'Refresh', action: { event: { name: 'refresh', context: { id: { path: `${D}/heading` } } } } },
    { id: 'view', component: 'TestViewState' },
  ],
});

function mount(artifact = surface()) {
  const host = document.createElement('div');
  document.body.append(host);
  render(renderUiArtifact(artifact), host);
  return host;
}

const text = (host, selector) => host.querySelector(selector)?.textContent.trim();
const button = (host, label) => [...host.querySelectorAll('button')]
  .find((b) => b.textContent.trim() === label);
const draft = (host) => host.querySelector('nx-a2ui-surface').model.tiles.root.draft;

describe('artifacts surface', () => {
  afterEach(() => { document.body.innerHTML = ''; });

  it('renders bindings, functions and visibility without a fallback', () => {
    const host = mount();
    expect(!!host.querySelector('.ui-artifact-fallback')).to.equal(false);
    expect(text(host, '.ui-artifact-title')).to.equal('Synthetic surface');
    expect(text(host, '.ui-artifact-tile-title')).to.equal('Review');
    expect(host.textContent).to.contain('2 rows');
    expect(host.textContent).to.contain('Many');
    expect(host.textContent).to.contain('Docs');
    expect(host.textContent).not.to.contain('Hidden');
  });

  it('writes setValue inside the declared writable paths and re-renders', () => {
    const host = mount();
    expect(host.textContent).to.contain('false');
    button(host, 'Select').click();
    expect(draft(host).rows[1].selected).to.equal(true);
    expect(host.textContent).not.to.contain('false');
  });

  it('ignores writes outside the declared writable paths', () => {
    const artifact = surface();
    artifact.components[0].writablePaths = ['/elsewhere'];
    const host = mount(artifact);
    button(host, 'Select').click();
    expect(draft(host).rows[1].selected).to.equal(false);
  });

  it('emits sendToChat and event actions with resolved values', () => {
    const host = mount();
    const events = [];
    host.addEventListener('nx-a2ui-action', (e) => events.push(e.detail));
    button(host, 'Apply').click();
    button(host, 'Refresh').click();
    expect(events).to.deep.equal([
      { name: 'sendToChat', message: 'Apply 2', artifactId: 'artifact-1' },
      { name: 'refresh', context: { id: 'Review' }, artifactId: 'artifact-1' },
    ]);
  });

  it('shows a single fallback for an artifact with several unsupported leaves', () => {
    const host = mount({
      textFallback: 'Plain summary',
      components: [
        { id: 'root', component: 'Column', children: ['a', 'b', 'c'] },
        { id: 'a', component: 'Unknown' },
        { id: 'b', component: 'Badge', label: '' },
        { id: 'c', component: 'Text', text: 'Still shown' },
      ],
    });
    expect(host.querySelectorAll('.ui-artifact-fallback')).to.have.length(1);
    expect(text(host, '.ui-artifact-fallback')).to.equal('Plain summary');
    expect(host.textContent).to.contain('Still shown');
  });

  it('re-seeds its model and view state when the artifact is replaced', () => {
    const host = mount();
    host.querySelector('.test-view-state').click();
    expect(text(host, '.test-view-state')).to.equal('1');
    const next = surface();
    next.dataModel.tiles.root.draft.heading = 'Updated';
    render(renderUiArtifact(next), host);
    expect(text(host, '.test-view-state')).to.equal('0');
    expect(text(host, '.ui-artifact-tile-title')).to.equal('Updated');
  });
});
