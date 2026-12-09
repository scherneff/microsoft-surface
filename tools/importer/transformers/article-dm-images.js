/* eslint-disable */
/* global WebImporter */

/**
 * Dynamic Media / Scene7 images (cdn-dynmedia-1.microsoft.com/is/image/...) for the article
 * template, DA project. afterTransform only: parsers need real <img> nodes before then.
 *
 * - Unlinked image: <img src=DM alt> -> <a href="DM" title="alt">DM</a>
 *   (the content import turns it into a DA link-image; title is left out when alt is empty).
 * - Linked image (image is the only meaningful content of its link): keep the link href,
 *   set title = DM URL, link text = alt (or the "Image without alt text" sentinel).
 * - Links that hold the image plus other content (e.g. a card's image and title) are skipped.
 *
 * Rendering relies on the DM/Scene7 auto-block v2 in scripts/scripts.js and the
 * DM dispatcher in scripts/aem.js (excat-site-migration dynamic-media reference).
 */

const EMPTY_ALT_SENTINEL = 'Image without alt text';

function detectDynamicMediaUrl(urlStr) {
  if (typeof urlStr !== 'string') return false;
  if (!/^(https?:\/\/|\/\/)/i.test(urlStr)) return false;
  let u;
  try { u = new URL(urlStr, 'https://x/'); } catch (e) { return false; }
  if (u.pathname.startsWith('/is/image/')) return 'scene7';
  if (/^delivery-p\d+-e\d+\.adobeaemcloud\.com$/.test(u.hostname)
      && u.pathname.startsWith('/adobe/assets/urn:')) {
    return 'dm-openapi';
  }
  return false;
}

function isDynamicMediaImageUrl(urlStr) {
  const family = detectDynamicMediaUrl(urlStr);
  if (family !== 'dm-openapi') return family === 'scene7';
  const { pathname } = new URL(urlStr, 'https://x/');
  return /^\/adobe\/assets\/urn:[^/]+\/(original\/)?as\/[^/]+$/.test(pathname)
    && !/\.(mp4|m4v|mov|webm|m3u8|mpd)$/i.test(pathname);
}

/** True when the link holds nothing but this image (picture/whitespace wrappers allowed). */
function isSoleContent(link, img) {
  if (link.textContent.trim()) return false;
  const media = link.querySelectorAll('img, video, iframe, svg');
  return media.length === 1 && media[0] === img;
}

export default function transform(hookName, element, payload) {
  if (hookName !== 'afterTransform') return;
  const doc = element.ownerDocument;

  [...element.querySelectorAll('img')].forEach((img) => {
    const src = (img.getAttribute('src') || '').trim();
    if (!isDynamicMediaImageUrl(src)) return;
    const dmUrl = src.startsWith('//') ? `https:${src}` : src;
    const alt = (img.getAttribute('alt') || '').trim();
    const target = img.closest('picture') || img;

    const link = img.closest('a[href]');
    if (link) {
      if (!isSoleContent(link, img)) {
        console.warn(`[article-dm-images] skipped DM image inside a mixed-content link: ${dmUrl}`);
        return;
      }
      link.setAttribute('title', dmUrl);
      link.textContent = alt || EMPTY_ALT_SENTINEL;
      return;
    }

    const a = doc.createElement('a');
    a.setAttribute('href', dmUrl);
    if (alt) a.setAttribute('title', alt);
    a.textContent = dmUrl;
    target.replaceWith(a);
  });
}
