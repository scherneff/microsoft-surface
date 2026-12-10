import decorateHeroProduct from '../../scripts/hero-product.js';
import { isVideoLink } from '../../scripts/video.js';

/*
 * hero-product-new: the Surface product hero (the layout, design and behaviour of hero-product
 * with its `sans` option) with one part per row:
 *   1 media        video link(s) (desktop, then mobile), optional poster picture
 *   2 promo        the top pill: a link, or text with inline links (e.g. offer + "See terms")
 *   3 text         free rich text, any number of lines: e.g. product name (H1), headline (H2),
 *                  then any mix of paragraphs, headings and lists as the description
 *   4 pill title   the bottom pill's title (desktop only, like hero-product)
 *   5 price        the price
 *   6 CTA          the call-to-action link
 * Rows are recognised by their content, so an omitted row (e.g. no promo, no pill title) does not
 * shift the others. The rows are then handed to hero-product's layout (scripts/hero-product.js).
 */

const HEADING = 'h1, h2, h3, h4, h5, h6';
const BLOCK_TAGS = /^(P|H[1-6]|UL|OL|PICTURE|DIV|TABLE|BLOCKQUOTE|PRE|HR)$/;

const rowText = (row) => row.textContent.replace(/\s+/g, ' ').trim();
const hasMedia = (row) => !!row.querySelector('picture')
  || [...row.querySelectorAll('a[href]')].some(isVideoLink);

/* the row's content as block-level elements: a single-line cell (bare text or link) gets a <p> */
function rowElements(row) {
  return [...row.children].flatMap((cell) => {
    // a cell that doesn't start with a paragraph or heading (e.g. the in-context editor's line
    // boxes) is wrapped whole in one <p> by the block loader: read the lines inside it instead
    const only = cell.children.length === 1 ? cell.firstElementChild : null;
    const src = only && only.tagName === 'P' && only.querySelector(':scope > :is(div, p, h1, h2, h3, h4, h5, h6, ul, ol)')
      ? only : cell;
    const nodes = [...src.childNodes].filter((n) => n.nodeType === Node.ELEMENT_NODE
      || n.textContent.trim());
    if (!nodes.length) return [];
    if (nodes.every((n) => n.nodeType === Node.ELEMENT_NODE && BLOCK_TAGS.test(n.tagName))) {
      return nodes;
    }
    const p = document.createElement('p');
    // a wrapper the global button decoration added to the cell moves to the paragraph
    if (cell.classList.contains('button-container')) p.classList.add('button-container');
    p.append(...src.childNodes);
    return [p];
  });
}

/* a link-only row (the top pill) */
function isLinkRow(row) {
  const links = row.querySelectorAll('a[href]');
  return links.length === 1 && !isVideoLink(links[0])
    && rowText(row) === links[0].textContent.replace(/\s+/g, ' ').trim();
}

/* a price: has a currency symbol, or is only a number (optionally with a currency code) */
const isPrice = (row) => {
  const text = rowText(row);
  return /[$€£¥₹]/.test(text) || /^[\d.,\s]+(?:[A-Z]{3})?$/.test(text);
};
const hasCtaLink = (row) => [...row.querySelectorAll('a[href]')]
  .some((a) => !a.closest('sup') && !isVideoLink(a));

/*
 * The text row is free rich text: any number of headings, paragraphs and lists in any order.
 * Each element is marked as text, so none of it ever goes into the bottom pill (only rows 4-6
 * do); hero-product's layout places and styles each line by its level: H1 and H2 as the
 * product name and display headline, everything else as the description, in order
 * (scripts/hero-product.js, buildFreeText).
 */
function textElements(row) {
  return rowElements(row).map((el) => {
    el.dataset.heroPart = 'text';
    return el;
  });
}

/*
 * The CTA row is a single-line cell, which comes without a <p>, so the global button decoration
 * (scripts.js, paragraphs only) never sees it: apply it here — a bold link is the primary
 * button, an italic one the secondary, both the accent — exactly as for hero-product's CTA.
 */
function decorateCta(el) {
  const a = el.querySelector('a[href]');
  if (!a || el.tagName !== 'P' || el.textContent.trim() !== a.textContent.trim()) return;
  if (a.classList.contains('button')) return;
  const strong = a.closest('strong');
  const em = a.closest('em');
  if (!strong && !em) return;
  el.classList.add('button-wrapper');
  a.classList.add('button');
  if (strong && em) {
    a.classList.add('accent');
    (strong.contains(em) ? strong : em).replaceWith(a);
  } else if (strong) {
    a.classList.add('primary');
    strong.replaceWith(a);
  } else {
    a.classList.add('secondary');
    em.replaceWith(a);
  }
}

export default function decorate(block) {
  const rows = [...block.children].filter((row) => rowText(row) || row.querySelector('picture, a'));
  // the text row is the first with a heading; failing that, the first after media and promo
  let textIndex = rows.findIndex((row) => row.querySelector(HEADING));
  if (textIndex < 0) textIndex = rows.findIndex((row) => !hasMedia(row) && !isLinkRow(row));
  const before = textIndex < 0 ? rows : rows.slice(0, textIndex);
  const after = textIndex < 0 ? [] : rows.slice(textIndex + 1);

  const media = before.filter(hasMedia);
  // the promo row (a link, or text with inline links) is kept as it is, so an in-context editor
  // edits it in place; hero-product's code tells the two apart
  const promo = before.find((row) => !hasMedia(row) && rowText(row));

  // bottom pill: the CTA is the row with a link; of the others the price is the one that reads as
  // a price, the title the other one (either may be omitted)
  const cta = after.find(hasCtaLink);
  const plain = after.filter((row) => row !== cta);
  let price = plain.length > 1 ? plain[1] : null;
  let title = plain.length > 1 ? plain[0] : null;
  if (plain.length === 1) {
    if (isPrice(plain[0])) [price] = plain;
    else [title] = plain;
  }

  const part = (row, cls) => rowElements(row).map((el) => {
    el.dataset.heroPart = 'buy';
    if (cls) el.classList.add(cls);
    return el;
  });

  // hero-product's content row: text, then the pill title, price and CTA (in that order)
  const content = document.createElement('div');
  const cell = document.createElement('div');
  content.append(cell);
  if (textIndex >= 0) cell.append(...textElements(rows[textIndex]));
  if (title) cell.append(...part(title, 'hero-product-name'));
  if (price) cell.append(...part(price, 'hero-product-price'));
  if (cta) {
    const ctaEls = part(cta);
    ctaEls.forEach(decorateCta);
    cell.append(...ctaEls);
  }

  block.replaceChildren(...media, ...(promo ? [promo] : []), content);

  // hero-product's styles key on its block, wrapper and section classes
  block.classList.add('hero-product');
  // the product hero always has hero-product's `sans` look and behaviour (Segoe Sans headline,
  // frosted top pill, light scrim, video that plays once): there is no separate variant. In a
  // dark section it has the default look instead (Surface Laptop Ultra: mono display line,
  // outlined pill, 50% scrim, looping video) — the section style decides, as for hero-product.
  // A hero with no product name and no CTA is the "image description" and keeps its own look.
  const isProductHero = !!cell.querySelector('h1') || !!cta;
  const inLightSection = !block.closest('.section') || !!block.closest('.section.light');
  block.classList.toggle('sans', isProductHero && inLightSection);
  block.parentElement?.classList.add('hero-product-wrapper');
  block.closest('.section')?.classList.add('hero-product-container');
  decorateHeroProduct(block);
}
