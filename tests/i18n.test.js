import test from 'node:test';
import assert from 'node:assert/strict';
import { configureLocale, getLocale, resolveLocale, t, tIn } from '../src/i18n/index.js';

test('t uses the configured locale and falls back to English, then to the key', () => {
  configureLocale('en');
  assert.equal(t('panel.title'), 'Flicksbar Plus');
  assert.equal(t('panel.save'), 'Save');

  configureLocale('ru');
  assert.equal(t('panel.save'), 'Сохранить');

  assert.equal(t('missing.key'), 'missing.key');
});

test('tIn reads a specific locale and falls back to English', () => {
  assert.equal(tIn('ru', 'panel.cancel'), 'Отмена');
  assert.equal(tIn('de', 'panel.cancel'), 'Cancel');
});

test('named variables are substituted and left intact when missing', () => {
  configureLocale('en');
  assert.equal(t('button.linkTitle', { host: 'kinokino.win' }), 'Open kinokino.win');
  assert.equal(t('button.linkTitle'), 'Open {host}');
});

test('resolveLocale accepts only supported manual locales', () => {
  assert.equal(resolveLocale('ru'), 'ru');
  assert.equal(resolveLocale('en'), 'en');
  assert.ok(['ru', 'en'].includes(resolveLocale('auto')));
  assert.ok(['ru', 'en'].includes(resolveLocale('xx')));
});

test('configureLocale returns and stores the active locale', () => {
  assert.equal(configureLocale('ru'), 'ru');
  assert.equal(getLocale(), 'ru');
});
