/**
 * Background video links shared by the blocks: plain .mp4/.webm/.mov files and Dynamic Media
 * (OpenAPI) video delivery URLs.
 */

const VIDEO_RE = /\.(mp4|webm|mov)(\?|#|$)/i;
// Dynamic Media (OpenAPI) video delivery URL, with or without the /play player suffix, e.g.
// https://delivery-p1-e2.adobeaemcloud.com/adobe/assets/urn:aaid:aem:<id>/play
// (image deliveries carry an /as/<name>.<ext> suffix and don't match)
const DM_VIDEO_RE = /^(.*\/adobe\/assets\/urn:aaid:aem:[^/]+)(?:\/play)?\/?$/i;

/**
 * Stream URLs for a Dynamic Media video: the adaptive HLS manifest, the original MP4 (for
 * browsers without native HLS) and the poster thumbnail. A token on the URL is passed through.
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
 * Adds a video's sources: for Dynamic Media, the adaptive HLS stream where the browser plays it
 * natively and the original MP4 everywhere else; otherwise the file itself.
 * @param {HTMLVideoElement} video The video element
 * @param {string} src The authored video URL
 */
export function addVideoSources(video, src) {
  const addSource = (url, type) => {
    const source = document.createElement('source');
    source.src = url;
    source.type = type;
    video.append(source);
  };
  const dm = dynamicMediaVideo(src);
  if (dm) {
    addSource(dm.hls, 'application/vnd.apple.mpegurl');
    addSource(dm.mp4, 'video/mp4');
  } else {
    addSource(src, `video/${src.split('?')[0].split('.').pop()}`);
  }
}
