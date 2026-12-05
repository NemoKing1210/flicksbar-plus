import { GM_getValue, GM_setValue } from '$';

/**
 * Safe GM storage access.
 *
 * Managers differ and storage can be unavailable (private mode, a manager
 * that does not grant GM storage). When the GM API fails, the same key is
 * read from and written to localStorage so the script keeps working; the
 * value is JSON-encoded only for the localStorage fallback.
 */

const PREFIX = 'fp:';

function localGet(key) {
  try {
    const raw = globalThis.localStorage?.getItem(PREFIX + key);
    return raw == null ? undefined : JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function localSet(key, value) {
  try {
    globalThis.localStorage?.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** @returns {*} the stored value or `fallback` */
export function getValue(key, fallback = null) {
  try {
    const value = GM_getValue(key, undefined);
    if (value !== undefined) return value;
  } catch {
    /* fall through to localStorage */
  }
  const value = localGet(key);
  return value === undefined ? fallback : value;
}

/** @returns {boolean} whether the value was persisted somewhere */
export function setValue(key, value) {
  try {
    GM_setValue(key, value);
    return true;
  } catch {
    return localSet(key, value);
  }
}
