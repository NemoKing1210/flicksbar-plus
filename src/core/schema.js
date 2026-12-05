/**
 * Declarative settings schema.
 *
 * A feature describes its settings once with these field builders; the same
 * description yields the defaults and the normalizer applied on every load,
 * save and import. Unknown keys are dropped and invalid values fall back to
 * the default, so a stored blob can never put the script into an invalid
 * state.
 */

import { DEFAULT_TARGET } from './constants.js';
import { normalizeOrigin } from '../utils/url.js';

export const field = {
  /** @param {boolean} [def] */
  bool: (def = false) => ({ type: 'bool', default: def }),

  /**
   * @param {readonly string[]} values
   * @param {string} def
   */
  enum: (values, def) => ({ type: 'enum', values, default: def }),

  /** @param {string} [def] @param {{ maxLength?: number }} [options] */
  string: (def = '', { maxLength = 200 } = {}) => ({
    type: 'string',
    default: def,
    maxLength,
  }),

  /**
   * An HTTP(S) origin stored without a trailing slash. Bare hosts are
   * accepted and get `https://`; anything invalid falls back to the default.
   * @param {string} [def]
   */
  origin: (def = DEFAULT_TARGET) => {
    const fallback = normalizeOrigin(def, DEFAULT_TARGET) || DEFAULT_TARGET;
    return { type: 'origin', default: fallback };
  },
};

/** Default value of one field. */
export function defaultOf(spec) {
  return Array.isArray(spec.default) ? [...spec.default] : spec.default;
}

/** Default values of a field map. */
export function defaultsOf(fields) {
  const out = {};
  for (const [key, spec] of Object.entries(fields)) out[key] = defaultOf(spec);
  return out;
}

/** Normalize one raw value against its field spec. */
export function normalizeField(spec, raw) {
  switch (spec.type) {
    case 'bool':
      return typeof raw === 'boolean' ? raw : spec.default;
    case 'enum':
      return spec.values.includes(raw) ? raw : spec.default;
    case 'string':
      if (typeof raw !== 'string') return spec.default;
      return raw.trim().slice(0, spec.maxLength);
    case 'origin':
      return normalizeOrigin(raw, spec.default) || spec.default;
    default:
      return raw;
  }
}

/** Normalize a raw object against a field map (unknown keys are dropped). */
export function normalizeFields(fields, raw) {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const out = {};
  for (const [key, spec] of Object.entries(fields)) {
    out[key] = normalizeField(spec, source[key]);
  }
  return out;
}
