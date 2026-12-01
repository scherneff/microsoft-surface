/* eslint-disable */
/* global WebImporter */

import videoPosterParser from './parsers/video-poster.js';
import breadcrumbParser from './parsers/breadcrumb.js';
import followShareParser from './parsers/follow-share.js';
import infoListParser from './parsers/info-list.js';
import accordionFaqParser from './parsers/accordion-faq.js';
import bingFootnotesParser from './parsers/bing-footnotes.js';
import cardsMentionedParser from './parsers/cards-mentioned.js';
import materialCardsParser from './parsers/material-cards.js';
import socialFollowParser from './parsers/social-follow.js';
import newsletterBannerParser from './parsers/newsletter-banner.js';
import cardsProfileParser from './parsers/cards-profile.js';
import cleanupTransformer from './transformers/article-cleanup.js';
import sectionsTransformer from './transformers/article-sections.js';
import ARTICLE_CATEGORIES from './article-categories.js';

const PAGE_TEMPLATE = {
  "name": "article",
  "description": "Do more with Surface article: hero image or video, breadcrumb, date, H1, share rail, optional In-this-article box, rich-text body, optional FAQ accordion, footnotes, Mentioned-in-this-article product cards, Related topics / You may also like cards, back to top; long-form stories add an MSFT:FWD newsletter banner and contributor profile cards",
  "representativeUrl": "https://www.microsoft.com/en-us/surface/do-more-with-surface/which-surface-laptop-is-best-for-you",
  "urlPattern": "https://www.microsoft.com/en-us/surface/do-more-with-surface/*",
  "urls": [
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/12-inch-vs-13-inch-tablet-which-is-best",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/5-reasons-to-upgrade-to-copilot-plus-pc",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/8-best-surface-features-for-teachers",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/a-laptop-for-everyone-on-your-list",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/benefits-of-refurbished-surface-laptops",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/benefits-of-touchscreen-computers",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/benefits-using-surface-pro-flex-keyboard-with-2-in-1-pc",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-2-in-1-laptops-for-2026",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-accessories-for-cozy-desk-setup",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-features-of-a-2-in-1-device",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-laptops-a-buying-guide",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-laptops-for-high-school-students",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-laptops-for-home-chefs",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-pc-features-for-vr-gaming",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-surface-copilot-plus-pc-features-for-fashion",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-surface-features-artists-designers",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-surface-features-for-podcasting",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-surface-features-for-programmers",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-surface-laptop-features-writers",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-surface-pro-features-for-gardeners",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-tech-gift-ideas-for-dad",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/buying-a-new-laptop-try-surface",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/choose-surface-for-filmmaking",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/choosing-the-best-mouse-for-surface",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/copilot-plus-pcs-accessibility-features",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/copilot-plus-pcs-unleash-the-power-of-ai",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/difference-between-surface-laptop-vs-surface-pro",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/differences-between-laptops-vs-notebooks",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/digital-nomads-choose-surface-pro",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/eight-signs-its-time-to-upgrade-your-computer",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/environmentally-friendly-laptops",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/flickering-laptop-screen",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/gift-the-best-surface-accessories",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-2-in-1-helps-your-dollar-go-further",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-surface-slim-pen-was-designed",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-choose-an-eco-friendly-computer",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-choose-the-best-laptop-screen-size",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-choose-the-right-processor",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-pick-the-perfect-microsoft-surface-to-gift",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/laptop-sound-not-working",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/laptops-for-architecture-students",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/laptops-for-computer-science-students",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/laptops-for-engineering-students",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/laptops-for-high-school-students",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/laptops-for-nursing-students",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/new-year-new-computer",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/pc-tablets-vs-laptops-pros-and-cons",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/power-of-color-surface-laptop-5",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/score-best-deals-with-refurbished-surface",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/seven-things-to-look-for-in-a-versatile-PC",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/six-must-have-laptop-features-for-self-care",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-features-college-students",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-features-gaming-school",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-features-medical-students",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-for-your-major",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-laptop-7th-edition-vs-surface-laptop-5",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-laptop-for-cybersecurity-students",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-laptop-for-your-budget",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-laptop-studio-for-creatives",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-pro-11th-edition-vs-surface-pro-9",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-pro-8-vs-surface-pro-9",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-pro-a-comprehensive-guide",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-pro-the-best-2-in-1-laptop-for-students",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-sony-wh1000xm6-le-audio",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/the-best-pc-features-for-digital-nomads",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/the-best-surface-features-for-musicians",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/the-best-time-to-buy-a-surface",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/touchscreen-laptops-top-picks-for-work-and-entertainment",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/usbc-powerful-wired-connections",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-are-all-in-one-computers",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-is-quantum-computing-and-benefits",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-to-consider-when-choosing-an-all-in-one-computer",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-to-do-if-your-laptop-mouse-isnt-working",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-to-do-if-your-pc-camera-isnt-working",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-to-look-for-in-a-new-computer",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/whats-a-2-in-1-laptop",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/whats-in-the-box-surface-laptop-5",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/whats-in-the-box-surface-pro-9",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/which-surface-laptop-is-best-for-you",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/why-are-surface-copilot-plus-pcs-so-lightweight",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/why-microsoft-surface-is-the-best-windows-device-experience",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/why-surface-copilot-plus-pcs-fit-busy-lives",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-is-snapdragon",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/touchscreen-laptop-with-pen-support-a-more-natural-way-to-work",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/a-laptop-buying-guide-compare-key-specs",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/getting-the-most-from-surface-pen",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-laptops-for-video-editing",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/build-a-mobile-office-with-your-laptop",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/laptop-battery-life-explained",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/laptop-setup-tips-for-new-students",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-keep-your-laptop-cool",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-set-up-child-account-on-your-windows-laptop",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-customize-the-windows-experience",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/ways-to-revamp-your-desktop",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/tips-for-making-pc-faster",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-keep-your-laptop-and-phone-synced",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/7-ideas-for-giving-your-computer-a-new-look",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-use-nearby-sharing",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/ways-to-personalize-your-surface-laptop",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-leverage-ai-virtual-meetings",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-is-wi-fi-7",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-move-files-from-macbook-to-windows-laptop",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-are-npus",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-is-the-average-lifespan-of-a-laptop",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-maintain-your-devices-battery-life",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-clean-computer-screen",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-is-5G-and-why-does-it-matter-for-your-device",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-clean-your-laptop-keyboard",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-maximize-your-pcs-storage",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-get-the-most-out-your-docking-station",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-use-a-split-screen",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-recycle-a-windows-laptop",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-build-your-ideal-laptop-gaming-setup",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-is-operating-system",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-accessories-for-a-productive-school-year",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-customize-your-laptop-for-school",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/choosing-between-touch-and-type",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-attach-and-use-your-surface-keyboard",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-choose-a-laptop-processor",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/tips-for-your-surface-pro-signature-keyboard",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/7-things-you-can-connect-to-your-laptop-USB-port",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-your-surface-colors-say-about-you",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/color-accuracy-in-surface-laptop-5",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/personal-budgeting-with-excel",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-reset-your-surface",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-save-up-to-buy-a-laptop-replacement",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-create-financial-plan-for-small-business",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-you-can-do-with-a-4k-monitor",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-use-a-desktop-replacement-laptop",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-accessories-for-work-from-home-space",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/5-ways-to-use-a-surface-touchscreen",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-ways-to-configure-your-dual-monitor-desk-setup",
    "https://www.microsoft.com/en-us/surface/do-more-with-surface/the-right-processor-surface-device"
  ],
  "blocks": [
    {
      "name": "video-poster",
      "instances": [
        ".cascade-media-player"
      ]
    },
    {
      "name": "breadcrumb",
      "instances": [
        ".breadcrumb.aem-GridColumn",
        "nav.cmp-breadcrumb"
      ]
    },
    {
      "name": "follow-share",
      "instances": [
        ".stickysocial"
      ]
    },
    {
      "name": "info-list",
      "instances": [
        ".infolist"
      ]
    },
    {
      "name": "accordion-faq",
      "instances": [
        ".accordion-component"
      ]
    },
    {
      "name": "newsletter-banner",
      "instances": [
        ".interactivehero"
      ]
    },
    {
      "name": "cards-profile",
      "instances": [
        ".adaptablegrid"
      ]
    },
    {
      "name": "bing-footnotes",
      "instances": [
        ".footnotes-component"
      ]
    },
    {
      "name": "cards-mentioned",
      "instances": [
        "#primaryArea .responsivegrid.container .content-card"
      ]
    },
    {
      "name": "material-cards",
      "instances": [
        "#primaryArea .responsivegrid.bg-gray-100 .content-card"
      ]
    },
    {
      "name": "social-follow",
      "instances": [
        ".back-to-top-button"
      ]
    }
  ],
  "sections": [
    {
      "id": "s1",
      "name": "Article",
      "selector": [
        "#primaryArea .responsivegrid.container.aem-GridColumn--default--12"
      ],
      "style": null,
      "blocks": [
        "video-poster",
        "breadcrumb",
        "follow-share",
        "info-list",
        "accordion-faq",
        "bing-footnotes",
        "cards-mentioned",
        "newsletter-banner",
        "cards-profile"
      ],
      "defaultContent": [
        ".image.aem-GridColumn",
        ".richtext",
        ".heading"
      ]
    },
    {
      "id": "s2",
      "name": "Related articles",
      "selector": [
        "#primaryArea .responsivegrid.bg-gray-100"
      ],
      "style": "light-grey",
      "blocks": [
        "material-cards",
        "social-follow"
      ],
      "defaultContent": [
        ".heading"
      ]
    }
  ]
};


// Page metadata added to what the importer reads from the page (title, description, image).
const EXTRA_METADATA = { nav: '/nav-surface', pagetype: 'article' };

// articlecategory: the category page the article is migrated from (slug -> category slug).
function articleCategory(originalURL) {
  const slug = new URL(originalURL).pathname.replace(/\/$/, '').split('/').pop();
  return ARTICLE_CATEGORIES[slug] || ARTICLE_CATEGORIES[slug.toLowerCase()] || '';
}

const parsers = {
  'video-poster': videoPosterParser,
  'breadcrumb': breadcrumbParser,
  'follow-share': followShareParser,
  'info-list': infoListParser,
  'accordion-faq': accordionFaqParser,
  'bing-footnotes': bingFootnotesParser,
  'cards-mentioned': cardsMentionedParser,
  'material-cards': materialCardsParser,
  'social-follow': socialFollowParser,
  'newsletter-banner': newsletterBannerParser,
  'cards-profile': cardsProfileParser,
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
    const meta = { ...WebImporter.Blocks.getMetadata(document), ...EXTRA_METADATA };
    const category = articleCategory(params.originalURL);
    if (category) meta.articlecategory = category;
    main.append(WebImporter.Blocks.getMetadataBlock(document, meta));
    WebImporter.rules.transformBackgroundImages(main, document);
    WebImporter.rules.adjustImageUrls(main, url, params.originalURL);

    // Fragment nodes left main before afterTransform: finalize them the same way, without the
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
