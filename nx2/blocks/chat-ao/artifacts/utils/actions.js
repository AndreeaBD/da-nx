import { isCall, resolveValue } from './data-layer.js';

const ALLOWED_URL_HOSTS = [
  /^experience(-stage|-qa)?\.adobe\.com$/,
  /^[a-z0-9-]+\.adobeaemcloud\.com$/,
  /^da\.live$/,
];

export const SUPPORTED_ACTIONS = Object.freeze(['setValue', 'sendToChat', 'openUrl', 'copyToClipboard']);

export function isAllowedUrl(href) {
  try {
    const url = new URL(href);
    return url.protocol === 'https:' && ALLOWED_URL_HOSTS.some((re) => re.test(url.hostname));
  } catch {
    return false;
  }
}

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

export function isSupportedAction(action) {
  if (isCall(action)) return SUPPORTED_ACTIONS.includes(action.call);
  return isRecord(action?.event) && typeof action.event.name === 'string' && !!action.event.name;
}

const HANDLERS = {
  setValue: ({ args, ctx }) => ctx.setValue?.({ path: args.path, value: args.value }),
  sendToChat: ({ args, ctx }) => {
    if (typeof args.message !== 'string' || !args.message.trim()) return;
    ctx.emit?.({ name: 'sendToChat', message: args.message });
  },
  openUrl: ({ args }) => {
    if (!isAllowedUrl(args.url)) return;
    window.open(args.url, '_blank', 'noopener,noreferrer');
  },
  copyToClipboard: ({ args }) => {
    const text = typeof args.value === 'string' ? args.value : JSON.stringify(args.value ?? '');
    navigator.clipboard?.writeText(text).catch(() => {});
  },
};

/**
 * Runs a component action. `{call, args}` actions resolve their args now, against the
 * current model and row scope; `{event: {name, context}}` actions are forwarded to the host.
 */
export function runAction({ action, ctx }) {
  if (isCall(action)) {
    const handler = HANDLERS[action.call];
    if (!handler) return;
    const args = resolveValue(action.args ?? {}, ctx);
    handler({ args: isRecord(args) ? args : {}, ctx });
    return;
  }
  if (!isSupportedAction(action)) return;
  const context = resolveValue(action.event.context ?? {}, ctx);
  ctx.emit?.({ name: action.event.name, context });
}
