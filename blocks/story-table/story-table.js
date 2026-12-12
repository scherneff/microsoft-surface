/**
 * Story comparison table: each authored row becomes a table row; the first row is the header.
 * Rows with fewer cells are padded so columns stay aligned. Bare numeric <sup> refs
 * link to the matching #footnote-N anchor set by story-footnotes.
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const rows = [...block.querySelectorAll(':scope > div')]
    .filter((row) => row.textContent.trim() || row.querySelector('img, a'));
  const columnCount = rows.reduce((max, row) => Math.max(max, row.children.length), 0);

  const table = document.createElement('table');
  const thead = document.createElement('thead');
  const tbody = document.createElement('tbody');

  rows.forEach((row, rowIndex) => {
    const isHeader = rowIndex === 0 && rows.length > 1;
    const tr = document.createElement('tr');
    const cells = [...row.children];
    for (let i = 0; i < columnCount; i += 1) {
      const cell = document.createElement(isHeader ? 'th' : 'td');
      if (isHeader) cell.scope = 'col';
      if (cells[i]) cell.append(...cells[i].childNodes);
      tr.append(cell);
    }
    (isHeader ? thead : tbody).append(tr);
  });

  if (thead.childElementCount) table.append(thead);
  table.append(tbody);

  table.querySelectorAll('sup').forEach((sup) => {
    if (sup.querySelector('a') || sup.closest('a')) return;
    const nums = sup.textContent.split(/[,\s]+/).filter(Boolean);
    if (!nums.length || !nums.every((n) => /^\d+$/.test(n))) return;
    sup.replaceChildren();
    nums.forEach((n, i) => {
      if (i) sup.append(',');
      const a = document.createElement('a');
      a.href = `#footnote-${n}`;
      a.textContent = n;
      a.setAttribute('aria-label', `Footnote ${n}`);
      sup.append(a);
    });
  });

  const scroller = document.createElement('div');
  scroller.className = 'story-table-scroller';
  scroller.append(table);
  block.replaceChildren(scroller);
}
