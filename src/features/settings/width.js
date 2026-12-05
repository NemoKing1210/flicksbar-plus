import { getValue, setValue } from '../../core/storage.js';

/**
 * Width of the settings rail.
 *
 * This is a view preference, not a script setting: it is applied the moment the
 * edge is dragged and remembered separately from the saved settings, so
 * cancelling the panel never changes the width and saving never has to carry
 * it. The value is clamped both to a sane range and to the current viewport, so
 * a panel remembered on a large monitor still leaves part of the page visible
 * on a laptop.
 */

export const PANEL_WIDTH_DEFAULT = 720;
export const PANEL_WIDTH_MIN = 320;
export const PANEL_WIDTH_MAX = 720;
export const PANEL_WIDTH_KEY = 'fp_panel_width_v1';

/** Page strip kept visible next to a wide rail. */
const VIEWPORT_GUTTER = 40;

/** The widest rail the current viewport should show. */
export function maxPanelWidth(viewportWidth = Infinity) {
  if (!Number.isFinite(viewportWidth)) return PANEL_WIDTH_MAX;
  const room = Math.round(viewportWidth) - VIEWPORT_GUTTER;
  return Math.max(PANEL_WIDTH_MIN, Math.min(PANEL_WIDTH_MAX, room));
}

/** Clamp any authored or stored width to the usable range. */
export function clampPanelWidth(value, viewportWidth = Infinity) {
  const number = typeof value === 'number' ? value : Number.parseFloat(value);
  if (!Number.isFinite(number)) return PANEL_WIDTH_DEFAULT;
  return Math.min(maxPanelWidth(viewportWidth), Math.max(PANEL_WIDTH_MIN, Math.round(number)));
}

/** The remembered width, repaired against the global range. */
export function loadPanelWidth() {
  const stored = getValue(PANEL_WIDTH_KEY, null);
  return clampPanelWidth(stored ?? PANEL_WIDTH_DEFAULT);
}

/** @returns {boolean} whether the width was persisted somewhere */
export function savePanelWidth(width) {
  return setValue(PANEL_WIDTH_KEY, clampPanelWidth(width));
}
