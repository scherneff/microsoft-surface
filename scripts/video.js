/**
 * Video links shared by the blocks: plain .mp4/.webm/.mov files and Dynamic Media (OpenAPI)
 * video delivery URLs.
 *
 * Desktop and mobile: with two video links, the second is the mobile video. With one link the
 * same video plays everywhere, except that a delivery URL (a host whose subdomain contains
 * "delivery") gets `mode=smartcrop` on mobile, so Dynamic Media can crop it for the screen.
 */

const VIDEO_RE = /\.(mp4|webm|mov)(\?|#|$)/i;
// Dynamic Media (OpenAPI) video delivery URL, with or without the /play player suffix, e.g.
// https://delivery-p1-e2.adobeaemcloud.com/adobe/assets/urn:aaid:aem:<id>/play
// (image deliveries carry an /as/<name>.<ext> suffix and don't match)
const DM_VIDEO_RE = /^(.*\/adobe\/assets\/urn:aaid:aem:[^/]+)(?:\/play)?\/?$/i;
// options on an authored Dynamic Media URL that carry over to its streams and poster
const DM_PASSTHROUGH = ['token', 'expiryTime', 'mode'];

/** The blocks' default "mobile display": narrower than the 900px desktop breakpoint. */
export const mobileMQ = window.matchMedia('(max-width: 899px)');

/**
 * Stream URLs for a Dynamic Media video: the adaptive HLS manifest, the original MP4 (for
 * browsers without native HLS) and the poster thumbnail. A token (and a smart-crop mode) on the
 * URL is passed through.
 * @returns {object|null} { hls, mp4, poster(width, height) } or null for other URLs
 */
export function dynamicMediaVideo(href) {
  let url;
  try {
    url = new URL(href, window.location.href);
  } catch (e) {
    return null;
  }
  // an editor or link checker may hand the address over percent-encoded (urn%3Aaaid%3Aaem…)
  let { pathname } = url;
  try {
    pathname = decodeURIComponent(pathname);
  } catch (e) {
    // keep the raw path
  }
  const match = pathname.match(DM_VIDEO_RE);
  if (!match) return null;
  const base = `${url.origin}${match[1]}`;
  const options = new URLSearchParams();
  DM_PASSTHROUGH.forEach((key) => {
    if (url.searchParams.has(key)) options.set(key, url.searchParams.get(key));
  });
  const query = options.toString();
  const withQuery = (path, sep = '?') => `${base}${path}${query ? `${sep}${query}` : ''}`;
  return {
    hls: withQuery('/manifest.m3u8'),
    mp4: withQuery('/original/as/video.mp4'),
    poster: (width, height) => withQuery(`/as/thumbnail.jpeg?width=${width}&height=${height}`, '&'),
  };
}

const isVideoUrl = (url) => VIDEO_RE.test(url) || !!dynamicMediaVideo(url);

/**
 * The video a link points to: its address, or else its text when that is a video URL (authors
 * paste the URL as the link text; an editor may rewrite the address but leaves the text).
 * @param {HTMLAnchorElement} a The link
 * @returns {string|null} The video URL, or null when the link is not a video
 */
export function videoUrl(a) {
  return [a.href, a.textContent.trim()].find((url) => url && isVideoUrl(url)) || null;
}

export function isVideoLink(a) {
  return !!videoUrl(a);
}

/** A delivery URL: its host has a subdomain containing "delivery" (e.g. delivery-p1-e2.…). */
export function isDeliveryUrl(href) {
  try {
    const { hostname } = new URL(href, window.location.href);
    return hostname.split('.').slice(0, -2).some((label) => label.includes('delivery'));
  } catch (e) {
    return false;
  }
}

/** The URL with `mode=smartcrop` added (other parameters, such as a token, are kept). */
export function smartCropUrl(href) {
  const url = new URL(href, window.location.href);
  url.searchParams.set('mode', 'smartcrop');
  return url.href;
}

/**
 * The mobile video for a block's authored video URLs: the second URL when there is one;
 * otherwise the first, smart-cropped when it is a delivery URL.
 * @param {string[]} urls The authored video URLs (desktop first)
 * @returns {string|null}
 */
export function mobileVideoUrl([desktop, mobile]) {
  if (mobile) return mobile;
  if (!desktop) return null;
  return isDeliveryUrl(desktop) ? smartCropUrl(desktop) : desktop;
}

/**
 * The video to play now: the mobile video on a mobile display, otherwise the first URL.
 * @param {string[]} urls The authored video URLs (desktop first)
 * @param {boolean} [mobile] Whether this is a mobile display (default: narrower than 900px)
 * @returns {string|null}
 */
export function pickVideoUrl(urls, mobile = mobileMQ.matches) {
  return mobile ? mobileVideoUrl(urls) : (urls[0] || null);
}

/**
 * A container's video links, and the URLs of the first two (desktop, then mobile); the links
 * themselves are left in place.
 * @param {Element} el The container
 * @returns {{ links: HTMLAnchorElement[], urls: string[] }}
 */
export function videoLinks(el) {
  const links = [...el.querySelectorAll('a[href]')].filter(isVideoLink);
  return { links, urls: links.slice(0, 2).map(videoUrl) };
}

/** A single playable file for a URL (a Dynamic Media video's MP4), e.g. for scrubbing. */
export function progressiveVideoUrl(href) {
  const dm = dynamicMediaVideo(href);
  return dm ? dm.mp4 : href;
}

/**
 * Adds a video's sources: for Dynamic Media, the adaptive HLS stream where the browser plays it
 * natively and the original MP4 everywhere else; otherwise the file itself.
 * @param {HTMLVideoElement} video The video element
 * @param {string} src The authored video URL
 * @param {string} [media] A media query the sources apply to (e.g. an orientation)
 */
export function addVideoSources(video, src, media) {
  const addSource = (url, type) => {
    const source = document.createElement('source');
    source.src = url;
    source.type = type;
    if (media) source.media = media;
    video.append(source);
  };
  const dm = dynamicMediaVideo(src);
  if (dm) {
    addSource(dm.hls, 'application/vnd.apple.mpegurl');
    addSource(dm.mp4, 'video/mp4');
  } else {
    const ext = src.split(/[?#]/)[0].split('.').pop().toLowerCase();
    addSource(src, ext === 'mov' ? 'video/quicktime' : `video/${ext}`);
  }
}
