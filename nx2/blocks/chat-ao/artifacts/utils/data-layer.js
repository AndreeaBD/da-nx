import { formatTemplate } from './template.js';

const NO_VALUE = Symbol('no-value');
const MAX_MATCH_INPUT = 2000;
const MAX_MATCH_PATTERN = 200;
// Nested quantifiers like (a+)+ are the classic catastrophic-backtracking shape.
const UNSAFE_PATTERN = /\([^)]*[+*][^)]*\)[+*{]/;

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

export const isBinding = (value) => isRecord(value)
  && typeof value.path === 'string' && Object.keys(value).length === 1;

export const isCall = (value) => isRecord(value) && typeof value.call === 'string'
  && Object.keys(value).every((key) => key === 'call' || key === 'args');

export function decodePointer(path) {
  if (typeof path !== 'string') return null;
  if (path === '' || path === '/') return [];
  const trimmed = path.startsWith('/') ? path.slice(1) : path;
  const segments = trimmed.split('/');
  if (segments.some((s) => /~[^01]|~$/.test(s))) return null;
  return segments.map((s) => s.replace(/~1/g, '/').replace(/~0/g, '~'));
}

export function getAt(source, path) {
  const segments = decodePointer(path);
  if (!segments) return undefined;
  return segments.reduce((node, key) => {
    if (node === null || typeof node !== 'object' || !Object.hasOwn(node, key)) return undefined;
    return node[key];
  }, source);
}

export function setAt(source, path, value) {
  const segments = decodePointer(path);
  if (!segments?.length) return source;
  const [key, ...rest] = segments;
  const base = isRecord(source) || Array.isArray(source) ? source : {};
  const current = Object.hasOwn(base, key) ? base[key] : undefined;
  const next = rest.length ? setAt(current, `/${rest.join('/')}`, value) : value;
  if (Array.isArray(base)) {
    const copy = [...base];
    copy[Number(key)] = next;
    return copy;
  }
  return { ...base, [key]: next };
}

const toNumber = (value) => (typeof value === 'number' ? value : Number(value));

function safeMatches({ value, pattern }) {
  if (typeof value !== 'string' || typeof pattern !== 'string') return false;
  if (value.length > MAX_MATCH_INPUT || pattern.length > MAX_MATCH_PATTERN
    || UNSAFE_PATTERN.test(pattern)) return false;
  try {
    return new RegExp(pattern).test(value);
  } catch {
    return false;
  }
}

function count({ value }) {
  if (Array.isArray(value) || typeof value === 'string') return value.length;
  if (isRecord(value)) return Object.keys(value).length;
  return 0;
}

function stringify({ value }) {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value);
  } catch {
    return '';
  }
}

// Pure functions receive resolved args.
const PURE_FUNCTIONS = {
  fallback: ({ value, defaultValue }) => value ?? defaultValue,
  required: ({ value }) => value !== undefined && value !== null && value !== '',
  template: ({ pattern, value }) => formatTemplate({ pattern, value }),
  equals: ({ value, to }) => value === to,
  not: ({ value }) => !value,
  or: ({ values }) => Array.isArray(values) && values.some(Boolean),
  and: ({ values }) => Array.isArray(values) && values.every(Boolean),
  count,
  gte: ({ value, bound }) => toNumber(value) >= toNumber(bound),
  lte: ({ value, bound }) => toNumber(value) <= toNumber(bound),
  matches: safeMatches,
  stringify,
};

export const SUPPORTED_FUNCTIONS = Object.freeze([...Object.keys(PURE_FUNCTIONS), 'pipe', 'branch']);

// eslint-disable-next-line no-use-before-define
const evaluate = (value, ctx) => resolveValue(value, ctx);

function evaluateCall(callExpr, ctx, injected = NO_VALUE) {
  const rawArgs = isRecord(callExpr.args) ? callExpr.args : {};
  // eslint-disable-next-line no-use-before-define
  const lazy = LAZY_FUNCTIONS[callExpr.call];
  if (lazy) return lazy({ rawArgs, ctx, injected });
  const fn = PURE_FUNCTIONS[callExpr.call];
  if (!fn) throw new Error(`Unsupported function: ${callExpr.call}`);
  const args = Object.fromEntries(Object.entries(rawArgs).map(([k, v]) => [k, evaluate(v, ctx)]));
  if (injected !== NO_VALUE && !Object.hasOwn(rawArgs, 'value')) args.value = injected;
  return fn(args);
}

const LAZY_FUNCTIONS = {
  // Only the selected case's result is evaluated.
  branch: ({ rawArgs, ctx, injected }) => {
    const subject = Object.hasOwn(rawArgs, 'value') ? evaluate(rawArgs.value, ctx) : injected;
    const cases = Array.isArray(rawArgs.cases) ? rawArgs.cases : [];
    const match = cases.find((entry) => {
      if (!Array.isArray(entry) || entry.length < 2) return false;
      const [condition] = entry;
      if (condition === 'default') return true;
      if (isCall(condition)) return Boolean(evaluateCall(condition, ctx, subject));
      return Boolean(evaluate(condition, ctx));
    });
    return match ? evaluate(match[1], ctx) : undefined;
  },
  pipe: ({ rawArgs, ctx, injected }) => {
    const seed = Object.hasOwn(rawArgs, 'value') ? evaluate(rawArgs.value, ctx) : injected;
    const steps = Array.isArray(rawArgs.steps) ? rawArgs.steps : [];
    return steps.reduce((acc, step) => (isCall(step)
      ? evaluateCall(step, ctx, acc)
      : evaluate(step, ctx)), seed === NO_VALUE ? undefined : seed);
  },
};

/**
 * Resolves `{path}` bindings and `{call, args}` expressions to literal values.
 * Absolute paths read `ctx.model`; relative paths read the innermost Repeater row (`ctx.scope`).
 */
export function resolveValue(value, ctx = {}) {
  if (isBinding(value)) {
    if (value.path.startsWith('/')) return getAt(ctx.model, value.path);
    if (value.path === '' || value.path === '.') return ctx.scope;
    return getAt(ctx.scope, value.path);
  }
  if (isCall(value)) return evaluateCall(value, ctx);
  if (Array.isArray(value)) return value.map((item) => evaluate(item, ctx));
  if (isRecord(value)) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, evaluate(v, ctx)]));
  }
  return value;
}

// Absolute model path for a binding, so writes from inside a Repeater row land on the row item.
export function bindingPath(binding, ctx = {}) {
  if (!isBinding(binding)) return undefined;
  if (binding.path.startsWith('/')) return binding.path;
  if (typeof ctx.scopePath !== 'string') return undefined;
  if (binding.path === '' || binding.path === '.') return ctx.scopePath;
  return `${ctx.scopePath}/${binding.path}`;
}

export function safeResolve(value, ctx) {
  try {
    return resolveValue(value, ctx);
  } catch {
    return undefined;
  }
}

// An expression that can't be evaluated leaves the component visible.
export function isVisible(visible, ctx) {
  if (visible === undefined) return true;
  if (typeof visible === 'boolean') return visible;
  if (!isBinding(visible) && !isCall(visible)) return true;
  try {
    return Boolean(resolveValue(visible, ctx));
  } catch {
    return true;
  }
}

// Props a component evaluates itself rather than receiving as literals.
const UNRESOLVED_PROPS = new Set(['action', 'visible', 'writablePaths']);

// A top-level call the resolver doesn't know keeps its shape with resolved args, so a component
// that formats it itself (MetricCard's formatCurrency) still can, and the rest fall back.
function resolveProp(value, ctx) {
  if (!isCall(value) || SUPPORTED_FUNCTIONS.includes(value.call)) return safeResolve(value, ctx);
  if (!isRecord(value.args)) return value;
  return { ...value, args: safeResolve(value.args, ctx) ?? value.args };
}

export function resolveProps(props, ctx) {
  return Object.fromEntries(Object.entries(props)
    .filter(([key]) => !UNRESOLVED_PROPS.has(key))
    .map(([key, value]) => [key, resolveProp(value, ctx)])
    .filter(([, value]) => value !== undefined));
}

export function isWritable({ path, writablePaths }) {
  if (typeof path !== 'string' || !path.startsWith('/')) return false;
  if (path.startsWith('/context') || /\/computed(\/|$)/.test(path)) return false;
  return (writablePaths ?? []).some((allowed) => path === allowed || path.startsWith(`${allowed}/`));
}

export function collectWritablePaths(records) {
  return (records ?? []).flatMap((record) => (Array.isArray(record?.writablePaths)
    ? record.writablePaths.filter((p) => typeof p === 'string' && p.startsWith('/'))
    : []));
}
