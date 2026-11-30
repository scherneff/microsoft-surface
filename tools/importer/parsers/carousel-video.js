/* eslint-disable */
/* global WebImporter */

/**
 * carousel-video parser (Windows "Shop PCs" pages, #whywindowscarousel) — imported as a FRAGMENT.
 *
 * Block model (blocks/carousel-video, carousel convention + video link in the media cell): one row per slide
 *   <p><img poster></p><p><a href="…mp4">…mp4</a></p> | <h3>title</h3><p>text<sup><a href=#footnote-N>N</a></sup></p>
 * The block is pushed onto params.fragments ({ element, path: /en-us/windows/fragments/why-windows-carousel })
 * and the page gets a fragment block linking to that path instead.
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

/** The .mp4 behind a decorative video: <video>, the onLoad annotation, or the VideoObject JSON-LD. */
function videoUrl(root, document) {
  const own = root.matches && root.matches('[data-excat-video]') ? root : null;
  const holder = own || root.querySelector('[data-excat-video]');
  if (holder) return absUrl(holder.getAttribute('data-excat-video'), document);
  const source = root.querySelector('video source[src], video[src]');
  if (source) return absUrl(source.getAttribute('src'), document);
  for (const script of root.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const data = JSON.parse(script.textContent);
      if (data && data.contentUrl) return absUrl(data.contentUrl, document);
    } catch (e) { /* ignore */ }
  }
  const m = (root.innerHTML || '').match(/https?:\/\/[^"'\s)]+?\.(mp4|webm)\b/i);
  return m ? m[0] : '';
}

function videoLink(src, document) {
  const p = document.createElement('p');
  const a = document.createElement('a');
  a.href = src;
  a.textContent = src;
  p.append(a);
  return p;
}

const FRAGMENT_PATH = '/en-us/windows/fragments/why-windows-carousel';

function slideRow(slide, document) {
  const media = [];
  const poster = image(slide.querySelector('picture img, img'), document);
  if (poster) {
    const p = document.createElement('p');
    p.append(poster);
    media.push(p);
  }
  const src = videoUrl(slide, document);
  if (src) media.push(videoLink(src, document));

  const text = [];
  const heading = slide.querySelector('h1, h2, h3, h4, h5, h6');
  const title = heading ? textOnce(heading) : clean(slide.getAttribute('aria-label'));
  if (title) {
    const h3 = document.createElement('h3');
    h3.textContent = title;
    text.push(h3);
  }
  [...slide.querySelectorAll('p')].forEach((p) => {
    if (heading && heading.contains(p)) return;
    const copy = inlineAs('p', p, document);
    if (clean(copy.textContent)) text.push(copy);
  });
  return [media.length ? media : '', text.length ? text : ''];
}

export default function parse(element, { document, params }) {
  const slides = [...element.querySelectorAll('[data-slide="true"], [role="listitem"]')]
    .filter((s, i, all) => !all.some((o) => o !== s && o.contains(s)));
  const cells = slides.map((slide) => slideRow(slide, document));
  const block = WebImporter.Blocks.createBlock(document, { name: 'carousel-video', cells });

  // the carousel is shared across Windows pages: import it as its own fragment document
  if (params && Array.isArray(params.fragments)) {
    const container = document.createElement('div');
    container.append(block);
    params.fragments.push({ element: container, path: FRAGMENT_PATH });

    const a = document.createElement('a');
    a.href = FRAGMENT_PATH;
    a.textContent = FRAGMENT_PATH;
    const fragment = WebImporter.Blocks.createBlock(document, { name: 'fragment', cells: [[a]] });
    element.replaceWith(fragment);
  } else {
    // no fragment support in this run: keep the block inline
    element.replaceWith(block);
  }
}
