# AGENTS.md

Guidance for automated agents and contributors working in this repository.
`CLAUDE.md` points here; keep that pointer intact.

## What this project is

Flicksbar Plus is a client-side userscript for Kinopoisk film, series and
cartoon title pages. It adds one button whose link is the current page URL
with the origin replaced by a configurable mirror (default
`https://kinokino.win`). It has no backend, no network requests and no data
collection. It is not affiliated with Kinopoisk, Yandex or any mirror.

## Stack

- Vanilla ES modules; no framework, no TypeScript.
- Vite 6 + `vite-plugin-monkey` 5 for bundling and userscript metadata.
- `node:test` for unit tests. No test framework dependencies.
- Built artifacts committed at the repo root: `flicksbar-plus.user.js`,
  `flicksbar-plus.meta.js`.

## Layout

```
src/main.js                 boot sequence
src/core/                   constants, bus, features, schema, settings,
                            storage, scan, debug
src/features/general/       language
src/features/link/          URL mapping, state, button, mounting
src/features/settings/      side panel, tabs, resize, width and menu command
src/i18n/                   locale setup and en/ru dictionaries
src/utils/                  URL and DOM helpers
src/ui/icons.js             inline SVG icons
src/styles/                 base (button) and panel CSS
tests/                      node:test suites and stubs
scripts/                    i18n check, artifact copy/verify
docs/                       architecture and development docs
dev/harness/                local Kinopoisk-shaped QA server (gitignored)
```

## Conventions

- Every feature is registered with `registerFeature({ id, order, fields,
  init, apply, scan, navigate })` and imported by `src/main.js`. Hooks are
  isolated: a throwing feature must not prevent the others from running.
  Use the bus for cross-feature events; never import another feature's
  internals.
- Settings are declared with `field.bool/enum/string/origin` and are
  normalized on load, save and preview. Storage may be corrupt or absent;
  always fall back to defaults. Adding a field means adding it to the
  feature definition and both locale files, plus a test for its
  normalization.
- All UI nodes must be owned by the script: create them with `el()` or set
  `data-fp-ui` so the mutation observer ignores them. Text comes from `t()`;
  no hard-coded user-facing strings in components.
- URL handling: only `/film/<id>` and `/series/<id>` root paths are title
  pages. Preserve pathname, search and hash; replace only the origin. The
  target is validated with `normalizeTarget` and stored as a bare origin.
- Debug logging uses stable codes in `src/core/debug.js`
  (`FP-1001` ... `FP-1201`). Enable verbose logs with
  `window.__FP_DEBUG__ = true` or `localStorage.setItem('fp_debug', '1')`.
- No network access, no cookies, no credentials, no remote config. Do not
  add `@connect` or extra `@grant` entries without an explicit decision.
- Build output is generated. Edit `src/`, never the root `.user.js` or
  `dist/`; rebuild with `npm run build`.
- Keep `README.md` (English) and `README.ru.md` (Russian) in sync, as well as
  both locale files.

## Commands

```bash
npm ci
npm run dev           # development build
npm test              # unit tests
npm run check:i18n    # locale key/placeholder consistency
npm run verify:artifacts
npm run ci            # everything above plus build
```

## Git

- Do not commit `node_modules/`, `dist/`, `dev/`, or any `superpowers`
  folder (`docs/superpowers/`, `.superpowers/`); they are ignored.
- Commit source changes together with the regenerated root artifacts.
- Version lives in `package.json`; the build injects it into the userscript
  header. Update `CHANGELOG.md` for user-visible changes.

## Testing and QA

Pure logic is unit-tested without a browser. DOM/mounting code is exercised
with the stubs in `tests/stubs/`. For end-to-end checks, run the local
harness described in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) and follow
its manual checklist. A change is not done until `npm run ci` passes; state
the actual commands and results when reporting completion.
