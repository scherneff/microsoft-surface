/**
 * Surface product hero (blocks hero-product and hero-product-new): full-bleed background video
 * or image with the promo pill, headings, description and buy bar (pill title, price, CTA)
 * over it. hero-product-new only maps its one-part-per-row table onto this layout.
 */
import { createOptimizedPicture } from './aem.js';
import { animate, observe } from './inview.js';
import {
  addVideoSources, dynamicMediaVideo, isVideoLink, pickVideoUrl, videoLinks,
} from './video.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function removeLink(a) {
  const parent = a.parentElement;
  a.remove();
  if (parent && parent.tagName === 'P' && !parent.textContent.trim() && !parent.children.length) {
    parent.remove();
  }
}

function buildVideo(src, loop) {
  const video = document.createElement('video');
  video.muted = true;
  video.loop = loop;
  video.playsInline = true;
  video.setAttribute('muted', '');
  video.setAttribute('playsinline', '');
  video.setAttribute('preload', 'metadata');
  video.setAttribute('aria-hidden', 'true');
  addVideoSources(video, src);
  return video;
}

function buildToggle(video) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'hero-product-toggle';
  const sync = () => {
    const { paused } = video;
    button.setAttribute('aria-label', paused ? 'Play background video' : 'Pause background video');
    button.dataset.state = paused ? 'paused' : 'playing';
  };
  button.addEventListener('click', () => {
    // play() on an ended video restarts it from the beginning
    if (video.paused || video.ended) video.play().catch(() => {});
    else video.pause();
  });
  video.addEventListener('play', sync);
  video.addEventListener('pause', sync);
  video.addEventListener('ended', sync);
  sync();
  return button;
}

/**
 * Builds the media layer: poster picture with an optional muted background video.
 * Two video links are treated as desktop + mobile sources.
 */
function buildMedia(block) {
  const media = document.createElement('div');
  media.className = 'hero-product-media';

  const picture = block.querySelector('picture');
  if (picture) {
    const img = picture.querySelector('img');
    // only the page's first hero is the LCP candidate: load it eagerly at high priority;
    // later instances (e.g. a mid-page video band) stay lazy so they don't compete with it
    const isLcp = block === document.querySelector('main .hero-product');
    // only same-origin (media bus) images can be re-optimized; external URLs keep their picture
    const sameOrigin = new URL(img.src, window.location.href).origin === window.location.origin;
    const optimized = sameOrigin
      ? createOptimizedPicture(img.src, img.alt, isLcp, [
        { media: '(min-width: 900px)', width: '2000' },
        { width: '900' },
      ])
      : picture;
    if (sameOrigin) picture.replaceWith(optimized);
    const finalImg = optimized.querySelector('img');
    if (finalImg) {
      finalImg.loading = isLcp ? 'eager' : 'lazy';
      if (isLcp) finalImg.fetchPriority = 'high';
    }
    media.append(optimized);
  }

  const { links, urls } = videoLinks(block);
  if (!links.length) return media;

  links.forEach(removeLink);
  const isDesktop = window.matchMedia('(min-width: 900px)').matches;
  // second link on mobile; one delivery URL is smart-cropped there instead (scripts/video.js)
  const src = pickVideoUrl(urls, !isDesktop);
  // the `sans` hero plays once and holds its last frame; the toggle restarts it
  const sans = block.classList.contains('sans');
  const video = buildVideo(src, !sans);
  if (sans) {
    // ...but only where its `sans` look applies (a light section); in a dark section it has the
    // default look and loops like it. Checked when the video ends, since the in-context editor
    // decorates the block away from its section.
    video.addEventListener('ended', () => {
      if (block.closest('.section.light')) return;
      video.currentTime = 0;
      video.play().catch(() => {});
    });
  }
  // a Dynamic Media video without an authored poster uses the asset's thumbnail
  const dm = dynamicMediaVideo(src);
  if (dm && !picture) {
    video.poster = isDesktop ? dm.poster(1920, 1080) : dm.poster(1080, 1920);
  }
  media.append(video, buildToggle(video));

  if (!reducedMotion.matches) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        // a play-once video that has finished stays on its last frame until the user restarts it
        if (entry.isIntersecting && !video.ended) video.play().catch(() => {});
        else video.pause();
      });
    });
    observer.observe(block);
  }
  return media;
}

/* footnote references (a link inside, or made only of, a superscript) are not CTAs */
function isFootnote(a) {
  const sup = a.querySelector('sup');
  return !!a.closest('sup') || (!!sup && a.textContent.trim() === sup.textContent.trim());
}

function hasCta(el) {
  return [...el.querySelectorAll('a')].some((a) => !isFootnote(a));
}

/* a link-only paragraph (the link may hold a superscript, e.g. a footnote asterisk) */
function isLinkOnly(el) {
  const a = el.tagName === 'P' && el.querySelector('a');
  return !!a && !isVideoLink(a) && el.textContent.trim() === a.textContent.trim();
}

function decoratePromo(promo) {
  // the promo is a pill, not a CTA: drop the global button decoration
  [promo, ...promo.querySelectorAll('.button-container')].forEach((p) => p.classList.remove('button-container'));
  promo.querySelectorAll('a.button').forEach((a) => a.classList.remove('button'));
  promo.classList.add('hero-product-promo');
}

/* the buy bar (pill): product name (desktop only), price and CTA */
function buildBuyBar(buy) {
  const bar = document.createElement('div');
  bar.className = 'hero-product-buybar';
  buy.forEach((el) => {
    if (hasCta(el)) el.classList.add('hero-product-cta');
    bar.append(el);
  });
  // a leading non-CTA item is the product name (desktop only), the next one the price;
  // named here so the layout doesn't depend on position (the editor boxes each paragraph)
  const [name, price] = bar.children;
  const named = bar.querySelector('.hero-product-name, .hero-product-price');
  if (!named && name && !name.classList.contains('hero-product-cta')) {
    name.classList.add('hero-product-name');
    if (price && !price.classList.contains('hero-product-cta')) price.classList.add('hero-product-price');
  }
  return bar;
}

/**
 * Free text (hero-product-new's text row, its elements marked data-hero-part="text"): any number
 * of headings, paragraphs and lists. Each line is placed and styled by its own level, wherever it
 * is in the row: H1 and H2 lines form the heading group (product name, display line); every
 * other line (H3-H6, paragraphs, lists) is the description, in order, in the description style.
 * None of it ever goes into the buy bar, which only gets the elements marked
 * data-hero-part="buy".
 */
function buildFreeText(content, children) {
  const text = children.filter((el) => el.dataset.heroPart === 'text');
  const buy = children.filter((el) => el.dataset.heroPart === 'buy');
  // the in-context editor boxes each line (div.prosemirror-editor > div.ProseMirror > h2) and
  // rebuilds the block from those boxes while editing: judge a box by the line(s) it holds, so
  // the headline keeps its place and size as text is added
  const lines = (el) => (/^(H[1-6]|P|UL|OL)$/.test(el.tagName) ? [el]
    : [...el.querySelectorAll('h1, h2, h3, h4, h5, h6, p, ul, ol')]);
  const isHeadline = (el) => lines(el).some((line) => /^H[12]$/.test(line.tagName));
  const headingEls = text.filter(isHeadline);
  const leadEls = text.filter((el) => !isHeadline(el));
  if (headingEls.length) {
    const heading = document.createElement('div');
    heading.className = 'hero-product-heading';
    heading.append(...headingEls);
    content.append(heading);
  }
  if (!leadEls.length && !buy.length) return;
  const body = document.createElement('div');
  body.className = 'hero-product-body';
  if (leadEls.length) {
    const lead = document.createElement('div');
    lead.className = 'hero-product-lead hero-product-text';
    lead.append(...leadEls);
    body.append(lead);
  }
  if (buy.length) body.append(buildBuyBar(buy));
  content.append(body);
}

function buildContent(block) {
  const content = document.createElement('div');
  content.className = 'hero-product-content';
  const nodes = [...block.querySelectorAll(':scope > div > div')]
    .flatMap((cell) => [...cell.children])
    .filter((el) => el.textContent.trim() || el.querySelector('img, a'));
  content.append(...nodes);

  const children = [...content.children];
  // hero-product-new marks its free text and buy-bar parts: lay those out as marked
  if (children.some((el) => el.dataset.heroPart === 'text')) {
    buildFreeText(content, children);
    return content;
  }
  const firstHeading = children.findIndex((el) => /^H[1-6]$/.test(el.tagName));

  // promo pill: a link-only paragraph before the first heading
  if (firstHeading > 0) {
    // (older content: the promo's own row is preferred, see findPromoRow)
    const promo = children.slice(0, firstHeading).find(isLinkOnly);
    if (promo) decoratePromo(promo);
  }

  // headings group: everything from the first heading to the last heading
  let lastHeading = -1;
  children.forEach((el, i) => { if (/^H[1-6]$/.test(el.tagName)) lastHeading = i; });
  if (firstHeading > -1) {
    const heading = document.createElement('div');
    heading.className = 'hero-product-heading';
    children[firstHeading].before(heading);
    heading.append(...children.slice(firstHeading, lastHeading + 1));
  }

  // after the headings: first plain paragraph is the lead; the rest form the buy bar
  const rest = children.slice(lastHeading + 1)
    .filter((el) => !el.classList.contains('hero-product-promo'));
  if (rest.length) {
    const body = document.createElement('div');
    body.className = 'hero-product-body';
    // items already marked as buy-bar parts (hero-product-new's own rows) are never the lead
    const marked = rest.filter((el) => el.dataset.heroPart === 'buy');
    const free = rest.filter((el) => !marked.includes(el));
    const [lead, ...others] = free;
    const buy = [...others, ...marked];
    if (lead && hasCta(lead) && buy.length === 0) {
      buy.push(lead);
    } else if (lead) {
      lead.classList.add('hero-product-lead');
      body.append(lead);
    }
    if (buy.length) body.append(buildBuyBar(buy));
    content.append(body);
  }
  return content;
}

/**
 * Promo row: a single-cell row holding nothing but one link (a single-line cell may come with
 * or without its <p>), or, above the headings row, a single-cell row of text with inline
 * links (e.g. a bold offer line, its terms and a "See terms" link). The row and its cell are
 * kept as they are (not rebuilt) so an in-context editor edits them in place without a layout
 * shift.
 * @returns {{ row: Element, rich: boolean }|null} the promo row; rich when it's more than a link
 */
function findPromoRow(block) {
  const rows = [...block.children];
  const headingRow = rows.findIndex((row) => row.querySelector('h1, h2, h3, h4, h5, h6'));
  const promoCell = (row) => {
    if (row.querySelector('picture, img, video, h1, h2, h3, h4, h5, h6')) return null;
    const links = [...row.querySelectorAll('a')];
    if (links.some(isVideoLink)) return null;
    const cells = [...row.children].filter((cell) => cell.textContent.trim());
    return cells.length === 1 ? { cells, links } : null;
  };
  const linkOnly = rows.find((row) => {
    const found = promoCell(row);
    return found && found.links.length === 1
      && found.cells[0].textContent.trim() === found.links[0].textContent.trim();
  });
  if (linkOnly) return { row: linkOnly, rich: false };
  const rich = rows.slice(0, Math.max(headingRow, 0)).find((row) => promoCell(row));
  return rich ? { row: rich, rich: true } : null;
}

/**
 * Source scroll-in motion: on the product hero the promo and product name fade in, the headline
 * fades up word by word (50ms apart), then the copy and buy bar fade in; an image-description
 * hero's heading fades up word by word and its copy rises in 0.28s later.
 */
function animateText(block, content, promo) {
  const product = content.querySelector('.hero-product-heading h1');
  animate(promo, 'fade');
  animate(product, 'fade', { delay: 0.1 });
  content.querySelectorAll('.hero-product-heading :is(h2, h3, h4, h5, h6)').forEach((h) => {
    animate(h, 'words-fade-up', product ? { stagger: 0.05 } : {});
  });
  const lead = content.querySelector('.hero-product-lead');
  if (block.classList.contains('image-description')) animate(lead, 'fade-up', { delay: 0.28 });
  else animate(lead, 'fade', { delay: 0.2 });
  animate(content.querySelector('.hero-product-buybar'), 'fade', { delay: 0.2 });
  observe(block);
}

export default function decorateHeroProduct(block) {
  const found = findPromoRow(block);
  const promo = found?.row;
  promo?.remove();
  const media = buildMedia(block);
  const content = buildContent(block);
  if (promo) {
    decoratePromo(promo);
    // text with inline links: the cell is the pill, its links stay underlined text links
    if (found.rich) promo.classList.add('hero-product-promo-rich');
  }
  // the toggle sits above the content layer: inside the media layer (z-index -1) it can't be
  // clicked, as the content covers it
  const toggle = media.querySelector('.hero-product-toggle');
  block.replaceChildren(media, content, ...[promo, toggle].filter(Boolean));
  // no product name (h1) and no CTA: a full-bleed media + heading/copy "image description"
  if (!content.querySelector('h1') && !content.querySelector('.hero-product-cta')) {
    block.classList.add('image-description');
  }
  animateText(block, content, promo);
}
