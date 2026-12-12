/**
 * Story pull quote: first non-empty cell is the quotation, any later cell is the attribution.
 * Headings authored as the quotation are converted to paragraphs.
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const cells = [...block.querySelectorAll(':scope > div > div')].filter((c) => c.textContent.trim());
  const figure = document.createElement('figure');
  const quote = document.createElement('blockquote');

  const [first, ...rest] = cells;
  if (first) {
    const nodes = first.childElementCount ? [...first.children] : [];
    if (nodes.length) {
      nodes.forEach((node) => {
        if (/^H[1-6]$/.test(node.tagName)) {
          const p = document.createElement('p');
          p.innerHTML = node.innerHTML;
          quote.append(p);
        } else {
          quote.append(node);
        }
      });
    } else {
      const p = document.createElement('p');
      p.textContent = first.textContent.trim();
      quote.append(p);
    }
  }
  figure.append(quote);

  if (rest.length) {
    const caption = document.createElement('figcaption');
    rest.forEach((cell) => {
      if (cell.childElementCount) caption.append(...cell.childNodes);
      else caption.append(document.createTextNode(cell.textContent.trim()));
    });
    figure.append(caption);
  }

  block.replaceChildren(figure);
}
