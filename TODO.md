# Roadmap

A short, honest list. Items are not commitments; open an issue before starting
anything large.

## Next

- **Selector maintenance.** Kinopoisk changes its markup regularly. When the
  action container moves, add the new target to `MOUNT_TARGETS` (and say
  whether the button goes inside it or after it) plus a harness variant that
  reproduces the old and new layouts.
- **Firefox + Violentmonkey pass.** The unit suite and Chromium harness pass;
  repeat the manual checklist in Firefox with both Tampermonkey and
  Violentmonkey, including the `localStorage` fallback path.
- **Screenshots for the README.** One inline button, one settings panel, one
  floating fallback. Keep them small and free of personal data.

## Later

- **Export / import settings.** A small JSON copy-paste in the panel would
  make moving a mirror configuration between browsers easier. Must reuse the
  existing schema normalizer and never trust imported data.
- **Custom mount selector (advanced).** An optional CSS selector for the
  inline anchor would let users fix a broken layout without waiting for a
  release. It needs validation and a clear fallback when the selector matches
  nothing.
- **More locales.** The dictionary format and the i18n check already support
  it; each new locale needs a full translation and a native-name entry.
- **Panel tests.** Extend the fake DOM to cover open/preview/cancel/save, the
  tab rail and the resize handle without a browser.
- **Accessibility audit.** Verify the panel with a screen reader and keyboard
  only, and check contrast in both color schemes.

## Explicitly out of scope

- Downloading, proxying, streaming or hosting content.
- Bypassing paywalls, DRM, accounts or regional restrictions.
- Automatically discovering or rotating mirror domains.
- Any analytics, telemetry or remote configuration.
- A build-time dependency on a UI framework.
