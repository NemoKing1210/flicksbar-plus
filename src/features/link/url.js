/**
 * Pure URL logic for the mirror link.
 *
 * The script never guesses a mirror's internal routes: it takes the current
 * Kinopoisk URL and swaps only the origin, keeping the path, query and hash.
 * Everything here is side-effect free so it can be tested without a DOM.
 */

import { DEFAULT_TARGET } from '../../core/constants.js';
import { normalizeOrigin, originHostLabel, parseOrigin } from '../../utils/url.js';

export { DEFAULT_TARGET };

/** `/film/301`, `/film/301/`, `/series/464963`, `/series/464963/`. */
const TITLE_PATH = /^\/(film|series)\/(\d+)\/?$/;

/**
 * Normalize a mirror target to its bare origin
 * (`https://kinokino.win`, no trailing slash, no path).
 *
 * @param {unknown} raw
 * @param {string} [fallback]
 * @returns {string}
 */
export function normalizeTarget(raw, fallback = DEFAULT_TARGET) {
  return normalizeOrigin(raw, fallback) || DEFAULT_TARGET;
}

/**
 * Human label for a target: host (with port), without a leading `www.`.
 *
 * @param {string} target
 * @returns {string}
 */
export function targetHostLabel(target) {
  return originHostLabel(target, DEFAULT_TARGET) || 'kinokino.win';
}

/**
 * Classify a pathname as a title root page.
 *
 * Cartoons live under the same `/film/` and `/series/` roots as films and
 * series, so these two prefixes cover every title page. Subpages (cast,
 * trailers, stills) are intentionally excluded.
 *
 * @param {string} pathname
 * @returns {{ kind: 'film' | 'series', id: string } | null}
 */
export function isTitlePath(pathname) {
  const match = TITLE_PATH.exec(String(pathname || ''));
  if (!match) return null;
  return { kind: /** @type {'film' | 'series'} */ (match[1]), id: match[2] };
}

/**
 * Classify an absolute URL as a title root page.
 *
 * @param {string} href
 * @returns {{ kind: 'film' | 'series', id: string } | null}
 */
export function titlePageOf(href) {
  let url;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  return isTitlePath(url.pathname);
}

/**
 * Build the mirror URL: replace only the origin of `href`.
 *
 * @param {string} href
 * @param {string} [target]
 * @returns {string | null}
 */
export function buildTargetUrl(href, target = DEFAULT_TARGET) {
  let source;
  try {
    source = new URL(href);
  } catch {
    return null;
  }
  if (source.protocol !== 'http:' && source.protocol !== 'https:') return null;

  const destination = parseOrigin(target) || parseOrigin(DEFAULT_TARGET);
  if (!destination) return null;

  return `${destination.origin}${source.pathname}${source.search}${source.hash}`;
}
