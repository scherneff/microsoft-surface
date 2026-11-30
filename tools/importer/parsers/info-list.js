/* eslint-disable */
/* global WebImporter */

/**
 * info-list parser (Surface "Do more with Surface" articles).
 *
 * Source: .infolist h5.component-heading ("In this article:") + .info-rich-field ul
 * Block model (blocks/info-list/info-list.js): one cell with a heading and the bullet list.
 * The source h5 is kept as a heading (h5 level preserved); links inside list items are kept.
 */

function clean(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

function absUrl(url, document) {
  if (!url) return '';
  if (url.startsWith('#')) return url;
  try {
    return new URL(url, document.baseURI || 'https://www.microsoft.com/').href;
  } catch (e) {
    return url;
  }
}

/** Copy rich content keeping only semantic tags and href attributes. */
function sanitize(node, document) {
  const clone = node.cloneNode(true);
  clone.querySelectorAll('script, style, svg, button').forEach((el) => el.remove());
  clone.querySelectorAll('span, div, font').forEach((el) => el.replaceWith(...el.childNodes));
  [clone, ...clone.querySelectorAll('*')].forEach((el) => {
    [...el.attributes].forEach((attr) => { if (attr.name !== 'href') el.removeAttribute(attr.name); });
  });
  clone.querySelectorAll('a[href]').forEach((a) => a.setAttribute('href', absUrl(a.getAttribute('href'), document)));
  return clone;
}

export default function parse(element, { document }) {
  const content = [];

  const headingEl = element.querySelector('.component-heading, h1, h2, h3, h4, h5, h6');
  if (headingEl && clean(headingEl.textContent)) {
    const level = /^H[1-6]$/.test(headingEl.tagName) ? headingEl.tagName.toLowerCase() : 'h5';
    const h = document.createElement(level);
    h.textContent = clean(headingEl.textContent);
    content.push(h);
  }

  const rich = element.querySelector('.info-rich-field') || element.querySelector('.bullet-list') || element;
  [...rich.querySelectorAll('ul, ol, p')]
    .filter((el) => !el.parentElement.closest('ul, ol') && clean(el.textContent))
    .filter((el) => !headingEl || !headingEl.contains(el))
    .forEach((el) => content.push(sanitize(el, document)));

  const cells = [[content.length ? content : '']];
  const block = WebImporter.Blocks.createBlock(document, { name: 'info-list', cells });
  element.replaceWith(block);
}
