/* eslint-disable */
/* global WebImporter */

/**
 * cards-profile parser ("Do more with Surface" long-form stories: contributors / featured people).
 *
 * Source: .adaptablegrid > .adaptable-grid-item > .custom-card-bg (portrait, h3 name, bio, CTA links).
 * Portraits are lazy (data-src / <source data-srcset>; src is a placeholder ending in "/").
 * Block model (blocks/cards-profile): one row per person
 *   | portrait | h3 name, bio paragraph(s), link paragraph(s) |
 * The portrait alt is the person's name (source alts are copy-pasted from another card).
 */

const clean = (t) => (t || '').replace(/\s+/g, ' ').trim();

function portraitSrc(card) {
  const img = card.querySelector('picture img, img');
  const candidates = [
    img && img.getAttribute('data-src'),
    ...[...card.querySelectorAll('picture source')].map((s) => (s.getAttribute('data-srcset') || s.getAttribute('srcset') || '').split(/\s+/)[0]),
    img && img.getAttribute('src'),
  ].filter((u) => u && /^https?:/.test(u) && !u.endsWith('/'));
  return candidates[0] ? encodeURI(decodeURI(candidates[0])) : '';
}

export default function parse(element, { document }) {
  const cells = [];
  element.querySelectorAll('.custom-card-bg').forEach((card) => {
    const nameEl = card.querySelector('.card-eyebrow h1, .card-eyebrow h2, .card-eyebrow h3, .card-eyebrow h4, h3, h4');
    const name = clean(nameEl && nameEl.textContent);
    const src = portraitSrc(card);
    let media = '';
    if (src) {
      const img = document.createElement('img');
      img.src = src;
      img.alt = name || (card.querySelector('img') && card.querySelector('img').getAttribute('alt')) || '';
      media = [img];
    }
    const body = [];
    if (name) {
      const h3 = document.createElement('h3');
      h3.textContent = name;
      body.push(h3);
    }
    card.querySelectorAll('.card-content-inner > p, .card-content-inner p').forEach((p) => {
      const text = clean(p.textContent);
      if (!text || body.some((b) => b.textContent === text)) return;
      const out = document.createElement('p');
      out.textContent = text;
      body.push(out);
    });
    card.querySelectorAll('.link-group a[href]').forEach((a) => {
      const p = document.createElement('p');
      const link = document.createElement('a');
      link.href = a.getAttribute('href');
      link.textContent = clean(a.textContent) || clean(a.getAttribute('aria-label'));
      p.append(link);
      body.push(p);
    });
    if (media || body.length) cells.push([media, body]);
  });
  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-profile', cells });
  element.replaceWith(block);
}
