# Development

## Requirements

- Node.js 20 or newer. `.nvmrc` pins 22; `nvm use` picks it up.
- npm (bundled with Node).
- A Chromium or Firefox browser with Tampermonkey or Violentmonkey for
  end-to-end checks.

## Setup

```bash
npm ci
```

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Vite development build with `vite-plugin-monkey`; installs a hot-reloading dev userscript into the manager |
| `npm run build` | Production build into `dist/`, then copies both artifacts to the repo root |
| `npm test` | `node:test` unit suite |
| `npm run check:i18n` | dictionary key, placeholder and emptiness checks |
| `npm run verify:artifacts` | root artifacts match `dist/` and the expected metadata |
| `npm run ci` | `check:i18n` → `test` → `build` → `verify:artifacts` |

`flicksbar-plus.user.js` and `flicksbar-plus.meta.js` at the repo root are
generated. Do not edit them by hand; change `src/` and rebuild.

## Development userscript

`npm run dev` starts Vite and prints a URL for a development userscript
(`dev:flicksbar-plus.user.js`). Install that in your manager and open a
Kinopoisk title page. The dev script reloads from the Vite server, so source
edits apply without reinstalling. Keep the Vite process running.

The dev script still matches only Kinopoisk pages. For layout work without a
live Kinopoisk session, use the local harness below.

## Local QA harness

`dev/harness/server.mjs` is a small, gitignored Node server that serves a
Kinopoisk-shaped page and the **built** userscript from the repo root.

```bash
npm run build
node dev/harness/server.mjs
# http://localhost:5178/film/301/
```

The page loads `/flicksbar-plus.user.js` as a plain `<script>`, so GM APIs are
absent and the script exercises its `localStorage` fallback. That is
intentional: it verifies the fallback path and keeps the harness dependency-
free. Settings land in `localStorage['fp:fp_settings_v1']`.

Query variants:

| URL | What it checks |
|---|---|
| `/film/301/` or `?variant=actions` | inline placement inside the CSS-module button row (`styles_buttonsContainer__Kcrch`) |
| `?variant=legacy` | inline placement right after an older `[data-test-id="ContentActions"]` container |
| `?variant=noactions` | inline fallback after `h1` |
| `?variant=noheading` | floating fallback in the bottom-right corner |
| `/series/464963/` | the `/series/` route |

`PORT=5179 node dev/harness/server.mjs` changes the port. The harness is
handy for SPA testing too: run `history.pushState({}, '', '/film/301/')`,
`replaceState` or `location.hash = '#cast'` from the console and watch the
button add, update or disappear.

## Manual QA checklist

Run after any change that touches mounting, styling, settings or navigation.
Rebuild first, then hard-reload the page.

**Button**

- [ ] On `/film/<id>/` the button is inline, after Kinopoisk's action buttons,
      with the correct mirror href and label.
- [ ] On the current Kinopoisk layout the button sits inside the
      `styles_buttonsContainer__*` row, aligned with the native buttons, and
      follows the page shift while the rail is open.
- [ ] `?variant=legacy`: it appears right after the `ContentActions` container.
- [ ] `?variant=noactions`: it appears after the `h1`.
- [ ] `?variant=noheading`: it appears in the bottom-right corner and does not
      cover the page's own controls.
- [ ] On `/series/<id>/` it behaves the same.
- [ ] On a non-title page (search, cast, homepage) no button exists.
- [ ] `openInNewTab` on/off changes target behaviour; `rel` stays safe.
- [ ] Placement `inline` with no anchor shows nothing; `floating` always
      shows the corner button.
- [ ] With the gear shown, the link and the gear form one segmented pill with a
      divider; hovering either segment lifts the whole group.
- [ ] Hiding the gear leaves a working, fully rounded link; disabling the
      feature removes everything.

**Settings panel**

- [ ] The gear slides in a full-height rail from the right; on a wide window
      the page shifts left and keeps a gap, and focus moves into the rail.
- [ ] Settings are grouped into titled cards; the **Button** section keeps
      General, Mirror and Behaviour apart, and the link preview is readable.
- [ ] Dragging the rail's left edge changes its width and the page shift
      together; a reload and a close/reopen keep the chosen width.
- [ ] The resize handle also responds to the arrow keys, Home/End; a
      double-click restores the default width. It is not focusable via the
      tab order of the rest of the page before the rail opens.
- [ ] At 960 px and below the rail overlays the page without shifting it; at
      phone width it fills the window, the resize handle disappears and the tab
      labels collapse to icons.
- [ ] `Escape` closes the rail and focus returns to the gear.
- [ ] **Button**, **Interface** and **About** switch sections in place; the
      active section is highlighted and its title matches.
- [ ] Typing a new domain updates the on-page button before saving.
- [ ] A bare host (`kinokino.win`) previews as `https://kinokino.win`.
- [ ] A malformed value (spaces, `javascript:`, `nonsense`) is rejected and
      cannot be saved as-is.
- [ ] Cancel restores the previous domain and placement.
- [ ] Save persists; a reload keeps the values.
- [ ] Reset returns every field to its default, but only Save persists it.
- [ ] `Ctrl+Enter` / `Cmd+Enter` saves; the close button cancels.
- [ ] Language `Auto` / `English` / `Русский` re-renders the rail and button
      labels without losing the active section.
- [ ] With storage blocked, saving shows a failure instead of silently
      claiming success.

**Page life**

- [ ] After an SPA navigation to another title the href updates without a
      reload.
- [ ] `history.back()` / `forward()` keeps the button in sync.
- [ ] Navigating from a title to a non-title page removes the button.
- [ ] A long-lived page that re-renders its title block re-mounts the button.
- [ ] No infinite scan loop appears in the console with verbose logging on.
- [ ] The devtools network panel shows no requests from the script.
- [ ] The panel is usable at phone width and in dark mode.

## Debugging

Enable verbose logs before loading the page:

```js
window.__FP_DEBUG__ = true;
// or, persistently for the origin:
localStorage.setItem('fp_debug', '1');
```

Errors are logged as `[Flicksbar Plus] FP-xxxx ...`. The code table is in
[ARCHITECTURE.md](ARCHITECTURE.md#debugging). Useful inspection points:

- `document.documentElement.hasAttribute('data-fp-root')` — boot guard.
- `document.querySelector('.fp-link-group')` — the rendered group.
- `document.querySelector('[data-fp-placement]')` — chosen mount mode.
- `localStorage['fp:fp_settings_v1']` — fallback settings blob.
- `document.querySelector('style[data-fp-ui]')` — injected CSS.

## Tests

Tests live in `tests/` and use only `node:test` and `node:assert/strict`.

- Pure logic: `url`, `link-url`, `link-state`, `panel-width`, `schema`,
  `settings`, `i18n`, `button`, `bus`, `features`, `icons`, `general`, `scan`.
- Stubs: `tests/stubs/gm-client.mjs`, `gm-loader.mjs`, `fake-dom.mjs`.

Add a failing test before a fix or feature, then make it pass. Keep tests
behavioural: assert the URL or state produced, not private implementation
details. For a DOM change, extend the fake DOM or verify it in the harness.

## Release checklist

1. Bump `version` in `package.json` (SemVer).
2. Move the relevant `[Unreleased]` entries in `CHANGELOG.md` under the new
   version with today's date.
3. `npm run ci` — all four steps must pass.
4. Commit the source changes together with the rebuilt
   `flicksbar-plus.user.js` and `flicksbar-plus.meta.js`.
5. Tag the release and push. Userscript managers pick up the new version from
   the raw `main` URL; a raw CDN may serve the previous file for a few
   minutes.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| Harness says "Run npm run build first" | the root artifact is missing or stale; rebuild |
| Button missing on a real page | the page is not a title root, the feature is disabled, or a new Kinopoisk layout needs a selector in `MOUNT_SELECTORS` |
| Button in the corner on a real page | the action container selector no longer matches; add the new one |
| Settings do not survive reload | the manager blocks GM storage and `localStorage` is unavailable; check the console for `FP-1002` |
| Old version after release | raw GitHub cache; wait a few minutes or force an update in the manager |
| No styles | a strict CSP blocked the injected `<style>`; report it with the page URL |

## Repository hygiene

`node_modules/`, `dist/`, `dev/`, and any `superpowers` folder
(`docs/superpowers/`, `.superpowers/`) are gitignored. The harness lives under
`dev/`, so it is intentionally not published. Keep it that way when adding
tooling.
