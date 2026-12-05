import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./stubs/gm-loader.mjs', import.meta.url);

const gm = await import('./stubs/gm-client.mjs');
const {
  PANEL_WIDTH_DEFAULT,
  PANEL_WIDTH_KEY,
  PANEL_WIDTH_MAX,
  PANEL_WIDTH_MIN,
  clampPanelWidth,
  loadPanelWidth,
  savePanelWidth,
} = await import('../src/features/settings/width.js');

test('clampPanelWidth keeps a stored width inside the allowed range', () => {
  assert.equal(clampPanelWidth(500), 500);
  assert.equal(clampPanelWidth(120), PANEL_WIDTH_MIN);
  assert.equal(clampPanelWidth(5000), PANEL_WIDTH_MAX);
  assert.equal(clampPanelWidth(487.6), 488);
});

test('clampPanelWidth falls back to the default for unusable values', () => {
  assert.equal(clampPanelWidth(undefined), PANEL_WIDTH_DEFAULT);
  assert.equal(clampPanelWidth(null), PANEL_WIDTH_DEFAULT);
  assert.equal(clampPanelWidth('wide'), PANEL_WIDTH_DEFAULT);
  assert.equal(clampPanelWidth(Number.NaN), PANEL_WIDTH_DEFAULT);
});

test('clampPanelWidth leaves room for the page on a smaller viewport', () => {
  assert.equal(clampPanelWidth(700, 600), 560);
  assert.equal(clampPanelWidth(700, 500), 460);
  assert.equal(clampPanelWidth(700, 400), 360);
  assert.equal(clampPanelWidth(400, 300), PANEL_WIDTH_MIN);
});

test('loadPanelWidth falls back to the default when nothing is stored', () => {
  gm.__reset();
  assert.equal(loadPanelWidth(), PANEL_WIDTH_DEFAULT);
});

test('loadPanelWidth repairs a corrupt stored value', () => {
  gm.__reset();
  gm.__set(PANEL_WIDTH_KEY, 'wide');
  assert.equal(loadPanelWidth(), PANEL_WIDTH_DEFAULT);

  gm.__set(PANEL_WIDTH_KEY, 9000);
  assert.equal(loadPanelWidth(), PANEL_WIDTH_MAX);
});

test('savePanelWidth persists the width that the next open reads back', () => {
  gm.__reset();
  assert.equal(savePanelWidth(512), true);
  assert.equal(loadPanelWidth(), 512);

  assert.equal(savePanelWidth(9000), true);
  assert.equal(loadPanelWidth(), PANEL_WIDTH_MAX);
});
