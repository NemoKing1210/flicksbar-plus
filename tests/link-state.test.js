import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveLinkState } from '../src/features/link/state.js';

const base = {
  enabled: true,
  target: 'https://kinokino.win',
  openInNewTab: true,
  placement: 'auto',
  showSettingsButton: true,
};

test('resolveLinkState builds the mirror target for a title page', () => {
  assert.deepEqual(
    resolveLinkState(base, 'https://www.kinopoisk.ru/film/301/?utm_source=x#top'),
    {
      active: true,
      href: 'https://kinokino.win/film/301/?utm_source=x#top',
      host: 'kinokino.win',
      kind: 'film',
      id: '301',
      openInNewTab: true,
      placement: 'auto',
      showSettings: true,
    },
  );
});

test('resolveLinkState is inactive when the button is disabled', () => {
  assert.equal(
    resolveLinkState({ ...base, enabled: false }, 'https://www.kinopoisk.ru/film/301/'),
    null,
  );
});

test('resolveLinkState is inactive outside title root pages', () => {
  for (const href of [
    'https://www.kinopoisk.ru/',
    'https://www.kinopoisk.ru/name/123456/',
    'https://www.kinopoisk.ru/film/301/trailers/',
    'https://www.kinopoisk.ru/series/',
  ]) {
    assert.equal(resolveLinkState(base, href), null, href);
  }
});

test('resolveLinkState repairs a bad target with the default', () => {
  const state = resolveLinkState(
    { ...base, target: 'ftp://bad' },
    'https://www.kinopoisk.ru/series/464963/',
  );
  assert.equal(state.href, 'https://kinokino.win/series/464963/');
  assert.equal(state.host, 'kinokino.win');
});

test('resolveLinkState carries the remaining options through', () => {
  const state = resolveLinkState(
    { ...base, openInNewTab: false, placement: 'floating', showSettingsButton: false },
    'https://www.kinopoisk.ru/film/301/',
  );
  assert.equal(state.openInNewTab, false);
  assert.equal(state.placement, 'floating');
  assert.equal(state.showSettings, false);
});
