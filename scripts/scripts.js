import {
  loadHeader,
  loadFooter,
  decorateIcons,
  decorateSections,
  decorateBlocks,
  decorateTemplateAndTheme,
  waitForFirstImage,
  loadSection,
  loadSections,
  loadCSS,
  buildBlock,
  getMetadata,
  readBlockConfig,
  toCamelCase,
  toClassName,
} from './aem.js';
import { decorateDefaultContent as decorateInview } from './inview.js';

const CHROME_VARIANTS = ['www', 'bing', 'support'];

/**
 * Resolves the page's chrome variant (www UHF, bing, support) from page metadata:
 * `chrome` wins, else a `nav` path ending in nav-bing / nav-support, else www.
 * @returns {string} the variant name
 */
export function getChromeVariant() {
  const explicit = getMetadata('chrome').toLowerCase();
  if (CHROME_VARIANTS.includes(explicit)) return explicit;
  const nav = getMetadata('nav');
  const match = nav && nav.match(/nav-([a-z]+)\/?$/);
  return match && CHROME_VARIANTS.includes(match[1]) ? match[1] : 'www';
}

/**
 * Flags the chrome variant on <html> before first paint (page base + header height).
 */
function decorateChrome() {
  document.documentElement.classList.add(`chrome-${getChromeVariant()}`);
}

if (window.trustedTypes && window.trustedTypes.createPolicy) {
  const innerTT = window.trustedTypes.createPolicy('tt-inner', {
    createHTML: (s) => s, // avoid stack overflow
  });

  window.trustedTypes.createPolicy('default', {
    createHTML: (input, type, sink) => {
      let processedInput = input;
      if (/srcdoc\s*=/i.test(processedInput)) {
        const doc = new DOMParser().parseFromString(innerTT.createHTML(processedInput), 'text/html');
        doc.querySelectorAll('iframe[srcdoc]').forEach((el) => el.removeAttribute('srcdoc'));
        processedInput = doc.body.innerHTML;
      }
      if (sink.includes('createContextualFragment') || sink.includes('Document write')) {
        const doc = new DOMParser().parseFromString(innerTT.createHTML(processedInput), 'text/html');
        doc.querySelectorAll('script').forEach((el) => el.remove());
        processedInput = doc.body.innerHTML;
      }
      return processedInput;
    },
    createScriptURL: (input) => input,
    createScript: (input) => input,
  });
}

/**
 * load fonts.css and set a session storage flag
 */
async function loadFonts() {
  const variant = getChromeVariant();
  const sheet = variant === 'www' ? 'fonts' : `fonts-${variant}`;
  const sheets = [loadCSS(`${window.hlx.codeBasePath}/styles/${sheet}.css`)];
  if (document.body.classList.contains('surface-product')) {
    sheets.push(loadCSS(`${window.hlx.codeBasePath}/styles/fonts-surface-product.css`));
  }
  if (document.body.classList.contains('windows')) {
    sheets.push(loadCSS(`${window.hlx.codeBasePath}/styles/fonts-windows.css`));
  }
  await Promise.all(sheets);
  try {
    if (!window.location.hostname.includes('localhost')) sessionStorage.setItem('fonts-loaded', 'true');
  } catch (e) {
    // do nothing
  }
}

/**
 * Turns `/widgets/...` links into widget blocks.
 * @param {Element} main The container element
 */
function buildWidgetAutoBlocks(main) {
  const widgetLinks = [...main.querySelectorAll('a[href*="/widgets/"]')];
  widgetLinks.forEach((link) => {
    if (link.closest('.widget')) return;
    const newLink = link.cloneNode(true);
    const widgetBlock = buildBlock('widget', { elems: [newLink] });
    const p = link.closest('p');
    if (
      p
      && p.querySelectorAll('a').length === 1
      && p.querySelector('a') === link
      && p.textContent.trim() === link.textContent.trim()
    ) {
      p.replaceWith(widgetBlock);
    } else {
      link.replaceWith(widgetBlock);
    }
  });
}

/**
 * Builds all synthetic blocks in a container element.
 * @param {Element} main The container element
 */
function buildAutoBlocks(main) {
  try {
    // auto load `*/fragments/*` references
    const fragments = [...main.querySelectorAll('a[href*="/fragments/"]')].filter((f) => !f.closest('.fragment'));
    if (fragments.length > 0) {
      // eslint-disable-next-line import/no-cycle
      import('../blocks/fragment/fragment.js').then(({ loadFragment }) => {
        fragments.forEach(async (fragment) => {
          try {
            const { pathname } = new URL(fragment.href);
            const frag = await loadFragment(pathname);
            fragment.parentElement.replaceWith(...frag.children);
          } catch (error) {
            // eslint-disable-next-line no-console
            console.error('Fragment loading failed', error);
          }
        });
      });
    }
    buildWidgetAutoBlocks(main);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Auto Blocking failed', error);
  }
}

/**
 * Decorates formatted links to style them as buttons.
 * @param {HTMLElement} main The main container element
 */
function decorateButtons(main) {
  main.querySelectorAll('p a[href]').forEach((a) => {
    a.title = a.title || a.textContent;
    const p = a.closest('p');
    const text = a.textContent.trim();

    // quick structural checks
    if (a.querySelector('img') || p.textContent.trim() !== text) return;

    // skip URL display links
    try {
      if (new URL(a.href).href === new URL(text, window.location).href) return;
    } catch { /* continue */ }

    // require authored formatting for buttonization
    const strong = a.closest('strong');
    const em = a.closest('em');
    if (!strong && !em) return;

    p.className = 'button-wrapper';
    a.className = 'button';
    if (strong && em) { // high-impact call-to-action
      a.classList.add('accent');
      const outer = strong.contains(em) ? strong : em;
      outer.replaceWith(a);
    } else if (strong) {
      a.classList.add('primary');
      strong.replaceWith(a);
    } else {
      a.classList.add('secondary');
      em.replaceWith(a);
    }
  });
}

/**
 * Applies section metadata tables that are still in the markup. Edge Delivery turns them
 * into section classes / data attributes server-side, so this only runs where raw content
 * is served (e.g. the local preview of imported pages): `style` values become classes,
 * other keys become data attributes, and the table is removed.
 * @param {Element} main The main element (after decorateSections)
 */
function decorateSectionMetadata(main) {
  main.querySelectorAll(':scope > .section').forEach((section) => {
    section.querySelectorAll(':scope > div > div.section-metadata').forEach((sectionMeta) => {
      const meta = readBlockConfig(sectionMeta);
      Object.keys(meta).forEach((key) => {
        if (key === 'style') {
          String(meta.style)
            .split(',')
            .map((style) => toClassName(style.trim()))
            .filter(Boolean)
            .forEach((style) => section.classList.add(style));
        } else {
          section.dataset[toCamelCase(key)] = meta[key];
        }
      });
      sectionMeta.parentElement.remove();
    });
  });
}

/**
 * Footnotes sections: give each numbered footnote (`[3]` marker) the `footnote-3` id that
 * in-page references (#footnote-3) point to, so those links land on the right note.
 * @param {Element} main The main element (after section metadata is applied)
 */
function decorateFootnotes(main) {
  main.querySelectorAll(':scope > .section.footnotes li').forEach((li) => {
    if (li.id) return;
    const marker = li.querySelector('a, p, span');
    const match = marker && marker.textContent.trim().match(/^\[?(\d+)\]?$/);
    if (match && !main.querySelector(`#footnote-${match[1]}`)) li.id = `footnote-${match[1]}`;
  });
}

const SURFACE_LIGHT_STYLES = ['light', 'dune', 'light-grey'];

/** The first "light" or "dark" in a theme value ("dark, light" is dark), else ''. */
function readSurfaceTheme(value) {
  return String(value || '').toLowerCase().split(',').map((t) => t.trim())
    .find((t) => t === 'light' || t === 'dark') || '';
}

/** The section style a Surface section gets when its Section Metadata sets no style or theme */
const SURFACE_DEFAULT_STYLES = ['light', 'dune', 'centered'];

/**
 * The sections whose Section Metadata sets a style or a theme, read before decoration: Edge
 * Delivery serves those as classes / a data-theme attribute on the section, while the local
 * preview and the editor still have the section-metadata table.
 * @param {Element} main The main element (undecorated)
 * @returns {Set<Element>} the styled sections
 */
function findStyledSections(main) {
  return new Set([...main.querySelectorAll(':scope > div')].filter((section) => section.classList.length
    || section.dataset.theme
    || [...section.querySelectorAll(':scope > div.section-metadata')].some((table) => {
      const meta = readBlockConfig(table);
      return meta.style || meta.theme;
    })));
}

/**
 * Themes for Surface product pages. A page theme ("theme: light" or "theme: dark" in the page
 * metadata) applies to every section, whatever the section's own metadata says. Without one,
 * each section follows its Section Metadata: a "theme" row (light / dark), else its "style",
 * and a section that sets neither gets SURFACE_DEFAULT_STYLES (light, dune, centered).
 * Light-tinted sections (dune, light-grey) keep their tint under a light theme. Runs before
 * the blocks are decorated, since some blocks lay out differently in light sections.
 * @param {Element} main The main element (after section metadata is applied)
 * @param {Set<Element>} styled The sections whose metadata sets a style or theme
 */
function applySurfaceTheme(main, styled) {
  const pageTheme = readSurfaceTheme(getMetadata('theme'));
  main.querySelectorAll(':scope > .section').forEach((section) => {
    if (!styled.has(section)) section.classList.add(...SURFACE_DEFAULT_STYLES);
    const theme = pageTheme || readSurfaceTheme(section.dataset.theme);
    if (theme === 'light') {
      section.classList.remove('dark');
      section.classList.add('light');
    } else if (theme === 'dark') {
      section.classList.remove(...SURFACE_LIGHT_STYLES);
      section.classList.add('dark');
    }
  });
}

/**
 * Decorates the main element. On a Surface product page, the page's own main (not a fragment,
 * which is decorated off-page) also gets the Surface section default and themes here, so they
 * apply again whenever the editor re-renders and re-decorates the page.
 * @param {Element} main The main element
 */
// eslint-disable-next-line import/prefer-default-export
export function decorateMain(main) {
  const surfacePage = main.isConnected && document.body.classList.contains('surface-product');
  const styledSections = surfacePage ? findStyledSections(main) : null;
  decorateIcons(main);
  buildAutoBlocks(main);
  decorateSections(main);
  decorateSectionMetadata(main);
  if (surfacePage) applySurfaceTheme(main, styledSections);
  decorateFootnotes(main);
  decorateBlocks(main);
  decorateButtons(main);
}

/** Surface blocks: their library pages (docs/library/blocks/<block>) show the Surface design */
const SURFACE_LIBRARY_BLOCKS = [
  'accordion-faq', 'accordion-media', 'cards-bento', 'cards-feature', 'cards-product', 'cards-specs',
  'carousel-scroll', 'hero-product', 'quote-spotlight', 'scroll-video', 'table-compare', 'tabs-media',
];

/**
 * Pages that always get the Surface design, with no metadata needed: everything in the
 * /en-us/surface/devices/ and /en-us/hol/ folders, and the Surface blocks' library pages. The
 * optional /content prefix is the local preview's path for the same pages.
 */
const SURFACE_PRODUCT_FOLDERS = new RegExp('^(?:/content)?(?:/en-us/(?:surface/devices|hol)/'
  + `|/docs/library/blocks/(?:${SURFACE_LIBRARY_BLOCKS.join('|')})$)`);

/**
 * Surface product pages keep the Surface design they were migrated with: flags
 * body.surface-product and loads its page-scoped stylesheet. A page gets it when it lives in
 * one of the SURFACE_PRODUCT_FOLDERS, has a hero-product block, or has
 * "template: surface-product" in its metadata.
 * @param {Element} main The main element
 */
async function loadSurfaceProductStyles(main) {
  const byTemplate = document.body.classList.contains('surface-product');
  const byFolder = SURFACE_PRODUCT_FOLDERS.test(window.location.pathname);
  if (!byTemplate && !byFolder && !main.querySelector(':scope > div > .hero-product')) return;
  document.body.classList.add('surface-product');
  await loadCSS(`${window.hlx.codeBasePath}/styles/surface-product.css`);
}

/**
 * "Do more with Surface" articles (page metadata pagetype=article): flags body.pagetype-article
 * and loads the article stylesheet (840px article column, MWF article typography).
 */
async function loadArticleStyles() {
  if (getMetadata('pagetype').toLowerCase() !== 'article') return;
  document.body.classList.add('pagetype-article');
  await loadCSS(`${window.hlx.codeBasePath}/styles/article.css`);
}

/**
 * Windows site pages (www.microsoft.com/en-us/windows/*, page metadata Theme: windows; the
 * body class comes from decorateTemplateAndTheme): loads the Windows design stylesheet, which
 * is scoped to body.windows so no other page is affected.
 */
async function loadWindowsStyles() {
  if (!document.body.classList.contains('windows')) return;
  await loadCSS(`${window.hlx.codeBasePath}/styles/windows.css`);
}

/**
 * Loads everything needed to get to LCP.
 * @param {Element} doc The container element
 */
async function loadEager(doc) {
  import('./martech.js').then((m) => m.loadConsent());
  document.documentElement.lang = 'en';
  decorateChrome();
  decorateTemplateAndTheme();
  const main = doc.querySelector('main');
  if (main) {
    // fetch the Surface product sheet alongside the first section's blocks, and only
    // reveal the page once it is in (no unstyled flash)
    const surfaceProductStyles = loadSurfaceProductStyles(main);
    const articleStyles = loadArticleStyles();
    const windowsStyles = loadWindowsStyles();
    decorateMain(main);
    if (document.body.classList.contains('surface-product')) {
      // section headings and copy animate in as they scroll into view (set up before the
      // first paint, so nothing shows and then hides)
      decorateInview(main);
    }
    const firstSection = loadSection(main.querySelector('.section'), waitForFirstImage);
    // a page-scoped sheet that fails to load must never keep the page hidden
    await Promise.all([surfaceProductStyles, articleStyles, windowsStyles]
      .map((p) => p.catch(() => {})));
    document.body.classList.add('appear');
    await firstSection;
  }

  try {
    /* if desktop (proxy for fast connection) or fonts already loaded, load fonts.css */
    // matchMedia avoids the forced layout that reading window.innerWidth can trigger
    if (window.matchMedia('(min-width: 900px)').matches || sessionStorage.getItem('fonts-loaded')) {
      loadFonts();
    }
  } catch (e) {
    // do nothing
  }
}

/**
 * Loads everything that doesn't need to be delayed.
 * @param {Element} doc The container element
 */
/**
 * Links to a /modals/ page open it in a dialog (blocks/modal) instead of navigating.
 * @param {Document} doc The document
 */
function autolinkModals(doc) {
  doc.addEventListener('click', async (e) => {
    const link = e.target.closest('a[href]');
    if (!link || !link.href.includes('/modals/')) return;
    e.preventDefault();
    const { openModal } = await import(`${window.hlx.codeBasePath}/blocks/modal/modal.js`);
    openModal(link.href);
  });
}

async function loadLazy(doc) {
  autolinkModals(doc);
  loadHeader(doc.querySelector('body > header'));

  const main = doc.querySelector('main');
  await loadSections(main);

  // Surface product pages glide on the mouse wheel like the source (scripts/smooth-scroll.js)
  if (document.body.classList.contains('surface-product')) {
    import('./smooth-scroll.js').then((m) => m.default());
  }

  const { hash } = window.location;
  const element = hash ? doc.getElementById(hash.substring(1)) : false;
  if (hash && element) element.scrollIntoView();

  loadFooter(doc.querySelector('body > footer'));

  loadCSS(`${window.hlx.codeBasePath}/styles/lazy-styles.css`);
  loadFonts();
}

/**
 * Loads everything that happens a lot later,
 * without impacting the user experience.
 */
function loadDelayed() {
  import('./martech.js').then((m) => m.loadTags());
  import('./consent-check.js');
  // load anything that can be postponed to the latest here
}

async function loadPage() {
  await loadEager(document);
  await loadLazy(document);
  loadDelayed();
}

loadPage();
