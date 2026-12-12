/* eslint-disable */
/* global WebImporter */
/**
 * Parser for story-footnotes.
 * Source: main#primaryArea > section > #hub-article-textBlock-footnotes
 *   h5 (split-word animation + span.sr-only "Disclaimers / Footnotes") + table > tr > [td number, td text]
 * Block table:
 *   row 1: heading (padded to two columns)
 *   row 2..n: number | footnote text
 */
function headingText(h) {
  const sr = h.querySelector('.sr-only');
  if (sr && sr.textContent.trim()) return sr.textContent.replace(/\s+/g, ' ').trim();
  const spans = [...h.children].filter((c) => c.tagName === 'SPAN' && !c.querySelector('div'));
  if (spans.length) return spans[spans.length - 1].textContent.replace(/\s+/g, ' ').trim();
  return h.textContent.replace(/\s+/g, ' ').trim();
}

function clean(text) {
  return text.replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
}

export default function parse(element, { document }) {
  const cells = [];

  const srcHeading = element.querySelector('h1, h2, h3, h4, h5, h6');
  if (srcHeading) {
    const h = document.createElement(srcHeading.tagName.toLowerCase());
    h.textContent = headingText(srcHeading);
    cells.push([h, '']);
  }

  const rows = [...element.querySelectorAll('table tr')];
  rows.forEach((tr) => {
    const tds = [...tr.children].filter((c) => c.tagName === 'TD' || c.tagName === 'TH');
    if (!tds.length) return;
    if (tds.length === 1) {
      // single cell "1 Text..." -> split number and text
      const t = clean(tds[0].textContent);
      const m = t.match(/^\[?(\d+)\]?\s+(.*)$/);
      if (m) cells.push([m[1], m[2]]);
      else if (t) cells.push(['', t]);
      return;
    }
    const number = clean(tds[0].textContent);
    const textCell = tds.slice(1);
    const paras = [];
    textCell.forEach((td) => {
      const ps = [...td.querySelectorAll('p')].filter((p) => clean(p.textContent));
      if (ps.length) {
        ps.forEach((p) => {
          const np = document.createElement('p');
          np.innerHTML = p.innerHTML;
          const last = np.lastChild;
          if (last && last.nodeType === 3) last.textContent = last.textContent.replace(/[\s ]+$/, '');
          paras.push(np);
        });
      } else if (clean(td.textContent)) {
        const np = document.createElement('p');
        np.textContent = clean(td.textContent);
        paras.push(np);
      }
    });
    if (number || paras.length) cells.push([number, paras.length ? paras : '']);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'story-footnotes', cells });
  element.replaceWith(block);
}
