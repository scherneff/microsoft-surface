/**
 * article-listing — "Do more with Surface" article card filter (reconstructive decode).
 *
 * Rows are classified by content, never by position:
 *   - an image                      → ignored: cards are built from /articles.json (image,
 *                                     "<minread> MIN READ", title → path, description),
 *                                     filtered by the active tab's category ("All" = no filter)
 *   - a heading, no image           → block head (title + optional search label paragraph)
 *   - a paragraph + a list          → category tabs (label, then one item per category;
 *                                     the item without a link is the current category)
 *   - a list of in-page (#) links   → ignored: pagination is generated (12 cards per page,
 *                                     newest lastModified first, ?page=N in the URL)
 * Authored nodes are moved into the listing DOM (EW1); the search field, its button and the
 * live region are presentational widgets with no authored copy beyond the label.
 */

const HEADINGS = 'h1, h2, h3, h4, h5, h6';

function el(tag, className, attrs = {}) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
  return node;
}

function svg(markup) {
  const tpl = document.createElement('template');
  tpl.innerHTML = markup;
  return tpl.content.firstElementChild;
}

const SEARCH_GLYPH = '<svg class="article-listing-glyph-search" width="21" height="20" '
  + 'viewBox="0 0 21 20" aria-hidden="true" focusable="false">'
  + '<circle cx="12.5" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.5"/>'
  + '<path d="M8 12.5 2 18.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'
  + '</svg>';

function isHashList(row) {
  const links = [...row.querySelectorAll('li a[href]')];
  return links.length > 0 && links.every((a) => a.getAttribute('href').startsWith('#'));
}

function buildHead(row) {
  const head = el('div', 'article-listing-head');
  const heading = row.querySelector(HEADINGS);
  if (heading) {
    heading.classList.add('article-listing-title');
    head.append(heading);
  }
  const labelP = [...row.querySelectorAll('p')].find((p) => p.textContent.trim());
  // category listings have no search: the field is only built when its label is authored
  if (!labelP) {
    head.classList.add('no-search');
    return head;
  }
  const search = el('div', 'article-listing-search');
  const form = el('form', 'article-listing-search-form', { role: 'search' });
  const inputId = 'article-listing-search-input';
  const input = el('input', 'article-listing-search-input', { type: 'search', id: inputId });
  const button = el('button', 'article-listing-search-btn', { type: 'submit' });
  // the authored paragraph stays the field's (visually hidden) label (EW1)
  labelP.classList.add('article-listing-search-label');
  labelP.id = `${inputId}-label`;
  input.setAttribute('aria-labelledby', labelP.id);
  button.setAttribute('aria-labelledby', labelP.id);
  form.append(labelP);
  button.append(svg(SEARCH_GLYPH));
  form.append(input, button);
  search.append(form);
  head.append(search);
  button.addEventListener('click', (e) => {
    e.preventDefault();
    search.classList.toggle('active-search');
    input.focus();
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  return head;
}

function buildTabs(row) {
  const tabs = el('div', 'article-listing-tabs');
  const pill = el('div', 'article-listing-tabs-pill');
  const labelP = [...row.querySelectorAll('p')].find((p) => !p.closest('li'));
  if (labelP) {
    labelP.classList.add('article-listing-tabs-label');
    pill.append(labelP);
  }
  const list = row.querySelector('ul');
  list.classList.add('article-listing-tabs-list');
  [...list.children].forEach((li) => {
    // <strong> marks the current category (its link is the listing itself)
    const strong = li.querySelector('strong');
    if (strong) strong.replaceWith(...strong.childNodes);
    const link = li.querySelector('a[href]');
    const tab = link || li;
    tab.classList.add('article-listing-tab');
    // tabs navigate to the category pages: keep link semantics (no role="button")
    if (!link) tab.setAttribute('role', 'button');
    if (strong) {
      tab.classList.add('is-active');
      tab.setAttribute('aria-current', 'page');
    }
  });
  pill.append(list);
  tabs.append(pill);
  return tabs;
}

const FEED_URL = '/articles.json';
const PAGE_SIZE = 12;
const LISTING_ROOT = '/en-us/surface/do-more-with-surface';

async function fetchArticles() {
  try {
    const resp = await fetch(FEED_URL);
    if (!resp.ok) return [];
    const json = await resp.json();
    return Array.isArray(json.data) ? json.data : [];
  } catch (e) {
    return [];
  }
}

// the feed's image is relative to the article page (./media_...): resolve it against its path
function resolveImage(article) {
  const { image = '', path = '/' } = article;
  if (!image) return '';
  const base = new URL(path, window.location.origin);
  const url = new URL(image, base);
  return url.origin === window.location.origin ? `${url.pathname}${url.search}` : url.href;
}

// category of the listing = the active tab's last path segment (the "All" tab = no filter)
function currentCategory(tabs) {
  const active = tabs && tabs.querySelector('a.article-listing-tab.is-active');
  if (!active) return '';
  const { pathname } = new URL(active.href, window.location.href);
  const clean = pathname.replace(/\/$/, '');
  return clean === LISTING_ROOT ? '' : clean.split('/').pop();
}

function articleRow(article) {
  const row = el('div');
  const media = el('div');
  const src = resolveImage(article);
  if (src) {
    const img = el('img', '', { src, alt: '', loading: 'lazy' });
    const picture = el('picture');
    picture.append(img);
    media.append(picture);
  }
  const body = el('div');
  if (article.minread) {
    const read = el('p');
    read.textContent = `${article.minread} MIN READ`;
    body.append(read);
  }
  const heading = el('h4');
  const link = el('a', '', { href: article.path || '#' });
  link.textContent = article.title || '';
  heading.append(link);
  body.append(heading);
  if (article.description) {
    const desc = el('p');
    desc.textContent = article.description;
    body.append(desc);
  }
  row.append(media, body);
  return row;
}

function buildCard(row) {
  const cells = [...row.children];
  const media = cells.find((c) => c.querySelector('picture, img')) || cells[0];
  const body = cells.find((c) => c !== media) || el('div');
  const item = el('li', 'article-listing-item');
  const card = el('div', 'article-listing-card');
  const picture = media.querySelector('picture') || media.querySelector('img');
  if (picture) card.append(picture);
  const wrap = el('div', 'article-listing-card-wrap');
  const inner = el('div', 'article-listing-card-body');
  const heading = body.querySelector(HEADINGS);
  let seenHeading = false;
  const desc = el('div', 'article-listing-card-desc');
  [...body.children].forEach((child) => {
    if (child === heading) {
      seenHeading = true;
      heading.classList.add('article-listing-card-title');
      const link = heading.querySelector('a[href]');
      if (link) {
        // card link wraps the heading like live (EW6: the authored anchor is reused)
        link.classList.add('article-listing-card-link');
        link.remove();
        heading.append(...link.childNodes);
        link.append(heading);
        inner.append(link);
      } else {
        inner.append(heading);
      }
      return;
    }
    if (!seenHeading) {
      child.classList.add('article-listing-card-read');
      inner.append(child);
      return;
    }
    desc.append(child);
  });
  if (desc.children.length) inner.append(desc);
  wrap.append(inner, el('div', 'article-listing-card-footer'));
  card.append(wrap);
  item.append(card);
  return item;
}

export default async function decorate(block) {
  if (block.querySelector(':scope > .article-listing-inner')) return;
  const articlesPromise = fetchArticles();
  const section = el('section', 'article-listing-inner', { 'aria-label': 'Do more with Surface articles' });
  section.id = 'articlescards';
  const container = el('div', 'container');
  const cards = el('ul', 'article-listing-cards');
  let head = null;
  let tabs = null;
  let pagination = null;
  let footer = null;
  const extra = el('div', 'article-listing-extra');

  [...block.children].forEach((row) => {
    if (row.querySelector('picture, img')) {
      // cards now come from the article feed; authored card rows are ignored
    } else if (row.querySelector(HEADINGS)) {
      head = buildHead(row);
    } else if (row.querySelector('ul') && isHashList(row)) {
      // authored pagination is ignored: paging is generated from the feed
    } else if (row.querySelector('ul')) {
      tabs = buildTabs(row);
    } else if (row.querySelector('a[href]') && !footer
      && row.textContent.trim() === row.querySelector('a[href]').textContent.trim()) {
      // a row holding only a link: the "All articles" button under the cards
      footer = el('div', 'article-listing-all');
      const link = row.querySelector('a[href]');
      link.classList.add('article-listing-all-link');
      footer.append(link);
    } else {
      // unknown authored row: keep it visible inside the listing (after the cards)
      extra.append(...[...row.children].flatMap((cell) => [...cell.childNodes]));
    }
    row.remove();
  });

  const category = currentCategory(tabs);
  const articles = (await articlesPromise).filter((a) => a.path && a.title
    && a.pagetype === 'article'
    && (!category || a.articlecategory === category))
    .sort((a, b) => (Number(b.lastModified) || 0) - (Number(a.lastModified) || 0));
  const allCards = articles.map((article) => buildCard(articleRow(article)));
  const totalPages = Math.ceil(allCards.length / PAGE_SIZE);
  const announce = el('div', 'article-listing-announce', { role: 'status' });
  pagination = totalPages > 1 ? el('nav', 'article-listing-pagination', { 'aria-label': 'Article pages' }) : null;

  const showPage = (requested, { focus = false } = {}) => {
    const page = Math.min(Math.max(1, requested), Math.max(1, totalPages));
    cards.replaceChildren(...allCards.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE));
    if (!pagination) return;
    // eslint-disable-next-line no-use-before-define
    pagination.replaceChildren(buildPager(page));
    if (focus) {
      announce.textContent = `Page ${page} of ${totalPages}`;
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const pageUrl = (page) => {
    const url = new URL(window.location.href);
    if (page > 1) url.searchParams.set('page', page);
    else url.searchParams.delete('page');
    url.hash = '';
    return `${url.pathname}${url.search}`;
  };

  const pageItem = (label, page, className, { active = false, disabled = false } = {}) => {
    const li = el('li', `article-listing-page ${className}`);
    if (active) li.classList.add('is-active');
    if (disabled || !page) {
      if (disabled) li.classList.add('is-disabled');
      const span = el('span', 'article-listing-page-link');
      span.textContent = label;
      if (active) span.setAttribute('aria-current', 'page');
      li.append(span);
      return li;
    }
    const a = el('a', 'article-listing-page-link', { href: pageUrl(page) });
    a.textContent = label;
    if (className === 'article-listing-page-next') a.classList.add('article-listing-page-next-link');
    if (active) a.setAttribute('aria-current', 'page');
    a.addEventListener('click', (e) => {
      e.preventDefault();
      window.history.pushState({ articlePage: page }, '', a.href);
      showPage(page, { focus: true });
    });
    li.append(a);
    return li;
  };

  // 1 2 3 4 5 … 20 near the start; 1 … 16 17 18 19 20 near the end; 1 … 9 10 11 … 20 between
  const pageNumbers = (page) => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    if (page <= 4) return [1, 2, 3, 4, 5, null, totalPages];
    if (page >= totalPages - 3) {
      return [1, null, ...Array.from({ length: 5 }, (_, i) => totalPages - 4 + i)];
    }
    return [1, null, page - 1, page, page + 1, null, totalPages];
  };

  const buildPager = (page) => {
    const list = el('ul', 'article-listing-pages');
    list.append(pageItem('Previous', page - 1, 'article-listing-page-prev', { disabled: page === 1 }));
    pageNumbers(page).forEach((n) => {
      if (n === null) {
        list.append(pageItem('…', null, 'article-listing-page-num article-listing-page-ellipsis'));
      } else {
        list.append(pageItem(String(n), n, 'article-listing-page-num', { active: n === page }));
      }
    });
    list.append(pageItem('Next', page + 1, 'article-listing-page-next', { disabled: page === totalPages }));
    return list;
  };

  const urlPage = () => parseInt(new URLSearchParams(window.location.search).get('page'), 10) || 1;
  showPage(urlPage());
  if (pagination) window.addEventListener('popstate', () => showPage(urlPage(), { focus: true }));

  const heading = head && head.querySelector(HEADINGS);
  if (heading) section.setAttribute('aria-label', `${heading.textContent.trim()} articles`);
  [head, tabs, allCards.length ? cards : null, pagination, footer,
    extra.childNodes.length ? extra : null]
    .filter(Boolean)
    .forEach((part) => container.append(part));
  container.append(announce);
  section.append(container);
  block.append(section);
}
