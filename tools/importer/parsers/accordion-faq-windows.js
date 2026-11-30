/* eslint-disable */
/* global WebImporter */

/**
 * accordion-faq parser for Windows pages (#faq), registered under block name accordion-faq.
 *
 * Same output model as parsers/accordion-faq.js: one row per Q&A
 *   <p>question</p> | answer paragraphs / lists (footnote refs <sup><a href=#footnote-N>N</a></sup>)
 * The FAQ heading (split-word + sr-only copies, taken once) is emitted as default content before the
 * block; Expand all / Collapse all buttons are dropped.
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
  const accordion = element.querySelector('[id$="-accordion"]') || element;
  const items = [...accordion.querySelectorAll('h1 button, h2 button, h3 button, h4 button, h5 button, h6 button')]
    .map((b) => b.closest('h1, h2, h3, h4, h5, h6').parentElement)
    .filter((item, i, all) => item && all.indexOf(item) === i);

  const cells = items.map((item) => {
    const button = item.querySelector('h1 button, h2 button, h3 button, h4 button, h5 button, h6 button');
    const question = document.createElement('p');
    question.textContent = textOnce(button.querySelector('span') || button) || textOnce(button);
    const panel = item.querySelector('.rich-text-content')
      || [...item.children].find((c) => !/^H[1-6]$/.test(c.tagName));
    const answer = panel ? blockCopy(panel, document) : [];
    return [question, answer.length ? answer : ''];
  });

  // FAQ heading as default content in front of the block (once; accordion-faq adopts it)
  const heading = [...element.querySelectorAll('h1, h2, h3, h4')]
    .find((h) => !h.querySelector('button') && !accordion.contains(h));
  if (heading && textOnce(heading)) {
    const h = document.createElement('h2');
    h.textContent = textOnce(heading);
    element.before(h);
  }

  const block = WebImporter.Blocks.createBlock(document, { name: 'accordion-faq', cells });
  element.replaceWith(block);
}
