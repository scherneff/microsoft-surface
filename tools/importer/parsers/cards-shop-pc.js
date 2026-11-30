/* eslint-disable */
/* global WebImporter */

/**
 * cards-shop-pc parser (Windows "Shop PCs" pages, #productlisting).
 *
 * Only the cards in the initial grid ([role=list] > [role=listitem]); filter/sort forms and
 * "Load more" are dropped. Block model (cards convention + optional 3rd cell) (blocks/cards-shop-pc), 3 cells per row:
 *   product: <img> | [<p><em>Copilot+ PC</em></p>] <h3>name</h3> [<p>4.6 (22)<sup><a href=#footnote-8>8</a></sup></p>]
 *            <p>From $…<sup><a href=#footnote-9>9</a></sup></p> <p><strong><a>Buy</a></strong></p> <p><a>Compare</a></p>
 *            | Key Highlights (<p>Key Highlights:</p><ul>…</ul><p>Additional features:</p><p>…</p>) or empty
 *   promo:   <img> | <h3> <p> <p><strong><a>Discover Windows</a></strong></p> | empty
 * Key Highlights and the retailer-chooser Buy link only exist after interaction; the import's
 * onLoad hook (prepare/windows-expand.js) stores them on the card as
 * <div data-excat-key-highlights hidden> and data-excat-buy-href.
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

const PRICE_RE = /(^from\b|[$€£¥]\s?\d)/i;

function linkPara(href, label, document, bold) {
  const p = document.createElement('p');
  const a = document.createElement('a');
  a.href = absUrl(href, document);
  a.textContent = label;
  if (bold) {
    const strong = document.createElement('strong');
    strong.append(a);
    p.append(strong);
  } else {
    p.append(a);
  }
  return p;
}

/** "4.6 (22)<sup><a href="#footnote-8">8</a></sup>" from the stars widget + count span. */
function ratingPara(content, document) {
  const stars = content.querySelector('[role="img"][aria-label*="star" i]');
  if (!stars) return null;
  const value = ((stars.getAttribute('aria-label') || '').match(/(\d+(?:[.,]\d+)?)/) || [])[1];
  if (!value) return null;
  const wrap = stars.parentElement;
  const countEl = [...wrap.children].find((c) => c !== stars && /\(\s*\d[\d,]*\s*\)/.test(c.textContent));
  const p = document.createElement('p');
  let text = value;
  if (countEl) {
    const count = (countEl.textContent.match(/\(\s*(\d[\d,]*)\s*\)/) || [])[1];
    if (count) text += ` (${count})`;
  }
  p.append(document.createTextNode(text));
  const sup = (countEl || wrap).querySelector('sup');
  const ref = sup ? footnoteRef(sup, document) : null;
  if (ref) p.append(ref);
  return p;
}

function keyHighlights(card, document) {
  const holder = card.querySelector('[data-excat-key-highlights]')
    || card.querySelector('[data-slot="product-card-dialog"]');
  if (!holder) return '';
  const content = blockCopy(holder, document);
  return content.length ? content : '';
}

function productRow(card, document) {
  const imageCell = [];
  const img = image(card.querySelector('[data-slot="product-card-media-image"] img')
    || card.querySelector('[data-slot="product-card-image"] img, img'), document);
  if (img) imageCell.push(img);

  const body = [];
  // badge (e.g. "Copilot+ PC" — a popover trigger in the image area)
  const badge = [...card.querySelectorAll('[data-slot="product-card-image"] button')]
    .map((b) => textOnce(b)).find((t) => t && !/^(play|pause)$/i.test(t));
  if (badge) {
    const p = document.createElement('p');
    const em = document.createElement('em');
    em.textContent = badge;
    p.append(em);
    body.push(p);
  }

  const content = card.querySelector('[data-slot="product-card-content"]') || card;
  const paras = [...content.querySelectorAll('p')]
    .filter((p) => !p.closest('[data-excat-key-highlights], [data-slot="product-card-dialog"], [role="dialog"]'));
  const nameEl = paras.find((p) => !PRICE_RE.test(textOnce(p)));
  const priceEl = paras.find((p) => p !== nameEl && PRICE_RE.test(textOnce(p)));
  const name = nameEl ? textOnce(nameEl) : clean(img && img.alt);
  if (name) {
    const h3 = document.createElement('h3');
    h3.textContent = name;
    body.push(h3);
  }
  const rating = ratingPara(content, document);
  if (rating) body.push(rating);
  if (priceEl) body.push(inlineAs('p', priceEl, document));

  const links = [...content.querySelectorAll('a[href]')]
    .filter((a) => !a.closest('sup, [data-excat-key-highlights], [role="dialog"]'));
  const buy = links.find((a) => /^buy\b/i.test(clean(a.textContent)));
  const buyHref = buy ? buy.getAttribute('href') : card.getAttribute('data-excat-buy-href');
  const buyLabel = buy ? clean(buy.textContent) : 'Buy';
  if (buyHref) body.push(linkPara(buyHref, buyLabel, document, true));
  const compare = links.find((a) => /compare/i.test(clean(a.textContent)) || /compare-devices/i.test(a.getAttribute('href') || ''));
  if (compare) body.push(linkPara(compare.getAttribute('href'), clean(compare.textContent) || 'Compare', document, false));

  return [imageCell.length ? imageCell : '', body, keyHighlights(card, document), filterValues(card, document)];
}

/**
 * Filter values for the filter-bar block (recorded from the product feed by windows-expand.js):
 * one paragraph per filter, "<filter label>: <option>, <option>".
 */
function filterValues(card, document) {
  let facets = {};
  try { facets = JSON.parse(card.getAttribute('data-excat-facets') || '{}'); } catch (e) { facets = {}; }
  const out = Object.entries(facets)
    .filter(([, values]) => Array.isArray(values) && values.length)
    .map(([label, values]) => {
      const p = document.createElement('p');
      p.textContent = `${label}: ${values.join(', ')}`;
      return p;
    });
  return out.length ? out : '';
}

function promoRow(item, document) {
  const img = image(item.querySelector('img'), document);
  const body = [];
  const heading = item.querySelector('h1, h2, h3, h4, h5, h6');
  if (heading) {
    const h3 = document.createElement('h3');
    h3.textContent = textOnce(heading);
    body.push(h3);
  }
  [...item.querySelectorAll('p')].forEach((p) => {
    if (heading && heading.contains(p)) return;
    const copy = inlineAs('p', p, document);
    if (clean(copy.textContent)) body.push(copy);
  });
  [...item.querySelectorAll('a[href]')]
    .filter((a) => !a.closest('sup, p') && clean(a.textContent))
    .forEach((a) => body.push(linkPara(a.getAttribute('href'), clean(a.textContent), document, true)));
  return [img ? [img] : '', body, '', ''];
}

export default function parse(element, { document }) {
  // only the cards in the initial grid; filter / sort forms and "Load more" are dropped
  const list = element.querySelector('[role="list"]') || element;
  const items = [...list.querySelectorAll('[role="listitem"]')]
    .filter((item, i, all) => !all.some((o) => o !== item && o.contains(item)));

  const cells = [];
  items.forEach((item) => {
    const card = item.matches('[data-slot="product-card"]') ? item : item.querySelector('[data-slot="product-card"]');
    if (card) cells.push(productRow(card, document));
    else if (clean(item.textContent) || item.querySelector('img')) cells.push(promoRow(item, document));
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-shop-pc', cells });
  element.replaceWith(block);
}
