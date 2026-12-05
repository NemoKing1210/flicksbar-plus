# Flicksbar Plus

<p align="center">

<img src="assets/icon.svg" width="72" height="72" alt="Flicksbar Plus">

</p>

<p align="center">

[![CI](https://github.com/NemoKing1210/flicksbar-plus/actions/workflows/ci.yml/badge.svg)](https://github.com/NemoKing1210/flicksbar-plus/actions/workflows/ci.yml)
[![Install userscript](https://img.shields.io/badge/Install-userscript-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/flicksbar-plus/main/flicksbar-plus.user.js)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](https://github.com/NemoKing1210/flicksbar-plus/blob/main/LICENSE)
[![Version](https://img.shields.io/badge/version-0.1.0-green?style=for-the-badge)](https://github.com/NemoKing1210/flicksbar-plus/blob/main/CHANGELOG.md)

</p>

<p align="center">

**English** · [Русский](README.ru.md)

</p>

A userscript for [Kinopoisk](https://www.kinopoisk.ru) that adds one deliberate
button to film, series and cartoon pages. The button opens the exact page you
are already looking at on a mirror you choose — the path, query string and
hash stay the same, only the origin changes. No account, no backend, no
network requests.

> **Status:** `0.1.0`. A mirror button mounted inside Kinopoisk's own action
> row, a resizable settings rail, optional gear as a segmented part of the
> button, three placement modes and English/Russian UI.

> The script's `@updateURL` / `@downloadURL` point at GitHub `main` — the raw
> install URL below is always the newest build.

```
https://www.kinopoisk.ru/film/301/  ->  https://kinokino.win/film/301/
```

## Quick install

1. Install a userscript manager ([Tampermonkey](https://www.tampermonkey.net/),
   [Violentmonkey](https://violentmonkey.github.io/) or
   [ScriptCat](https://scriptcat.org/) recommended).
2. Install from GitHub (raw URL below).

**Install URL (GitHub — newest):**

```
https://raw.githubusercontent.com/NemoKing1210/flicksbar-plus/main/flicksbar-plus.user.js
```

[![Install](https://img.shields.io/badge/Install-GitHub_raw-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/flicksbar-plus/main/flicksbar-plus.user.js)

### Install from URL (dashboard)

| Manager | Path |
|---------|------|
| Tampermonkey | Dashboard → **Utilities** → **Install from URL** |
| Violentmonkey | Dashboard → **+** → **Install from URL** |
| ScriptCat | **Install from URL** with the raw URL |

### Manual install

1. Open the built [`flicksbar-plus.user.js`](https://github.com/NemoKing1210/flicksbar-plus/blob/main/flicksbar-plus.user.js) in this repository (or run `npm run build` after cloning).
2. Copy the entire file contents.
3. In your userscript manager, create a new script and paste the code.
4. Save and enable the script.

Open the settings from the gear attached to the **Watch** button, or from the
userscript manager's menu command.

## Updates

Supported userscript managers update the script automatically from the raw
GitHub file through its `@updateURL` / `@downloadURL` metadata — there is
nothing to reinstall. Every release and its date is recorded in
[CHANGELOG.md](CHANGELOG.md).

Release steps for maintainers: see the checklist in
[CONTRIBUTING.md](CONTRIBUTING.md).

## Features

### Mirror button

The button sits next to Kinopoisk's own actions on a title page. It keeps the
page you are on and replaces only the origin:

- `/film/<id>/`, `/series/<id>/` and the routes cartoons use are recognized;
  search, lists, actor pages and the homepage get no button.
- Query strings and hashes are preserved, so
  `/film/301/?utm_source=...` maps to
  `https://kinokino.win/film/301/?utm_source=...`.
- The link is a compact **Watch** / **Смотреть** pill with a play mark. It can
  open the mirror in a new tab (default) or in the current one.
- The button mounts as a child of Kinopoisk's current CSS-module button row
  (`styles_buttonsContainer__*`), so it lines up with the native controls. If
  that row is gone, it falls back to the older `ContentActions` containers,
  then to a spot after the heading, and finally to a fixed corner.
- With **Show settings gear** on, the gear becomes a second segment of the same
  pill: two controls, one rounded gradient shape. Hiding the gear leaves a
  single fully rounded **Watch** button.
- The pill matches Kinopoisk's own 52px buttons: 24px icons, 16px/600 text, a
  subtle `scale(1.05)` on hover and a slight dim of the segment under the
  pointer. There is no decorative drop shadow.
- SPA navigation is handled: moving between titles rebuilds the link, leaving
  a title page removes the button, and a re-rendered title block re-mounts it.

### Settings panel

The gear slides in a full-height rail from the right.

- On a wide window the page shifts aside instead of being covered; below
  960 px the rail overlays the page, and below 560 px it fills the window.
- Drag the rail's left edge to resize it between 320 and 720 px. It opens at
  720 px, the width is remembered for next time, and the handle also responds
  to the arrow keys, Home/End and a double-click reset.
- Settings are grouped into titled cards: **Button** keeps General, Mirror and
  Behaviour apart; **Interface** holds the gear and language options; **About**
  shows the version and links.
- Every edit previews on the page immediately. **Save** persists and closes;
  **Cancel**, the close button or `Escape` restore the saved state, including
  the on-page preview; **Reset** returns every field to its default without
  saving. `Ctrl+Enter` / `Cmd+Enter` saves.
- The rail is available in light and dark themes and collapses its tab labels
  to icons on phone-width windows.

## Settings

Stored by the userscript manager (GM storage) under `fp_settings_v1`, with a
`localStorage` fallback when the manager does not provide one. Every value is
normalized on load, so a corrupt or old blob falls back to defaults instead of
breaking the page. The panel width is a view preference kept separately under
`fp_panel_width_v1`.

| Option | Default | What it does |
|---|---|---|
| Mirror link | On | Shows the button on title pages. Turning it off removes everything from the page. |
| Mirror origin | `https://kinokino.win` | Domain used in the generated link. Bare hosts such as `kinokino.win` are accepted and normalized to `https://`. Invalid values are rejected. |
| Open in a new tab | On | Opens the mirror in a new tab. Turn off to navigate in the current tab. |
| Button placement | Automatic | `Automatic` tries Kinopoisk's action buttons, then the title, then a fixed corner. `Next to the buttons` and `In the screen corner` force one mode. |
| Show settings gear | On | Adds the gear as a second segment of the button group. |
| Language | Browser language | `Browser language`, `English` or `Русский`. The choice re-renders the button and the rail without losing the active section. |

## Development

Requires Node.js 20+ (`.nvmrc` pins 22).

```bash
npm ci
npm run dev            # development build with a hot-reloading userscript
npm test               # node:test unit suite
npm run check:i18n     # locale key/placeholder consistency
npm run build          # production bundle → dist/, copied to the repo root
npm run ci             # i18n + tests + build + artifact verification
```

Architecture: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Local QA harness
and the manual checklist: [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

The root `flicksbar-plus.user.js` and `flicksbar-plus.meta.js` are generated;
change `src/` and rebuild rather than editing them by hand.

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) for setup,
conventions and the pull-request checklist; the task backlog is in
[TODO.md](TODO.md).

## Security

Report vulnerabilities privately — see [SECURITY.md](SECURITY.md). Do not open
a public issue for a security problem.

## Privacy

- No `@connect`, no `fetch`, no `XMLHttpRequest`, no cookies, no credentials.
- The only stored data is the settings object, kept by your userscript
  manager (or `localStorage` as a fallback), plus the panel width preference.
- The script never opens the mirror automatically. Following the link is your
  explicit action.

## More Plus scripts

The same approach — one settings panel, the same look — for other sites.

| Script | What it does | Install |
| --- | --- | --- |
| [YouTube Plus](https://github.com/NemoKing1210/youtube-plus) | Interface clean-up, player tools, comments, translation and Shorts controls for YouTube. | [Install](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/youtube-plus.user.js) |
| [Steam Plus](https://github.com/NemoKing1210/steam-plus) | Translation and a settings panel for the Steam Store and Community. | [Install](https://raw.githubusercontent.com/NemoKing1210/steam-plus/main/steam-plus.user.js) |
| [X Plus](https://github.com/NemoKing1210/x-plus) | Translation, media download and interface clean-up for X. | [Install](https://raw.githubusercontent.com/NemoKing1210/x-plus/main/x-plus.user.js) |
| [GitHub Plus](https://github.com/NemoKing1210/github-plus) | A settings panel and a fullscreen gallery for images in rendered Markdown. | [Install](https://raw.githubusercontent.com/NemoKing1210/github-plus/main/github-plus.user.js) |
| [Letterboxd Plus](https://github.com/NemoKing1210/letterboxd-plus) | External film ratings and interface improvements. | [Install](https://raw.githubusercontent.com/NemoKing1210/letterboxd-plus/main/letterboxd-plus.user.js) |
| [Backloggd Plus](https://github.com/NemoKing1210/backloggd-plus) | Extra game information and a richer interface. | [Install](https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/backloggd-plus.user.js) |

## Disclaimer

This is an independent, unofficial project. It is not affiliated with
Kinopoisk, Yandex, kinokino, Flicksbar or any mirror operator. The mirror
domain is a user setting, not a service bundled with the script. The project
does not host, proxy, distribute or endorse any content, and it does not
bypass paywalls, DRM or regional restrictions. You are responsible for
complying with the laws and terms that apply to you.

## License

[MIT](LICENSE) © 2026 NemoKing1210
