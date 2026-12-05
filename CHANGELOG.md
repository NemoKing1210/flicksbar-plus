# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-06

### Added

- Mirror button on Kinopoisk film, series and cartoon title pages. The link
  keeps the current path, query and hash and replaces only the origin. The
  button is a compact pill labelled **Watch** / **Смотреть** and mounts inside
  the current CSS-module button row (`styles_buttonsContainer__*`), with the
  older action containers, the heading and the corner as fallbacks.
- Configurable mirror origin with validation and a live link preview.
- Sliding side settings panel with **Button**, **Interface** and **About**
  sections, grouped into titled cards. On a wide window the page shifts aside;
  on narrow windows the panel overlays it. The rail's left edge is a resize
  handle (drag, arrow keys, double-click to reset) and the chosen width is
  remembered. Save, Cancel (restores the page preview), Reset and a keyboard
  path (`Escape`, `Ctrl+Enter`).
- Placement modes: automatic (next to Kinopoisk's action buttons, falling back
  to a fixed corner), next to the buttons only, or always in the corner.
- Optional settings gear attached to the mirror link as one segmented button
  group, plus a userscript-manager menu command.
- English and Russian UI with automatic browser-language detection.
- `node:test` unit suite, i18n consistency check, artifact verification, CI
  workflow and a local Kinopoisk-shaped QA harness.
