/* eslint-disable */
/* global WebImporter */

/**
 * cards-mentioned parser (Surface "Do more with Surface" articles, "Mentioned in this article").
 *
 * Source: one .content-card component (horizontal 2-up, icon) per block instance:
 *   .card > .row > .col-2 picture img (logo, lazy: data-src)  +  .card-body h4 + .link-group a.cta
 * Block model (blocks/cards-mentioned/cards-mentioned.js): one row per card
 *   cell 1: logo <picture> (optional)
 *   cell 2: heading + <p><a>CTA</a></p> (optional)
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

function imageSrc(img) {
  if (!img) return '';
  const src = (img.getAttribute('src') || '').trim();
  if (src && !/^data:/i.test(src)) return src;
  const lazy = img.getAttribute('data-src') || img.getAttribute('data-srcset') || img.getAttribute('srcset') || '';
  return lazy.split(',')[0].trim().split(/\s+/)[0] || '';
}

export default function parse(element, { document }) {
  // outermost .card elements inside this component (ignore ancestors at/above the element)
  const cards = [...element.querySelectorAll('.card')].filter((c) => {
    const outer = c.parentElement.closest('.card');
    return !outer || outer === element || !element.contains(outer);
  });

  const cells = cards.map((card) => {
    // cell 1: logo
    let media = '';
    const img = card.querySelector('picture img, img');
    const src = imageSrc(img);
    if (src) {
      const picture = document.createElement('picture');
      const out = document.createElement('img');
      out.src = absUrl(src, document);
      out.alt = clean(img.getAttribute('alt'));
      picture.append(out);
      media = picture;
    }

    // cell 2: heading + CTA
    const text = [];
    const headingEl = card.querySelector('.card-body h1, .card-body h2, .card-body h3, .card-body h4, .card-body h5, .card-body h6')
      || card.querySelector('h1, h2, h3, h4, h5, h6');
    if (headingEl && clean(headingEl.textContent)) {
      const h = document.createElement(headingEl.tagName.toLowerCase());
      h.textContent = clean(headingEl.textContent);
      text.push(h);
    }
    card.querySelectorAll('.card-body p, .card-body > div:not(.link-group)').forEach((el) => {
      if (el.querySelector('a, h1, h2, h3, h4, h5, h6') || !clean(el.textContent)) return;
      const p = document.createElement('p');
      p.textContent = clean(el.textContent);
      text.push(p);
    });
    const ctas = [...card.querySelectorAll('.link-group a[href], a.cta[href]')]
      .filter((a, i, all) => all.indexOf(a) === i);
    let ctaLinks = ctas;
    if (!ctaLinks.length && card.getAttribute('data-target-uri')) {
      // empty overlay link removed upstream: rebuild the CTA from the card target
      const a = document.createElement('a');
      a.setAttribute('href', card.getAttribute('data-target-uri'));
      a.textContent = clean(card.getAttribute('data-bi-ecn')) || 'Learn more';
      ctaLinks = [a];
    }
    ctaLinks.forEach((a) => {
      const label = clean(a.textContent);
      if (!label) return;
      const p = document.createElement('p');
      const link = document.createElement('a');
      link.href = absUrl(a.getAttribute('href'), document);
      link.textContent = label;
      p.append(link);
      text.push(p);
    });

    return [media, text.length ? text : ''];
  }).filter(([media, text]) => media || text);

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-mentioned', cells });
  element.replaceWith(block);
}
