/* eslint-disable */
/* global WebImporter */

// Import script for the surface-feature-story template ("Do more with Surface" feature stories with
// their own design). It uses only the story-* parsers and the story-* transformers; the
// surface-product template has its own script (import-surface-product.js).

import storyBreadcrumbParser from './parsers/story-breadcrumb.js';
import storyHeroParser from './parsers/story-hero.js';
import storyNewsletterParser from './parsers/story-newsletter.js';
import storyQuoteParser from './parsers/story-quote.js';
import storyMediaParser from './parsers/story-media.js';
import storyTableParser from './parsers/story-table.js';
import storyAuthorsParser from './parsers/story-authors.js';
import storyFootnotesParser from './parsers/story-footnotes.js';
import cleanupTransformer from './transformers/story-cleanup.js';
import sectionsTransformer from './transformers/story-sections.js';

const PAGE_TEMPLATE = {
  "name": "surface-feature-story",
  "urls": [
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-laptop-ultra-was-built-with-filmmakers"
  ],
  "representativeUrl": "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-laptop-ultra-was-built-with-filmmakers",
  "description": "Surface feature story (Do more with Surface) with its own design, kept separate from the standard article template: e.g. \"Surface Laptop Ultra was built with filmmakers\"",
  "blocks": [
    {
      "name": "story-breadcrumb",
      "instances": [
        "main#primaryArea > section > #hub-article-breadcrumbs-filmmakers",
        "main#primaryArea > section > [id^=\"hub-article-breadcrumbs\"]"
      ]
    },
    {
      "name": "story-hero",
      "instances": [
        "main#primaryArea > section > #hub-article-filmmakers-hero",
        "main#primaryArea > section > [id^=\"hub-article-\"][id$=\"-hero\"]"
      ]
    },
    {
      "name": "story-newsletter",
      "instances": [
        "main#primaryArea > section > #guid-hub"
      ]
    },
    {
      "name": "story-quote",
      "instances": [
        "main#primaryArea > section > #pullQuote-filmmakers",
        "main#primaryArea > section > [id^=\"pullQuote\"]"
      ]
    },
    {
      "name": "story-media",
      "instances": [
        "main#primaryArea > section > [id^=\"hero-module-image\"]"
      ]
    },
    {
      "name": "story-table",
      "instances": [
        "main#primaryArea > section > #hub-article-textBlock-table table"
      ]
    },
    {
      "name": "story-authors",
      "instances": [
        "main#primaryArea > section > #hub-article-authors"
      ]
    },
    {
      "name": "story-footnotes",
      "instances": [
        "main#primaryArea > section > #hub-article-textBlock-footnotes"
      ]
    }
  ],
  "urlPattern": "/en-us/surface/do-more-with-surface/*",
  "sections": [
    {
      "id": "rc1",
      "name": "article-body",
      "selector": [
        "main#primaryArea.hub-articles > section",
        "main#primaryArea > section",
        "body > div.surface-layout > div.bg-white-contrast"
      ],
      "style": null,
      "blocks": [
        "story-breadcrumb",
        "story-hero",
        "story-newsletter",
        "story-quote",
        "story-media",
        "story-table",
        "story-authors",
        "story-footnotes"
      ],
      "defaultContent": [
        "main#primaryArea > section > #rte-hero-text",
        "main#primaryArea > section > #rte-second-text",
        "main#primaryArea > section > #rte-third-text",
        "main#primaryArea > section > #hub-article-textBlock-cta1",
        "main#primaryArea > section > #rte-fourth-text",
        "main#primaryArea > section > #rte-fifth-text",
        "main#primaryArea > section > #rte-sixth-text",
        "main#primaryArea > section > #hub-article-textBlock-cta2",
        "main#primaryArea > section > #rte-seventh-text",
        "main#primaryArea > section > #rte-eighth-text",
        "main#primaryArea > section > #hub-article-textBlock-table h4",
        "main#primaryArea > section > #rte-ninth-text",
        "main#primaryArea > section > #rte-tenth-text",
        "main#primaryArea > section > #hub-article-textBlock-cta3"
      ]
    }
  ]
};

const parsers = {
  'story-breadcrumb': storyBreadcrumbParser,
  'story-hero': storyHeroParser,
  'story-newsletter': storyNewsletterParser,
  'story-quote': storyQuoteParser,
  'story-media': storyMediaParser,
  'story-table': storyTableParser,
  'story-authors': storyAuthorsParser,
  'story-footnotes': storyFootnotesParser,
};
// Late transformers change the DOM (section <hr> markers, shared fragments), so their beforeTransform
// runs after block discovery.
const sectionTransformers = [sectionsTransformer];
const fragmentTransformers = [];
const lateTransformers = [...sectionTransformers, ...fragmentTransformers];
// Page corrections (surface-feature-story page corrections, when they exist) run last.
const correctionTransformers = [];
const transformers = [cleanupTransformer, ...lateTransformers, ...correctionTransformers];
const earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
// Catalog selectors (pageInstances, pageCleanup) count the <script> and <hr> elements the importer
// removes before transform, so a catalog template finds its targets in preprocess.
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

export default {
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
    WebImporter.rules.createMetadata(main, document);
    // the page's template (gives it the feature story design, body.surface-feature-story) and,
    // like the other Surface pages, the "Discover Surface" nav
    const metadata = [...main.querySelectorAll('table')]
      .find((t) => t.querySelector('tr')?.textContent.trim().toLowerCase() === 'metadata');
    if (metadata) {
      [['Template', PAGE_TEMPLATE.name], ['nav', '/nav-surface']].forEach((pair) => {
        const row = document.createElement('tr');
        pair.forEach((text) => {
          const cell = document.createElement('td');
          cell.textContent = text;
          row.append(cell);
        });
        (metadata.querySelector('tbody') || metadata).append(row);
      });
    }
    WebImporter.rules.transformBackgroundImages(main, document);
    WebImporter.rules.adjustImageUrls(main, url, params.originalURL);

    // A fragment's nodes left `main` before afterTransform: finalize it the same way, without the
    // page-only section breaks and metadata.
    params.fragments.forEach(({ element }) => {
      executeTransformers('afterTransform', element, payload, earlyTransformers);
      WebImporter.rules.transformBackgroundImages(element, document);
      WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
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
