/* eslint-disable */
/* global WebImporter */

/**
 * follow-share parser (Surface "Do more with Surface" articles).
 *
 * Source: .stickysocial .wdg-social-links > p ("Share this page") + ul > li > a > img
 * Block model (blocks/follow-share/follow-share.js): one cell with the heading paragraph and one
 * paragraph per network holding a link that wraps the icon picture. The block rebuilds each
 * share href from window.location, so the authored URLs only identify the network.
 */

function clean(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

function absUrl(url, document) {
  if (!url) return '';
  try {
    return new URL(url, document.baseURI || 'https://www.microsoft.com/').href;
  } catch (e) {
    return url;
  }
}

export default function parse(element, { document }) {
  const root = element.querySelector('.wdg-social-links') || element;
  const content = [];

  const titleEl = [...root.querySelectorAll('h1, h2, h3, h4, h5, h6, p')]
    .find((el) => !el.querySelector('a, img') && clean(el.textContent));
  const title = document.createElement('p');
  title.textContent = titleEl ? clean(titleEl.textContent) : 'Share this page';
  content.push(title);

  root.querySelectorAll('a[href]').forEach((a) => {
    const link = document.createElement('a');
    link.href = absUrl(a.getAttribute('href'), document);
    const label = clean(a.getAttribute('aria-label'));
    if (label) link.title = label;
    const img = a.querySelector('img');
    if (img && img.getAttribute('src')) {
      const picture = document.createElement('picture');
      const icon = document.createElement('img');
      icon.src = absUrl(img.getAttribute('src'), document);
      icon.alt = clean(img.getAttribute('alt')) || label;
      picture.append(icon);
      link.append(picture);
    } else {
      link.textContent = clean(a.textContent) || label || link.href;
    }
    const p = document.createElement('p');
    p.append(link);
    content.push(p);
  });

  const cells = [[content]];
  const block = WebImporter.Blocks.createBlock(document, { name: 'follow-share', cells });
  element.replaceWith(block);
}
