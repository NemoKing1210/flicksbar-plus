import { emit } from '../../core/bus.js';
import { REPO_URL, SCRIPT_VERSION } from '../../core/constants.js';
import { Codes, logError } from '../../core/debug.js';
import {
  getDefaults,
  lastPersistSucceeded,
  previewSettings,
  saveSettings,
  snapshotSettings,
} from '../../core/settings.js';
import { LOCALE_NATIVE_NAMES, t } from '../../i18n/index.js';
import { debounce, el } from '../../utils/dom.js';
import { normalizeOrigin } from '../../utils/url.js';
import { iconNode } from '../../ui/icons.js';
import { buildTargetUrl, titlePageOf } from '../link/url.js';
import {
  PANEL_WIDTH_DEFAULT,
  PANEL_WIDTH_MIN,
  clampPanelWidth,
  loadPanelWidth,
  maxPanelWidth,
  savePanelWidth,
} from './width.js';

/**
 * The settings panel: a full-height rail that slides in from the right and
 * pushes the page aside on wide screens. Edits are previewed on the real page
 * immediately; Save persists them, Cancel (or Escape) puts the snapshot taken
 * when the panel opened back on the page.
 *
 * The rail keeps its own vertical sections as tabs, like the youtube-plus
 * settings dock, so the controls stay short and the page remains visible while
 * a setting is changed. Its left edge is a drag handle: the rail can be widened
 * or narrowed, and the remembered width is applied to the page shift too.
 */

/** Matches the slide and page-padding transitions in panel.css. */
const CLOSE_MS = 280;
/** Free gap the page keeps beside the rail. */
const DOCK_GAP = 16;
/** Width change for one arrow key press on the resize handle. */
const RESIZE_STEP = 24;
const DOCK_CLASS = 'fp-settings-docked';
const RESIZING_CLASS = 'fp-resizing';

const TABS = [
  { id: 'link', icon: 'link', titleKey: 'panel.section.link' },
  { id: 'appearance', icon: 'settings', titleKey: 'panel.section.appearance' },
  { id: 'about', icon: 'info', titleKey: 'panel.section.about' },
];

/** @type {HTMLElement | null} */
let root = null;
/** @type {HTMLElement | null} */
let panel = null;
/** @type {HTMLElement | null} */
let bodyEl = null;
/** @type {HTMLElement | null} */
let contentTitle = null;
/** @type {Map<string, HTMLButtonElement>} */
let tabButtons = new Map();
/** @type {HTMLElement | null} */
let statusEl = null;
/** @type {HTMLElement | null} */
let errorEl = null;
/** @type {HTMLElement | null} */
let previewValueEl = null;
/** @type {HTMLButtonElement | null} */
let saveButton = null;
/** @type {Record<string, any> | null} */
let draft = null;
/** @type {Record<string, any> | null} */
let baseline = null;
/** @type {HTMLElement | null} */
let restoreFocus = null;
/** Last section the user looked at; kept across opens. */
let activeTab = 'link';
/** @type {{ root: HTMLElement, timer: ReturnType<typeof setTimeout> } | null} */
let closing = null;
/** @type {HTMLElement | null} */
let resizerEl = null;
/** The width the user last chose; survives a temporarily smaller viewport. */
let preferredWidth = PANEL_WIDTH_DEFAULT;
/** The width actually applied, clamped to the current viewport. */
let panelWidth = PANEL_WIDTH_DEFAULT;
/** Tears down an in-progress drag; set while the rail is open. */
let endDrag = null;

const schedulePreview = debounce(() => {
  if (draft) previewSettings(draft);
}, 80);

function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function row(label, hint, control, { stack = false } = {}) {
  const node = el('label', `fp-control${stack ? ' fp-control--stack' : ' fp-control--switch'}`);
  const text = el('span', 'fp-control__text');
  text.append(el('span', 'fp-control__label', label));
  if (hint) text.append(el('span', 'fp-control__hint', hint));
  node.append(text, control);
  return node;
}

/** A titled card that keeps related controls together. */
function group(titleKey, ...children) {
  const section = el('section', 'fp-group');
  section.append(el('h4', 'fp-group__title', t(titleKey)));
  const card = el('div', 'fp-group__card');
  card.append(...children);
  section.append(card);
  return section;
}

function switchControl(value, onChange, attrs) {
  const wrap = el('span', 'fp-switch');
  const input = el('input', 'fp-switch__input');
  input.type = 'checkbox';
  input.checked = Boolean(value);
  for (const [name, attribute] of Object.entries(attrs || {})) input.setAttribute(name, attribute);
  input.addEventListener('change', () => onChange(Boolean(input.checked)));
  const track = el('span', 'fp-switch__track');
  track.append(el('span', 'fp-switch__thumb'));
  wrap.append(input, track);
  return wrap;
}

function selectControl(value, options, onChange, attrs) {
  const select = el('select', 'fp-select');
  for (const [name, attribute] of Object.entries(attrs || {})) select.setAttribute(name, attribute);
  for (const option of options) {
    const node = el('option');
    node.value = option.value;
    node.textContent = option.label;
    select.append(node);
  }
  select.value = value;
  select.addEventListener('change', () => onChange(select.value));
  return select;
}

function updateDirty() {
  if (!statusEl || !draft || !baseline) return;
  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline);
  statusEl.classList.remove('is-error');
  statusEl.textContent = dirty ? t('panel.unsaved') : '';
  statusEl.hidden = !dirty;
}

function updatePreview() {
  if (!previewValueEl || !draft || previewValueEl.isConnected === false) return;
  clear(previewValueEl);

  const target = normalizeOrigin(draft.link.target);
  if (!target) {
    previewValueEl.textContent = t('panel.targetInvalid');
    return;
  }

  if (!titlePageOf(location.href)) {
    previewValueEl.textContent = t('panel.previewEmpty');
    return;
  }

  const href = buildTargetUrl(location.href, target);
  if (!href) {
    previewValueEl.textContent = t('panel.targetInvalid');
    return;
  }

  const link = el('a', 'fp-preview__link', href);
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  previewValueEl.append(link);
}

function targetField() {
  const block = el('div', 'fp-field');
  const input = el('input', 'fp-input');
  input.type = 'text';
  input.value = draft.link.target;
  input.spellcheck = false;
  input.autocomplete = 'off';
  input.setAttribute('inputmode', 'url');
  input.setAttribute('aria-describedby', 'fp-target-error');

  const validAtBuild = Boolean(normalizeOrigin(draft.link.target));
  input.setAttribute('aria-invalid', validAtBuild ? 'false' : 'true');

  block.append(row(t('panel.target'), t('panel.targetHint'), input, { stack: true }));

  errorEl = el('p', 'fp-error');
  errorEl.id = 'fp-target-error';
  errorEl.hidden = validAtBuild;
  errorEl.textContent = validAtBuild ? '' : t('panel.targetInvalid');
  block.append(errorEl);

  previewValueEl = el('span', 'fp-preview__value');
  const preview = el('div', 'fp-preview');
  preview.append(el('span', 'fp-preview__label', t('panel.preview')), previewValueEl);
  block.append(preview);

  if (saveButton) saveButton.disabled = !validAtBuild;

  input.addEventListener('input', () => {
    const normalized = normalizeOrigin(input.value);
    const valid = Boolean(normalized);

    draft.link.target = valid ? normalized : input.value;
    errorEl.hidden = valid;
    errorEl.textContent = valid ? '' : t('panel.targetInvalid');
    input.setAttribute('aria-invalid', valid ? 'false' : 'true');
    if (saveButton) saveButton.disabled = !valid;

    if (valid) schedulePreview();
    updatePreview();
    updateDirty();
  });

  return block;
}

function linkSection() {
  const node = el('div', 'fp-section');

  node.append(
    group(
      'panel.group.general',
      row(
        t('panel.enabled'),
        t('panel.enabledHint'),
        switchControl(draft.link.enabled, (value) => {
          draft.link.enabled = value;
          schedulePreview();
          updateDirty();
        }),
      ),
    ),
    group('panel.group.mirror', targetField()),
    group(
      'panel.group.behavior',
      row(
        t('panel.openInNewTab'),
        t('panel.openInNewTabHint'),
        switchControl(draft.link.openInNewTab, (value) => {
          draft.link.openInNewTab = value;
          schedulePreview();
          updatePreview();
          updateDirty();
        }),
      ),
      row(
        t('panel.placement'),
        t('panel.placementHint'),
        selectControl(
          draft.link.placement,
          [
            { value: 'auto', label: t('panel.placement.auto') },
            { value: 'inline', label: t('panel.placement.inline') },
            { value: 'floating', label: t('panel.placement.floating') },
          ],
          (value) => {
            draft.link.placement = value;
            schedulePreview();
            updateDirty();
          },
        ),
        { stack: true },
      ),
    ),
  );

  return node;
}

function interfaceSection() {
  const node = el('div', 'fp-section');
  const options = [
    { value: 'auto', label: t('panel.language.auto') },
    ...Object.entries(LOCALE_NATIVE_NAMES).map(([value, label]) => ({ value, label })),
  ];

  node.append(
    group(
      'panel.group.interface',
      row(
        t('panel.language'),
        t('panel.languageHint'),
        selectControl(
          draft.general.language,
          options,
          (value) => {
            draft.general.language = value;
            previewSettings(draft);
            renderAll();
            panel?.querySelector('[data-fp-language]')?.focus();
          },
          { 'data-fp-language': '' },
        ),
        { stack: true },
      ),
      row(
        t('panel.showSettingsButton'),
        t('panel.showSettingsButtonHint'),
        switchControl(draft.link.showSettingsButton, (value) => {
          draft.link.showSettingsButton = value;
          schedulePreview();
          updateDirty();
        }),
      ),
    ),
  );

  return node;
}

function aboutSection() {
  const node = el('div', 'fp-section');
  const card = el('div', 'fp-about');
  card.append(el('p', 'fp-about__version', t('panel.version', { version: SCRIPT_VERSION })));

  const source = el('a', 'fp-about__source', t('panel.source'));
  source.href = REPO_URL;
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  card.append(source);

  node.append(card);
  return node;
}

function renderActiveSection() {
  if (!bodyEl || !contentTitle) return;
  const tab = TABS.find((candidate) => candidate.id === activeTab) || TABS[0];
  contentTitle.textContent = t(tab.titleKey);
  clear(bodyEl);
  if (tab.id === 'link') bodyEl.append(linkSection());
  else if (tab.id === 'appearance') bodyEl.append(interfaceSection());
  else bodyEl.append(aboutSection());
  bodyEl.scrollTop = 0;
  updatePreview();
  updateDirty();
}

function activateTab(id) {
  if (!TABS.some((tab) => tab.id === id)) return;
  activeTab = id;
  for (const [tabId, button] of tabButtons) {
    const on = tabId === id;
    button.classList.toggle('is-active', on);
    if (on) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
  renderActiveSection();
}

function buildHeader() {
  const header = el('header', 'fp-panel__header');

  const titles = el('div', 'fp-panel__titles');
  const title = el('h2', 'fp-panel__title');
  title.id = 'fp-panel-title';
  title.append(
    el('span', 'fp-panel__title-text', t('panel.title')),
    el('span', 'fp-panel__version', `v${SCRIPT_VERSION}`),
  );
  titles.append(title, el('p', 'fp-panel__subtitle', t('panel.subtitle')));

  const close = el('button', 'fp-panel__close');
  close.type = 'button';
  close.setAttribute('aria-label', t('panel.close'));
  close.title = t('panel.close');
  const closeIcon = iconNode('close', 20);
  if (closeIcon) close.append(closeIcon);
  close.addEventListener('click', cancelSettings);

  header.append(titles, close);
  return header;
}

function buildTabs() {
  const nav = el('nav', 'fp-tabs');
  nav.setAttribute('aria-label', t('panel.tabs'));
  tabButtons = new Map();

  for (const tab of TABS) {
    const button = el('button', 'fp-tabs__button');
    button.type = 'button';
    button.dataset.fpTab = tab.id;
    button.setAttribute('aria-label', t(tab.titleKey));
    button.title = t(tab.titleKey);
    if (tab.id === activeTab) {
      button.classList.add('is-active');
      button.setAttribute('aria-current', 'true');
    }

    const glyph = el('span', 'fp-tabs__icon');
    const icon = iconNode(tab.icon, 18);
    if (icon) glyph.append(icon);
    button.append(glyph, el('span', 'fp-tabs__label', t(tab.titleKey)));
    button.addEventListener('click', () => activateTab(tab.id));
    tabButtons.set(tab.id, button);
    nav.append(button);
  }

  nav.addEventListener('keydown', (event) => {
    const buttons = [...tabButtons.values()];
    const index = buttons.indexOf(document.activeElement);
    if (index < 0) return;
    let next = index;
    if (event.key === 'ArrowDown') next = (index + 1) % buttons.length;
    else if (event.key === 'ArrowUp') next = (index - 1 + buttons.length) % buttons.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = buttons.length - 1;
    else return;
    event.preventDefault();
    activateTab(TABS[next].id);
    buttons[next].focus({ preventScroll: true });
  });

  return nav;
}

function viewportWidth() {
  const width = Number(globalThis.innerWidth);
  return Number.isFinite(width) && width > 0 ? width : Infinity;
}

function syncPanelWidth() {
  panelWidth = clampPanelWidth(preferredWidth, viewportWidth());
}

/** Mirror the applied width into CSS and the handle's ARIA state. */
function applyPanelWidth() {
  document.documentElement.style.setProperty('--fp-panel-width', `${panelWidth}px`);
  if (!resizerEl) return;
  resizerEl.setAttribute('aria-valuenow', String(panelWidth));
  resizerEl.setAttribute('aria-valuetext', t('panel.resizeValue', { width: panelWidth }));
  resizerEl.setAttribute('aria-valuemax', String(maxPanelWidth(viewportWidth())));
}

function resizeTo(value) {
  panelWidth = clampPanelWidth(value, viewportWidth());
  applyPanelWidth();
  setDockOffset(dockOffset());
}

function commitWidth() {
  preferredWidth = panelWidth;
  savePanelWidth(preferredWidth);
}

/** The drag handle on the rail's left edge. */
function buildResizer() {
  endDrag?.();
  endDrag = null;

  const handle = el('div', 'fp-panel__resizer');
  handle.setAttribute('role', 'separator');
  handle.setAttribute('aria-orientation', 'vertical');
  handle.setAttribute('aria-label', t('panel.resize'));
  handle.setAttribute('aria-controls', 'fp-panel');
  handle.setAttribute('aria-valuemin', String(PANEL_WIDTH_MIN));
  handle.title = t('panel.resizeHint');
  handle.tabIndex = 0;
  resizerEl = handle;

  /** @type {{ id: number | undefined, x: number, width: number } | null} */
  let drag = null;

  const move = (event) => {
    if (!drag) return;
    if (drag.id !== undefined && event.pointerId !== undefined && event.pointerId !== drag.id) return;
    // Dragging left grows the rail, so the delta is inverted.
    resizeTo(drag.width + (drag.x - event.clientX));
  };

  const stop = ({ commit = true } = {}) => {
    drag = null;
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', stopDrag);
    document.removeEventListener('pointercancel', stopDrag);
    root?.classList.remove('is-resizing');
    document.documentElement.classList.remove(RESIZING_CLASS);
    if (commit) commitWidth();
  };

  function stopDrag() {
    stop();
  }

  handle.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault?.();
    drag = { id: event.pointerId, x: event.clientX, width: panelWidth };
    root?.classList.add('is-resizing');
    document.documentElement.classList.add(RESIZING_CLASS);
    try {
      handle.setPointerCapture?.(event.pointerId);
    } catch {
      /* pointer capture is optional */
    }
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', stopDrag);
    document.addEventListener('pointercancel', stopDrag);
  });

  handle.addEventListener('dblclick', () => {
    resizeTo(PANEL_WIDTH_DEFAULT);
    commitWidth();
  });

  handle.addEventListener('keydown', (event) => {
    let next = null;
    if (event.key === 'ArrowLeft') next = panelWidth + RESIZE_STEP;
    else if (event.key === 'ArrowRight') next = panelWidth - RESIZE_STEP;
    else if (event.key === 'Home') next = PANEL_WIDTH_MIN;
    else if (event.key === 'End') next = maxPanelWidth(viewportWidth());
    else return;
    event.preventDefault();
    resizeTo(next);
    commitWidth();
  });

  endDrag = () => stop({ commit: false });
  return handle;
}

function buildFooter() {
  const footer = el('footer', 'fp-panel__footer');
  statusEl = el('p', 'fp-panel__status');
  statusEl.setAttribute('role', 'status');
  statusEl.hidden = true;

  const hint = el('p', 'fp-panel__hint', t('panel.footerHint'));

  const actions = el('div', 'fp-panel__actions');
  const reset = el('button', 'fp-button fp-button--ghost', t('panel.reset'));
  reset.type = 'button';
  reset.addEventListener('click', resetSettings);

  const cancel = el('button', 'fp-button fp-button--secondary', t('panel.cancel'));
  cancel.type = 'button';
  cancel.addEventListener('click', cancelSettings);

  saveButton = el('button', 'fp-button fp-button--primary', t('panel.save'));
  saveButton.type = 'button';
  saveButton.addEventListener('click', saveCurrent);
  saveButton.disabled = !normalizeOrigin(draft.link.target);

  // Reset stands apart; Cancel and Save stay together on the opposite side,
  // so the two auto margins cannot drift Cancel into the middle of the row.
  const actionGroup = el('div', 'fp-panel__actions-group');
  actionGroup.append(cancel, saveButton);

  actions.append(reset, actionGroup);
  footer.append(statusEl, hint, actions);
  return footer;
}

function renderAll() {
  if (!panel || !draft) return;
  clear(panel);

  const main = el('div', 'fp-panel__main');
  const content = el('div', 'fp-panel__content');
  const head = el('div', 'fp-panel__content-head');
  contentTitle = el('h3', 'fp-panel__content-title');
  contentTitle.id = 'fp-panel-section-title';
  head.append(contentTitle);
  bodyEl = el('div', 'fp-panel__body');
  bodyEl.setAttribute('aria-labelledby', contentTitle.id);

  content.append(head, bodyEl);
  main.append(buildTabs(), content);
  panel.append(buildHeader(), main, buildFooter(), buildResizer());

  renderActiveSection();
  applyPanelWidth();
}

function saveCurrent() {
  if (!draft) return;
  const target = normalizeOrigin(draft.link.target);
  if (!target) return;

  draft.link.target = target;
  schedulePreview.cancel();
  saveSettings(draft);
  if (lastPersistSucceeded()) {
    finish({ restore: false });
  } else if (statusEl) {
    statusEl.hidden = false;
    statusEl.textContent = t('panel.saveFailed');
    statusEl.classList.add('is-error');
  }
}

function resetSettings() {
  if (!draft) return;
  draft = getDefaults();
  previewSettings(draft);
  renderAll();
  tabButtons.get(activeTab)?.focus({ preventScroll: true });
}

function cancelSettings() {
  finish({ restore: true });
}

function onKeydown(event) {
  if (!root) return;

  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    cancelSettings();
    return;
  }

  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    saveCurrent();
  }
}

function dockOffset() {
  return `${panelWidth + DOCK_GAP}px`;
}

function setDockOffset(value) {
  document.documentElement.style.setProperty('--fp-panel-dock', value);
}

function clearDock() {
  document.documentElement.classList.remove(DOCK_CLASS);
  document.documentElement.style.removeProperty('--fp-panel-dock');
  document.documentElement.style.removeProperty('--fp-panel-width');
}

/** Keep the applied width inside the viewport when the window shrinks. */
function onViewportResize() {
  if (!root) return;
  const next = clampPanelWidth(preferredWidth, viewportWidth());
  if (next === panelWidth) {
    applyPanelWidth();
    return;
  }
  panelWidth = next;
  applyPanelWidth();
  setDockOffset(dockOffset());
}

function prefersReducedMotion() {
  try {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true;
  } catch {
    return false;
  }
}

/** Close the rail; restore the on-page preview unless the draft was saved. */
function finish({ restore }) {
  if (!root) return;

  const openedRoot = root;
  const focusTarget = restoreFocus;
  const snapshot = baseline;

  root = null;
  panel = null;
  bodyEl = null;
  contentTitle = null;
  tabButtons = new Map();
  statusEl = null;
  errorEl = null;
  previewValueEl = null;
  saveButton = null;
  draft = null;
  baseline = null;
  restoreFocus = null;
  endDrag?.();
  endDrag = null;
  resizerEl = null;

  document.removeEventListener('keydown', onKeydown);
  window.removeEventListener('resize', onViewportResize);
  schedulePreview.cancel();
  if (restore && snapshot) previewSettings(snapshot);
  emit('panel:state', false);

  openedRoot.classList.remove('is-open', 'is-resizing');
  setDockOffset('0px');

  const timer = setTimeout(() => {
    openedRoot.remove();
    if (!root) clearDock();
    if (closing?.root === openedRoot) closing = null;
  }, prefersReducedMotion() ? 0 : CLOSE_MS);
  closing = { root: openedRoot, timer };

  try {
    focusTarget?.focus?.({ preventScroll: true });
  } catch {
    /* the trigger is gone */
  }
}

function cancelClosing() {
  if (!closing) return;
  clearTimeout(closing.timer);
  closing.root.remove();
  closing = null;
}

/** Open the rail, or focus it when it is already open. */
export function openSettings() {
  if (root) {
    panel?.focus?.({ preventScroll: true });
    return;
  }
  cancelClosing();

  try {
    baseline = snapshotSettings();
    draft = snapshotSettings();
    restoreFocus = document.activeElement;
    preferredWidth = loadPanelWidth();
    syncPanelWidth();
    if (!TABS.some((tab) => tab.id === activeTab)) activeTab = 'link';

    root = el('div', 'fp-dock');
    panel = el('aside', 'fp-panel');
    panel.id = 'fp-panel';
    panel.setAttribute('role', 'complementary');
    panel.setAttribute('aria-labelledby', 'fp-panel-title');
    panel.tabIndex = -1;

    root.append(panel);
    const host = document.body || document.documentElement;
    host.append(root);
    document.documentElement.classList.add(DOCK_CLASS);
    setDockOffset('0px');
    document.addEventListener('keydown', onKeydown);
    window.addEventListener('resize', onViewportResize);

    renderAll();
    panel.focus({ preventScroll: true });
    emit('panel:state', true);

    const openedRoot = root;
    const reveal = () => {
      if (root !== openedRoot) return;
      openedRoot.classList.add('is-open');
      setDockOffset(dockOffset());
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(reveal);
    else setTimeout(reveal, 0);
  } catch (error) {
    logError(Codes.PANEL_RENDER, 'could not open the settings panel', { error });
    document.removeEventListener('keydown', onKeydown);
    window.removeEventListener('resize', onViewportResize);
    endDrag?.();
    endDrag = null;
    resizerEl = null;
    clearDock();
    if (root) {
      root.remove();
      root = null;
      panel = null;
      bodyEl = null;
      contentTitle = null;
      tabButtons = new Map();
      statusEl = null;
      errorEl = null;
      previewValueEl = null;
      saveButton = null;
      draft = null;
      baseline = null;
      restoreFocus = null;
    }
  }
}

export function isSettingsOpen() {
  return Boolean(root);
}

export { cancelSettings };
