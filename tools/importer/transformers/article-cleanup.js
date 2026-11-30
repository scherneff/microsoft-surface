/* eslint-disable */
/* global WebImporter */

/**
 * Cleanup transformer for microsoft.com/en-us/surface/do-more-with-surface/* articles
 * (template "article"). Selectors are taken from migration-work/cleaned.html.
 *
 * beforeTransform:
 *   - removes global chrome (UHF header incl. skip link + cookie banner, UHF footer),
 *     config/tracking divs, the hidden geo-info span, schema markup;
 *   - removes the hidden feature card (.feature.d-none, display:none on the source);
 *   - removes the empty link-group placeholders in the left gutter column (col-md-2);
 *   - resolves lazy-loaded images (data-src / data-srcset / srcset / <picture><source>)
 *     to a real src so parsers and default content get a usable <img>;
 *   - turns body subheadings authored as <p><span class="h2|h3|h4">Text</span></p>
 *     into real <h2>/<h3>/<h4>;
 *   - rewrites in-body footnote references <sup><a href="#supN">N</a></sup> to
 *     <a href="#footnote-N"><sup>N</sup></a> (bing-footnotes gives each item id footnote-N);
 *   - drops script/style/link/noscript.
 * afterTransform: final resource and tracking-attribute cleanup (HTML comments kept).
 *
 * The hero image (first .image component) and the date paragraph are left untouched.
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

const PLACEHOLDER_SRC = /^(data:|about:blank)|(^|\/)(blank|spacer|placeholder|transparent|pixel)\.(gif|png|svg)/i;

function firstFromSrcset(srcset) {
  if (!srcset) return '';
  const first = srcset.split(',').map((s) => s.trim()).filter(Boolean)[0] || '';
  return first.split(/\s+/)[0] || '';
}

/** Make every lazy-loaded image carry a real src. */
function resolveLazyImages(root) {
  root.querySelectorAll('img').forEach((img) => {
    const src = (img.getAttribute('src') || '').trim();
    if (src && !PLACEHOLDER_SRC.test(src)) {
      img.removeAttribute('loading');
      return;
    }
    let real = (img.getAttribute('data-src') || img.getAttribute('data-lazy-src')
      || img.getAttribute('data-original') || '').trim();
    if (!real) real = firstFromSrcset(img.getAttribute('data-srcset'));
    if (!real) real = firstFromSrcset(img.getAttribute('srcset'));
    if (!real) {
      const picture = img.closest('picture');
      if (picture) {
        // widest desktop source comes first on the source; any source beats a placeholder
        const source = [...picture.querySelectorAll('source')]
          .find((s) => firstFromSrcset(s.getAttribute('srcset') || s.getAttribute('data-srcset')));
        if (source) real = firstFromSrcset(source.getAttribute('srcset') || source.getAttribute('data-srcset'));
      }
    }
    if (real) img.setAttribute('src', real);
    ['data-src', 'data-lazy-src', 'data-original', 'data-srcset', 'loading'].forEach((a) => img.removeAttribute(a));
  });
}

const HEADING_SPAN = 'span.h2, span.h3, span.h4';

function headingLevel(el) {
  const m = (el.getAttribute('class') || '').match(/(^|\s)h([2-4])(\s|$)/);
  return m ? m[2] : null;
}

/** <p><span class="h2 mb-0">Text</span></p> -> <h2>Text</h2> (also h3/h4, and <p class="h3">). */
function convertSubheadings(root, doc) {
  root.querySelectorAll('.richtext').forEach((rt) => {
    rt.querySelectorAll(HEADING_SPAN).forEach((span) => {
      const level = headingLevel(span);
      if (!level || !span.textContent.trim()) return;
      const p = span.parentElement;
      const h = doc.createElement(`h${level}`);
      h.innerHTML = span.innerHTML.trim();
      if (p && p.tagName === 'P' && p.textContent.trim() === span.textContent.trim()) {
        p.replaceWith(h);
      } else if (p && p.tagName !== 'P') {
        span.replaceWith(h);
      }
    });
    rt.querySelectorAll('p.h2, p.h3, p.h4').forEach((p) => {
      const level = headingLevel(p);
      if (!level || !p.textContent.trim()) return;
      const h = doc.createElement(`h${level}`);
      h.innerHTML = p.innerHTML.trim();
      p.replaceWith(h);
    });
  });
}

/** <sup><a href="#sup1">1</a></sup> -> <a href="#footnote-1"><sup>1</sup></a> outside the footnotes list. */
function rewriteFootnoteRefs(root, doc) {
  root.querySelectorAll('sup').forEach((sup) => {
    if (sup.closest('.footnotes-component')) return;
    const a = sup.querySelector('a[href^="#sup"]');
    if (!a) return;
    const n = (a.getAttribute('href').match(/^#sup(\d+)$/) || [])[1];
    if (!n) return;
    const link = doc.createElement('a');
    link.setAttribute('href', `#footnote-${n}`);
    const s = doc.createElement('sup');
    s.textContent = a.textContent.trim() || n;
    link.append(s);
    sup.replaceWith(link);
  });
}

export default function transform(hookName, element, payload) {
  const doc = element.ownerDocument || (payload && payload.document) || document;

  if (hookName === 'beforeTransform') {
    // Global chrome: UHF header (skip link, cookie banner), UHF footer, config/tracking.
    removeAll(element, [
      '.universalheader',
      'uhf-header',
      'a.uhf-skip-link',
      'uhf-cookie-banner',
      '#msccBannerV2',
      '.meControl-configInfo',
      '.userInfo-config',
      '.universalfooter',
      'uhf-footer',
      '#uhf-footer',
      '#customFeatureControl',
      '.oneds-config',
      'iframe#cascadeauthsso',
      '#ClickTaleDiv',
      'span.geo-info',
      '#msChatContainer',
      '#storeassistantroot',
    ]);
    // Runtime error-page telemetry span ("This is the Trace Id: …") appended to <body>.
    [...element.querySelectorAll(':scope > span, body > span')]
      .filter((s) => /^\s*This is the Trace Id/i.test(s.textContent))
      .forEach((s) => s.remove());

    // Schema markup, hidden feature card (display:none on the source).
    removeAll(element, [
      '.schemamarkup',
      '#SchemaMarkup',
      '#primaryArea .feature.d-none',
    ]);

    // Left gutter column: link-group placeholders only. Drop the column once nothing
    // authorable is left in it.
    element.querySelectorAll('#primaryArea .responsivegrid.col-md-2').forEach((col) => {
      col.querySelectorAll('.link-group').forEach((lg) => {
        if (!lg.textContent.trim() && !lg.querySelector('img, picture, video, iframe')) lg.remove();
      });
      if (!col.textContent.trim() && !col.querySelector('img, picture, video, iframe')) col.remove();
    });

    resolveLazyImages(element);
    convertSubheadings(element, doc);
    rewriteFootnoteRefs(element, doc);

    removeAll(element, ['script', 'style', 'noscript', 'link']);
  }

  if (hookName === 'afterTransform') {
    // Final cleanup. Do NOT remove HTML comments (field hints).
    removeAll(element, ['script', 'style', 'noscript', 'link']);
    // hidden modals (e.g. the newsletter sign-up iframe) and empty placeholder components
    removeAll(element, ['.modal-component', '.areaheading.dynamic-price-container:empty']);

    element.querySelectorAll('*').forEach((el) => {
      [...el.attributes].forEach((attr) => {
        const n = attr.name;
        if (n.startsWith('data-bi-') || n.startsWith('data-m') || n === 'onclick') {
          el.removeAttribute(n);
        }
      });
    });
  }
}
