/**
 * breadcrumb — trail of links (last = current page),
 * e.g. Do more with Surface > Choose the best > title.
 * Authored: one cell with the links in order (paragraphs, a list, or inline). A trailing item may
 * be plain text instead of a link. Rendered as nav > ol with aria-current on the last item.
 */
function collectItems(block) {
  const items = [];
  const list = block.querySelector('ul, ol');
  if (list) {
    [...list.children].forEach((li) => {
      const a = li.querySelector('a[href]');
      const text = li.textContent.trim();
      if (a || text) items.push(a || text);
    });
    return items;
  }
  const cells = [...block.querySelectorAll(':scope > div > div')];
  const paragraphs = cells.flatMap((cell) => [...cell.querySelectorAll(':scope > p')]);
  const containers = paragraphs.length ? paragraphs : cells;
  containers.forEach((el) => {
    const links = el.querySelectorAll('a[href]');
    if (links.length) {
      links.forEach((a) => items.push(a));
      // trailing plain text after the last link (current page authored unlinked)
      let tail = '';
      let node = links[links.length - 1].nextSibling;
      while (node) {
        tail += node.textContent;
        node = node.nextSibling;
      }
      tail = tail.replace(/^[\s>/|›»]+/, '').trim();
      if (tail) items.push(tail);
    } else {
      const text = el.textContent.trim();
      if (text) items.push(text);
    }
  });
  return items;
}

export default function decorate(block) {
  if (block.querySelector(':scope > nav')) return;
  const items = collectItems(block);

  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Breadcrumb');
  const ol = document.createElement('ol');
  items.forEach((item, i) => {
    const li = document.createElement('li');
    if (typeof item === 'string') {
      const span = document.createElement('span');
      span.textContent = item;
      li.append(span);
    } else {
      item.textContent = item.textContent.trim();
      item.removeAttribute('class');
      li.append(item);
    }
    if (i === items.length - 1) {
      li.firstElementChild.setAttribute('aria-current', 'page');
    }
    ol.append(li);
  });
  nav.append(ol);
  block.replaceChildren(nav);
}
