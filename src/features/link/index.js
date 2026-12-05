import { emit, on } from '../../core/bus.js';
import { DEFAULT_TARGET } from '../../core/constants.js';
import { Codes, logError } from '../../core/debug.js';
import { registerFeature } from '../../core/features.js';
import { field } from '../../core/schema.js';
import { getFeatureSettings } from '../../core/settings.js';
import { el, isLive } from '../../utils/dom.js';
import { createLinkGroup, findMount } from './button.js';
import { resolveLinkState } from './state.js';

/**
 * The mirror link feature: one anchor on a Kinopoisk title page whose href is
 * the current URL with the origin replaced by the configured mirror.
 */

/** @type {ReturnType<typeof createLinkGroup> | null} */
let group = null;
/** @type {HTMLElement | null} */
let floatRoot = null;

function removeButton() {
  group?.node.remove();
  floatRoot?.remove();
  group = null;
  floatRoot = null;
}

function ensureGroup(state) {
  if (isLive(group?.node)) return group;
  group?.node.remove();
  group = createLinkGroup({
    href: state.href,
    host: state.host,
    openInNewTab: state.openInNewTab,
    showSettings: state.showSettings,
    onSettings: () => emit('panel:open'),
  });
  return group;
}

function placeInline(mount, node) {
  // The modern Kinopoisk button row keeps every action as a flex child, so the
  // mirror group goes inside it and lines up with the native buttons.
  if (mount.inside) {
    if (node.parentElement !== mount.anchor) mount.anchor.append(node);
    return true;
  }

  const parent = mount.anchor.parentElement;
  if (!parent) return false;
  if (mount.anchor.nextSibling !== node) parent.insertBefore(node, mount.anchor.nextSibling);
  return true;
}

function ensureFloatRoot() {
  if (isLive(floatRoot)) return floatRoot;
  // `document-start` can run before <body> exists; a div appended to <html>
  // would be invalid, so wait for the next scan.
  const host = document.body;
  if (!host) return null;
  floatRoot?.remove();
  floatRoot = el('div', 'fp-link-float');
  host.append(floatRoot);
  return floatRoot;
}

function render(state) {
  const mount = findMount(document, { placement: state.placement });

  // An explicit "inline" choice with no known anchor means no button at all.
  if (!mount) {
    removeButton();
    return;
  }

  const node = ensureGroup(state);
  let mode = mount.mode;

  if (mode === 'inline') {
    const placed = placeInline(mount, node.node);
    if (!placed) {
      if (state.placement === 'inline') {
        removeButton();
        return;
      }
      mode = 'floating';
    }
  }

  if (mode === 'inline') {
    floatRoot?.remove();
    floatRoot = null;
    node.node.classList.add('fp-link-group--inline');
    node.node.classList.remove('fp-link-group--floating');
    node.node.classList.toggle('fp-link-group--inside', Boolean(mount.inside));
    node.node.setAttribute('data-fp-placement', 'inline');
  } else {
    const root = ensureFloatRoot();
    if (!root) {
      removeButton();
      return;
    }
    if (node.node.parentElement !== root) root.append(node.node);
    node.node.classList.remove('fp-link-group--inline', 'fp-link-group--inside');
    node.node.classList.add('fp-link-group--floating');
    node.node.setAttribute('data-fp-placement', 'floating');
  }

  node.update({
    href: state.href,
    host: state.host,
    openInNewTab: state.openInNewTab,
    showSettings: state.showSettings,
  });
}

function sync() {
  let state = null;
  try {
    state = resolveLinkState(getFeatureSettings('link'), location.href);
  } catch (error) {
    logError(Codes.LINK_APPLY, 'could not resolve the link state', { error });
  }

  if (!state) {
    removeButton();
    return;
  }

  try {
    render(state);
  } catch (error) {
    logError(Codes.LINK_RENDER, 'could not render the mirror button', { error });
    removeButton();
  }
}

registerFeature({
  id: 'link',
  order: 20,
  fields: {
    enabled: field.bool(true),
    target: field.origin(DEFAULT_TARGET),
    openInNewTab: field.bool(true),
    placement: field.enum(['auto', 'inline', 'floating'], 'auto'),
    showSettingsButton: field.bool(true),
  },

  init() {
    on('locale', sync);
  },

  apply() {
    sync();
  },

  scan() {
    sync();
  },

  navigate() {
    sync();
  },
});
