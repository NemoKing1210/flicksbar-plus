import { LOCALE_ALIASES, SUPPORTED_LOCALES } from './meta.js';
import { TRANSLATIONS } from './locales/index.js';

export {
  LANGUAGE_VALUES,
  LOCALE_ALIASES,
  LOCALE_NATIVE_NAMES,
  SUPPORTED_LOCALES,
} from './meta.js';

let activeLocale = 'en';

/** Resolve a browser language tag to a supported locale. */
export function matchLocale(language) {
  const normalized = String(language || '').trim().toLowerCase();
  return (
    LOCALE_ALIASES[normalized] ||
    LOCALE_ALIASES[normalized.split('-')[0]] ||
    (SUPPORTED_LOCALES.includes(normalized) ? normalized : null)
  );
}

function detectBrowserLocale() {
  try {
    const languages = globalThis.navigator?.languages?.length
      ? globalThis.navigator.languages
      : [globalThis.navigator?.language];
    for (const language of languages) {
      const locale = matchLocale(language);
      if (locale) return locale;
    }
  } catch {
    /* no navigator in this environment */
  }
  return 'en';
}

/** Resolve the UI language preference (`auto` or a supported code). */
export function resolveLocale(preference = 'auto') {
  if (preference !== 'auto' && SUPPORTED_LOCALES.includes(preference)) return preference;
  return detectBrowserLocale();
}

export function configureLocale(preference = 'auto') {
  activeLocale = resolveLocale(preference);
  return activeLocale;
}

export function getLocale() {
  return activeLocale;
}

function substitute(template, vars) {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : match,
  );
}

/** Translate a key in a specific locale; falls back to English, then the key. */
export function tIn(locale, key, vars) {
  const template = TRANSLATIONS[locale]?.[key] ?? TRANSLATIONS.en[key] ?? key;
  return substitute(template, vars);
}

/** Translate a key; falls back to English, then to the key itself. */
export function t(key, vars) {
  return tIn(activeLocale, key, vars);
}
