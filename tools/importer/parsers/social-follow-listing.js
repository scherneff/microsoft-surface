/* eslint-disable */
/* global WebImporter */

/**
 * social-follow parser for the "Do more with Surface" listing pages: "Follow us:" + RSS icon
 * link, then the back-to-top band, in one block (same model as the migrated hub page):
 *   | h3 "Follow us:" |
 *   | RSS icon | RSS link |
 *   | <p><a href="#page-top">Back to top</a></p> |
 * Source: .socialfollow (follow row) + .back-to-top-button (taken from the page and removed).
 */

const clean = (t) => (t || '').replace(/\s+/g, ' ').trim();

export default function parse(element, { document }) {
  const cells = [];
  const heading = element.querySelector('h1, h2, h3, h4, h5, h6');
  if (heading) {
    const h3 = document.createElement('h3');
    h3.textContent = clean(heading.textContent);
    cells.push([[h3]]);
  }
  element.querySelectorAll('a[href]').forEach((src) => {
    const icon = src.querySelector('img');
    const label = clean(src.getAttribute('aria-label')) || clean(icon && icon.getAttribute('alt')) || clean(src.textContent);
    const p = document.createElement('p');
    const a = document.createElement('a');
    a.href = src.getAttribute('href');
    a.textContent = label;
    p.append(a);
    let img = null;
    if (icon) {
      img = document.createElement('img');
      img.src = icon.getAttribute('src') || icon.getAttribute('data-src') || '';
      img.alt = icon.getAttribute('alt') || label;
    }
    cells.push([img && img.src ? [img] : '', [p]]);
  });

  const top = document.querySelector('.back-to-top-button');
  if (top) {
    const src = top.querySelector('a[href^="#"]');
    const p = document.createElement('p');
    const a = document.createElement('a');
    a.href = '#page-top';
    a.textContent = clean(src && (src.textContent || src.getAttribute('aria-label'))) || 'Back to top';
    p.append(a);
    cells.push([[p]]);
    top.remove();
  }

  const block = WebImporter.Blocks.createBlock(document, { name: 'social-follow', cells });
  element.replaceWith(block);
}
