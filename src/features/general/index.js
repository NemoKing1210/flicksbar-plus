import { emit } from '../../core/bus.js';
import { registerFeature } from '../../core/features.js';
import { field } from '../../core/schema.js';
import { getFeatureSettings } from '../../core/settings.js';
import { configureLocale, getLocale, LANGUAGE_VALUES } from '../../i18n/index.js';

/**
 * Global preferences. Order 0 means the UI language is configured before any
 * other feature renders text or registers a menu command.
 */
registerFeature({
  id: 'general',
  order: 0,
  fields: {
    language: field.enum(LANGUAGE_VALUES, 'auto'),
  },

  init() {
    const cfg = getFeatureSettings('general');
    configureLocale(cfg?.language ?? 'auto');
  },

  apply(cfg) {
    configureLocale(cfg?.language ?? 'auto');
    emit('locale', getLocale());
  },
});
