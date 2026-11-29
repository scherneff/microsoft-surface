import { createOptimizedPicture } from '../../scripts/aem.js';
import { animate, observe } from '../../scripts/inview.js';

const VIDEO_RE = /\.(mp4|webm|mov)(\?|#|$)/i;
// Dynamic Media (OpenAPI) video delivery URL, with or without the /play player suffix, e.g.
// https://delivery-p1-e2.adobeaemcloud.com/adobe/assets/urn:aaid:aem:<id>/play
// (image deliveries carry an /as/<name>.<ext> suffix and don't match)
const DM_VIDEO_RE = /^(.*\/adobe\/assets\/urn:aaid:aem:[^/]+)(?:\/play)?\/?$/i;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/**
 * Stream URLs for a Dynamic Media video: the adaptive HLS manifest, the original MP4 (for
 * browsers without native HLS) and the poster thumbnail. A token on the URL is passed through.
 * @returns {object|null} { hls, mp4, poster(width, height) } or null for other URLs
 */
function dynamicMediaVideo(href) {
  let url;
  try {
    url = new URL(href, window.location.href);
  } catch (e) {
    return null;
  }
  const match = url.pathname.match(DM_VIDEO_RE);
  if (!match) return null;
  const base = `${url.origin}${match[1]}`;
  const auth = new URLSearchParams();
  ['token', 'expiryTime'].forEach((key) => {
    if (url.searchParams.has(key)) auth.set(key, url.searchParams.get(key));
  });
  const query = auth.toString();
  const withQuery = (path, sep = '?') => `${base}${path}${query ? `${sep}${query}` : ''}`;
  return {
    hls: withQuery('/manifest.m3u8'),
    mp4: withQuery('/original/as/video.mp4'),
    poster: (width, height) => withQuery(`/as/thumbnail.jpeg?width=${width}&height=${height}`, '&'),
  };
}

function isVideoLink(a) {
  return VIDEO_RE.test(a.href)
    || VIDEO_RE.test(a.textContent.trim())
    || !!dynamicMediaVideo(a.href);
}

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
  const addSource = (url, type) => {
    const source = document.createElement('source');
    source.src = url;
    source.type = type;
    video.append(source);
  };
  const dm = dynamicMediaVideo(src);
  if (dm) {
    // adaptive stream where the browser plays HLS natively, the original MP4 everywhere else
    addSource(dm.hls, 'application/vnd.apple.mpegurl');
    addSource(dm.mp4, 'video/mp4');
  } else {
    addSource(src, `video/${src.split('?')[0].split('.').pop()}`);
  }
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

  const links = [...block.querySelectorAll('a[href]')].filter(isVideoLink);
  if (!links.length) return media;

  const [desktop, mobile] = links.map((a) => a.href);
  links.forEach(removeLink);
  const isDesktop = window.matchMedia('(min-width: 900px)').matches;
  const src = !isDesktop && mobile ? mobile : desktop;
  // the `sans` hero plays once and holds its last frame; the toggle restarts it
  const video = buildVideo(src, !block.classList.contains('sans'));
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

function buildContent(block) {
  const content = document.createElement('div');
  content.className = 'hero-product-content';
  const nodes = [...block.querySelectorAll(':scope > div > div')]
    .flatMap((cell) => [...cell.children])
    .filter((el) => el.textContent.trim() || el.querySelector('img, a'));
  content.append(...nodes);

  const children = [...content.children];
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
    const [lead, ...buy] = rest;
    if (hasCta(lead) && buy.length === 0) {
      buy.push(lead);
    } else {
      lead.classList.add('hero-product-lead');
      body.append(lead);
    }
    if (buy.length) {
      const bar = document.createElement('div');
      bar.className = 'hero-product-buybar';
      buy.forEach((el) => {
        if (hasCta(el)) el.classList.add('hero-product-cta');
        bar.append(el);
      });
      // a leading non-CTA item is the product name (desktop only), the next one the price;
      // named here so the layout doesn't depend on position (the editor boxes each paragraph)
      const [name, price] = bar.children;
      if (name && !name.classList.contains('hero-product-cta')) {
        name.classList.add('hero-product-name');
        if (price && !price.classList.contains('hero-product-cta')) price.classList.add('hero-product-price');
      }
      body.append(bar);
    }
    content.append(body);
  }
  return content;
}

/**
 * Promo row: a row holding nothing but one link (a single-line cell may come with or without
 * its <p>). The row and its cell are kept as they are (not rebuilt) so an in-context editor
 * edits them in place without a layout shift.
 */
function findPromoRow(block) {
  return [...block.children].find((row) => {
    if (row.querySelector('picture, h1, h2, h3, h4, h5, h6')) return false;
    const cells = [...row.children].filter((cell) => cell.textContent.trim());
    const links = row.querySelectorAll('a');
    return cells.length === 1 && links.length === 1 && !isVideoLink(links[0])
      && cells[0].textContent.trim() === links[0].textContent.trim();
  });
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

export default function decorate(block) {
  const promo = findPromoRow(block);
  promo?.remove();
  const media = buildMedia(block);
  const content = buildContent(block);
  if (promo) decoratePromo(promo);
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
