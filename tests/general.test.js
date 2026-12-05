import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./stubs/gm-loader.mjs', import.meta.url);

const { on } = await import('../src/core/bus.js');
const { runFeatureHook } = await import('../src/core/features.js');
const { loadSettings } = await import('../src/core/settings.js');
const { getLocale } = await import('../src/i18n/index.js');
await import('../src/features/general/index.js');

test('the general feature configures the locale on init', () => {
  loadSettings();
  runFeatureHook('general', 'init');
  assert.ok(['en', 'ru'].includes(getLocale()));
});

test('applying the language announces the new locale', () => {
  const seen = [];
  const stop = on('locale', (locale) => seen.push(locale));

  runFeatureHook('general', 'apply', { language: 'ru' }, null);
  assert.equal(getLocale(), 'ru');
  assert.deepEqual(seen, ['ru']);

  runFeatureHook('general', 'apply', { language: 'en' }, null);
  assert.deepEqual(seen, ['ru', 'en']);

  stop();
});
