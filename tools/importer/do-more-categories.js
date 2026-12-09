/* eslint-disable */
/**
 * "Do more with Surface" category pages (sub-nav tabs) that have been migrated. Links to these
 * (and to the "All" hub page) are rewritten to the migrated, site-relative pages; links to
 * categories not yet migrated keep their microsoft.com URL.
 * Add a slug here when its category page is migrated, then re-import the listing pages.
 */
import ARTICLE_CATEGORIES from './article-categories.js';

export const HUB_PATH = '/en-us/surface/do-more-with-surface';

export const MIGRATED_CATEGORIES = ['choose-the-best', 'set-up', 'productive', 'secure', 'play'];

/** Rewrites a hub or migrated-category URL to its site-relative path; others are unchanged. */
export function localizeCategoryUrl(href) {
  let url;
  try { url = new URL(href, 'https://www.microsoft.com'); } catch (e) { return href; }
  if (!/(^|\.)microsoft\.com$/.test(url.hostname)) return href;
  const path = url.pathname.replace(/\/$/, '');
  if (path === HUB_PATH) return HUB_PATH;
  const m = path.match(/^\/en-us\/surface\/do-more-with-surface\/([^/]+)$/);
  if (m && MIGRATED_CATEGORIES.includes(m[1])) return `${HUB_PATH}/${m[1]}`;
  return href;
}

/** Source articles that redirect to another (migrated) article: slug -> target slug. */
export const ARTICLE_REDIRECTS = {
  'advantages-of-copilot-plus-pcs': 'why-microsoft-surface-is-the-best-windows-device-experience',
};

const MIGRATED_ARTICLES = new Set(Object.keys(ARTICLE_CATEGORIES).map((k) => k.toLowerCase()));

/**
 * Rewrites a link to a migrated "Do more with Surface" article to its site-relative path
 * (lower-case, as the import saves it); links to articles that were not migrated are unchanged.
 */
export function localizeArticleUrl(href) {
  let url;
  try { url = new URL(href, 'https://www.microsoft.com'); } catch (e) { return href; }
  if (!/(^|\.)microsoft\.com$/.test(url.hostname)) return href;
  const m = url.pathname.replace(/\/$/, '').match(/^\/en-us\/surface\/do-more-with-surface\/([^/]+)$/i);
  if (!m) return href;
  let slug = m[1].toLowerCase();
  if (ARTICLE_REDIRECTS[slug]) slug = ARTICLE_REDIRECTS[slug];
  if (!MIGRATED_ARTICLES.has(slug)) return href;
  return `${HUB_PATH}/${slug}${url.hash}`;
}
