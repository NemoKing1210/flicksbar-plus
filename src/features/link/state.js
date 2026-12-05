import { buildTargetUrl, targetHostLabel, titlePageOf } from './url.js';

/**
 * Resolve the current page and settings into everything the button needs.
 * Pure: returns `null` when there is no button to show.
 *
 * @param {Record<string, any>} cfg - the `link` settings section
 * @param {string} href - the current page URL
 * @returns {{
 *   active: true,
 *   href: string,
 *   host: string,
 *   kind: 'film' | 'series',
 *   id: string,
 *   openInNewTab: boolean,
 *   placement: 'auto' | 'inline' | 'floating',
 *   showSettings: boolean,
 * } | null}
 */
export function resolveLinkState(cfg, href) {
  if (!cfg?.enabled) return null;

  const page = titlePageOf(href);
  if (!page) return null;

  const target = buildTargetUrl(href, cfg.target);
  if (!target) return null;

  const placement = ['auto', 'inline', 'floating'].includes(cfg.placement)
    ? cfg.placement
    : 'auto';

  return {
    active: true,
    href: target,
    host: targetHostLabel(cfg.target),
    kind: page.kind,
    id: page.id,
    openInNewTab: cfg.openInNewTab !== false,
    placement,
    showSettings: cfg.showSettingsButton !== false,
  };
}
