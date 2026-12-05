/**
 * Structured console diagnostics for Flicksbar Plus.
 *
 * Every failure carries a stable `FP-####` code: grep the codebase for the
 * code to jump straight to the throw site. Errors and warnings always print;
 * `logInfo` traces print only in verbose mode, enabled via
 * `localStorage.setItem('fp_debug', '1')` or `window.__FP_DEBUG__ = true`.
 */

export const Codes = {
  /** A bus listener threw while handling an event. */
  BUS_LISTENER: 'FP-1001',
  /** Persisting settings to GM storage failed. */
  SETTINGS_PERSIST: 'FP-1002',
  /** A feature hook (init/apply/scan/navigate) threw. */
  FEATURE_HOOK: 'FP-1010',
  /** Building or applying the mirror link failed. */
  LINK_APPLY: 'FP-1101',
  /** Injecting or updating the button failed. */
  LINK_RENDER: 'FP-1102',
  /** Rendering or operating the settings panel failed. */
  PANEL_RENDER: 'FP-1201',
};

const ERROR_BADGE = 'background:#ff0033;color:#fff;border-radius:3px;padding:1px 6px;font-weight:bold';
const WARN_BADGE = 'background:#b58900;color:#fff;border-radius:3px;padding:1px 6px;font-weight:bold';
const CODE_STYLE = 'font-weight:bold';
const INFO_STYLE = 'color:#909090';

export function isVerbose() {
  try {
    if (typeof window !== 'undefined' && window.__FP_DEBUG__ === true) return true;
  } catch {
    /* sandbox without window access */
  }
  try {
    return localStorage.getItem('fp_debug') === '1';
  } catch {
    return false;
  }
}

function print(printer, badge, code, message, details) {
  if (details === undefined) {
    printer(`%cFlicksbar Plus%c ${code} ${message}`, badge, CODE_STYLE);
  } else {
    printer(`%cFlicksbar Plus%c ${code} ${message}`, badge, CODE_STYLE, details);
  }
}

/** Always printed: a failure the user or developer must see. */
export function logError(code, message, details) {
  print(console.error, ERROR_BADGE, code, message, details);
}

/** Always printed: degraded behavior that recovered on its own. */
export function logWarn(code, message, details) {
  print(console.warn, WARN_BADGE, code, message, details);
}

/** Printed only in verbose mode: traces for development. */
export function logInfo(area, message, details) {
  if (!isVerbose()) return;
  if (details === undefined) {
    console.info(`%cFlicksbar Plus · ${area}%c ${message}`, INFO_STYLE, '');
  } else {
    console.info(`%cFlicksbar Plus · ${area}%c ${message}`, INFO_STYLE, '', details);
  }
}
