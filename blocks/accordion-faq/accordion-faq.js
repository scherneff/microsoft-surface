import { animate, observe } from '../../scripts/inview.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const PLUS_PATH = 'M6.33 0c.28 0 .5.22.5.5v5.33h5.34a.5.5 0 0 1 0 1H6.83v5.34a.5.5 0 0 1-1 0V6.83H.5a.5.5 0 0 1 0-1h5.33V.5c0-.28.23-.5.5-.5';
const MINUS_PATH = 'M12.17 0a.5.5 0 0 1 0 1H.5a.5.5 0 0 1 0-1z';

function buildIcon(path, viewBox) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('fill', 'none');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const p = document.createElementNS(SVG_NS, 'path');
  p.setAttribute('fill', 'currentColor');
  p.setAttribute('d', path);
  svg.append(p);
  return svg;
}

function buildControl(label, className, icon, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.append(label, icon);
  button.addEventListener('click', onClick);
  return button;
}

/**
 * The FAQ heading is usually authored as default content right above the block.
 * Move it into the block header so it can sit beside the Expand/Collapse controls.
 */
function adoptPrecedingHeading(block) {
  const wrapper = block.parentElement;
  const prev = wrapper?.previousElementSibling;
  if (!prev?.classList.contains('default-content-wrapper')) return null;
  const heading = prev.lastElementChild;
  if (!heading || !/^H[1-6]$/.test(heading.tagName)) return null;
  const title = document.createElement('div');
  title.className = 'accordion-faq-title';
  title.append(heading);
  if (!prev.children.length && !prev.textContent.trim()) prev.remove();
  return title;
}

export default function decorate(block) {
  const header = document.createElement('div');
  header.className = 'accordion-faq-header';
  const list = document.createElement('div');
  list.className = 'accordion-faq-items';

  [...block.children].forEach((row) => {
    const cells = [...row.children].filter((c) => c.textContent.trim() || c.querySelector('img'));
    if (!cells.length) return;

    // a single-cell heading row is the block title, shown beside the controls
    if (cells.length === 1 && cells[0].querySelector('h1, h2, h3, h4, h5, h6') && !list.children.length) {
      const title = document.createElement('div');
      title.className = 'accordion-faq-title';
      title.append(...cells[0].childNodes);
      header.append(title);
      return;
    }

    const [label, ...bodyCells] = cells;
    const summary = document.createElement('summary');
    summary.className = 'accordion-faq-item-label';
    const text = document.createElement('span');
    text.className = 'accordion-faq-item-text';
    text.append(...label.childNodes);
    const icon = document.createElement('span');
    icon.className = 'accordion-faq-item-icon';
    icon.append(buildIcon(PLUS_PATH, '0 0 13 13'));
    summary.append(text, icon);

    const body = document.createElement('div');
    body.className = 'accordion-faq-item-body';
    bodyCells.forEach((cell) => body.append(...cell.childNodes));

    // panel (animated grid row 0fr <-> 1fr) > clip (overflow hidden) > body (padding)
    const panel = document.createElement('div');
    panel.className = 'accordion-faq-item-panel';
    const clip = document.createElement('div');
    clip.className = 'accordion-faq-item-clip';
    clip.append(body);
    panel.append(clip);

    const details = document.createElement('details');
    details.className = 'accordion-faq-item';
    details.append(summary, panel);
    list.append(details);
  });

  if (!header.children.length) {
    const title = adoptPrecedingHeading(block);
    if (title) header.append(title);
  }

  const items = () => [...list.querySelectorAll('.accordion-faq-item')];

  // smooth open/close: the native <details> opens first, then its panel row grows from 0fr
  // to 1fr; closing shrinks the row and only then closes the <details>
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const opening = new WeakSet();
  const setOpen = (details, open) => {
    const panel = details.querySelector('.accordion-faq-item-panel');
    if (open) {
      if (details.classList.contains('is-open')) return;
      opening.add(details);
      details.open = true;
      // let the closed state render before growing so the transition runs
      requestAnimationFrame(() => requestAnimationFrame(() => {
        opening.delete(details);
        if (details.open) details.classList.add('is-open');
      }));
      return;
    }
    if (!details.open) return;
    details.classList.remove('is-open');
    if (reducedMotion.matches || !panel) {
      details.open = false;
      return;
    }
    const done = (e) => {
      if (e && (e.target !== panel || e.propertyName !== 'grid-template-rows')) return;
      panel.removeEventListener('transitionend', done);
      if (!details.classList.contains('is-open')) details.open = false;
    };
    panel.addEventListener('transitionend', done);
    // safety net if the transition doesn't fire (e.g. hidden tab)
    setTimeout(() => done(), 400);
  };

  items().forEach((details) => {
    details.querySelector('summary').addEventListener('click', (e) => {
      e.preventDefault();
      setOpen(details, !details.classList.contains('is-open'));
    });
    // opened by the browser (find-in-page, keyboard on some engines): show it fully
    details.addEventListener('toggle', () => {
      if (opening.has(details)) return;
      if (details.open && !details.classList.contains('is-open')) details.classList.add('is-open');
      if (!details.open) details.classList.remove('is-open');
    });
  });

  const expand = buildControl('Expand all', 'accordion-faq-expand', buildIcon(PLUS_PATH, '0 0 13 13'), () => {
    items().forEach((d) => setOpen(d, true));
  });
  const collapse = buildControl('Collapse all', 'accordion-faq-collapse', buildIcon(MINUS_PATH, '0 0 13 1'), () => {
    items().forEach((d) => setOpen(d, false));
  });
  const controlledBy = header.querySelector('h1, h2, h3, h4, h5, h6')?.textContent.trim();
  if (controlledBy) {
    expand.setAttribute('aria-label', `Expand all ${controlledBy.toLowerCase()}`);
    collapse.setAttribute('aria-label', `Collapse all ${controlledBy.toLowerCase()}`);
  }

  const controls = document.createElement('div');
  controls.className = 'accordion-faq-controls';
  controls.append(expand, collapse);
  header.append(controls);

  const syncControls = () => {
    const all = items();
    expand.disabled = all.every((d) => d.open);
    collapse.disabled = all.every((d) => !d.open);
  };
  list.addEventListener('toggle', syncControls, true);
  syncControls();

  block.replaceChildren(header, list);

  // source scroll-in motion: the title fades up word by word, the controls rise in 0.2s later
  // and the questions rise in 20ms apart
  animate(header.querySelector('.accordion-faq-title :is(h1, h2, h3, h4, h5, h6)'), 'words-fade-up');
  animate(controls, 'fade-up', { delay: 0.2 });
  items().forEach((item, i) => animate(item, 'fade-up', { delay: i * 0.02, duration: 0.5 }));
  observe(block);
}
