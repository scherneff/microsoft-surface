/* eslint-disable */
/* global WebImporter */
import { localizeArticleUrl } from '../do-more-categories.js';

/**
 * material-cards parser (Surface "Do more with Surface" articles, "You may also like" /
 * "Related topics" in the grey band).
 *
 * Source: .content-card (vertical 3-up, depth) > .card.material-card
 *   picture (sources + img) / .card-body h3 + div copy / .card-footer .link-group a.cta
 * Block model (blocks/material-cards/material-cards.js): one row per card
 *   cell 1: <picture>   cell 2: heading + copy paragraph + <p><a>CTA</a></p>
 * The area heading ("You may also like") is a separate .heading component right before the
 * content card on the source, so it is imported as default content in front of the block
 * (the block reabsorbs the preceding default content as its area heading).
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

function firstFromSrcset(srcset) {
  return (srcset || '').split(',').map((s) => s.trim()).filter(Boolean)[0]?.split(/\s+/)[0] || '';
}

function imageSrc(card) {
  const img = card.querySelector('picture img, img');
  let src = img ? (img.getAttribute('src') || '').trim() : '';
  if (!src || /^data:/i.test(src)) {
    src = (img && (img.getAttribute('data-src') || firstFromSrcset(img.getAttribute('data-srcset'))))
      || firstFromSrcset(card.querySelector('picture source')?.getAttribute('srcset'))
      || '';
  }
  return { src, alt: img ? clean(img.getAttribute('alt')) : '' };
}

export default function parse(element, { document }) {
  // outermost .card elements inside this component (ignore ancestors at/above the element)
  const cards = [...element.querySelectorAll('.card')].filter((c) => {
    const outer = c.parentElement.closest('.card');
    return !outer || outer === element || !element.contains(outer);
  });

  const cells = cards.map((card) => {
    let media = '';
    const { src, alt } = imageSrc(card);
    if (src) {
      const picture = document.createElement('picture');
      const img = document.createElement('img');
      img.src = absUrl(src, document);
      img.alt = alt;
      picture.append(img);
      media = picture;
    }

    const text = [];
    const body = card.querySelector('.card-body') || card;
    const headingEl = body.querySelector('h1, h2, h3, h4, h5, h6');
    if (headingEl && clean(headingEl.textContent)) {
      const h = document.createElement(headingEl.tagName.toLowerCase());
      h.textContent = clean(headingEl.textContent);
      text.push(h);
    }
    [...body.querySelectorAll('p, div')]
      .filter((el) => !el.querySelector('p, div, h1, h2, h3, h4, h5, h6') && !el.closest('.link-group'))
      .filter((el) => !headingEl || !headingEl.contains(el))
      .forEach((el) => {
        if (!clean(el.textContent)) return;
        const p = document.createElement('p');
        p.textContent = clean(el.textContent);
        text.push(p);
      });

    let ctas = [...card.querySelectorAll('.card-footer a[href], .link-group a[href]')]
      .filter((a, i, all) => all.indexOf(a) === i && clean(a.textContent));
    if (!ctas.length && card.getAttribute('data-target-uri')) {
      // empty overlay link removed upstream: rebuild the CTA from the card target
      const a = document.createElement('a');
      a.setAttribute('href', card.getAttribute('data-target-uri'));
      a.textContent = clean(card.getAttribute('data-bi-ecn')) || 'Learn more';
      ctas = [a];
    }
    ctas.forEach((a) => {
      const p = document.createElement('p');
      const link = document.createElement('a');
      // related-article cards point to the migrated article when it exists
      link.href = localizeArticleUrl(absUrl(a.getAttribute('href'), document));
      link.textContent = clean(a.textContent);
      p.append(link);
      text.push(p);
    });

    return [media, text.length ? text : ''];
  }).filter(([media, text]) => media || text);

  const block = WebImporter.Blocks.createBlock(document, { name: 'material-cards', cells });
  element.replaceWith(block);
}
