/* eslint-disable */
/* global WebImporter */
import { localizeCategoryUrl, localizeArticleUrl } from '../do-more-categories.js';

/**
 * article-listing parser ("Do more with Surface" hub and category pages).
 *
 * Source: section.custom-card-filter (MLSD articlescards component).
 * Block model (blocks/article-listing/article-listing.js, rows classified by content):
 *   | heading (h1) [+ search label paragraph when the source has a search field] |
 *   | "Explore Articles by Category:" paragraph + list of category links (current one in <strong>) |
 *   | image | read time, linked h4 title, description |   (one row per article card)
 *   | "All articles" link |                                (when the source has the button)
 * Hub, migrated category and migrated article links point to the migrated pages (do-more-categories.js).
 */

const clean = (t) => (t || '').replace(/\s+/g, ' ').trim();

function imageFrom(img, document) {
  if (!img) return null;
  const src = img.getAttribute('src') || img.getAttribute('data-src')
    || (img.getAttribute('srcset') || '').split(/\s+/)[0];
  if (!src) return null;
  const out = document.createElement('img');
  out.src = src;
  out.alt = img.getAttribute('alt') || '';
  return out;
}

export default function parse(element, { document }) {
  const cells = [];

  // head: title (+ search label when the listing has a search field)
  const headCell = [];
  const heading = element.querySelector('.product-search h1, .product-search h2, .heading h1, .heading h2, h1, h2');
  if (heading) {
    const h1 = document.createElement('h1');
    h1.textContent = clean(heading.textContent);
    headCell.push(h1);
  }
  const search = element.querySelector('input[type="search"], input[type="text"]');
  if (search || element.getAttribute('data-searchrequired') === 'true') {
    const p = document.createElement('p');
    p.textContent = clean(search && (search.getAttribute('aria-label') || search.getAttribute('placeholder'))) || 'Search for an article';
    headCell.push(p);
  }
  if (headCell.length) cells.push([headCell]);

  // category tabs
  const tabLinks = [...element.querySelectorAll('.tab-filter a.article-tab-link, .buttonFilter a')];
  if (tabLinks.length) {
    const label = element.querySelector('.tab-filter .tab-text, .buttonFilter .tab-text');
    const p = document.createElement('p');
    p.textContent = clean(label && label.textContent) || 'Explore Articles by Category:';
    const ul = document.createElement('ul');
    tabLinks.forEach((src) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = localizeCategoryUrl(src.getAttribute('href'));
      a.textContent = clean(src.textContent) || clean(src.getAttribute('data-bi-cn'));
      if (src.classList.contains('active')) {
        const strong = document.createElement('strong');
        strong.append(a);
        li.append(strong);
      } else {
        li.append(a);
      }
      ul.append(li);
    });
    cells.push([[p, ul]]);
  }

  // article cards
  element.querySelectorAll('li.custom-card-item').forEach((item) => {
    const img = imageFrom(item.querySelector('picture img, img'), document);
    const body = [];
    const read = item.querySelector('.subtitle-date');
    if (read && clean(read.textContent)) {
      const p = document.createElement('p');
      p.textContent = clean(read.textContent);
      body.push(p);
    }
    const link = item.querySelector('.card-body a[href]');
    const title = item.querySelector('h1, h2, h3, h4, h5, h6');
    if (title) {
      const h4 = document.createElement('h4');
      const text = clean(title.textContent);
      if (link) {
        const a = document.createElement('a');
        a.href = localizeArticleUrl(link.getAttribute('href'));
        a.textContent = text;
        h4.append(a);
      } else {
        h4.textContent = text;
      }
      body.push(h4);
    }
    const desc = item.querySelector('.card-body > div p, .card-body > div');
    if (desc && clean(desc.textContent)) {
      const p = document.createElement('p');
      p.textContent = clean(desc.textContent);
      body.push(p);
    }
    if (!img && !body.length) return;
    cells.push([img ? [img] : '', body]);
  });

  // "All articles" button
  const all = element.querySelector('.all-article a[href]');
  if (all) {
    const p = document.createElement('p');
    const a = document.createElement('a');
    a.href = localizeCategoryUrl(all.getAttribute('href'));
    a.textContent = clean(all.textContent) || 'All articles';
    p.append(a);
    cells.push([[p]]);
  }

  const block = WebImporter.Blocks.createBlock(document, { name: 'article-listing', cells });
  element.replaceWith(block);
}
