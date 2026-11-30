/* eslint-disable */
/* global WebImporter */

import heroSplitVideoParser from './parsers/hero-split-video.js';
import filterBarParser from './parsers/filter-bar.js';
import cardsShopPcParser from './parsers/cards-shop-pc.js';
import carouselVideoParser from './parsers/carousel-video.js';
import cardsCollectionParser from './parsers/cards-collection.js';
import accordionFaqWindowsParser from './parsers/accordion-faq-windows.js';
import bingFootnotesWindowsParser from './parsers/bing-footnotes-windows.js';
import cleanupTransformer from './transformers/windows-cleanup.js';
import sectionsTransformer from './transformers/article-sections.js';
import expandWindowsPage from './prepare/windows-expand.js';
import MEDIA_MAP from './media-maps/windows-shop-pcs.js';

const PAGE_TEMPLATE = {
  "name": "windows-shop-pcs",
  "description": "Windows \"Shop PCs\" collection page (dark Windows design): split video hero, filter / sort bar, product card grid (initially visible cards only), text block, why-Windows video carousel (fragment), PC collection tiles, FAQ, disclaimers",
  "representativeUrl": "https://www.microsoft.com/en-us/windows/shop-pcs/gaming-pcs",
  "urls": [
    "https://www.microsoft.com/en-us/windows/shop-pcs/gaming-pcs"
  ],
  "blocks": [
    {
      "name": "hero-split-video",
      "instances": [
        "#shop-pc-splitHero"
      ]
    },
    {
      "name": "filter-bar",
      "instances": [
        "#productlisting form[data-excat=\"filter-bar\"]"
      ]
    },
    {
      "name": "cards-shop-pc",
      "instances": [
        "#productlisting [data-excat=\"shop-grid\"]",
        "#productlisting"
      ]
    },
    {
      "name": "carousel-video",
      "instances": [
        "#whywindowscarousel"
      ]
    },
    {
      "name": "cards-collection",
      "instances": [
        "#collections-bottom"
      ]
    },
    {
      "name": "accordion-faq",
      "instances": [
        "#faq"
      ]
    },
    {
      "name": "bing-footnotes",
      "instances": [
        "#disclaimers"
      ]
    }
  ],
  "sections": [
    {
      "id": "s1",
      "name": "Split hero",
      "selector": [
        "#shop-pc-splitHero"
      ],
      "style": "dark",
      "blocks": [
        "hero-split-video"
      ],
      "defaultContent": []
    },
    {
      "id": "s2",
      "name": "Product listing",
      "selector": [
        "#productlisting"
      ],
      "style": "dark",
      "blocks": [
        "filter-bar",
        "cards-shop-pc"
      ],
      "defaultContent": []
    },
    {
      "id": "s3",
      "name": "The Windows difference",
      "selector": [
        "#text-block-component-group"
      ],
      "style": "dark, centered",
      "blocks": [],
      "defaultContent": [
        "#text-block-component-group"
      ]
    },
    {
      "id": "s4",
      "name": "Why Windows video carousel (fragment)",
      "selector": [
        "#whywindowscarousel"
      ],
      "style": "dark",
      "blocks": [
        "carousel-video"
      ],
      "defaultContent": []
    },
    {
      "id": "s5",
      "name": "Shop PC collections",
      "selector": [
        "#collections-bottom"
      ],
      "style": "dark-navy",
      "blocks": [
        "cards-collection"
      ],
      "defaultContent": [
        "#collections-bottom h2"
      ]
    },
    {
      "id": "s6",
      "name": "FAQ",
      "selector": [
        "#faq"
      ],
      "style": "dark",
      "blocks": [
        "accordion-faq"
      ],
      "defaultContent": [
        "#faq h2"
      ]
    },
    {
      "id": "s7",
      "name": "Disclaimers",
      "selector": [
        "#disclaimers"
      ],
      "style": "dark",
      "blocks": [
        "bing-footnotes"
      ],
      "defaultContent": []
    }
  ]
};


// Page metadata added to what the importer reads from the page (title, description, image).
// Theme: "dark" gives the dark UHF header/footer of the source, "windows" scopes the Windows
// design (styles/windows.css) to these pages.
const EXTRA_METADATA = { theme: 'dark, windows' };

const parsers = {
  'hero-split-video': heroSplitVideoParser,
  'filter-bar': filterBarParser,
  'cards-shop-pc': cardsShopPcParser,
  'carousel-video': carouselVideoParser,
  'cards-collection': cardsCollectionParser,
  'accordion-faq': accordionFaqWindowsParser,
  'bing-footnotes': bingFootnotesWindowsParser,
};
// Late transformers change the DOM (section <hr> markers, shared fragments), so their beforeTransform
// runs after block discovery.
const sectionTransformers = [sectionsTransformer];
const fragmentTransformers = [];
const lateTransformers = [...sectionTransformers, ...fragmentTransformers];
// Page corrections (surface-page-corrections.js, when it exists) run last.
const correctionTransformers = [];
const transformers = [cleanupTransformer, ...lateTransformers, ...correctionTransformers];
const earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
const CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));

function executeTransformers(hookName, element, payload, list = transformers) {
  const enhancedPayload = { ...payload, template: payload.params?.targets?.template || PAGE_TEMPLATE };
  list.forEach((fn) => {
    try { fn(hookName, element, enhancedPayload); }
    catch (e) { console.error(`Transformer failed at ${hookName}:`, e); }
  });
}

function findBlocksOnPage(document, template, url) {
  const pageBlocks = [];
  const pageKey = (u) => {
    try { const { origin, pathname } = new URL(u); return `${origin}${pathname.replace(/\/$/, '')}`; }
    catch { return u; }
  };
  const key = pageKey(url);
  const claim = (blockDef, selector) => {
    let matches = [];
    try { matches = document.querySelectorAll(selector); } catch { return; }
    matches.forEach((element) => {
      if (pageBlocks.some((b) => b.element === element || b.element.contains(element) || element.contains(b.element))) return;
      pageBlocks.push({ name: blockDef.name, selector, element });
    });
  };
  template.blocks.forEach((blockDef) => {
    const entry = Object.entries(blockDef.pageInstances || {}).find(([u]) => pageKey(u) === key);
    (entry ? entry[1] : []).forEach((selector) => claim(blockDef, selector));
  });
  template.blocks.forEach((blockDef) => (blockDef.instances || []).forEach((selector) => claim(blockDef, selector)));
  return pageBlocks;
}

// Runs the early transformers, then marks each block and section target with an attribute: the
// importer re-creates the body before transform, so only attributes survive, not element references.
function markPageTargets(payload) {
  const { document, params } = payload;
  executeTransformers('beforeTransform', document.body, payload, earlyTransformers);
  const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
    element.setAttribute('data-excat-block', String(i));
    return { name, selector };
  });
  const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
    const target = (section.selector || []).map((s) => { try { return document.querySelector(s); } catch { return null; } }).find(Boolean);
    if (!target) return section;
    target.setAttribute('data-excat-section', String(i));
    return { ...section, selector: [`[data-excat-section="${i}"]`] };
  });
  params.targets = { blocks, template: { ...PAGE_TEMPLATE, sections } };
}

// Media copied into content/media-da by tools/importer/localize-media.mjs: point images,
// <source> sets and video links at the local copies (Edge Delivery serves them same-origin from
// the Media Bus). Runs last, after adjustImageUrls, so the site-relative paths are kept.
function localMedia(u) {
  if (!u) return null;
  if (MEDIA_MAP[u]) return MEDIA_MAP[u];
  try {
    const parsed = new URL(u);
    return MEDIA_MAP[parsed.href] || MEDIA_MAP[`${parsed.origin}${parsed.pathname}`] || null;
  } catch (e) {
    return null;
  }
}

function localizeMedia(root) {
  root.querySelectorAll('img[src]').forEach((img) => {
    const local = localMedia(img.getAttribute('src'));
    if (local) img.setAttribute('src', local);
  });
  root.querySelectorAll('source[srcset]').forEach((source) => {
    const local = localMedia(source.getAttribute('srcset').split(',')[0].trim().split(/\s+/)[0]);
    if (local) source.setAttribute('srcset', local);
  });
  root.querySelectorAll('a[href]').forEach((a) => {
    const href = a.getAttribute('href');
    const local = localMedia(href);
    if (!local) return;
    if (a.textContent.trim() === href) a.textContent = local;
    a.setAttribute('href', local);
  });
}

export default {
  // Live page only: open each product card's Key Highlights popup (and the retailer chooser
  // behind a Buy button) so their content is in the DOM for the parsers.
  onLoad: async ({ document }) => {
    await expandWindowsPage({ document });
  },
  preprocess: (payload) => {
    if (CATALOG) markPageTargets(payload);
  },
  transform: (payload) => {
    const { document, url, params } = payload;
    const main = document.body;
    params.fragments = [];

    if (!params.targets) markPageTargets(payload);
    const pageBlocks = params.targets.blocks
      .map((block, i) => ({ ...block, element: document.querySelector(`[data-excat-block="${i}"]`) }))
      .filter((block) => block.element);
    executeTransformers('beforeTransform', main, { ...payload, pageBlocks }, lateTransformers);

    pageBlocks.forEach((block) => {
      if (!main.contains(block.element)) return;
      const parser = parsers[block.name];
      if (!parser) return;
      try { parser(block.element, { document, url, params }); }
      catch (e) { console.error(`Failed to parse ${block.name} (${block.selector}):`, e); }
    });

    executeTransformers('afterTransform', main, payload);

    main.appendChild(document.createElement('hr'));
    const meta = { ...WebImporter.Blocks.getMetadata(document), ...EXTRA_METADATA };
    main.append(WebImporter.Blocks.getMetadataBlock(document, meta));
    WebImporter.rules.transformBackgroundImages(main, document);
    WebImporter.rules.adjustImageUrls(main, url, params.originalURL);
    localizeMedia(main);

    // Fragment nodes left main before afterTransform: finalize them the same way, without the
    // page-only section breaks and metadata.
    params.fragments.forEach(({ element }) => {
      executeTransformers('afterTransform', element, payload, earlyTransformers);
      WebImporter.rules.transformBackgroundImages(element, document);
      WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
      localizeMedia(element);
    });

    const rawPath = new URL(params.originalURL).pathname
      .replace(/\/$/, '')
      .replace(/\.html?$/, '');
    const path = WebImporter.FileUtils.sanitizePath(rawPath === '' ? '/index' : rawPath);

    return [{
      element: main,
      path,
      report: { title: document.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) },
    }, ...params.fragments];
  },
};
