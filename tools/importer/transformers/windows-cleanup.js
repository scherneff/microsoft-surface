/* eslint-disable */
/* global WebImporter */

/**
 * Cleanup transformer for the Windows site (www.microsoft.com/en-us/windows/*, Next.js +
 * Tailwind), template "windows-shop-pcs".
 *
 * beforeTransform:
 *   - removes the global chrome (UHF header/footer, cookie banner, chat / store assistant,
 *     route announcer, hidden containers);
 *   - removes the animated word-split copy of headings ([data-split], aria-hidden) so the
 *     real text (the sibling span) is kept once;
 *   - removes the product listing's mobile filter form and the "Load more" button (the desktop
 *     filter bar is kept for the filter-bar parser);
 *   - drops script/style/link/noscript/svg.
 * afterTransform: final resource and tracking-attribute cleanup (HTML comments kept).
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

// eslint-disable-next-line no-unused-vars
export default function transform(hookName, element, payload) {
  if (hookName === 'beforeTransform') {
    removeAll(element, [
      'header',
      'footer',
      'uhf-header',
      'uhf-footer',
      '#uhf-footer',
      '.universalheader',
      '.universalfooter',
      'a.uhf-skip-link',
      'uhf-cookie-banner',
      '#msccBannerV2',
      '#msChatContainer',
      '#storeassistantroot',
      '#store-virtual-agent-windows-pages',
      'next-route-announcer',
      'body > div[hidden]',
      '.windows-layout > div[hidden]',
    ]);

    // animated heading copies: the visible words are split into inline divs inside an
    // aria-hidden span; the readable text is the next span
    element.querySelectorAll('[data-split][aria-hidden="true"]').forEach((n) => n.remove());

    // product listing: client-side filter/sort bar and paging
    // (the desktop filter bar, marked data-excat="filter-bar" by windows-expand.js, is kept for
    // the filter-bar parser; the mobile copy of the bar is dropped)
    removeAll(element, ['#productlisting form:not([data-excat="filter-bar"])']);
    [...element.querySelectorAll('#productlisting button')]
      .filter((b) => /^\s*load more\s*$/i.test(b.textContent))
      .forEach((b) => b.remove());

    // links styled as primary buttons (bg-brand) are authored as buttons: <strong><a>
    [...element.querySelectorAll('a[href]')]
      .filter((a) => /(^|\s)bg-brand(\s|$)/.test(a.getAttribute('class') || '') && !a.closest('strong'))
      .forEach((a) => {
        const strong = element.ownerDocument.createElement('strong');
        a.replaceWith(strong);
        strong.append(a);
      });

    removeAll(element, ['script', 'style', 'link', 'noscript', 'svg']);
  }

  if (hookName === 'afterTransform') {
    // Final cleanup. Do NOT remove HTML comments (field hints).
    removeAll(element, ['script', 'style', 'noscript', 'link', 'svg', 'iframe']);
    element.querySelectorAll('*').forEach((el) => {
      [...el.attributes].forEach((attr) => {
        const n = attr.name;
        if (n.startsWith('data-bi-') || n.startsWith('data-inview') || n === 'onclick') {
          el.removeAttribute(n);
        }
      });
    });
  }
}
