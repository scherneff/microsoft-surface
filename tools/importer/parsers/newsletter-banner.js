/* eslint-disable */
/* global WebImporter */

/**
 * newsletter-banner parser ("Do more with Surface" long-form stories: MSFT:FWD newsletter promo).
 *
 * Source: .interactivehero (MWF interactive hero, single slide): background <picture>, h3, description,
 * "Sign up now" button pointing at a hidden modal (#Iframe-Surface-Signup) that holds the sign-up iframe.
 * Block model (blocks/newsletter-banner): one row, two cells
 *   | picture | heading, paragraph, CTA link (href = sign-up form URL, opened in a dialog by the block) |
 * The modal component the CTA pointed at is removed here (it is hidden on the source).
 */

const clean = (t) => (t || '').replace(/\s+/g, ' ').trim();

function lazySrc(img) {
  if (!img) return '';
  const src = img.getAttribute('data-src') || img.getAttribute('src') || '';
  const srcset = img.getAttribute('data-srcset') || img.getAttribute('srcset') || '';
  const pick = src && !src.endsWith('/') ? src : srcset.split(/\s+/)[0];
  return pick ? encodeURI(decodeURI(pick)) : '';
}

export default function parse(element, { document }) {
  const imgSrc = element.querySelector('.interactivehero-media img, picture img, img');
  const media = [];
  const url = lazySrc(imgSrc);
  if (url) {
    const img = document.createElement('img');
    img.src = url;
    img.alt = imgSrc.getAttribute('alt') || '';
    media.push(img);
  }

  const body = [];
  const heading = element.querySelector('.heading h1, .heading h2, .heading h3, .heading h4, h2, h3, h4');
  if (heading) {
    const h = document.createElement('h3');
    h.textContent = clean(heading.textContent);
    body.push(h);
  }
  element.querySelectorAll('.tab-pivot-description p, .tab-pivot-description').forEach((d) => {
    if (d.tagName !== 'P' && d.querySelector('p')) return;
    const text = clean(d.textContent);
    if (!text) return;
    const p = document.createElement('p');
    p.textContent = text;
    body.push(p);
  });

  const cta = element.querySelector('.link-group a[href], a.btn[href]');
  if (cta) {
    let href = cta.getAttribute('href') || '';
    if (href.startsWith('#')) {
      // the button opens a modal holding the sign-up form iframe: link to the form itself
      const modal = document.getElementById(href.slice(1));
      const frame = modal && modal.querySelector('iframe[src]');
      if (frame) href = frame.getAttribute('src');
      const component = modal && (modal.closest('.modal-component') || modal);
      if (component && !component.contains(element)) component.remove();
    }
    const p = document.createElement('p');
    const a = document.createElement('a');
    a.href = href;
    a.textContent = clean(cta.textContent) || clean(cta.getAttribute('aria-label'));
    p.append(a);
    body.push(p);
  }

  const block = WebImporter.Blocks.createBlock(document, { name: 'newsletter-banner', cells: [[media.length ? media : '', body]] });
  element.replaceWith(block);
}
