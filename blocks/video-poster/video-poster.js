/**
 * video-poster — inline 16:9 click-to-play video with a poster image.
 * Authored: one row holding a poster <picture> and a link to the video file (.mp4 preferred,
 * .webm or .m3u8 accepted), in one cell or two. The video is only created on click, so the
 * poster is the LCP candidate and no media bytes load until the visitor asks for them.
 */
const VIDEO_TYPES = {
  mp4: 'video/mp4',
  webm: 'video/webm',
  m3u8: 'application/x-mpegURL',
};

function videoType(href) {
  try {
    const ext = new URL(href, window.location.href).pathname.split('.').pop().toLowerCase();
    return VIDEO_TYPES[ext] || '';
  } catch (e) {
    return '';
  }
}

function playVideo(block, href, posterSrc, label) {
  const video = document.createElement('video');
  video.controls = true;
  video.playsInline = true;
  video.preload = 'auto';
  if (posterSrc) video.poster = posterSrc;
  if (label) video.setAttribute('aria-label', label);
  const source = document.createElement('source');
  source.src = href;
  const type = videoType(href);
  if (type) source.type = type;
  video.append(source);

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
  const link = [...block.querySelectorAll('a[href]')].find((a) => videoType(a.href))
    || block.querySelector('a[href]');

  const frame = document.createElement('div');
  frame.className = 'video-poster-frame';

  if (!link) {
    // No video authored: keep the poster as a still image.
    if (picture || img) frame.append(picture || img);
    block.replaceChildren(frame);
    return;
  }

  const { href } = link;
  const linkText = link.textContent.trim();
  const label = (linkText && linkText !== href) ? linkText : (img && img.alt) || 'video';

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
    playVideo(block, href, img ? (img.currentSrc || img.src) : '', label);
  }, { once: true });
}
