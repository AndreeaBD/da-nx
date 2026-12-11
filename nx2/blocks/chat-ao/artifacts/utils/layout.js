const JUSTIFY = new Set(['start', 'center', 'end', 'space-between', 'space-around', 'space-evenly', 'stretch', 'normal']);
const ALIGN = new Set(['start', 'end', 'center', 'baseline', 'stretch']);
const WRAP = new Set(['nowrap', 'wrap', 'wrap-reverse']);
const FLEX = new Set(['none', 'grow']);
const OVERFLOW = new Set(['auto', 'clip', 'hidden', 'scroll', 'visible']);
const BORDER_WIDTHS = new Set([0, 1, 2, 4]);
const RADII = {
  none: '0',
  sm: 'var(--s2-corner-radius-100)',
  md: 'var(--s2-corner-radius-300)',
  lg: 'var(--s2-corner-radius-500)',
  xl: 'var(--s2-corner-radius-700)',
  full: '9999px',
  pill: '9999px',
};
const BORDER_COLORS = {
  'gray-200': 'var(--s2-gray-200)',
  'gray-300': 'var(--s2-gray-300)',
  negative: 'var(--s2-red-900)',
  'blue-900': 'var(--s2-blue-900)',
  disabled: 'var(--s2-gray-200)',
};
// Families without an S2 token in nx2 map to their nearest hue.
const SUBTLE_HUES = {
  blue: 'blue',
  celery: 'green',
  chartreuse: 'green',
  cinnamon: 'orange',
  cyan: 'cyan',
  fuchsia: 'pink',
  green: 'green',
  indigo: 'indigo',
  magenta: 'pink',
  orange: 'orange',
  pink: 'pink',
  purple: 'purple',
  red: 'red',
  seafoam: 'seafoam',
  turquoise: 'turquoise',
  yellow: 'yellow',
};
const STYLE_KEYS = new Set([
  'flex', 'flexGrow', 'flexShrink', 'flexBasis', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight',
  'width', 'height', 'overflow', 'alignSelf', 'textAlign',
]);
const UNITLESS = new Set(['flex', 'flexGrow', 'flexShrink']);
const SAFE_CSS_VALUE = /^[\w.%\s-]{1,40}$/;

const kebab = (key) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

function length(value) {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 4096) return `${value}px`;
  if (typeof value === 'string' && /^\d{1,4}(\.\d+)?(px|%|rem|em)?$/.test(value)) {
    return /\d$/.test(value) ? `${value}px` : value;
  }
  return undefined;
}

function background(value) {
  if (value === 'transparent') return 'transparent';
  if (/^gray-(50|75|100|200)$/.test(value)) return `var(--s2-${value})`;
  const hue = SUBTLE_HUES[/^([a-z]+)-subtle$/.exec(value ?? '')?.[1]];
  return hue ? `var(--s2-${hue}-100)` : undefined;
}

function customStyle(style) {
  if (!style || typeof style !== 'object' || Array.isArray(style)) return [];
  return Object.entries(style).flatMap(([key, value]) => {
    if (!STYLE_KEYS.has(key)) return [];
    if (typeof value === 'number' && Number.isFinite(value)) {
      return [`${kebab(key)}:${UNITLESS.has(key) ? value : `${value}px`}`];
    }
    return typeof value === 'string' && SAFE_CSS_VALUE.test(value) ? [`${kebab(key)}:${value}`] : [];
  });
}

/** Maps the catalog's Row/Column layout props to an inline style; unknown values are ignored. */
export function layoutStyle({
  width, height, gap, padding, margin, justify, align, wrap, flex, borderWidth,
  borderRadius, borderColor, overflow, backgroundColor, style,
}) {
  const declarations = [
    length(width) && `width:${length(width)}`,
    length(height) && `height:${length(height)}`,
    length(gap) && `gap:${length(gap)}`,
    length(padding) && `padding:${length(padding)}`,
    length(margin) && `margin:${length(margin)}`,
    JUSTIFY.has(justify) && `justify-content:${justify}`,
    ALIGN.has(align) && `align-items:${align}`,
    WRAP.has(wrap) && `flex-wrap:${wrap}`,
    FLEX.has(flex) && `flex:${flex === 'grow' ? '1 1 0%' : 'none'}`,
    OVERFLOW.has(overflow) && `overflow:${overflow}`,
    BORDER_WIDTHS.has(borderWidth) && `border:${borderWidth}px solid ${BORDER_COLORS[borderColor] ?? 'var(--s2-gray-200)'}`,
    !BORDER_WIDTHS.has(borderWidth) && BORDER_COLORS[borderColor] && `border:1px solid ${BORDER_COLORS[borderColor]}`,
    RADII[borderRadius] && `border-radius:${RADII[borderRadius]}`,
    background(backgroundColor) && `background:${background(backgroundColor)}`,
    ...customStyle(style),
  ].filter(Boolean);
  return declarations.length ? declarations.join(';') : undefined;
}
