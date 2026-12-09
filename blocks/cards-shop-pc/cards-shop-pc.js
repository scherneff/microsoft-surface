import { createOptimizedPicture } from '../../scripts/aem.js';

let instance = 0;

/* footnote references (a link inside, or made only of, a superscript) are not actions */
function isFootnote(a) {
  const sup = a.querySelector('sup');
  return !!a.closest('sup') || (!!sup && a.textContent.trim() === sup.textContent.trim());
}

function actionLinks(el) {
  return [...el.querySelectorAll('a[href]')].filter((a) => !isFootnote(a));
}

function isCompare(a) {
  return /compare/i.test(a.textContent) || /compare/i.test(a.getAttribute('href') || '');
}

function isBuy(a) {
  return /^\s*buy\b/i.test(a.textContent);
}

/* text of an element without its footnote superscripts */
function ownText(el) {
  const clone = el.cloneNode(true);
  clone.querySelectorAll('sup').forEach((s) => s.remove());
  return clone.textContent.replace(/\s+/g, ' ').trim();
}

const PRICE_RE = /(^from\b|[$€£¥]\s?\d|\d[\d.,]*\s?(usd|eur|gbp))/i;
const RATING_RE = /^(\d(?:[.,]\d)?)\s*\((\d[\d,]*)\)$/;

function optimizeImages(root) {
  root.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) {
      img.loading = 'lazy';
      return;
    }
    img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]));
  });
}

/*
 * Filter values cell (read by the filter-bar block): every paragraph is
 * "Label: value, value" ("Brand: Acer"). It is data, not card content.
 */
const FILTER_LINE_RE = /^([^:]{1,40}):\s*(\S.*)$/;

function isFilterCell(cell) {
  const children = [...cell.children];
  return children.length > 0
    && children.every((el) => el.tagName === 'P' && !actionLinks(el).length
      && !el.querySelector('picture') && FILTER_LINE_RE.test(ownText(el)));
}

function readFilters(cell) {
  const filters = {};
  [...cell.children].forEach((p) => {
    const [, label, values] = ownText(p).match(FILTER_LINE_RE);
    filters[label.trim()] = values.split(',').map((v) => v.trim()).filter(Boolean);
  });
  return filters;
}

function parsePrice(li) {
  const price = li.querySelector('.cards-shop-pc-price');
  const match = price && ownText(price).match(/\d[\d,]*(?:\.\d+)?/);
  return match ? Number(match[0].replace(/,/g, '')) : NaN;
}

function isProductRow(cells) {
  const all = cells.flatMap((c) => actionLinks(c));
  if (all.some((a) => isBuy(a) || isCompare(a))) return true;
  return cells.some((c) => [...c.querySelectorAll('p')].some((p) => PRICE_RE.test(ownText(p))));
}

function decorateRating(p) {
  const match = ownText(p).match(RATING_RE);
  if (!match) return false;
  const [, value, count] = match;
  const rating = Number(value.replace(',', '.'));
  p.classList.add('cards-shop-pc-rating');
  // the stars fill to the nearest half star, as on the source
  p.style.setProperty('--rating', Math.round(rating * 2) / 2);
  // replace the leading "4.6" with stars + a spoken equivalent; keep "(22)" and the footnote
  const isText = (n) => n.nodeType === Node.TEXT_NODE;
  const textNode = [...p.childNodes].find((n) => isText(n) && n.textContent.trim());
  if (textNode) textNode.textContent = textNode.textContent.replace(value, '').replace(/^\s+/, '');
  const stars = document.createElement('span');
  stars.className = 'cards-shop-pc-stars';
  stars.setAttribute('aria-hidden', 'true');
  const spoken = document.createElement('span');
  spoken.className = 'sr-only';
  spoken.textContent = `Rated ${rating} out of 5 stars, ${count} reviews`;
  const countNode = [...p.childNodes].find((n) => isText(n) && n.textContent.includes(`(${count})`));
  if (countNode) {
    const visible = document.createElement('span');
    visible.setAttribute('aria-hidden', 'true');
    visible.textContent = countNode.textContent;
    countNode.replaceWith(visible);
  }
  p.prepend(stars, spoken);
  return true;
}

function buildHighlights(cell, name, li) {
  instance += 1;
  const id = `cards-shop-pc-highlights-${instance}`;

  const panel = document.createElement('div');
  panel.className = 'cards-shop-pc-highlights';
  panel.id = id;
  panel.hidden = true;
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-label', name ? `Key Highlights: ${name}` : 'Key Highlights');
  const body = document.createElement('div');
  body.className = 'cards-shop-pc-highlights-body';
  body.append(...cell.childNodes);
  body.querySelectorAll(':scope > p').forEach((p) => {
    if (/:\s*$/.test(ownText(p)) && !p.querySelector('a')) p.classList.add('cards-shop-pc-highlights-heading');
  });

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'cards-shop-pc-highlights-close';
  close.textContent = 'Close';
  panel.append(body, close);

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'cards-shop-pc-highlights-toggle';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', id);
  toggle.append('Key Highlights');
  if (name) {
    const hidden = document.createElement('span');
    hidden.className = 'sr-only';
    hidden.textContent = `: ${name}`;
    toggle.append(hidden);
  }

  const setOpen = (open, restoreFocus) => {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    li.classList.toggle('is-highlights-open', open);
    if (open) close.focus();
    else if (restoreFocus) toggle.focus();
  };
  toggle.addEventListener('click', () => setOpen(panel.hidden, false));
  close.addEventListener('click', () => setOpen(false, true));
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      setOpen(false, true);
    }
  });
  // moving focus out of the card closes the panel
  li.addEventListener('focusout', (e) => {
    if (!panel.hidden && e.relatedTarget && !li.contains(e.relatedTarget)) setOpen(false, false);
  });
  return { toggle, panel };
}

function buildProduct(li, allCells) {
  li.className = 'cards-shop-pc-card cards-shop-pc-product';
  const filterCell = allCells.length > 2 ? allCells.find((c, i) => i > 1 && isFilterCell(c)) : null;
  const cells = allCells.filter((c) => c !== filterCell);
  if (filterCell) li.dataset.filters = JSON.stringify(readFilters(filterCell));
  const imageCell = cells.find((c) => c.querySelector('picture') && !c.querySelector('h1, h2, h3, h4, h5, h6, a'))
    || cells.find((c) => c.querySelector('picture'));
  const bodyCell = cells.find((c) => c !== imageCell && c.querySelector('h1, h2, h3, h4, h5, h6, a'))
    || cells.find((c) => c !== imageCell);
  const highlightsCell = cells
    .find((c) => c !== imageCell && c !== bodyCell && c.textContent.trim());

  const media = document.createElement('div');
  media.className = 'cards-shop-pc-card-image';
  if (imageCell) media.append(...imageCell.querySelectorAll('picture'));

  const body = document.createElement('div');
  body.className = 'cards-shop-pc-card-body';
  const actions = document.createElement('div');
  actions.className = 'cards-shop-pc-card-actions';
  const footer = document.createElement('div');
  footer.className = 'cards-shop-pc-card-footer';

  let name = '';
  [...(bodyCell ? bodyCell.children : [])].forEach((el) => {
    const links = actionLinks(el);
    if (/^H[1-6]$/.test(el.tagName)) {
      el.classList.add('cards-shop-pc-name');
      if (!name) name = ownText(el);
      body.append(el);
    } else if (el.tagName === 'P' && !links.length && el.querySelector('em') && ownText(el) === ownText(el.querySelector('em')) && !name) {
      // emphasised line before the name: the badge (e.g. "Copilot+ PC")
      const badge = document.createElement('span');
      badge.className = 'cards-shop-pc-badge';
      badge.textContent = ownText(el);
      media.prepend(badge);
      el.remove();
    } else if (links.length && links.every(isCompare)) {
      links.forEach((a) => a.classList.remove('button', 'primary', 'secondary', 'accent'));
      el.classList.remove('button-wrapper');
      el.classList.add('cards-shop-pc-compare');
      footer.append(el);
    } else if (links.length) {
      actions.append(el);
    } else if (el.tagName === 'P' && decorateRating(el)) {
      body.append(el);
    } else {
      if (el.tagName === 'P' && PRICE_RE.test(ownText(el))) el.classList.add('cards-shop-pc-price');
      body.append(el);
    }
  });

  if (highlightsCell) {
    const { toggle, panel } = buildHighlights(highlightsCell, name, li);
    actions.append(toggle);
    li.append(media, body, actions, panel, footer);
  } else {
    li.append(media, body, actions, footer);
  }
  [actions, footer].forEach((el) => { if (!el.children.length) el.remove(); });
  if (!media.children.length) media.remove();
  const price = parsePrice(li);
  if (!Number.isNaN(price)) li.dataset.price = String(price);
}

function buildPromo(li, cells) {
  li.className = 'cards-shop-pc-card cards-shop-pc-promo';
  li.dataset.promo = 'true';
  const content = document.createElement('div');
  content.className = 'cards-shop-pc-promo-content';
  const media = document.createElement('div');
  media.className = 'cards-shop-pc-promo-media';
  cells.forEach((cell) => {
    [...cell.children].forEach((el) => {
      const onlyPictures = el.matches('picture')
        || (el.querySelector('picture') && !ownText(el));
      if (onlyPictures) media.append(...(el.matches('picture') ? [el] : el.querySelectorAll('picture')));
      else content.append(el);
    });
  });
  li.append(content);
  if (media.children.length) li.append(media);
}

export default function decorate(block) {
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const cells = [...row.children];
    if (!cells.some((c) => c.textContent.trim() || c.querySelector('picture'))) return;
    const li = document.createElement('li');
    if (isProductRow(cells)) buildProduct(li, cells);
    else buildPromo(li, cells);
    li.dataset.index = String(ul.children.length);
    ul.append(li);
  });
  optimizeImages(ul);
  block.replaceChildren(ul);

  block.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const open = block.querySelector('.cards-shop-pc-highlights:not([hidden])');
    if (open) open.querySelector('.cards-shop-pc-highlights-close').click();
  });

  // the filter-bar block filters/sorts these items; tell it they are ready
  block.dataset.cardsShopPcReady = 'true';
  block.dispatchEvent(new CustomEvent('cards-shop-pc:ready', { bubbles: true }));
}
