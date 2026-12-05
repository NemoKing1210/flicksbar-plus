import pkg from '../../package.json' with { type: 'json' };

/* ------------------------------------------------------------------ */
/* Identity                                                            */
/* ------------------------------------------------------------------ */

export const SCRIPT_NAME = 'Flicksbar Plus';
export const SCRIPT_VERSION = pkg.version;
export const REPO_URL = 'https://github.com/NemoKing1210/flicksbar-plus';
export const AUTHOR_HANDLE = 'NemoKing1210';
export const AUTHOR_URL = 'https://github.com/NemoKing1210';

/* ------------------------------------------------------------------ */
/* Product defaults                                                    */
/* ------------------------------------------------------------------ */

/** The mirror used when the user has not picked another one. */
export const DEFAULT_TARGET = 'https://kinokino.win';

/* ------------------------------------------------------------------ */
/* Storage                                                             */
/* ------------------------------------------------------------------ */

export const SETTINGS_KEY = 'fp_settings_v1';

/* ------------------------------------------------------------------ */
/* DOM conventions                                                     */
/* ------------------------------------------------------------------ */

/** Marks the root of every element we inject (excluded from DOM scans). */
export const UI_ATTR = 'data-fp-ui';
/** Elements that are ours (never rescanned). */
export const OWN_SELECTOR = `[${UI_ATTR}]`;
/** Set on <html> once the script booted (guards double injection). */
export const ROOT_ATTR = 'data-fp-root';

/* ------------------------------------------------------------------ */
/* Kinopoisk                                                           */
/* ------------------------------------------------------------------ */

/**
 * Where Kinopoisk keeps the action buttons on a title page. Listed from the
 * most current layout to the most brittle; the feature falls back to the title
 * heading and finally to a fixed corner button.
 *
 * The modern layout uses CSS-module classes such as
 * `styles_buttonsContainer__Kcrch`; the hash suffix changes between Kinopoisk
 * builds, so the substring selector is the stable part. `inside: true` appends
 * the mirror group as a child of that container, keeping it in the same button
 * row; the other targets mount right after the container instead.
 */
export const MOUNT_TARGETS = Object.freeze([
  { selector: '[class*="buttonsContainer"]', inside: true },
  { selector: '[data-test-id="ContentActions"]', inside: false },
  { selector: '[data-tid="ContentActions"]', inside: false },
  { selector: '[data-test-id="ContentActionsTransition"]', inside: false },
  { selector: '.film-header__buttons', inside: false },
  { selector: '[class*="Buttons_container"]', inside: false },
  { selector: '[class*="actionButtons"]', inside: false },
]);

/* ------------------------------------------------------------------ */
/* Timing / limits                                                     */
/* ------------------------------------------------------------------ */

/** Debounce for DOM mutation rescans. */
export const SCAN_DEBOUNCE_MS = 350;
/** Poll interval for SPA URL changes that bypass the History API hooks. */
export const NAVIGATION_POLL_MS = 500;
