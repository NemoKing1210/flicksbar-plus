import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./stubs/gm-loader.mjs', import.meta.url);

const gm = await import('./stubs/gm-client.mjs');
const { on } = await import('../src/core/bus.js');
const { registerFeature } = await import('../src/core/features.js');
const { field } = await import('../src/core/schema.js');
const {
  getDefaults,
  getFeatureSettings,
  getSettings,
  loadSettings,
  normalizeSettings,
  previewSettings,
  saveSettings,
  snapshotSettings,
  updateFeatureSettings,
} = await import('../src/core/settings.js');
const { SETTINGS_KEY } = await import('../src/core/constants.js');

registerFeature({
  id: 'alpha',
  order: 1,
  fields: {
    enabled: field.bool(true),
    mode: field.enum(['auto', 'inline'], 'auto'),
    target: field.origin('https://kinokino.win'),
    label: field.string('', { maxLength: 20 }),
  },
});
registerFeature({
  id: 'beta',
  order: 2,
  fields: { flag: field.bool(false) },
});

test('getDefaults returns every registered feature section', () => {
  assert.deepEqual(getDefaults(), {
    alpha: {
      enabled: true,
      mode: 'auto',
      target: 'https://kinokino.win',
      label: '',
    },
    beta: { flag: false },
  });
});

test('normalizeSettings repairs invalid values and drops unknown sections', () => {
  const settings = normalizeSettings({
    alpha: { enabled: 'yes', mode: 'inline', target: 'kinokino.red/path', label: 42, extra: 1 },
    beta: null,
    ghost: { on: true },
  });

  assert.deepEqual(settings, {
    alpha: {
      enabled: true,
      mode: 'inline',
      target: 'https://kinokino.red',
      label: '',
    },
    beta: { flag: false },
  });
});

test('a corrupt stored blob loads as defaults', () => {
  gm.__reset();
  gm.__set(SETTINGS_KEY, 'corrupt');
  assert.deepEqual(loadSettings(), getDefaults());
  assert.deepEqual(getSettings(), getDefaults());
});

test('saveSettings persists, normalizes and announces changed sections', () => {
  gm.__reset();
  loadSettings();

  const events = [];
  const stop = on('settings:alpha', (cfg, prev) => events.push([cfg, prev]));

  const saved = saveSettings({
    alpha: { enabled: false, mode: 'inline', target: 'kinokino.red', label: 'x' },
    beta: { flag: true },
  });

  stop();

  assert.deepEqual(saved.alpha, {
    enabled: false,
    mode: 'inline',
    target: 'https://kinokino.red',
    label: 'x',
  });
  assert.deepEqual(gm.__get(SETTINGS_KEY), saved);
  assert.equal(events.length, 1);
  assert.equal(events[0][1].enabled, true);
  assert.equal(events[0][0].enabled, false);
});

test('previewSettings applies a draft to the live object without persisting it', () => {
  gm.__reset();
  loadSettings();
  saveSettings(getDefaults());

  const draft = snapshotSettings();
  draft.alpha.target = 'https://kinokino.red';

  previewSettings(draft);

  assert.equal(getFeatureSettings('alpha').target, 'https://kinokino.red');
  assert.equal(gm.__get(SETTINGS_KEY).alpha.target, 'https://kinokino.win');
});

test('updateFeatureSettings persists one section and keeps another preview intact', () => {
  gm.__reset();
  loadSettings();
  saveSettings(getDefaults());

  const draft = snapshotSettings();
  draft.alpha.label = 'preview';
  previewSettings(draft);

  updateFeatureSettings('beta', { flag: true });

  assert.equal(getFeatureSettings('beta').flag, true);
  assert.equal(gm.__get(SETTINGS_KEY).beta.flag, true);
  assert.equal(gm.__get(SETTINGS_KEY).alpha.label, '');

  // The unsaved preview of the other section survives the quick action.
  assert.equal(getFeatureSettings('alpha').label, 'preview');
});

test('snapshotSettings returns a detached copy', () => {
  loadSettings();
  const snapshot = snapshotSettings();
  snapshot.alpha.enabled = false;
  assert.equal(getFeatureSettings('alpha').enabled, true);
});
