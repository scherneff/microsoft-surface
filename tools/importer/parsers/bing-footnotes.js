/* eslint-disable */
/* global WebImporter */

/**
 * bing-footnotes parser (Surface "Do more with Surface" articles).
 *
 * Source: .footnotes-component section
 *   - <div class="small"><span><strong>DISCLAIMER</strong>: ...</span></div>
 *   - ul > li > <a class="superscript" href="#supN" id="supN">[N]</a> <span>footnote text</span>
 * Block model (blocks/bing-footnotes/bing-footnotes.js): one cell holding
 *   <p><strong>DISCLAIMER</strong>: ...</p>
 *   <ul><li><sup>N</sup>footnote text</li>...</ul>
 * The block gives each <li> starting with <sup>N</sup> the id footnote-N; the cleanup transformer
 * rewrites in-body references to #footnote-N.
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

/** Inline-only copy of rich text: keeps a/strong/b/em/i/sup/sub/br, unwraps everything else. */
function inlineCopy(node, document) {
  const clone = node.cloneNode(true);
  clone.querySelectorAll('script, style, svg, button').forEach((el) => el.remove());
  [...clone.querySelectorAll('*')].reverse().forEach((el) => {
    if (!/^(A|STRONG|B|EM|I|SUP|SUB|BR|U)$/.test(el.tagName)) el.replaceWith(...el.childNodes);
  });
  [clone, ...clone.querySelectorAll('*')].forEach((el) => {
    [...el.attributes].forEach((attr) => { if (attr.name !== 'href') el.removeAttribute(attr.name); });
  });
  clone.querySelectorAll('a[href]').forEach((a) => a.setAttribute('href', absUrl(a.getAttribute('href'), document)));
  // collapse source indentation whitespace in text nodes
  const walker = document.createTreeWalker(clone, 4);
  const texts = [];
  while (walker.nextNode()) texts.push(walker.currentNode);
  texts.forEach((t) => { t.textContent = t.textContent.replace(/\s+/g, ' '); });
  return [...clone.childNodes];
}

function trimEdges(input) {
  // merge adjacent text nodes (left over from unwrapped spans) before trimming the edges
  const holder = input[0] && input[0].ownerDocument ? input[0].ownerDocument.createElement('span') : null;
  let nodes = input;
  if (holder) {
    holder.append(...input);
    holder.normalize();
    nodes = [...holder.childNodes];
  }
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  if (first && first.nodeType === 3) first.textContent = first.textContent.replace(/^\s+/, '');
  if (last && last.nodeType === 3) last.textContent = last.textContent.replace(/\s+$/, '');
  return nodes;
}

export default function parse(element, { document }) {
  const root = element.querySelector('section') || element;
  const content = [];

  // disclaimer paragraph(s): any text blocks that are not part of the footnote list
  const list = root.querySelector('ul, ol');
  // (a disclaimer-only component holds the text in a bare <span>)
  [...root.querySelectorAll(':scope > div, :scope > p, :scope > span')]
    .filter((el) => (!list || !el.contains(list)) && clean(el.textContent))
    .forEach((el) => {
      const p = document.createElement('p');
      p.append(...trimEdges(inlineCopy(el, document)));
      content.push(p);
    });

  if (list) {
    const ul = document.createElement('ul');
    [...list.querySelectorAll(':scope > li')].forEach((li) => {
      const item = document.createElement('li');
      const marker = li.querySelector('a.superscript, sup');
      const n = marker ? clean(marker.textContent).replace(/^\[|\]$/g, '') : '';
      const body = li.cloneNode(true);
      const bodyMarker = body.querySelector('a.superscript, sup');
      if (marker && bodyMarker) bodyMarker.remove();
      if (n) {
        const sup = document.createElement('sup');
        sup.textContent = n;
        item.append(sup);
      }
      item.append(...trimEdges(inlineCopy(body, document)));
      if (clean(item.textContent)) ul.append(item);
    });
    if (ul.children.length) content.push(ul);
  }

  const cells = [[content.length ? content : '']];
  const block = WebImporter.Blocks.createBlock(document, { name: 'bing-footnotes', cells });
  element.replaceWith(block);
}
