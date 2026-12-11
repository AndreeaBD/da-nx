import { expect } from '@esm-bundle/chai';
import {
  bindingPath, collectWritablePaths, getAt, isVisible, isWritable, resolveProps, resolveValue,
  setAt,
} from '../../../../../nx2/blocks/chat-ao/artifacts/utils/data-layer.js';
import { formatTemplate } from '../../../../../nx2/blocks/chat-ao/artifacts/utils/template.js';
import { isAllowedUrl, isSupportedAction, runAction } from '../../../../../nx2/blocks/chat-ao/artifacts/utils/actions.js';

const model = {
  tiles: { root: { draft: { title: 'Hero', count: 3, items: [{ id: 'a', ok: true }, { id: 'b' }] } } },
  'a/b': { '~x': 1 },
};
const call = (name, args) => ({ call: name, args });

describe('chat-ao data layer', () => {
  it('reads and writes JSON pointers immutably', () => {
    expect(getAt(model, '/tiles/root/draft/title')).to.equal('Hero');
    expect(getAt(model, '/a~1b/~0x')).to.equal(1);
    expect(getAt(model, '/missing/deep')).to.equal(undefined);
    expect(getAt(model, '/tiles/root/draft/items/1/id')).to.equal('b');

    const next = setAt(model, '/tiles/root/draft/items/1/ok', true);
    expect(next.tiles.root.draft.items[1].ok).to.equal(true);
    expect(Array.isArray(next.tiles.root.draft.items)).to.equal(true);
    expect(model.tiles.root.draft.items[1].ok).to.equal(undefined);
    expect(setAt({}, '/x/y', 1)).to.deep.equal({ x: { y: 1 } });
  });

  it('resolves absolute bindings from the model and relative ones from the row scope', () => {
    const ctx = { model, scope: { name: 'row' }, scopePath: '/rows/0' };
    expect(resolveValue({ path: '/tiles/root/draft/count' }, ctx)).to.equal(3);
    expect(resolveValue({ path: 'name' }, ctx)).to.equal('row');
    expect(resolveValue({ path: '.' }, ctx)).to.deep.equal({ name: 'row' });
    expect(resolveValue([{ path: 'name' }, 'x'], ctx)).to.deep.equal(['row', 'x']);
    expect(bindingPath({ path: 'ok' }, ctx)).to.equal('/rows/0/ok');
    expect(bindingPath({ path: '/abs' }, ctx)).to.equal('/abs');
    expect(bindingPath({ path: 'ok' }, {})).to.equal(undefined);
  });

  it('evaluates the supported functions', () => {
    const ctx = { model };
    const draft = (key) => ({ path: `/tiles/root/draft/${key}` });
    expect(resolveValue(call('fallback', { value: draft('none'), defaultValue: 480 }), ctx)).to.equal(480);
    expect(resolveValue(call('required', { value: '' }), ctx)).to.equal(false);
    expect(resolveValue(call('equals', { value: draft('title'), to: 'Hero' }), ctx)).to.equal(true);
    expect(resolveValue(call('not', { value: true }), ctx)).to.equal(false);
    expect(resolveValue(call('or', { values: [false, draft('count')] }), ctx)).to.equal(true);
    expect(resolveValue(call('and', { values: [true, 0] }), ctx)).to.equal(false);
    expect(resolveValue(call('count', { value: draft('items') }), ctx)).to.equal(2);
    expect(resolveValue(call('gte', { value: draft('count'), bound: 3 }), ctx)).to.equal(true);
    expect(resolveValue(call('lte', { value: '4', bound: 3 }), ctx)).to.equal(false);
    expect(resolveValue(call('matches', { value: 'abc', pattern: '^a' }), ctx)).to.equal(true);
    expect(resolveValue(call('matches', { value: 'aaaa', pattern: '(a+)+$' }), ctx)).to.equal(false);
    expect(resolveValue(call('stringify', { value: { a: 1 } }), ctx)).to.equal('{"a":1}');
    expect(resolveValue(call('template', {
      pattern: '{n, plural, =0 {None} one {# item} other {# items}}', value: { n: draft('count') },
    }), ctx)).to.equal('3 items');
  });

  it('pipes values through steps and evaluates only the chosen branch', () => {
    const ctx = { model };
    expect(resolveValue(call('pipe', {
      value: { path: '/tiles/root/draft/items' },
      steps: [call('count'), call('template', { pattern: 'Found {value}' })],
    }), ctx)).to.equal('Found 2');
    expect(resolveValue(call('branch', {
      value: 3,
      cases: [[call('gte', { bound: 10 }), 'many'], [call('gte', { bound: 1 }), 'some'], ['default', 'none']],
    }), ctx)).to.equal('some');
    expect(resolveValue(call('branch', {
      cases: [[false, call('unknown')], ['default', 'ok']],
    }), ctx)).to.equal('ok');
  });

  it('drops unresolvable props and keeps actions and unknown calls raw', () => {
    const props = resolveProps({
      title: { path: '/tiles/root/draft/title' },
      bad: call('count', { value: call('unknown') }),
      value: call('formatCurrency', { value: 1 }),
      action: call('setValue', { path: '/x' }),
      visible: false,
    }, { model });
    expect(props).to.deep.equal({ title: 'Hero', value: call('formatCurrency', { value: 1 }) });
  });

  it('keeps a component visible when its expression is invalid', () => {
    expect(isVisible(undefined, {})).to.equal(true);
    expect(isVisible(false, {})).to.equal(false);
    expect(isVisible({ path: '/tiles/root/draft/none' }, { model })).to.equal(false);
    expect(isVisible(call('gte', { value: 3, bound: 1 }), {})).to.equal(true);
    [null, 'false', 0, call('unknown')].forEach((value) => {
      expect(isVisible(value, {})).to.equal(true);
    });
  });

  it('only allows writes under declared writable paths', () => {
    const writablePaths = collectWritablePaths([{ writablePaths: ['/tiles/root/draft', 'rel', 4] }]);
    expect(writablePaths).to.deep.equal(['/tiles/root/draft']);
    expect(isWritable({ path: '/tiles/root/draft/items/0/ok', writablePaths })).to.equal(true);
    expect(isWritable({ path: '/tiles/root/draftX', writablePaths })).to.equal(false);
    expect(isWritable({ path: '/context/user', writablePaths: ['/'] })).to.equal(false);
    expect(isWritable({ path: '/tiles/root/draft/computed/x', writablePaths })).to.equal(false);
  });
});

describe('chat-ao template', () => {
  it('formats placeholders, plurals and selects and degrades invalid patterns to empty', () => {
    expect(formatTemplate({ pattern: 'Hi {value}', value: 1200 })).to.equal('Hi 1,200');
    expect(formatTemplate({ pattern: '{n, plural, one {# fragment} other {# fragments}}', value: { n: 1 } }))
      .to.equal('1 fragment');
    expect(formatTemplate({ pattern: '{s, select, ok {Fine} other {Check}}', value: { s: 'ok' } }))
      .to.equal('Fine');
    expect(formatTemplate({ pattern: 'Broken {value', value: 1 })).to.equal('');
    expect(formatTemplate({ pattern: 42 })).to.equal('');
  });
});

describe('chat-ao actions', () => {
  it('recognises supported call and event actions', () => {
    expect(isSupportedAction(call('sendToChat', {}))).to.equal(true);
    expect(isSupportedAction(call('eval', {}))).to.equal(false);
    expect(isSupportedAction({ event: { name: 'refresh' } })).to.equal(true);
    expect(isSupportedAction({ event: {} })).to.equal(false);
  });

  it('allowlists openUrl targets', () => {
    expect(isAllowedUrl('https://experience.adobe.com/#/x')).to.equal(true);
    expect(isAllowedUrl('https://author-p1-e2.adobeaemcloud.com/ui')).to.equal(true);
    expect(isAllowedUrl('http://experience.adobe.com')).to.equal(false);
    expect(isAllowedUrl('https://evil.example.com')).to.equal(false);
  });

  it('resolves args at click time and routes them to the context', () => {
    const writes = [];
    const emitted = [];
    const ctx = {
      model: { picks: [1, 2] },
      scopePath: '/rows/0',
      setValue: (entry) => writes.push(entry),
      emit: (entry) => emitted.push(entry),
    };
    runAction({ action: call('setValue', { path: '/flag', value: true }), ctx });
    runAction({
      action: call('sendToChat', {
        message: call('template', { pattern: 'Apply {value}', value: call('stringify', { value: { path: '/picks' } }) }),
      }),
      ctx,
    });
    runAction({ action: call('sendToChat', { message: '  ' }), ctx });
    runAction({ action: { event: { name: 'loadMore', context: { after: { path: '/picks/1' } } } }, ctx });
    expect(writes).to.deep.equal([{ path: '/flag', value: true }]);
    expect(emitted).to.deep.equal([
      { name: 'sendToChat', message: 'Apply [1,2]' },
      { name: 'loadMore', context: { after: 2 } },
    ]);
  });
});
