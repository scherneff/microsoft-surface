/* eslint-disable */
/* global WebImporter */
/**
 * Parser for story-breadcrumb.
 * Source: main#primaryArea > section > [id^="hub-article-breadcrumbs"] (nav > ol > li)
 * Block table: one row, one cell per crumb. Linked crumbs keep their link,
 * the last crumb (current page) is plain text. The "/" separators are dropped.
 */
export default function parse(element, { document }) {
  const items = [...element.querySelectorAll('nav ol > li, ol > li')]
    .filter((li, i, arr) => arr.indexOf(li) === i);

  const row = [];
  items.forEach((li) => {
    const link = li.querySelector('a[href]');
    if (link) {
      const a = document.createElement('a');
      a.href = link.getAttribute('href');
      a.textContent = link.textContent.trim();
      row.push(a);
      return;
    }
    // current page: first non-separator text span (or li text minus separators)
    const spans = [...li.querySelectorAll('span')]
      .map((s) => s.textContent.trim())
      .filter((t) => t && t !== '/');
    const text = spans[0] || li.textContent.replace(/\//g, '').trim();
    if (text) row.push(text);
  });

  const cells = row.length ? [row] : [[element.textContent.trim()]];
  const block = WebImporter.Blocks.createBlock(document, { name: 'story-breadcrumb', cells });
  element.replaceWith(block);
}
