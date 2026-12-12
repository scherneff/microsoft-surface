/* eslint-disable */
/* global WebImporter */

/**
 * Section transformer for the "surface-feature-story" template.
 *
 * The template currently has a single unstyled section (article-body, style null),
 * so this inserts no section breaks and no Section Metadata. The logic is generic
 * so it keeps working if more sections are added to page-templates.json:
 *  - beforeTransform: <hr> before every non-first section (marked when styled);
 *    a styled first section gets a temporary marked <hr>.
 *  - afterTransform: Section Metadata after each marker; temporary first <hr> removed.
 */

const MARKER = 'data-excat-section-id';

function findSectionEl(root, section) {
  const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
  for (const sel of selectors) {
    if (!sel) continue;
    try {
      const el = root.querySelector(sel);
      if (el) return el;
    } catch (e) {
      // invalid selector, try next
    }
  }
  return null;
}

export default function transform(hookName, element, payload) {
  const template = payload && payload.template;
  const sections = (template && template.sections) || [];
  if (!sections.length) return;
  const doc = element.ownerDocument || document;

  if (hookName === 'beforeTransform') {
    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const section = sections[i];
      const el = findSectionEl(element, section);
      if (!el || !el.parentNode) continue;
      if (i === 0 && !section.style) continue;
      const hr = doc.createElement('hr');
      if (section.style) hr.setAttribute(MARKER, section.id);
      if (i === 0) hr.setAttribute('data-excat-first', 'true');
      el.parentNode.insertBefore(hr, el);
    }
  }

  if (hookName === 'afterTransform') {
    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const section = sections[i];
      if (!section.style) continue;
      const marker = element.querySelector(`hr[${MARKER}="${section.id}"]`);
      const anchor = (marker && marker.nextElementSibling) || findSectionEl(element, section);
      if (!anchor || !anchor.parentNode) continue;
      // Section Metadata goes at the end of the section content: before the next <hr>, else after anchor.
      let end = anchor;
      while (end.nextElementSibling && end.nextElementSibling.tagName !== 'HR') {
        end = end.nextElementSibling;
      }
      const meta = WebImporter.Blocks.createBlock(doc, {
        name: 'Section Metadata',
        cells: { style: section.style },
      });
      end.parentNode.insertBefore(meta, end.nextSibling);
      if (marker) {
        if (marker.getAttribute('data-excat-first') === 'true') marker.remove();
        else marker.removeAttribute(MARKER);
      }
    }
    element.querySelectorAll('hr[data-excat-first]').forEach((hr) => hr.remove());
  }
}
