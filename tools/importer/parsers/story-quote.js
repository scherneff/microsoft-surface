/* eslint-disable */
/* global WebImporter */
/**
 * Parser for story-quote.
 * Source: main#primaryArea > section > [id^="pullQuote"] (blockquote > ... > p)
 * Block table:
 *   row 1: quotation (paragraphs)
 *   row 2: attribution (optional; from cite/figcaption/footer when present)
 */
export default function parse(element, { document }) {
  const cells = [];
  const quoteRoot = element.querySelector('blockquote') || element;

  const attribution = element.querySelector('cite, figcaption, footer');
  let paras = [...quoteRoot.querySelectorAll('p')]
    .filter((p) => p.textContent.trim() && !(attribution && attribution.contains(p)));

  if (!paras.length) {
    const text = quoteRoot.textContent.replace(/\s+/g, ' ').trim();
    if (text) {
      const p = document.createElement('p');
      p.textContent = text;
      paras = [p];
    }
  }
  if (paras.length) cells.push([paras]);

  if (attribution && attribution.textContent.trim()) {
    const p = document.createElement('p');
    p.textContent = attribution.textContent.replace(/\s+/g, ' ').trim();
    cells.push([p]);
  }

  const block = WebImporter.Blocks.createBlock(document, { name: 'story-quote', cells });
  element.replaceWith(block);
}
