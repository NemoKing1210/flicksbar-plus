/**
 * Origin helpers shared by settings normalization and the mirror link.
 *
 * A "target" is stored as a bare origin: `https://kinokino.win`. Users may
 * type `kinokino.win`, paste a full title URL or include a trailing slash;
 * all of those normalize to the same origin.
 */

/**
 * Parse a URL-ish string into a normalized HTTP(S) origin.
 *
 * - a bare host gets `https://`;
 * - a bare `localhost` / loopback host gets `http://` for local mocks;
 * - path, query, hash and credentials are discarded or rejected;
 * - non-HTTP schemes and malformed values produce `null`.
 *
 * @param {unknown} raw
 * @returns {{ protocol: string, host: string, hostname: string, origin: string } | null}
 */
export function parseOrigin(raw) {
  if (typeof raw !== 'string') return null;
  let value = raw.trim();
  if (!value) return null;

  // `localhost:5179` is a host and port, not a scheme. Only `scheme://` and
  // the known scheme-only forms count as an explicit scheme.
  const hasScheme =
    /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ||
    /^(?:about|blob|data|file|ftp|ftps|javascript|mailto|tel|ws|wss):/i.test(value);
  if (!hasScheme) {
    const local = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(?:[/?#]|$)/i.test(value);
    value = `${local ? 'http' : 'https'}://${value}`;
  }

  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  if (url.username || url.password) return null;
  if (!url.hostname) return null;

  // A single-label host is almost always a typo ("nonsense"). Keep the
  // legitimate exceptions: localhost and IP addresses.
  const bareHost = url.hostname.replace(/^\[|\]$/g, '');
  const isIp = bareHost.includes(':') || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(bareHost);
  if (!isIp && bareHost !== 'localhost' && !bareHost.includes('.')) return null;

  return {
    protocol: url.protocol,
    host: url.host,
    hostname: url.hostname,
    origin: `${url.protocol}//${url.host}`,
  };
}

/**
 * Normalize a target to a bare origin, falling back when the input is bad.
 *
 * @param {unknown} raw
 * @param {unknown} [fallback]
 * @returns {string}
 */
export function normalizeOrigin(raw, fallback = '') {
  const parsed = parseOrigin(raw);
  if (parsed) return parsed.origin;
  const fallbackParsed = parseOrigin(fallback);
  return fallbackParsed ? fallbackParsed.origin : '';
}

/**
 * Human label for an origin: host with a port, without a leading `www.`.
 *
 * @param {string} origin
 * @param {string} [fallback]
 * @returns {string}
 */
export function originHostLabel(origin, fallback = '') {
  const parsed = parseOrigin(origin) || parseOrigin(fallback);
  return parsed ? parsed.host.replace(/^www\./i, '') : '';
}
