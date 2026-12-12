/* eslint-disable */
/* global WebImporter */
/**
 * Parser for story-newsletter.
 * Source: main#primaryArea > section > #guid-hub
 *   h3 (split-word animation + span.sr-only with the real text), p, a "Sign up now"
 * Block table: one row with three cells: heading | paragraph | button link.
 * The source sign-up link is href="#" (it opens an inline popup that the cleanup
 * transformer removes); the href is kept as found.
 */
function headingText(h) {
  const sr = h.querySelector('.sr-only');
  if (sr && sr.textContent.trim()) return sr.textContent.replace(/\s+/g, ' ').trim();
  // animated words + duplicate text span: prefer the last plain span
  const spans = [...h.children].filter((c) => c.tagName === 'SPAN' && !c.querySelector('div'));
  if (spans.length) return spans[spans.length - 1].textContent.replace(/\s+/g, ' ').trim();
  return h.textContent.replace(/\s+/g, ' ').trim();
}

export default function parse(element, { document }) {
  const srcHeading = element.querySelector('h1, h2, h3, h4, h5, h6');
  let heading = '';
  if (srcHeading) {
    heading = document.createElement(srcHeading.tagName.toLowerCase());
    heading.textContent = headingText(srcHeading);
  }

  const paras = [...element.querySelectorAll('p')].filter((p) => p.textContent.trim());

  const link = element.querySelector('a[href]');
  let cta = '';
  if (link) {
    cta = document.createElement('a');
    cta.href = link.getAttribute('href');
    cta.textContent = link.textContent.replace(/\s+/g, ' ').trim();
  }

  const cells = [[heading, paras.length ? paras : '', cta]];
  const block = WebImporter.Blocks.createBlock(document, { name: 'story-newsletter', cells });
  element.replaceWith(block);
}
