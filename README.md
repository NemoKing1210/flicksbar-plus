<div align="center">

<img src="assets/icon.svg" width="96" height="96" alt="Flicksbar Plus icon">

# Flicksbar Plus

**A mirror link for Kinopoisk film, series and cartoon pages.**

[![CI](https://github.com/NemoKing1210/flicksbar-plus/actions/workflows/ci.yml/badge.svg)](https://github.com/NemoKing1210/flicksbar-plus/actions/workflows/ci.yml)
[![Version](https://img.shields.io/badge/version-0.1.0-a855f7)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D20-43853d)](package.json)

[Русская версия](README.ru.md)

</div>

Flicksbar Plus adds a single, deliberate button to Kinopoisk title pages. The
button points to the exact page you are already looking at, with only the
domain swapped for a mirror you control. No account, no backend, no network
requests.

```
https://www.kinopoisk.ru/film/301/  ->  https://kinokino.win/film/301/
```

## Features

- **One click, same page.** Path, query string and hash are preserved; only
  the origin changes.
- **Mirror is a setting.** Change the target domain at any time; the preview
  updates as you type and the change applies immediately after saving.
- **Sensible placement.** The button sits next to Kinopoisk's own action
  buttons. If the layout changes or those buttons are missing, it falls back
  to an inline spot after the title, then to a fixed corner.
- **Side panel settings.** The gear slides in a full-height rail with
  **Button**, **Interface** and **About** sections. Related options are grouped
  into cards, and the rail's left edge can be dragged to any width. On a wide
  window the page shifts aside so every preview stays visible.
- **Works with SPA navigation.** Moving between titles without a reload
  updates or removes the button as needed.
- **Settings that cannot break the page.** Corrupt or missing storage falls
  back to defaults; an invalid mirror address is rejected and normalized.
- **English and Russian UI**, following the browser language by default.
- **No tracking.** The script makes no requests and collects nothing.

## Install

1. Install a userscript manager:
   [Tampermonkey](https://www.tampermonkey.net/) or
   [Violentmonkey](https://violentmonkey.github.io/) (recommended).
2. Open the install link:

   **[Install Flicksbar Plus](https://raw.githubusercontent.com/NemoKing1210/flicksbar-plus/main/flicksbar-plus.user.js)**

3. Confirm the installation in your manager.

The script checks the same URL for updates through the manager, so later
releases arrive without reinstalling.

> A userscript manager that provides `GM_getValue` / `GM_setValue` is
> recommended. Without them the script still works: settings then fall back
> to `localStorage` for `kinopoisk.ru`. The manager menu command is optional.

## Usage

Open any film or series page on `kinopoisk.ru`. The button appears in the
title's action area:

- **Watch** opens the mirrored page in a new tab by default.
- The small **gear** attached to it opens the settings panel: a full-height
  rail that slides in from the right. The two controls form one segmented
  button group. On a wide window the page is pushed aside; on
  a narrow one the panel overlays it. Drag the rail's left edge to resize it —
  the width is remembered for the next time. You can hide the gear and use the
  userscript manager's menu command instead.
- The rail has three sections: **Button**, **Interface** and **About**, with
  related settings grouped into cards. **Save** applies the changes,
  **Cancel** restores the previous state (including the on-page preview), and
  **Reset** returns every option to its default.
- `Escape` closes the panel; `Ctrl+Enter` (or `Cmd+Enter`) saves. The resize
  handle also responds to the arrow keys, Home/End and double-click.

### Settings

| Option | Default | What it does |
|---|---|---|
| Mirror origin | `https://kinokino.win` | Domain used in the generated link. Bare hosts such as `kinokino.win` are accepted and normalized to `https://`. |
| Open in a new tab | On | Opens the mirror in a new tab. Turn off to navigate in the current tab. |
| Button placement | Automatic | `Automatic` tries Kinopoisk's action buttons, then the title, then a fixed corner. `Next to buttons` and `Fixed corner` force one mode. |
| Show settings gear | On | Adds the gear as a second segment of the button group. |
| Language | Auto | `Auto`, `English` or `Русский`. |

### Supported pages

Title pages are recognized by their route:

- `https://www.kinopoisk.ru/film/<id>/` — films
- `https://www.kinopoisk.ru/series/<id>/` — series
- cartoons use the same `/film/` and `/series/` routes

Other pages (search, lists, actor pages, the homepage) do not get a button.
Query strings and hashes are kept, so a link such as
`/film/301/?utm_source=...` maps to `https://kinokino.win/film/301/?utm_source=...`.

## Privacy and security

- No `@connect`, no `fetch`, no `XMLHttpRequest`, no cookies, no credentials.
- The only stored data is the settings object, kept by your userscript
  manager (or `localStorage` as a fallback).
- The script never opens the mirror automatically. Following the link is your
  explicit action.

See [SECURITY.md](SECURITY.md) for the full policy and how to report an issue.

## Development

Requires Node.js 20+ (`.nvmrc` pins 22).

```bash
npm ci
npm run dev            # development build
npm test               # unit tests
npm run check:i18n     # locale consistency
npm run ci             # i18n + tests + build + artifact verification
```

Architecture: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Local QA harness
and manual checklist: [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md). Agent and
contributor conventions: [AGENTS.md](AGENTS.md),
[CONTRIBUTING.md](CONTRIBUTING.md). Roadmap: [TODO.md](TODO.md).

## Disclaimer

This is an independent, unofficial project. It is not affiliated with
Kinopoisk, Yandex, kinokino, Flicksbar or any mirror operator. The mirror
domain is a user setting, not a service bundled with the script. The project
does not host, proxy, distribute or endorse any content, and it does not
bypass paywalls, DRM or regional restrictions. You are responsible for
complying with the laws and terms that apply to you.

## License

[MIT](LICENSE) © 2026 NemoKing1210
