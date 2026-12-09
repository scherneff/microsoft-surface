/**
 * info-list — framed "In this article:" callout: a heading + bullet list in a bordered box.
 * Authored: one cell with a heading (or a lead paragraph) and a list. Extra cells/rows are
 * flattened in order; the heading names the region for assistive tech.
 */
let idCounter = 0;

export default function decorate(block) {
  if (block.querySelector(':scope > .info-list-body')) return;

  const body = document.createElement('div');
  body.className = 'info-list-body';
  block.querySelectorAll(':scope > div > div').forEach((cell) => {
    body.append(...cell.childNodes);
  });

  const heading = body.querySelector('h1, h2, h3, h4, h5, h6')
    || [...body.children].find((el) => el.tagName === 'P' && el.textContent.trim());
  if (heading) {
    heading.classList.add('info-list-heading');
    idCounter += 1;
    if (!heading.id) heading.id = `info-list-heading-${idCounter}`;
    block.setAttribute('role', 'region');
    block.setAttribute('aria-labelledby', heading.id);
  }

  block.replaceChildren(body);
}
