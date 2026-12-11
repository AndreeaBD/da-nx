const pluralRules = new Intl.PluralRules('en-US');

function findClosing(pattern, start) {
  let depth = 0;
  for (let i = start; i < pattern.length; i += 1) {
    if (pattern[i] === '{') depth += 1;
    if (pattern[i] === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function parseCases(body) {
  const cases = new Map();
  let rest = body.trim();
  while (rest) {
    const open = rest.indexOf('{');
    if (open < 0) break;
    const key = rest.slice(0, open).trim();
    const close = findClosing(rest, open);
    if (!key || close < 0) return null;
    cases.set(key, rest.slice(open + 1, close));
    rest = rest.slice(close + 1).trim();
  }
  return cases;
}

const display = (value) => {
  if (value === undefined || value === null) return '';
  if (typeof value === 'number') return value.toLocaleString('en-US');
  return typeof value === 'object' ? '' : String(value);
};

// eslint-disable-next-line no-use-before-define
const format = (pattern, values) => formatPattern(pattern, values);

function formatArgument(argument, values) {
  const [name, type, ...restParts] = argument.split(',');
  const key = name.trim();
  const value = values[key];
  if (type === undefined) return display(value);
  const cases = parseCases(restParts.join(','));
  if (!cases) throw new Error('Invalid template');
  const kind = type.trim();
  if (kind === 'plural') {
    const n = Number(value);
    const chosen = cases.get(`=${n}`) ?? cases.get(pluralRules.select(n)) ?? cases.get('other') ?? '';
    return format(chosen, values).replaceAll('\u0000', display(n));
  }
  if (kind === 'select') {
    return format(cases.get(String(value)) ?? cases.get('other') ?? '', values);
  }
  throw new Error('Invalid template');
}

function formatPattern(pattern, values) {
  let out = '';
  let i = 0;
  while (i < pattern.length) {
    const ch = pattern[i];
    if (ch === '{') {
      const close = findClosing(pattern, i);
      if (close < 0) throw new Error('Invalid template');
      out += formatArgument(pattern.slice(i + 1, close), values);
      i = close + 1;
    } else {
      // `#` inside a plural case is the formatted count; mark it and fill it in afterwards.
      out += ch === '#' ? '\u0000' : ch;
      i += 1;
    }
  }
  return out;
}

/**
 * ICU MessageFormat subset: `{name}`, `{name, plural, =0 {…} one {# …} other {# …}}`
 * and `{name, select, …}`. A plain-object value supplies named placeholders;
 * anything else is `{value}`. Invalid patterns format to ''.
 */
export function formatTemplate({ pattern, value }) {
  if (typeof pattern !== 'string') return '';
  const values = value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value
    : { value };
  try {
    return formatPattern(pattern, values).replaceAll('\u0000', '#');
  } catch {
    return '';
  }
}
