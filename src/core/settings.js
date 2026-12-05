import { SETTINGS_KEY } from './constants.js';
import { emit } from './bus.js';
import { Codes, logError } from './debug.js';
import { getFeatures } from './features.js';
import { defaultsOf, normalizeFields } from './schema.js';
import { getValue, setValue } from './storage.js';

/**
 * Single source of truth for user settings.
 *
 * The settings object is `{ [featureId]: featureSettings }`; every feature
 * contributes its own schema via the registry. Settings are normalized on
 * load, save and preview, persisted to GM storage and announced on the bus.
 */

/** @type {Record<string, any> | null} */
let settings = null;
/**
 * The last saved (normalized) settings. The panel previews edits by
 * replacing `settings` without touching this object, so a backup write or an
 * in-page quick action always works on what is actually stored, never on an
 * unsaved draft.
 * @type {Record<string, any> | null}
 */
let persisted = null;
/** Whether the most recent persist attempt reached storage. */
let lastPersistOk = true;

function featureFields() {
  const map = {};
  for (const feature of getFeatures()) {
    // Features without settings (e.g. the settings UI itself) own no section.
    if (Object.keys(feature.fields).length) map[feature.id] = feature.fields;
  }
  return map;
}

/** Fresh defaults for every registered feature. */
export function getDefaults() {
  const out = {};
  for (const [id, fields] of Object.entries(featureFields())) out[id] = defaultsOf(fields);
  return out;
}

/** Normalize a raw (stored / edited) settings blob. */
export function normalizeSettings(raw) {
  const input = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const out = {};
  for (const [id, fields] of Object.entries(featureFields())) {
    out[id] = normalizeFields(fields, input[id]);
  }
  return out;
}

export function loadSettings() {
  settings = normalizeSettings(getValue(SETTINGS_KEY, null));
  persisted = settings;
  return settings;
}

export function getSettings() {
  return settings || loadSettings();
}

export function getFeatureSettings(id) {
  return getSettings()[id];
}

function persist() {
  lastPersistOk = setValue(SETTINGS_KEY, persisted ?? settings);
  if (!lastPersistOk) {
    logError(Codes.SETTINGS_PERSIST, 'failed to persist settings');
  }
  return lastPersistOk;
}

function announce(prev, next) {
  for (const id of Object.keys(next)) {
    if (JSON.stringify(prev?.[id]) !== JSON.stringify(next[id])) {
      emit(`settings:${id}`, next[id], prev?.[id] ?? null);
    }
  }
  emit('settings:changed', { prev, next });
}

/** Replace all settings with a normalized copy of `next`, persist, announce. */
export function saveSettings(next) {
  const prev = getSettings();
  settings = normalizeSettings(next);
  persisted = settings;
  persist();
  announce(prev, settings);
  return settings;
}

/** Whether the last save/preview write actually reached storage. */
export function lastPersistSucceeded() {
  return lastPersistOk;
}

/**
 * Apply settings to the page **without persisting them** — the live preview
 * of the settings panel. Features react exactly as they do on a real save.
 */
export function previewSettings(next) {
  const prev = getSettings();
  settings = normalizeSettings(next);
  announce(prev, settings);
  return settings;
}

/** A detached copy of the live settings, for restoring after a preview. */
export function snapshotSettings() {
  return JSON.parse(JSON.stringify(getSettings()));
}

/**
 * Shallow-merge a patch into one feature's section and persist it now. The
 * live object keeps any preview of the other sections.
 */
export function updateFeatureSettings(id, patch) {
  const live = getSettings();
  const base = persisted ?? live;
  const next = normalizeSettings({ ...base, [id]: { ...base[id], ...patch } });
  persisted = next;
  persist();
  settings = { ...live, [id]: next[id] };
  announce(live, settings);
  return next[id];
}
