/**
 * Video links shared by the blocks: plain .mp4/.webm/.mov files and Dynamic Media (OpenAPI)
 * video delivery URLs.
 *
 * Desktop and mobile: with two video links, the second is the mobile video; with one link the
 * same video plays everywhere.
 */

const VIDEO_RE = /\.(mp4|webm|mov)(\?|#|$)/i;
// Dynamic Media (OpenAPI) video delivery URL, with or without the /play player suffix, e.g.
// https://delivery-p1-e2.adobeaemcloud.com/adobe/assets/urn:aaid:aem:<id>/play
// (image deliveries carry an /as/<name>.<ext> suffix and don't match)
const DM_VIDEO_RE = /^(.*\/adobe\/assets\/urn:aaid:aem:[^/]+)(?:\/play)?\/?$/i;
// options on an authored Dynamic Media URL that carry over to its video and poster
const DM_PASSTHROUGH = ['token', 'expiryTime'];

/** The blocks' default "mobile display": narrower than the 900px desktop breakpoint. */
export const mobileMQ = window.matchMedia('(max-width: 899px)');

/**
 * URLs for a Dynamic Media video: the original MP4 and the poster thumbnail. A token on the URL
 * is passed through.
 * @returns {object|null} { mp4, poster(width, height) } or null for other URLs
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

/**
 * The mobile video for a block's authored video URLs: the second URL when there is one,
 * otherwise the first.
 * @param {string[]} urls The authored video URLs (desktop first)
 * @returns {string|null}
 */
export function mobileVideoUrl([desktop, mobile]) {
  return mobile || desktop || null;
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
 * Adds a video's sources: for Dynamic Media, the original MP4; otherwise the file itself.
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
    addSource(dm.mp4, 'video/mp4');
  } else {
    const ext = src.split(/[?#]/)[0].split('.').pop().toLowerCase();
    addSource(src, ext === 'mov' ? 'video/quicktime' : `video/${ext}`);
  }
}
