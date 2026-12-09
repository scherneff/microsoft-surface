import { createOptimizedPicture } from '../../scripts/aem.js';

/* footnote references (a link inside, or made only of, a superscript) are not the tile link */
function isFootnote(a) {
  const sup = a.querySelector('sup');
  return !!a.closest('sup') || (!!sup && a.textContent.trim() === sup.textContent.trim());
}

function isCurrentPage(a) {
  try {
    const url = new URL(a.href, window.location.href);
    return url.origin === window.location.origin
      && url.pathname.replace(/\/$/, '') === window.location.pathname.replace(/\/$/, '');
  } catch {
    return false;
  }
}

const ARROW = '<svg xmlns="http://www.w3.org/2000/svg" width="11" height="10" fill="none" viewBox="0 0 11 10" focusable="false" aria-hidden="true"><path fill="currentColor" d="M10.71 4.78h-.01L5.89 9.6l-.71-.71 3.6-3.6H0v-1h8.82L5.22.7l.7-.7z"/></svg>';

/* previous/next controls, shown only while the tiles overflow the row (as on the source) */
function decorateControls(block, ul) {
  const controls = document.createElement('div');
  controls.className = 'cards-collection-controls';
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'Collection navigation');
  controls.hidden = true;
  const [prev, next] = ['previous', 'next'].map((dir) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cards-collection-${dir}`;
    btn.setAttribute('aria-label', dir);
    btn.dataset.dir = dir === 'next' ? '1' : '-1';
    btn.innerHTML = ARROW;
    controls.append(btn);
    return btn;
  });

  const update = () => {
    const max = ul.scrollWidth - ul.clientWidth;
    controls.hidden = max <= 1;
    prev.disabled = ul.scrollLeft <= 1;
    next.disabled = ul.scrollLeft >= max - 1;
  };

  controls.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn || btn.disabled) return;
    ul.scrollBy({ left: Number(btn.dataset.dir) * ul.clientWidth, behavior: 'smooth' });
  });
  ul.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(update).observe(ul);
  block.append(controls);
  update();
}

export default function decorate(block) {
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    if (!row.textContent.trim() && !row.querySelector('picture')) return;
    const li = document.createElement('li');
    li.className = 'cards-collection-card';

    const image = document.createElement('div');
    image.className = 'cards-collection-card-image';
    const body = document.createElement('div');
    body.className = 'cards-collection-card-body';

    [...row.children].forEach((cell) => {
      [...cell.children].forEach((el) => {
        const onlyPicture = el.matches('picture') || (el.querySelector('picture') && !el.textContent.trim());
        if (onlyPicture) image.append(...(el.matches('picture') ? [el] : el.querySelectorAll('picture')));
        else body.append(el);
      });
    });

    // the title is the first real link; it stretches over the whole tile (no nested links)
    const link = [...body.querySelectorAll('a[href]')].find((a) => !isFootnote(a));
    if (link) {
      link.classList.remove('button', 'primary', 'secondary', 'accent');
      const holder = link.closest('p, h1, h2, h3, h4, h5, h6');
      if (holder) {
        holder.classList.remove('button-wrapper');
        holder.classList.add('cards-collection-card-title');
      }
      link.classList.add('cards-collection-card-link');
      if (isCurrentPage(link)) link.setAttribute('aria-current', 'page');
      li.classList.add('is-linked');
    }

    if (image.children.length) li.append(image);
    li.append(body);
    ul.append(li);
  });

  ul.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) {
      img.loading = 'lazy';
      return;
    }
    img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ width: '400' }]));
  });
  block.replaceChildren(ul);
  decorateControls(block, ul);
}
