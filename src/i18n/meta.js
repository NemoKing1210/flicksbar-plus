export const SUPPORTED_LOCALES = ['en', 'ru'];

export const LOCALE_NATIVE_NAMES = {
  en: 'English',
  ru: 'Русский',
};

/**
 * Browser language tags (lower-case) → supported locale. The base language
 * is also matched, so `ru-RU`, `ru-BY` and `ru` all resolve to `ru`.
 */
export const LOCALE_ALIASES = {
  en: 'en',
  'en-gb': 'en',
  'en-us': 'en',
  ru: 'ru',
  'ru-by': 'ru',
  'ru-kz': 'ru',
  'ru-ru': 'ru',
  'ru-ua': 'ru',
};

/** The manual language values accepted by the settings schema. */
export const LANGUAGE_VALUES = ['auto', ...SUPPORTED_LOCALES];
