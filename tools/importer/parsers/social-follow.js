/* eslint-disable */
/* global WebImporter */

/**
 * social-follow parser (Surface "Do more with Surface" articles: back-to-top band only).
 *
 * Source: .back-to-top-button .fixed-back-to-top > a[href="#page-top"] ("Back to top")
 * Block model (blocks/social-follow/social-follow.js, content/en-us/surface/do-more-with-surface):
 * rows are classified by content; a row whose only link is an in-page link (#...) becomes the
 * sticky back-to-top band:
 *   | social-follow |
 *   | <p><a href="#page-top">Back to top</a></p> |
 */

function clean(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

export default function parse(element, { document }) {
  const source = element.querySelector('a[href^="#"]') || element.querySelector('a[href]');
  const p = document.createElement('p');
  const a = document.createElement('a');
  const href = source ? source.getAttribute('href') : '';
  a.setAttribute('href', href && href.startsWith('#') ? href : '#page-top');
  a.textContent = (source && (clean(source.textContent) || clean(source.getAttribute('aria-label')))) || 'Back to top';
  p.append(a);

  const cells = [[p]];
  const block = WebImporter.Blocks.createBlock(document, { name: 'social-follow', cells });
  element.replaceWith(block);
}
