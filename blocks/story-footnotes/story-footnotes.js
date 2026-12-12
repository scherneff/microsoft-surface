/**
 * Story footnotes: an optional heading row, then one row per footnote (number | text).
 * A single-cell row starting with a number ("1 Text...") is split into number and text.
 * Each footnote gets the footnote-N id that in-page refs (e.g. story-table) link to.
 * @param {Element} block The block element
 */
export default function decorate(block) {
  let heading = null;
  const list = document.createElement('ol');
  list.className = 'story-footnotes-list';

  [...block.querySelectorAll(':scope > div')].forEach((row) => {
    const cells = [...row.children].filter((c) => c.textContent.trim() || c.querySelector('a, img'));
    if (!cells.length) return;

    let number = '';
    let textCell = null;
    if (cells.length >= 2 && /^\[?\d+\]?$/.test(cells[0].textContent.trim())) {
      number = cells[0].textContent.trim().replace(/[[\]]/g, '');
      [, textCell] = cells;
      const extra = cells.slice(2);
      extra.forEach((c) => textCell.append(...c.childNodes));
    } else if (cells.length === 1) {
      const match = cells[0].textContent.trim().match(/^\[?(\d+)\]?\s+/);
      const hasHeading = cells[0].querySelector('h1, h2, h3, h4, h5, h6');
      if (!match && !heading && !list.childElementCount) {
        heading = document.createElement('div');
        heading.className = 'story-footnotes-heading';
        if (hasHeading || cells[0].childElementCount) heading.append(...cells[0].childNodes);
        else {
          const h = document.createElement('h2');
          h.textContent = cells[0].textContent.trim();
          heading.append(h);
        }
        return;
      }
      [textCell] = cells;
      if (match) {
        [, number] = match;
        const walker = document.createTreeWalker(textCell, NodeFilter.SHOW_TEXT);
        let node = walker.nextNode();
        while (node && !node.textContent.trim()) node = walker.nextNode();
        if (node) node.textContent = node.textContent.replace(/^\s*\[?\d+\]?\s+/, '');
      }
    } else {
      [textCell] = cells;
      cells.slice(1).forEach((c) => textCell.append(...c.childNodes));
    }

    const li = document.createElement('li');
    const num = document.createElement('span');
    num.className = 'story-footnotes-number';
    num.textContent = number;
    const text = document.createElement('div');
    text.className = 'story-footnotes-text';
    text.append(...textCell.childNodes);
    li.append(num, text);
    if (number && !document.getElementById(`footnote-${number}`)) li.id = `footnote-${number}`;
    list.append(li);
  });

  const children = [];
  if (heading) children.push(heading);
  if (list.childElementCount) children.push(list);
  block.replaceChildren(...children);
}
