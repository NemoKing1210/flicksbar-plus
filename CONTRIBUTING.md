# Contributing to Flicksbar Plus

Thanks for taking a look. This is a small, dependency-light userscript; the
most useful contributions are bug reports with a concrete Kinopoisk page,
selector updates when Kinopoisk changes its markup, translations, and focused
tests.

## Ground rules

- Keep the script client-side and privacy-first: no analytics, no telemetry,
  no remote configuration, no `@connect`, no additional permissions without a
  strong reason.
- Do not add features whose purpose is to bypass paywalls, DRM, regional
  restrictions or account limits. The script only builds a link.
- Keep the project free of affiliation claims. It is not connected to
  Kinopoisk, Yandex or any mirror.
- Match the existing style: vanilla ES modules, no framework, no TypeScript.
  DOM helpers live in `src/utils/dom.js`; UI nodes carry `data-fp-ui`; storage
  keys use the `fp_` / `fp:` prefixes.

## Before you start

- Node.js 20 or newer (`.nvmrc` pins 22).
- Read [AGENTS.md](AGENTS.md) for the architecture and conventions, and
  [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for the local QA harness.
- Check [TODO.md](TODO.md) and existing issues so work is not duplicated.

## Setup

```bash
npm ci
npm run dev        # Vite dev build with vite-plugin-monkey
npm test           # node:test unit suite
npm run ci         # i18n check, tests, build and artifact verification
```

## Making a change

1. For a bug, add a failing test that shows the wrong behaviour first, then
   fix it. Pure logic (URL mapping, settings normalization, i18n) is easy to
   test without a browser; see `tests/` and the stubs in `tests/stubs/`.
2. Keep feature code inside its feature folder. A feature exports a definition
   registered with `registerFeature`, with `id`, `order`, `fields` and the
   `init` / `apply` / `scan` / `navigate` hooks. Cross-feature communication
   goes through the bus (`src/core/bus.js`), never through imports.
3. Add every new user-facing string to both `src/i18n/locales/en.js` and
   `src/i18n/locales/ru.js`. Run `npm run check:i18n`; it fails on missing,
   extra, empty or placeholder-mismatched keys.
4. Run `npm run ci`. The build writes `dist/` and copies the two root
   artifacts; the verification step compares hashes and metadata. Commit the
   rebuilt `flicksbar-plus.user.js` and `flicksbar-plus.meta.js` with your
   source change, never by hand.
5. Include a short changelog entry under `[Unreleased]` in
   [CHANGELOG.md](CHANGELOG.md) for user-visible changes.

## Pull request checklist

- [ ] `npm run ci` passes locally.
- [ ] New behaviour is covered by a test, or the PR explains why it cannot be.
- [ ] English and Russian strings are both updated.
- [ ] `README.md` and `README.ru.md` stay in sync if user-facing behaviour
      changed.
- [ ] No secrets, no generated `dist/`, no `dev/` harness output, no
      `superpowers` folders are included.
- [ ] The change does not add network access or data collection.

## Reporting a bug

Include:

- the userscript manager and version (Tampermonkey, Violentmonkey, ...);
- the browser and version;
- the exact Kinopoisk URL (or a shortened form such as
  `https://www.kinopoisk.ru/film/301/`);
- what you expected and what happened;
- a screenshot if the button is misplaced or invisible.

Redact anything personal from screenshots and console output. For security
issues, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.

## License

By contributing you agree that your contribution is licensed under the MIT
License, the same as the project.
