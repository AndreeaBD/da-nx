import { html, nothing } from 'da-lit';
import { isSafeHref } from '../../../chat/utils/links.js';
import { isSupportedAction, runAction } from './actions.js';
import { createIcon, hasIcon } from './icons.js';

/** Shared Button/ActionButton markup: a link when `href` is set, otherwise an action button. */
export function renderButton({
  className, label, ariaLabel, icon, href, openInNewTab = true, action, isDisabled = false,
  tooltip, dataset = {},
}, ctx) {
  const text = typeof label === 'string' ? label : '';
  if ((!text.trim() && !hasIcon(icon)) || (icon !== undefined && !hasIcon(icon))) {
    throw new Error('Unsupported button content.');
  }
  if (href !== undefined && !isSafeHref(href)) throw new Error('Unsupported button link.');
  if (href === undefined && action !== undefined && !isSupportedAction(action)) {
    throw new Error('Unsupported button action.');
  }
  const name = (typeof ariaLabel === 'string' && ariaLabel) || (icon && !text ? icon : nothing);
  const title = typeof tooltip === 'string' && tooltip ? tooltip : nothing;
  const iconEl = icon ? createIcon(icon, { size: 18 }) : nothing;
  const body = html`${iconEl}${text ? html`<span class="ui-artifact-button-label">${text}</span>` : nothing}`;
  if (href !== undefined && !isDisabled) {
    return html`<a class=${className} href=${href} target=${openInNewTab ? '_blank' : '_self'}
      rel="noopener noreferrer" aria-label=${name} title=${title}
      data-variant=${dataset.variant ?? nothing} data-fill=${dataset.fill ?? nothing}>${body}</a>`;
  }
  const onClick = () => { if (action !== undefined) runAction({ action, ctx }); };
  return html`<button type="button" class=${className} ?disabled=${!!isDisabled}
    aria-label=${name} title=${title} @click=${onClick}
    data-variant=${dataset.variant ?? nothing} data-fill=${dataset.fill ?? nothing}>${body}</button>`;
}
