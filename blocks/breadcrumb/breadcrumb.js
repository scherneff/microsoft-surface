import { getMetadata } from '../../scripts/aem.js';

/**
 * breadcrumb - generated trail (authored block content is ignored):
 * Do more with Surface > {articlecategory} > {page title}.
 * Rendered as nav > ol with aria-current on the last item.
 */
const ROOT = { title: 'Do more with Surface', href: '/en-us/surface/do-more-with-surface' };

const CATEGORIES = {
  'set-up': 'Set it up',
  'choose-the-best': 'Choose the best',
  productive: 'Get productive',
  secure: 'Stay secure',
  play: 'Play',
};

function buildItems() {
  const items = [ROOT];
  const category = getMetadata('articlecategory').trim().toLowerCase();
  if (CATEGORIES[category]) {
    items.push({ title: CATEGORIES[category], href: `${ROOT.href}/${category}` });
  }
  const title = getMetadata('og:title') || document.title;
  if (title) items.push({ title: title.trim(), href: window.location.pathname });
  return items;
}

export default function decorate(block) {
  if (block.querySelector(':scope > nav')) return;
  const items = buildItems();

  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Breadcrumb');
  const ol = document.createElement('ol');
  items.forEach(({ title, href }, i) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = href;
    a.textContent = title;
    if (i === items.length - 1) a.setAttribute('aria-current', 'page');
    li.append(a);
    ol.append(li);
  });
  nav.append(ol);
  block.replaceChildren(nav);
}
