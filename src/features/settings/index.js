import { GM_registerMenuCommand } from '$';
import { on } from '../../core/bus.js';
import { registerFeature } from '../../core/features.js';
import { t } from '../../i18n/index.js';
import { cancelSettings, isSettingsOpen, openSettings } from './panel.js';

export { openSettings } from './panel.js';

/**
 * The settings UI itself is a feature: it owns no settings, but contributes
 * the side panel, the userscript-manager menu command and the gear next to the
 * mirror link (the link feature emits `panel:open`).
 */
registerFeature({
  id: 'settings',
  order: 900,
  fields: {},

  init() {
    on('panel:open', openSettings);
    on('navigate', () => {
      if (isSettingsOpen()) cancelSettings();
    });

    if (typeof GM_registerMenuCommand === 'function') {
      try {
        GM_registerMenuCommand(t('menu.settings'), () => openSettings());
      } catch {
        /* a manager may reject menu commands */
      }
    }
  },
});
