/* eslint-disable */
/* global WebImporter */
/**
 * Parser for story-media.
 * Source: main#primaryArea > section > [id^="hero-module-image"] (section > ... > img)
 * Block table:
 *   row 1: image
 *   row 2: caption (optional; figcaption or any text paragraph in the module)
 */
export default function parse(element, { document }) {
  const cells = [];

  const img = element.querySelector('picture img, img');
  if (img) cells.push([img.closest('picture') || img]);

  const caption = element.querySelector('figcaption');
  const captionParts = caption
    ? [caption]
    : [...element.querySelectorAll('p')].filter((p) => p.textContent.trim());
  if (captionParts.length) {
    const nodes = captionParts.map((c) => {
      if (c.tagName === 'P') return c;
      const p = document.createElement('p');
      p.innerHTML = c.innerHTML;
      return p;
    });
    cells.push([nodes]);
  }

  const block = WebImporter.Blocks.createBlock(document, { name: 'story-media', cells });
  element.replaceWith(block);
}
