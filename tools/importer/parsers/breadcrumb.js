/* eslint-disable */
/* global WebImporter */

/**
 * breadcrumb parser (Surface "Do more with Surface" articles).
 *
 * Source: nav.cmp-breadcrumb .breadcrumb-link-parent > a  (Do more with Surface > category > title)
 * Block model (blocks/breadcrumb/breadcrumb.js): one cell, one <p><a> per crumb, last = current page.
 * The ancestor crumbs (all but the last) that point into /en-us/surface/do-more-with-surface on
 * www.microsoft.com are rewritten to site-relative paths, since those pages are migrated too.
 * The last crumb (current page) keeps its source URL.
 */

const MIGRATED_PREFIX = '/en-us/surface/do-more-with-surface';

function clean(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

function crumbHref(raw, isLast, document) {
  if (!raw) return '';
  let url;
  try {
    url = new URL(raw, document.baseURI || 'https://www.microsoft.com/');
  } catch (e) {
    return raw;
  }
  const onSite = /(^|\.)microsoft\.com$/i.test(url.hostname);
  const path = url.pathname.replace(/\/+$/, '');
  if (!isLast && onSite && (path === MIGRATED_PREFIX || path.startsWith(`${MIGRATED_PREFIX}/`))) {
    return `${path}${url.search}${url.hash}`;
  }
  return url.href;
}

export default function parse(element, { document }) {
  const nav = element.matches('nav') ? element : (element.querySelector('nav.cmp-breadcrumb, nav') || element);
  let links = [...nav.querySelectorAll('.breadcrumb-link-parent a[href]')];
  if (!links.length) links = [...nav.querySelectorAll('a[href]')];

  const content = links.map((a, i) => {
    const p = document.createElement('p');
    const link = document.createElement('a');
    link.href = crumbHref(a.getAttribute('href') || a.getAttribute('data-target-uri'), i === links.length - 1, document);
    link.textContent = clean(a.textContent) || clean(a.getAttribute('aria-label'));
    p.append(link);
    return p;
  }).filter((p) => p.textContent);

  const cells = [[content.length ? content : '']];
  const block = WebImporter.Blocks.createBlock(document, { name: 'breadcrumb', cells });
  element.replaceWith(block);
}
