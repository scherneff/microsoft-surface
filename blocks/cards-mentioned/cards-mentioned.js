import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * cards-mentioned — "Mentioned in this article" product-link cards
 * (MWF content-card, 2-up, icon) on Surface "Do more" articles.
 *
 * Authoring: one row per card
 *   - cell 1: small logo picture (optional)
 *   - cell 2: heading (any level) + CTA paragraph link (optional)
 * Authors may merge both into one cell or omit either; decoration is defensive.
 */

const isCta = (el) => {
  if (el.tagName !== 'P') return false;
  const a = el.querySelector('a');
  return !!a && !el.querySelector('picture') && el.textContent.trim() === a.textContent.trim();
};

function optimize(picture) {
  const img = picture.querySelector('img');
  if (!img || !img.src) return picture;
  let url;
  try {
    url = new URL(img.src, window.location.href);
  } catch (e) {
    return picture;
  }
  if (url.origin !== window.location.origin || url.pathname.toLowerCase().endsWith('.svg')) return picture;
  return createOptimizedPicture(img.src, img.alt, false, [{ width: '96' }]);
}

function buildCard(row) {
  const li = document.createElement('li');
  li.className = 'cards-mentioned-card';

  const picture = row.querySelector('picture');
  if (picture) {
    const media = document.createElement('div');
    media.className = 'cards-mentioned-media';
    media.append(optimize(picture));
    li.append(media);
  } else {
    li.classList.add('no-media');
  }

  const body = document.createElement('div');
  body.className = 'cards-mentioned-body';
  const footer = document.createElement('div');
  footer.className = 'cards-mentioned-cta';

  const elements = [...row.querySelectorAll('h1, h2, h3, h4, h5, h6, p, ul, ol')]
    .filter((el) => !el.closest('ul p, ol p') && !(el.tagName === 'P' && el.querySelector('picture') && el.textContent.trim() === ''));
  elements.forEach((el) => {
    if (isCta(el)) {
      el.querySelectorAll('a').forEach((a) => a.classList.remove('button'));
      el.classList.remove('button-container');
      footer.append(el);
    } else {
      body.append(el);
    }
  });

  // bare text in a cell (no wrapping element) — keep it as a paragraph
  if (!elements.length) {
    const text = [...row.children].map((c) => c.textContent.trim()).filter(Boolean).join(' ');
    if (text) {
      const p = document.createElement('p');
      p.textContent = text;
      body.append(p);
    }
  }

  if (body.children.length) li.append(body);
  if (footer.children.length) {
    if (body.children.length) body.append(footer);
    else li.append(footer);
  }
  return li.children.length ? li : null;
}

export default function decorate(block) {
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const card = buildCard(row);
    if (card) ul.append(card);
  });
  block.replaceChildren(ul);
}
