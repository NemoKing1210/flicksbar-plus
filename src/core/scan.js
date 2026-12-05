import { emit } from './bus.js';
import { NAVIGATION_POLL_MS, SCAN_DEBOUNCE_MS } from './constants.js';
import { debounce, isOwnNode } from '../utils/dom.js';

/**
 * One MutationObserver for the whole page plus a navigation watcher.
 *
 * Kinopoisk re-renders client-side and may replace the title block at any
 * time, so features are simply asked to re-sync after a debounced mutation or
 * an SPA URL change. Mutations caused by our own UI are ignored.
 */

/** @type {MutationObserver | null} */
let observer = null;
let lastHref = '';
/** @type {ReturnType<typeof setInterval> | 0} */
let poll = 0;
let hooksInstalled = false;
/** @type {Array<[string, Function]>} */
let originalHistoryMethods = [];
/** @type {(() => void) | null} */
let checkNavigation = null;

function isOwnRecord(record) {
  if (record.type === 'childList') {
    const nodes = [...(record.addedNodes || []), ...(record.removedNodes || [])];
    if (!nodes.length) return false;
    return nodes.every((node) => {
      if (node?.nodeType === 1) return isOwnNode(node);
      return Boolean(node?.parentElement && isOwnNode(node));
    });
  }
  return Boolean(record.target && isOwnNode(record.target));
}

export function startScanning() {
  if (observer || typeof MutationObserver === 'undefined' || !document.documentElement) return;

  const rescan = debounce(() => emit('scan', document), SCAN_DEBOUNCE_MS);
  observer = new MutationObserver((records) => {
    if (records.some((record) => !isOwnRecord(record))) rescan();
  });
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'hidden', 'style', 'data-test-id', 'data-tid'],
  });
}

export function scanNow() {
  emit('scan', document);
}

export function startNavigationWatch() {
  if (hooksInstalled) return;
  hooksInstalled = true;
  lastHref = location.href;

  const check = () => {
    const href = location.href;
    if (href === lastHref) return;
    lastHref = href;
    emit('navigate', href);
  };
  checkNavigation = check;

  originalHistoryMethods = ['pushState', 'replaceState'].map((name) => {
    const original = history[name];
    history[name] = function patched(...args) {
      const result = original.apply(this, args);
      check();
      return result;
    };
    return [name, original];
  });

  globalThis.addEventListener?.('popstate', check);
  globalThis.addEventListener?.('hashchange', check);
  poll = setInterval(check, NAVIGATION_POLL_MS);
  poll?.unref?.();
}

export function stopNavigationWatch() {
  if (!hooksInstalled) return;
  hooksInstalled = false;

  for (const [name, original] of originalHistoryMethods) history[name] = original;
  originalHistoryMethods = [];
  if (checkNavigation) {
    globalThis.removeEventListener?.('popstate', checkNavigation);
    globalThis.removeEventListener?.('hashchange', checkNavigation);
    checkNavigation = null;
  }
  if (poll) clearInterval(poll);
  poll = 0;
}
