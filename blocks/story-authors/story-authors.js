/**
 * Story contributors: one row per contributor. In each row the first text line (heading or
 * paragraph) is the name, link-only lines are profile links, and everything else is the bio.
 * @param {Element} block The block element
 */
function isLinkOnly(el) {
  const links = el.querySelectorAll('a[href]');
  if (!links.length) return false;
  const linkText = [...links].map((a) => a.textContent.trim()).join('');
  return el.textContent.replace(/\s+/g, '') === linkText.replace(/\s+/g, '');
}

export default function decorate(block) {
  const list = document.createElement('ul');

  [...block.querySelectorAll(':scope > div')].forEach((row) => {
    const parts = [];
    [...row.children].forEach((cell) => {
      if (cell.childElementCount) {
        [...cell.children].forEach((child) => {
          if (child.matches('ul, ol')) parts.push(...child.children);
          else parts.push(child);
        });
      } else if (cell.textContent.trim()) {
        const p = document.createElement('p');
        p.textContent = cell.textContent.trim();
        parts.push(p);
      }
    });
    const filled = parts.filter((p) => p.textContent.trim() || p.querySelector('img'));
    if (!filled.length) return;

    const item = document.createElement('li');
    const info = document.createElement('div');
    info.className = 'story-authors-info';
    const links = document.createElement('ul');
    links.className = 'story-authors-links';

    let nameSet = false;
    filled.forEach((part) => {
      if (isLinkOnly(part)) {
        part.querySelectorAll('a[href]').forEach((a) => {
          a.className = '';
          const li = document.createElement('li');
          li.append(a);
          links.append(li);
        });
        return;
      }
      if (!nameSet) {
        const name = document.createElement('p');
        name.className = 'story-authors-name';
        name.append(...part.childNodes);
        info.append(name);
        nameSet = true;
        return;
      }
      const bio = part.tagName === 'LI' ? document.createElement('p') : part;
      if (bio !== part) bio.append(...part.childNodes);
      bio.classList.add('story-authors-bio');
      info.append(bio);
    });

    item.append(info);
    if (links.childElementCount) item.append(links);
    list.append(item);
  });

  block.replaceChildren(list);
}
