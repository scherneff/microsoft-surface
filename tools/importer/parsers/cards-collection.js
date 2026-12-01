/* eslint-disable */
/* global WebImporter */

/**
 * cards-collection parser (Windows "Shop PCs" pages, #collections-bottom).
 *
 * The section heading ("Shop PC collections", taken once) is emitted as default content before the block.
 * Block model (blocks/cards-collection, cards convention): one row per tile
 *   <img> | <p><strong><a href=collection>Title</a></strong></p><p>description</p>
 * The tile link is an empty overlay <a> that the importer drops; prepare/windows-expand.js stores
 * its href on the tile as data-excat-href.
 */

const INLINE = /^(A|STRONG|B|EM|I|SUP|SUB|BR|U)$/;
const BLOCKS = /^(P|UL|OL|LI|H[1-6]|TABLE|THEAD|TBODY|TR|TD|TH)$/;

function clean(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

function absUrl(url, document) {
  if (!url) return '';
  if (url.startsWith('#')) return url;
  try {
    return new URL(url, document.baseURI && !document.baseURI.startsWith('about:') ? document.baseURI : 'https://www.microsoft.com/').href;
  } catch (e) {
    return url;
  }
}

/**
 * Text of an element, once: split-word animated copies (aria-hidden, .st-word) are skipped and the
 * .sr-only copy is used when present.
 */
function textOnce(el) {
  if (!el) return '';
  const sr = el.querySelector('.sr-only');
  if (sr && clean(sr.textContent)) return clean(sr.textContent);
  const clone = el.cloneNode(true);
  clone.querySelectorAll('[aria-hidden="true"], [data-split], .st-line, .st-word, sup, button, svg, script, style')
    .forEach((n) => n.remove());
  return clean(clone.textContent) || clean(el.textContent);
}

/** <sup><a href="#footnote-N">N</a></sup> for a footnote reference. */
function footnoteRef(sup, document) {
  const a = sup.querySelector('a[href]');
  const n = clean((a || sup).textContent);
  if (!n) return null;
  const out = document.createElement('sup');
  if (a) {
    const link = document.createElement('a');
    const href = a.getAttribute('href') || '';
    link.href = href.startsWith('#') ? href : `#footnote-${n}`;
    link.textContent = n;
    out.append(link);
  } else {
    out.textContent = n;
  }
  return out;
}

/** Sanitised copy: inline markup only (block = false) or p/ul/ol/li/h* plus inline (block = true). */
function richCopy(node, document, block = false) {
  const clone = node.cloneNode(true);
  clone.querySelectorAll('button, svg, script, style, video, noscript, [data-split], .st-line, [aria-hidden="true"]')
    .forEach((el) => el.remove());
  clone.querySelectorAll('sup').forEach((sup) => {
    const ref = footnoteRef(sup, document);
    if (ref) sup.replaceWith(ref);
    else sup.remove();
  });
  [...clone.querySelectorAll('*')].reverse().forEach((el) => {
    if (el.closest('sup') && el.tagName !== 'SUP' && el.tagName !== 'A') {
      el.replaceWith(...el.childNodes);
      return;
    }
    const keep = INLINE.test(el.tagName) || (block && BLOCKS.test(el.tagName));
    if (!keep) el.replaceWith(...el.childNodes);
  });
  [clone, ...clone.querySelectorAll('*')].forEach((el) => {
    [...el.attributes].forEach((attr) => { if (attr.name !== 'href') el.removeAttribute(attr.name); });
  });
  clone.querySelectorAll('a[href]').forEach((a) => a.setAttribute('href', absUrl(a.getAttribute('href'), document)));
  if (block) {
    // list items: unwrap inner paragraphs
    clone.querySelectorAll('li > p').forEach((p) => {
      if (p.previousSibling) p.before(document.createTextNode(' '));
      p.replaceWith(...p.childNodes);
    });
  }
  clone.normalize();
  const walker = document.createTreeWalker(clone, 4);
  const texts = [];
  while (walker.nextNode()) texts.push(walker.currentNode);
  texts.forEach((t) => { t.textContent = t.textContent.replace(/\s+/g, ' '); });
  return clone;
}

function trimNodes(parent) {
  const first = parent.firstChild;
  const last = parent.lastChild;
  if (first && first.nodeType === 3) first.textContent = first.textContent.replace(/^\s+/, '');
  if (last && last.nodeType === 3) last.textContent = last.textContent.replace(/\s+$/, '');
  return parent;
}

/** Inline copy of node wrapped in a new <tag>. */
function inlineAs(tag, node, document) {
  const el = document.createElement(tag);
  el.append(...richCopy(node, document, false).childNodes);
  trimNodes(el);
  return el;
}

/** Block-level copy: array of p/ul/ol/h* elements (loose inline content wrapped in <p>). */
function blockCopy(node, document) {
  const clone = richCopy(node, document, true);
  const out = [];
  let loose = null;
  [...clone.childNodes].forEach((n) => {
    if (n.nodeType === 1 && BLOCKS.test(n.tagName) && n.tagName !== 'LI') {
      loose = null;
      trimNodes(n);
      out.push(n);
      return;
    }
    if (n.nodeType === 3 && !clean(n.textContent)) {
      if (loose) loose.append(n);
      return;
    }
    if (n.nodeType !== 1 && n.nodeType !== 3) return;
    if (!loose) {
      loose = document.createElement('p');
      out.push(loose);
    }
    loose.append(n);
  });
  out.forEach((el) => trimNodes(el));
  return out.filter((el) => clean(el.textContent) || el.querySelector('img'));
}

function image(img, document) {
  if (!img) return null;
  const out = document.createElement('img');
  const src = img.getAttribute('src') || img.getAttribute('data-src')
    || (img.getAttribute('srcset') || '').split(/\s+/)[0];
  if (!src) return null;
  out.src = absUrl(src, document);
  out.alt = clean(img.getAttribute('alt'));
  return out;
}

export default function parse(element, { document }) {
  const list = element.querySelector('[role="list"]') || element;
  const items = [...list.querySelectorAll('[role="listitem"]')]
    .filter((item, i, all) => !all.some((o) => o !== item && o.contains(item)));

  // section heading (once: the split-word copy is aria-hidden, the sr-only copy is the text)
  const heading = [...element.querySelectorAll('h1, h2, h3, h4, h5, h6')]
    .find((h) => !items.some((it) => it.contains(h)));
  if (heading && textOnce(heading)) {
    const h = document.createElement('h2');
    h.textContent = textOnce(heading);
    element.before(h);
  }

  const cells = items.map((item) => {
    const img = image(item.querySelector('img'), document);
    const titleEl = item.querySelector('h1, h2, h3, h4, h5, h6');
    const overlay = [...item.querySelectorAll('a[href]')].find((a) => !a.closest('sup'));
    const href = item.getAttribute('data-excat-href') || (overlay && overlay.getAttribute('href'));
    const title = titleEl ? textOnce(titleEl)
      : clean((overlay && (overlay.getAttribute('text') || overlay.textContent)) || item.getAttribute('data-excat-href-label'));

    const body = [];
    if (title) {
      const p = document.createElement('p');
      const strong = document.createElement('strong');
      if (href) {
        const a = document.createElement('a');
        a.href = absUrl(href, document);
        a.textContent = title;
        strong.append(a);
      } else {
        strong.textContent = title;
      }
      p.append(strong);
      body.push(p);
    }
    [...item.querySelectorAll('p')].forEach((p) => {
      if (titleEl && titleEl.contains(p)) return;
      const copy = inlineAs('p', p, document);
      if (clean(copy.textContent)) body.push(copy);
    });
    return [img ? [img] : '', body.length ? body : ''];
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-collection', cells });
  element.replaceWith(block);
}
