/* eslint-disable */
/* global WebImporter */

/**
 * filter-bar parser (Windows "Shop PCs" pages: the product listing's filter / sort bar).
 *
 * Source: #productlisting form[data-excat="filter-bar"]. The options only exist once a filter is
 * opened, so tools/importer/prepare/windows-expand.js opens each one on the live page and records
 * them as JSON in data-excat-filters:
 *   [{ label, type: 'checkbox'|'radio', name, options: [{ label, footnote, checked }] }]
 *
 * Block model (blocks/filter-bar): one row per filter, in source order
 *   | Primary use | <ul><li>Multitasking</li>…</ul> |
 *   | Features    | <ul><li>Windows Hello<a href="#footnote-5"><sup>5</sup></a></li>…</ul> |
 *   | Sort By     | <ul><li><strong>Default</strong></li><li>Price Low To High</li>…</ul> |
 * A row whose label starts with "Sort" is the single-choice sort; <strong> marks a selected
 * option. An optional third cell "all" makes a filter require every picked option. The cards it filters (cards-shop-pc) carry "<filter label>: <option>, …" values.
 */

const clean = (t) => (t || '').replace(/\s+/g, ' ').trim();

// filters whose options combine with AND on the source (input names, or labels lower-cased)
const MATCH_ALL = ['primaryUse', 'feature', 'primary use', 'features'];

function fromDom(element) {
  // fallback without the expand step: trigger labels only (no options)
  return [...element.querySelectorAll('button')]
    .filter((b) => !b.closest('[id$="-filterbar-panel"]') && clean(b.textContent))
    .map((b) => {
      let label = clean(b.textContent).replace(/\(\s*\d+\s*\)\s*$/, '').trim();
      if (/^sort by/i.test(label)) label = 'Sort By';
      return { label, type: /^sort/i.test(label) ? 'radio' : 'checkbox', options: [] };
    });
}

export default function parse(element, { document }) {
  let groups = [];
  try { groups = JSON.parse(element.getAttribute('data-excat-filters') || '[]'); } catch (e) { groups = []; }
  if (!groups.length) groups = fromDom(element);

  const cells = groups
    .filter((g) => clean(g.label))
    .map((g) => {
      const label = document.createElement('p');
      label.textContent = clean(g.label);
      const ul = document.createElement('ul');
      (g.options || []).forEach((o) => {
        const li = document.createElement('li');
        const text = document.createTextNode(clean(o.label));
        if (o.checked) {
          const strong = document.createElement('strong');
          strong.append(text);
          li.append(strong);
        } else {
          li.append(text);
        }
        if (o.footnote) {
          const a = document.createElement('a');
          a.href = `#footnote-${clean(o.footnote)}`;
          const sup = document.createElement('sup');
          sup.textContent = clean(o.footnote);
          a.append(sup);
          li.append(a);
        }
        ul.append(li);
      });
      // match mode, as the source behaves: picking several Primary use or Features options
      // narrows to products that have all of them; Brand and PC type widen (any of them)
      const all = MATCH_ALL.includes(g.name) || MATCH_ALL.includes(clean(g.label).toLowerCase());
      return all ? [label, ul.children.length ? ul : '', 'all'] : [label, ul.children.length ? ul : ''];
    });

  if (!cells.length) {
    element.remove();
    return;
  }
  const block = WebImporter.Blocks.createBlock(document, { name: 'filter-bar', cells });
  element.replaceWith(block);
}
