/**
 * Story breadcrumb: every authored cell (or paragraph/link inside one) is a crumb.
 * Linked crumbs stay links; the last crumb is the current page.
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const crumbs = [];
  block.querySelectorAll(':scope > div > div').forEach((cell) => {
    const parts = cell.querySelectorAll('p, li');
    const items = parts.length ? [...parts] : [cell];
    items.forEach((item) => {
      const text = item.textContent.trim();
      if (!text) return;
      const link = item.querySelector('a[href]');
      crumbs.push({ text: (link || item).textContent.trim(), href: link ? link.getAttribute('href') : '' });
    });
  });

  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Breadcrumb');
  const ol = document.createElement('ol');
  crumbs.forEach((crumb, i) => {
    const li = document.createElement('li');
    const isLast = i === crumbs.length - 1;
    if (crumb.href && !isLast) {
      const a = document.createElement('a');
      a.href = crumb.href;
      a.textContent = crumb.text;
      li.append(a);
    } else {
      const span = document.createElement('span');
      span.textContent = crumb.text;
      if (isLast) span.setAttribute('aria-current', 'page');
      li.append(span);
    }
    ol.append(li);
  });
  nav.append(ol);
  block.replaceChildren(nav);
}
