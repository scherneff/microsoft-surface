/* eslint-disable */
/* global WebImporter */
/**
 * Parser for story-table.
 * Source: main#primaryArea > section > #hub-article-textBlock-table table
 *   (the surrounding text block stays default content; only the <table> is replaced)
 * Block table:
 *   row 1: header cells (Model | Who it's for | What it is | Key specs)
 *   row 2..n: one row per device; links and <sup> footnote refs are preserved.
 * All rows are padded to the widest row so the table stays rectangular.
 */
const NBSP = / /g;

function cleanCell(cell, document, isHeader) {
  const wrap = document.createElement('div');
  wrap.innerHTML = cell.innerHTML;
  // drop line breaks and empty formatting left over by the CMS (<strong><u></u></strong>)
  wrap.querySelectorAll('br').forEach((br) => br.remove());
  wrap.querySelectorAll('strong, b, u, em, i, span').forEach((el) => {
    if (!el.textContent.trim() && !el.querySelector('img')) el.remove();
  });
  // unwrap presentational spans inside links
  wrap.querySelectorAll('a span').forEach((span) => span.replaceWith(...span.childNodes));
  if (isHeader) return wrap.textContent.replace(NBSP, ' ').replace(/\s+/g, ' ').trim();

  const paras = [...wrap.querySelectorAll(':scope > p')]
    .filter((p) => p.textContent.replace(NBSP, ' ').trim() || p.querySelector('img'));
  paras.forEach((p) => {
    // trim only the paragraph's leading and trailing whitespace/nbsp
    // (inner spacing, e.g. the space after a <sup>, is kept)
    const first = p.firstChild;
    if (first && first.nodeType === 3) first.textContent = first.textContent.replace(/^[\s ]+/, '');
    const last = p.lastChild;
    if (last && last.nodeType === 3) last.textContent = last.textContent.replace(/[\s ]+$/, '');
  });
  if (paras.length) return paras;
  const text = wrap.textContent.replace(NBSP, ' ').trim();
  return text ? [...wrap.childNodes] : '';
}

export default function parse(element, { document }) {
  const table = element.matches('table') ? element : element.querySelector('table');
  const cells = [];

  if (table) {
    const rows = [...table.querySelectorAll(':scope > thead > tr, :scope > tbody > tr, :scope > tr, :scope > tfoot > tr')];
    rows.forEach((tr) => {
      const isHeader = tr.parentElement.tagName === 'THEAD' || [...tr.children].every((c) => c.tagName === 'TH');
      const row = [...tr.children]
        .filter((c) => c.tagName === 'TH' || c.tagName === 'TD')
        .map((c) => cleanCell(c, document, isHeader));
      if (row.some((c) => (Array.isArray(c) ? c.length : c))) cells.push(row);
    });
  }

  const width = cells.reduce((m, r) => Math.max(m, r.length), 0);
  cells.forEach((r) => { while (r.length < width) r.push(''); });

  const block = WebImporter.Blocks.createBlock(document, { name: 'story-table', cells });
  element.replaceWith(block);
}
