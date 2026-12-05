# Security Policy

## Supported versions

Flicksbar Plus is a client-side userscript distributed through its userscript
manager, which updates it from `main`. Only the latest release is supported.

| Version | Supported |
|---|---|
| Latest release on `main` | Yes |
| Older releases | No |

## No network access

The script declares no `@connect` entries and makes no network requests. It
does not read cookies, credentials or browsing history, and it does not collect
page content: it uses the current URL and queries the page's layout only to
decide where to insert the button. The only stored data is the settings object,
kept locally by the userscript manager (with a `localStorage` fallback when GM
storage is unavailable).

The script builds a URL to the mirror domain configured by the user. It never
opens that URL automatically and never sends the current page anywhere by
itself. Opening the link is an explicit user action, subject to the terms and
legality of the target site in the user's jurisdiction.

## Reporting a vulnerability

Please report security issues privately through GitHub Security Advisories on
[NemoKing1210/flicksbar-plus](https://github.com/NemoKing1210/flicksbar-plus/security/advisories)
or contact the maintainer [@NemoKing1210](https://github.com/NemoKing1210).
Do not open a public issue for a vulnerability before it is fixed.

## Affiliations

This project is not affiliated with Kinopoisk, Yandex, kinokino, Flicksbar or
any mirror operator. The mirror domain is a user setting, not a bundled
service.
