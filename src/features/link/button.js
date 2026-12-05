import { MOUNT_TARGETS } from '../../core/constants.js';
import { t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { el } from '../../utils/dom.js';

/**
 * The injected UI: a prominent mirror link plus an optional settings gear.
 * The group is created once and updated in place, so a re-render never moves
 * focus or duplicates nodes.
 *
 * @param {{
 *   href: string,
 *   host: string,
 *   openInNewTab: boolean,
 *   showSettings: boolean,
 *   onSettings?: () => void,
 * }} initial
 */
export function createLinkGroup(initial) {
  const node = el('div', 'fp-link-group');

  const link = el('a', 'fp-link');
  const linkIcon = iconNode('play', 24);
  const text = el('span', 'fp-link__text');
  if (linkIcon) link.append(linkIcon);
  link.append(text);

  const gear = el('button', 'fp-link__gear');
  gear.type = 'button';
  const gearIcon = iconNode('settings', 24);
  if (gearIcon) gear.append(gearIcon);
  gear.addEventListener('click', (event) => {
    event.preventDefault?.();
    event.stopPropagation?.();
    state.onSettings?.();
  });

  node.append(link, gear);

  let state = { ...initial };

  function apply() {
    link.setAttribute('href', state.href);
    link.setAttribute('rel', 'noopener noreferrer');
    if (state.openInNewTab) link.setAttribute('target', '_blank');
    else link.removeAttribute('target');

    const host = state.host || '';
    text.textContent = t('button.watch');
    link.setAttribute('title', t('panel.hint'));
    link.setAttribute('aria-label', t('button.linkTitle', { host }));

    gear.hidden = !state.showSettings;
    // With the gear visible the two controls read as one segmented pill; the
    // CSS needs the class to drop the gap and merge the corners.
    node.classList.toggle('fp-link-group--split', Boolean(state.showSettings));
    gear.setAttribute('aria-label', t('button.settings'));
  }

  apply();

  /** Merge new options and refresh the DOM. */
  function update(next = {}) {
    state = { ...state, ...next };
    apply();
    return state;
  }

  return { node, link, gear, text, update, get options() { return state; } };
}

/**
 * A visible element matching one of the known Kinopoisk action containers,
 * falling back to the title heading. Returns `null` when the placement is
 * explicitly inline and nothing can host the button.
 *
 * `inside` means the mirror group belongs as a child of the anchor (the
 * modern button row) rather than as a sibling inserted after it.
 *
 * @param {{ querySelector: (selector: string) => Element | null }} root
 * @param {{ placement?: 'auto' | 'inline' | 'floating', targets?: readonly { selector: string, inside?: boolean }[] }} [options]
 * @returns {{ mode: 'inline', anchor: Element, inside: boolean } | { mode: 'floating', anchor: null, inside: false } | null}
 */
export function findMount(root, { placement = 'auto', targets = MOUNT_TARGETS } = {}) {
  if (placement === 'floating') return { mode: 'floating', anchor: null, inside: false };

  for (const target of targets) {
    const node = safeQuery(root, target.selector);
    if (node && isVisible(node)) {
      return { mode: 'inline', anchor: node, inside: Boolean(target.inside) };
    }
  }

  const heading = safeQuery(root, 'h1');
  if (heading && isVisible(heading)) return { mode: 'inline', anchor: heading, inside: false };

  return placement === 'auto' ? { mode: 'floating', anchor: null, inside: false } : null;
}

function safeQuery(root, selector) {
  try {
    return root.querySelector(selector);
  } catch {
    return null;
  }
}

function isVisible(node) {
  if (node.hidden) return false;
  try {
    if (typeof node.getClientRects === 'function') return node.getClientRects().length > 0;
  } catch {
    /* detached or cross-document node: treat as usable */
  }
  return true;
}
