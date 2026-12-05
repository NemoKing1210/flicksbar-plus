import './styles/base.css';
import './styles/panel.css';

import { on } from './core/bus.js';
import { ROOT_ATTR } from './core/constants.js';
import { getFeatures, runFeatureHook, runHook } from './core/features.js';
import { startNavigationWatch, startScanning, scanNow } from './core/scan.js';
import { getFeatureSettings, loadSettings } from './core/settings.js';
import { whenReady } from './utils/dom.js';

/*
 * Feature modules register themselves on import (core/features.js). Import
 * order does not matter: execution order follows each feature's `order`. To
 * add a feature, create features/<name>/index.js and import it here.
 */
import './features/general/index.js';
import './features/link/index.js';
import './features/settings/index.js';

function boot() {
  const root = document.documentElement;
  if (!root || root.hasAttribute(ROOT_ATTR)) return;
  root.setAttribute(ROOT_ATTR, '1');

  loadSettings();

  // Feature by feature: one-time init, then the initial apply. `general`
  // (order 0) therefore configures the UI language before anything renders.
  for (const feature of getFeatures()) {
    runFeatureHook(feature.id, 'init');
    runFeatureHook(feature.id, 'apply', getFeatureSettings(feature.id), null);
    on(`settings:${feature.id}`, (cfg, prev) => runFeatureHook(feature.id, 'apply', cfg, prev));
  }

  on('scan', (rootNode) => runHook('scan', rootNode));
  on('navigate', (url) => runHook('navigate', url));

  startScanning();
  startNavigationWatch();
  scanNow();
  // `document-start` can run before <body> exists; re-sync once it does.
  whenReady(scanNow);
}

// Run at document-start so the button styles exist before the page paints. A
// manager that injects before <html> exists falls back to DOM readiness.
if (document.documentElement) boot();
else whenReady(boot);
