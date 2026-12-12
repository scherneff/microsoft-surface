/* eslint-disable */
/* global WebImporter */

/**
 * Cleanup transformer for the "surface-feature-story" template
 * (microsoft.com/en-us/surface/do-more-with-surface/* articles).
 * Selectors are taken from migration-work/cleaned.html:
 *   body > div#msccBannerV2
 *   body > div.surface-layout > link + div.cge-uhf-header (uhf-header, cookie banner)
 *   body > div.surface-layout > div.bg-white-contrast > main#primaryArea > section > ...
 *     ... > div#guid-hub-modal (newsletter sign-up popup, last child of the section)
 *   body > div.surface-layout > div.cge-uhf-footer (uhf-footer > footer#uhf-footer)
 */

function removeAll(root, selectors) {
  selectors.forEach((sel) => {
    let nodes = [];
    try {
      nodes = [...root.querySelectorAll(sel)];
    } catch (e) {
      return;
    }
    nodes.forEach((n) => n.remove());
  });
}

/**
 * Keep only main#primaryArea and its ancestor chain: remove every sibling of
 * main and of each of its ancestors up to (not including) the root element.
 * The ancestor chain is retained so the template's fallback section selector
 * (body > div.surface-layout > div.bg-white-contrast) still matches.
 */
function keepOnlyMain(root) {
  const main = root.querySelector('main#primaryArea');
  if (!main) return;
  let node = main;
  while (node && node !== root && node.parentElement) {
    const parent = node.parentElement;
    [...parent.childNodes].forEach((child) => {
      if (child === node) return;
      // keep whitespace-only text; drop everything else (elements, comments, stray text)
      if (child.nodeType === 3 && !child.textContent.trim()) return;
      parent.removeChild(child);
    });
    if (parent === root) break;
    node = parent;
  }
}

/**
 * Split-word animation markup:
 *   <h3><span><div class="st-line"><div class="st-word">Join</div>...</div></span>
 *       <span class="sr-only">Join the MSFT:FWD newsletter.</span></h3>
 * Keep the sr-only text once, drop the animated duplicate.
 */
function normalizeSplitWordText(root) {
  const doc = root.ownerDocument || document;
  root.querySelectorAll('span.sr-only').forEach((sr) => {
    const parent = sr.parentElement;
    if (!parent) return;
    const animated = [...parent.children].filter(
      (c) => c !== sr && (c.matches('.st-line, .st-word') || c.querySelector('.st-line, .st-word')),
    );
    if (!animated.length) return;
    animated.forEach((a) => a.remove());
    sr.replaceWith(doc.createTextNode(sr.textContent.replace(/\s+/g, ' ').trim()));
  });
}

export default function transform(hookName, element, payload) {
  if (hookName === 'beforeTransform') {
    // Global UHF chrome: header (incl. cookie banner), footer.
    removeAll(element, [
      '#msccBannerV2',
      'uhf-cookie-banner',
      'div.cge-uhf-header',
      'uhf-header',
      'a.uhf-skip-link',
      'div.cge-uhf-footer',
      'uhf-footer',
      '#uhf-footer',
    ]);

    // Newsletter sign-up popup (hidden modal form inside the article section).
    // The visible newsletter CTA (#guid-hub) is authored as story-newsletter.
    removeAll(element, [
      '#guid-hub-modal',
      '.ms-signup-popup-backdrop',
    ]);

    // Anything outside main#primaryArea (empty leading div, uhf stylesheet link, ...).
    keepOnlyMain(element);

    // Heading split-word animation duplicates (e.g. #guid-hub h3).
    normalizeSplitWordText(element);

    // The "Explore Surface" call-to-action buttons between the story's text: authored as bold
    // links, which the site decorates as primary buttons.
    element.querySelectorAll('[id^="hub-article-textBlock-cta"] a[href]').forEach((a) => {
      if (a.closest('strong')) return;
      const strong = a.ownerDocument.createElement('strong');
      a.replaceWith(strong);
      strong.append(a);
    });

    // Non-authorable resources and tracking.
    removeAll(element, [
      'script',
      'style',
      'noscript',
      'link',
      'iframe[src*="tracking" i]',
      'img[width="1"][height="1"]',
      'img[src*="bat.bing.com"]',
      'img[src*="facebook.com/tr"]',
      'img[src*="doubleclick.net"]',
    ]);
  }

  if (hookName === 'afterTransform') {
    // Final cleanup. Do NOT remove HTML comments (field hints).
    removeAll(element, [
      'script',
      'style',
      'noscript',
      'link',
    ]);

    element.querySelectorAll('*').forEach((el) => {
      [...el.attributes].forEach((attr) => {
        const n = attr.name;
        if (
          n.startsWith('data-bi-')
          || n.startsWith('data-m')
          || n.startsWith('on')
          || n === 'con_e357'
          || n === 'wf-e344'
        ) {
          el.removeAttribute(n);
        }
      });
    });
  }
}
