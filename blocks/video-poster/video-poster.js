import { addVideoSources, dynamicMediaVideo } from '../../scripts/video.js';

/**
 * video-poster — inline 16:9 click-to-play video with a poster image.
 * Authored: one row holding a poster <picture> and a link to the video, in one cell or two.
 * The video can be a file (.mp4 preferred, .webm or .m3u8 accepted), a Scene7 video
 * (…/is/content/…, as on microsoft.com) or a Dynamic Media delivery URL
 * (…/adobe/assets/urn:aaid:aem:…[/play]); a Dynamic Media video streams adaptively where the
 * browser plays HLS natively, else its MP4, and without an authored poster shows the asset's
 * thumbnail. The video is only created on click, so the poster is the LCP candidate and no
 * media bytes load until the visitor asks for them.
 */
const VIDEO_TYPES = {
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  m3u8: 'application/x-mpegURL',
};
// Scene7 video content (microsoft.com's videos: no file extension)
const S7_VIDEO_RE = /\/is\/content\//i;

function parse(url) {
  try {
    return new URL(url, window.location.href);
  } catch (e) {
    return null;
  }
}

function videoType(href) {
  const url = parse(href);
  if (!url) return '';
  return VIDEO_TYPES[url.pathname.split('.').pop().toLowerCase()] || '';
}

const isVideoUrl = (href) => !!href
  && (!!videoType(href) || !!dynamicMediaVideo(href) || S7_VIDEO_RE.test(href));

/*
 * The video a link points to. Its text wins when that is a full video URL: the import rewrites
 * link addresses (e.g. a Scene7 URL lowercased into a site path, which no longer resolves) but
 * keeps the text. Otherwise its address, if that is a video.
 */
function videoUrl(a) {
  const text = a.textContent.trim();
  const absolute = /^https?:\/\//i.test(text) && parse(text);
  if (absolute && isVideoUrl(text)) return absolute.href;
  return isVideoUrl(a.href) ? a.href : '';
}

function playVideo(block, href, posterSrc, label) {
  const video = document.createElement('video');
  video.controls = true;
  video.playsInline = true;
  video.preload = 'auto';
  if (posterSrc) video.poster = posterSrc;
  if (label) video.setAttribute('aria-label', label);
  if (dynamicMediaVideo(href)) {
    // adaptive HLS stream where the browser plays it natively, the original MP4 everywhere else
    addVideoSources(video, href);
  } else {
    const source = document.createElement('source');
    source.src = href;
    const type = videoType(href);
    if (type) source.type = type;
    video.append(source);
  }

  const frame = block.querySelector('.video-poster-frame');
  frame.replaceChildren(video);
  block.classList.add('video-poster-playing');
  video.play().catch(() => { /* autoplay refused: controls stay available */ });
  video.focus();
}

export default function decorate(block) {
  if (block.querySelector(':scope > .video-poster-frame')) return;

  const picture = block.querySelector('picture');
  const img = picture ? picture.querySelector('img') : block.querySelector('img');
  const link = [...block.querySelectorAll('a[href]')].find((a) => videoUrl(a));
  const href = link ? videoUrl(link) : '';

  const frame = document.createElement('div');
  frame.className = 'video-poster-frame';

  // a Dynamic Media video without an authored poster shows the asset's thumbnail
  const dm = dynamicMediaVideo(href);
  let posterSrc = img ? (img.currentSrc || img.src) : '';
  if (!img && dm) {
    posterSrc = dm.poster(1280, 720);
    const poster = document.createElement('img');
    poster.src = posterSrc;
    poster.alt = '';
    poster.loading = 'lazy';
    frame.append(poster);
  }

  if (!link) {
    // No video authored: keep the poster as a still image.
    if (picture || img) frame.append(picture || img);
    block.replaceChildren(frame);
    return;
  }

  const linkText = link.textContent.trim();
  const textIsUrl = /^https?:\/\//i.test(linkText) || linkText === link.href;
  const label = (linkText && !textIsUrl) ? linkText : (img && img.alt) || 'video';

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'video-poster-play';
  button.setAttribute('aria-label', `Play ${label}`);
  const icon = document.createElement('span');
  icon.className = 'video-poster-icon';
  icon.setAttribute('aria-hidden', 'true');
  button.append(icon);

  if (picture || img) frame.append(picture || img);
  frame.append(button);
  block.replaceChildren(frame);

  button.addEventListener('click', () => {
    // re-read the poster on click: the picture may have picked another source by now
    playVideo(block, href, img ? (img.currentSrc || img.src) : posterSrc, label);
  }, { once: true });
}
