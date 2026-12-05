# Architecture

This document describes how Flicksbar Plus is put together, why the pieces
are separate, and where the failure boundaries are. It is written for someone
who needs to change the script without breaking the page it runs on.

## Goals

- Add exactly one mirror link to Kinopoisk film and series title pages.
- Never guess a mirror's internal routes: preserve path, query and hash and
  replace only the origin.
- Make the mirror a setting that can change at any time, without a rebuild.
- Survive Kinopoisk's client-side rendering, changing selectors and missing
  mount points.
- Survive corrupt or unavailable storage.
- Stay dependency-free in the browser, with no network access and no data
  collection.

## Non-goals

- Scraping, proxying, downloading or playing content.
- Bypassing paywalls, DRM or regional restrictions.
- Supporting every Kinopoisk route; only title roots are in scope.
- A framework, a router, or a general-purpose userscript template.

## Runtime overview

```
src/main.js
  ├─ core/settings.js ── storage.js (GM_* → localStorage)
  │                    └─ schema.js (defaults + normalization)
  ├─ core/features.js  ← features register themselves on import
  │      ├─ features/general   (language)
  │      ├─ features/link      (mirror link)
  │      └─ features/settings  (side panel + menu command)
  ├─ core/scan.js      (MutationObserver + SPA navigation)
  └─ core/bus.js       (feature events)
```

The browser bundle is produced by Vite. `vite-plugin-monkey` adds the
userscript metadata and emits `flicksbar-plus.user.js` plus
`flicksbar-plus.meta.js`; `scripts/copy-dist.mjs` copies both to the repo root
so the raw GitHub URL is always the install URL.

## Boot sequence

1. `src/main.js` imports the CSS and every feature module. Import order does
   not matter; features register themselves into a map.
2. `boot()` guards against double injection with `data-fp-root` on
   `<html>`, then calls `loadSettings()`. Settings are normalized against the
   registered schemas before any feature sees them.
3. Features run in `order`: `general` (0) configures the locale first,
   `link` (20) renders the button, `settings` (900) wires the side panel.
   For each feature, `init()` runs once, then `apply(cfg, null)`.
4. Each feature subscribes to `settings:<id>`; a change re-runs only that
   feature's `apply`.
5. `startScanning()` installs one debounced `MutationObserver` on
   `<html>`; `startNavigationWatch()` patches `history.pushState` /
   `replaceState`, listens to `popstate` / `hashchange` and polls the URL
   every 500 ms as a safety net.
6. `scanNow()` runs an initial sync. Because the script runs at
   `document-start`, `whenReady(scanNow)` repeats it once the DOM exists.

If a manager injects before `<html>` exists, `whenReady(boot)` defers the
whole sequence instead of dereferencing a null root.

## Settings model

Settings are a single object:

```js
{
  general: { language: 'auto' },
  link: {
    enabled: true,
    target: 'https://kinokino.win',
    openInNewTab: true,
    placement: 'auto',
    showSettingsButton: true
  }
}
```

`src/core/schema.js` defines four field types:

| Builder | Normalization |
|---|---|
| `field.bool(default)` | only real booleans survive |
| `field.enum(values, default)` | value must be in `values` |
| `field.string(default, { maxLength })` | trimmed and truncated |
| `field.origin(default)` | parsed to a bare HTTP(S) origin |

`normalizeFields` drops unknown keys and replaces invalid values with
defaults. The same normalizer runs on load, on save and on preview, so a
hand-edited `localStorage` entry, an old schema or a corrupted write cannot
produce an invalid live state. Adding a setting is a schema change plus the
matching locale strings.

Storage is `GM_getValue` / `GM_setValue` when available, with a
`localStorage` fallback under the `fp:` prefix. `setValue` reports whether
the write reached any backend; the settings panel surfaces a failed save
instead of pretending it succeeded.

### Save, preview and cancel

The settings panel owns a detached draft. Every valid edit is normalized and
passed to `previewSettings()`, which swaps the live settings and announces
the change without persisting it. Features react exactly as on a real save,
so the button and its href visibly track the draft.

- **Save** calls `saveSettings(draft)`: normalize, replace live and
  `persisted`, write, announce.
- **Cancel**, `Escape` and the close button restore the snapshot taken when
  the panel opened.
- **Reset** previews defaults; it still requires Save to persist.

`persisted` is kept separately from the live preview so a quick action or a
backup save never writes an unsaved draft.

## Feature registry

A feature is a self-contained module:

```js
registerFeature({
  id: 'link',
  order: 20,
  fields: { /* schema */ },
  init() {},                       // once, after settings load
  apply(cfg, prev) {},             // init and on settings:<id>
  scan(root) {},                   // debounced DOM changes
  navigate(url) {},                // SPA URL change
});
```

`registerFeature` rejects missing `id`/`fields` and duplicates. `runHook`
and `runFeatureHook` wrap every call in `try/catch` and log a stable code, so
one broken feature cannot prevent the others from initializing or resyncing.
Features communicate through `src/core/bus.js` (`on`, `off`, `emit`); they do
not import each other's internals. `link` emits `panel:open`; `settings`
listens for it. `general` emits `locale`; `link` re-renders its labels on it.

## URL mapping

`features/link/url.js` is pure and fully unit-tested:

- `isTitlePath(pathname)` accepts only `/film/<digits>` and
  `/series/<digits>` with an optional trailing slash. Cartoons use the same
  routes; subpages (cast, trailers, stills) are excluded.
- `buildTargetUrl(href, target)` parses the current URL, keeps `pathname`,
  `search` and `hash`, and prefixes the normalized target origin. It rejects
  non-HTTP(S) inputs.
- `normalizeTarget` / `normalizeOrigin` accept bare hosts, add `https://`,
  strip paths and trailing slashes, reject credentials, non-HTTP schemes and
  single-label typos, and keep `http://` for `localhost` / loopback so a local
  mock can be used as a target.

`features/link/state.js` is the single decision point: given settings and the
current href it returns either `null` (disabled, wrong page, invalid URL) or a
render state (`href`, host label, kind, id, new-tab flag, placement, gear
flag). `features/link/index.js` does the DOM work; it has no URL rules of its
own.

Examples:

```
/film/301/                    -> https://kinokino.win/film/301/
/series/464963?foo=1#cast     -> https://kinokino.win/series/464963?foo=1#cast
/film/301/cast/               -> no button
```

## Mounting strategy

Kinopoisk markup is not a stable API, so mounting is layered:

1. `findMount()` tries the targets in `MOUNT_TARGETS`, in order. The current
   Kinopoisk button row is matched by its stable CSS-module substring
   (`[class*="buttonsContainer"]`, e.g. `styles_buttonsContainer__Kcrch`) and
   is marked `inside: true`, so the mirror group is appended as a child and
   lines up with the native buttons. Older containers follow
   (`[data-test-id="ContentActions"]`, `[data-tid="ContentActions"]`,
   `[data-test-id="ContentActionsTransition"]`, `.film-header__buttons`,
   `[class*="Buttons_container"]`, `[class*="actionButtons"]`); the group is
   inserted right after those. Invisible, disconnected or zero-size nodes are
   skipped.
2. If none match, `h1` on the page is used as an inline anchor.
3. If no anchor exists, the button goes into a fixed bottom-right container
   appended to `<body>`. Before `<body>` exists, the sync simply returns and
   the next scan retries.

`placement` can force `inline` (no button if no known anchor) or `floating`
(always bottom-right); `auto` uses the fallback chain. The chosen mode is
exposed as `data-fp-placement` on the group for debugging.

All script-owned nodes are marked with `data-fp-ui`. The mutation observer
ignores records that consist only of such nodes, so rendering the button does
not trigger an endless rescan loop. `isLive()` checks both presence and
`isConnected`, which prevents both "reuse a removed node" and the classic
`null.isConnected !== false` bug.

## Scan and navigation

Kinopoisk is a SPA and also re-renders the title block after data loads. A
single observer on `<html>` watches `childList`, `subtree`, `class`,
`hidden`, `style`, `data-test-id` and `data-tid`. Real mutations are debounced
by 350 ms and emitted as `scan`; every feature's `scan` hook re-syncs.

SPA navigation is detected three ways: patched `pushState`/`replaceState`,
`popstate`/`hashchange`, and a 500 ms href poll (`unref`'d where supported).
On change, `navigate` runs and the link feature re-resolves the page, which
adds, updates or removes the button. Because the state is derived from the
current URL every time, there is no separate route table to keep in sync.

## Settings panel

`features/settings/panel.js` builds a full-height rail that slides in from the
right. Its left column is a section rail (**Button**, **Interface**, **About**);
the left edge slides the page aside on wide windows, so a live preview stays
visible. Settings inside a section are grouped into titled cards (General,
Mirror, Behaviour, Interface) instead of one long form. The same file provides:

- `Escape` to cancel, `Ctrl+Enter` / `Cmd+Enter` to save, and a visible
  Save / Cancel / Reset footer;
- a resize handle on the left edge: drag it, or focus it and use the arrow
  keys / Home / End; double-click restores the default width. The width is a
  view preference stored separately from the settings, so Cancel never changes
  it. `features/settings/width.js` clamps it to 320–720 px and to a smaller
  viewport, keeping a strip of the page visible;
- dock geometry: `html.fp-settings-docked` plus a `--fp-panel-dock` variable
  push the page by the current panel width plus a gap. Below 960 px the panel
  overlays the page instead of shifting it; below 560 px it fills the window
  and the resize handle is hidden;
- a live preview of the generated URL for the current title page;
- a status line for save failures, using `lastPersistSucceeded()`;
- focus restoration to the opener. The rail is `role="complementary"`, not a
  modal: it has no backdrop, no focus trap and no body scroll lock, so the
  page stays usable while settings are changed;
- cleanup in the open path: if rendering throws, the keydown listener, resize
  listener, dock class and CSS variables are cleared before the partial DOM is
  removed.

The feature itself (`features/settings/index.js`) subscribes to `panel:open`,
closes the rail on navigation and registers the manager menu command when
`GM_registerMenuCommand` exists.

## Internationalization

`src/i18n/` holds `en` and `ru` dictionaries and a `t()` that falls back to
English, then to the key. `configureLocale('auto')` resolves the browser
language once; an explicit `en`/`ru` overrides it. Placeholder substitution is
`{name}` based. `scripts/check-i18n.mjs` scans namespace-shaped string
literals in `src/`, compares both dictionaries for missing, extra, empty and
placeholder-mismatched keys, and fails CI on a mismatch.

## Build and artifacts

`npm run build` runs Vite and then copies the two artifacts from `dist/` to
the repo root. The version comes from `package.json`; update/download URLs
point at the raw `main` branch. The custom `cssSideEffects` injector creates a
`<style data-fp-ui>` node directly (no `GM_addStyle` grant) and defers to
`DOMContentLoaded` if the manager injected before `<head>` existed.

`npm run verify:artifacts` hashes root vs `dist/`, checks the expected grants
(`GM_getValue`, `GM_setValue`, `GM_registerMenuCommand`), both match patterns,
the update/download URLs and `@run-at document-start`. CI runs
`check:i18n → test → build → verify:artifacts`.

## Fault tolerance

| Failure | Behaviour |
|---|---|
| Storage missing, corrupt or unavailable | defaults are used; writes fall back to `localStorage`; a failed save is reported |
| Unknown setting key / wrong type | dropped or replaced by the default by the schema normalizer |
| Invalid mirror address | rejected by `parseOrigin`; previous/default value stays |
| Kinopoisk selector changes | later selectors, then `h1`, then the floating corner |
| No `<body>` at document-start | sync returns; the next scan or DOM-ready retry mounts |
| Feature hook throws | caught and logged with a stable code; other features continue |
| Panel render throws | listener, dock class, CSS variable and partial DOM are rolled back |
| Rendering loop from our own DOM | observer ignores `data-fp-ui`-only mutations |
| Removed button node | `isLive()` forces a fresh group instead of reusing it |

## Debugging

Enable verbose logs with `window.__FP_DEBUG__ = true` or
`localStorage.setItem('fp_debug', '1')`, then reload. Errors and warnings are
always logged with stable codes:

| Code | Area |
|---|---|
| `FP-1001` | event bus listener failure |
| `FP-1002` | settings persistence |
| `FP-1010` | feature lifecycle hook |
| `FP-1101` | link state resolution |
| `FP-1102` | link rendering |
| `FP-1201` | settings panel rendering |

## Testing strategy

Pure modules (URL mapping, schema, storage normalization, i18n, button
markup, link state, feature registry, bus, scan helpers) are tested with
`node:test` and no browser. DOM-dependent helpers use the minimal fakes in
`tests/stubs/`. The local harness in `dev/harness/` covers what unit tests
cannot: real layout, real MutationObserver, real SPA history changes and the
panel's slide, tab, resize and focus behaviour. See [DEVELOPMENT.md](DEVELOPMENT.md)
for the manual checklist.
