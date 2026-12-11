import { expect } from '@esm-bundle/chai';
import { html, render } from 'da-lit';
import { renderUiArtifact } from '../../../../../nx2/blocks/chat-ao/artifacts/index.js';
import { registerArtifact } from '../../../../../nx2/blocks/chat-ao/artifacts/registry.js';

// Test-only component that exercises the surface's view-state plumbing.
registerArtifact('TestViewState', (props, ctx) => {
  const { clicks = 0 } = ctx.getUiState(ctx.componentId);
  return html`<button type="button" class="test-view-state"
    @click=${() => ctx.setUiState(ctx.componentId, { clicks: clicks + 1 })}>${clicks}</button>`;
});

const D = '/tiles/root/draft';
const call = (name, args) => ({ call: name, args });

// Hand-written surface in the shape AO emits: flat records, a Tile-scoped draft model,
// a Repeater with row-relative bindings and every function the resolver supports.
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
      gap: 8,
      children: ['heading', 'meta', 'list', 'more', 'help', 'empty', 'hidden', 'send', 'open', 'view'],
    },
    {
      id: 'heading',
      component: 'Text',
      text: call('template', {
        pattern: '{n, plural, one {# row} other {# rows}}',
        value: { n: call('count', { value: { path: `${D}/rows` } }) },
      }),
    },
    { id: 'meta', component: 'Row', gap: 4, children: ['badge', 'icon', 'status', 'image', 'link'] },
    {
      id: 'badge',
      component: 'Badge',
      label: call('branch', {
        value: { path: `${D}/total` },
        cases: [[call('gte', { bound: 2 }), 'Many'], ['default', 'Few']],
      }),
      variant: 'seafoam',
    },
    { id: 'icon', component: 'Icon', name: 'AlertDiamond', label: 'Info' },
    { id: 'status', component: 'StatusLight', label: 'Published', variant: 'positive' },
    { id: 'image', component: 'Image', src: 'https://example.com/a.png', alt: 'A' },
    { id: 'link', component: 'Link', label: 'Docs', href: 'https://experience.adobe.com/' },
    { id: 'list', component: 'Repeater', items: { path: `${D}/rows` }, children: ['row'] },
    { id: 'row', component: 'Checkbox', label: { path: 'title' }, isSelected: { path: 'selected' } },
    { id: 'more', component: 'Disclosure', title: 'More', child: 'more-text' },
    { id: 'more-text', component: 'Text', text: call('stringify', { value: { path: `${D}/total` } }) },
    {
      id: 'help',
      component: 'ContextualHelp',
      content: 'About',
      visible: call('or', { values: [call('gte', { value: call('fallback', { value: { path: `${D}/total` }, defaultValue: 0 }), bound: 1 }), false] }),
    },
    {
      id: 'empty',
      component: 'IllustratedMessage',
      title: 'Nothing here',
      visible: call('and', { values: [call('not', { value: call('required', { value: { path: `${D}/rows` } }) }), true] }),
    },
    { id: 'hidden', component: 'Text', text: 'Hidden', visible: call('equals', { value: { path: `${D}/heading` }, to: 'Other' }) },
    {
      id: 'send',
      component: 'Button',
      label: 'Apply',
      fillStyle: 'outline',
      action: call('sendToChat', {
        message: call('template', {
          pattern: 'Apply {value}',
          value: call('stringify', { value: call('pipe', { value: { path: `${D}/rows` }, steps: [call('count')] }) }),
        }),
      }),
    },
    { id: 'open', component: 'ActionButton', label: 'Refresh', icon: 'More', action: { event: { name: 'refresh', context: { id: { path: `${D}/heading` } } } } },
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

describe('artifacts surface', () => {
  afterEach(() => { document.body.innerHTML = ''; });

  it('renders every component in the synthetic surface without a fallback', () => {
    const host = mount();
    expect(!!host.querySelector('.ui-artifact-fallback')).to.equal(false);
    expect(text(host, '.ui-artifact-title')).to.equal('Synthetic surface');
    expect(host.textContent).to.contain('Review');
    expect(host.textContent).to.contain('2 rows');
    expect(host.textContent).to.contain('Many');
    expect(host.querySelectorAll('.ui-artifact-checkbox')).to.have.length(2);
    expect(host.textContent).to.contain('About');
    expect(host.textContent).not.to.contain('Nothing here');
    expect(host.textContent).not.to.contain('Hidden');
  });

  it('writes checkbox changes back to the row in the data model', () => {
    const host = mount();
    const surfaceEl = host.querySelector('nx-a2ui-surface');
    const [first, second] = host.querySelectorAll('.ui-artifact-checkbox input');
    expect(first.checked).to.equal(true);
    expect(second.checked).to.equal(false);
    second.checked = true;
    second.dispatchEvent(new Event('change'));
    expect(surfaceEl.model.tiles.root.draft.rows[1].selected).to.equal(true);
    expect(host.querySelectorAll('.ui-artifact-checkbox input')[1].checked).to.equal(true);
  });

  it('ignores writes outside the declared writable paths', () => {
    const artifact = surface();
    artifact.components[0].writablePaths = ['/elsewhere'];
    const host = mount(artifact);
    const second = host.querySelectorAll('.ui-artifact-checkbox input')[1];
    second.checked = true;
    second.dispatchEvent(new Event('change'));
    expect(host.querySelector('nx-a2ui-surface').model.tiles.root.draft.rows[1].selected).to.equal(false);
  });

  it('emits sendToChat and event actions with resolved values', () => {
    const host = mount();
    const events = [];
    host.addEventListener('nx-a2ui-action', (e) => events.push(e.detail));
    host.querySelector('button.ui-artifact-button').click();
    host.querySelector('button.ui-artifact-action-button').click();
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
    expect(host.textContent).to.contain('Updated');
  });
});
