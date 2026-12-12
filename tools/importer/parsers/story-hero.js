/* eslint-disable */
/* global WebImporter */
/**
 * Parser for story-hero.
 * Source: main#primaryArea > section > [id^="hub-article-"][id$="-hero"]
 * Block table:
 *   row 1: image
 *   row 2: title (H1) + standfirst paragraph(s)
 * The source renders the title as an H2 and has no H1, so it is promoted to H1
 * (it is the page title). Italic styling of the standfirst is applied by block CSS.
 */
export default function parse(element, { document }) {
  const cells = [];

  const img = element.querySelector('picture img, img');
  if (img) {
    const picture = img.closest('picture');
    cells.push([picture || img]);
  }

  const content = [];
  const heading = element.querySelector('h1, h2, h3');
  if (heading) {
    const h1 = document.createElement('h1');
    h1.innerHTML = heading.innerHTML;
    content.push(h1);
  }
  element.querySelectorAll('p').forEach((p) => {
    if (p.textContent.trim()) content.push(p);
  });
  if (content.length) cells.push([content]);

  const block = WebImporter.Blocks.createBlock(document, { name: 'story-hero', cells });
  element.replaceWith(block);
}
