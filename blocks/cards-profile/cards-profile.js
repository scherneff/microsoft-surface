import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * cards-profile — story contributors / featured people at the end of long-form
 * "Do more with Surface" articles (MWF custom card, media-top, centered).
 *
 * Authoring: one row per person
 *   - cell 1: portrait picture (optional)
 *   - cell 2: name heading (any level) + bio paragraph(s) + optional link paragraph(s)
 * Authors may merge both into one cell or omit either; decoration is defensive.
 */

const isLinkOnly = (el) => {
  if (el.tagName !== 'P' || el.querySelector('picture')) return false;
  const links = [...el.querySelectorAll('a[href]')];
  if (!links.length) return false;
  const linkText = links.map((a) => a.textContent).join('').replace(/\s+/g, '');
  return el.textContent.replace(/\s+/g, '') === linkText;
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
  return createOptimizedPicture(img.src, img.alt, false, [{ width: '200' }]);
}

function buildCard(row) {
  const li = document.createElement('li');
  li.className = 'cards-profile-card';

  const picture = row.querySelector('picture');
  if (picture) {
    const media = document.createElement('div');
    media.className = 'cards-profile-image';
    media.append(optimize(picture));
    li.append(media);
  } else {
    li.classList.add('no-media');
  }

  const body = document.createElement('div');
  body.className = 'cards-profile-body';
  const links = document.createElement('div');
  links.className = 'cards-profile-links';

  const elements = [...row.querySelectorAll('h1, h2, h3, h4, h5, h6, p, ul, ol')]
    .filter((el) => !el.closest('ul p, ol p, li'))
    .filter((el) => !(el.tagName === 'P' && el.querySelector('picture') && el.textContent.trim() === ''));

  elements.forEach((el) => {
    if (isLinkOnly(el)) {
      el.className = '';
      el.querySelectorAll('a').forEach((a) => {
        a.classList.remove('button', 'primary', 'secondary', 'accent');
        a.classList.add('cards-profile-link');
      });
      links.append(el);
    } else {
      if (/^H[1-6]$/.test(el.tagName)) el.classList.add('cards-profile-name');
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

  if (links.children.length) body.append(links);
  if (body.children.length) li.append(body);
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
