import { createOptimizedPicture } from '../../scripts/aem.js';

const VIDEO_RE = /\.(mp4|webm|mov)(\?|#|$)/i;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function isVideoLink(a) {
  return VIDEO_RE.test(a.href) || VIDEO_RE.test(a.textContent.trim());
}

function removeLink(a) {
  const parent = a.closest('p') || a.parentElement;
  a.remove();
  if (parent && parent.tagName === 'P' && !parent.textContent.trim() && !parent.children.length) {
    parent.remove();
  }
}

function isSameOriginRaster(img) {
  const url = new URL(img.src, window.location.href);
  return url.origin === window.location.origin && !/\.svg$/i.test(url.pathname);
}

function buildPoster(picture, isLcp) {
  const img = picture.querySelector('img');
  if (!img) return picture;
  let poster = picture;
  if (isSameOriginRaster(img)) {
    poster = createOptimizedPicture(img.src, img.alt, isLcp, [
      { media: '(min-width: 900px)', width: '2000' },
      { width: '900' },
    ]);
  }
  const posterImg = poster.querySelector('img');
  posterImg.loading = isLcp ? 'eager' : 'lazy';
  if (isLcp) posterImg.fetchPriority = 'high';
  return poster;
}

function buildVideo(src, posterSrc) {
  const video = document.createElement('video');
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.setAttribute('muted', '');
  video.setAttribute('loop', '');
  video.setAttribute('playsinline', '');
  video.setAttribute('preload', reducedMotion.matches ? 'none' : 'metadata');
  // decorative ambient product video: the poster image carries the alt text
  video.setAttribute('aria-hidden', 'true');
  video.tabIndex = -1;
  if (posterSrc) video.poster = posterSrc;
  const source = document.createElement('source');
  source.src = src;
  source.type = `video/${src.split('?')[0].split('.').pop().toLowerCase()}`;
  video.append(source);
  return video;
}

// source media-control glyphs (filled play triangle / two rounded pause bars)
const ICONS = {
  play: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 18" fill="none" focusable="false" aria-hidden="true"><path fill="currentColor" d="M0 2A2 2 0 0 1 3 .27L15 7.2a2 2 0 0 1 0 3.46L3 17.6a2 2 0 0 1-3-1.73z"/></svg>',
  pause: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 16" fill="none" focusable="false" aria-hidden="true"><path fill="currentColor" d="M4 0a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H1a1 1 0 0 1-1-1V1a1 1 0 0 1 1-1zm9 0a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V1a1 1 0 0 1 1-1z"/></svg>',
};

function buildToggle(video, media) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'hero-split-video-toggle';
  const sync = () => {
    const { paused } = video;
    button.dataset.state = paused ? 'paused' : 'playing';
    button.innerHTML = paused ? ICONS.play : ICONS.pause;
    button.setAttribute('aria-label', paused ? 'Play video' : 'Pause video');
    media.classList.toggle('is-playing', !paused);
  };
  button.addEventListener('click', () => {
    // an explicit choice wins over viewport autoplay from now on
    media.dataset.userPaused = !video.paused;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  });
  // like the source, the video stays on screen (paused frame) once it has played
  video.addEventListener('playing', () => media.classList.add('is-ready'), { once: true });
  video.addEventListener('play', sync);
  video.addEventListener('pause', sync);
  sync();
  return button;
}

function buildMedia(block, mediaNodes) {
  const media = document.createElement('div');
  media.className = 'hero-split-video-media';

  const { picture } = mediaNodes;
  const isLcp = block === block.ownerDocument.querySelector('main .hero-split-video');
  let posterSrc = '';
  if (picture) {
    const poster = buildPoster(picture, isLcp);
    const posterImg = poster.querySelector('img');
    posterSrc = posterImg ? (posterImg.currentSrc || posterImg.src) : '';
    media.append(poster);
  }

  const [link] = mediaNodes.videoLinks;
  if (!link) return media;
  const src = link.href;
  mediaNodes.videoLinks.forEach(removeLink);
  const video = buildVideo(src, posterSrc);
  media.append(video, buildToggle(video, media));

  if (!reducedMotion.matches) {
    // play only while on screen; also covers blocks decorated before they are attached
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          if (media.dataset.userPaused !== 'true') video.play().catch(() => {});
        } else {
          video.pause();
        }
      });
    });
    observer.observe(media);
  }
  return media;
}

export default function decorate(block) {
  const picture = block.querySelector('picture');
  const videoLinks = [...block.querySelectorAll('a[href]')].filter(isVideoLink);

  if (picture) picture.remove();
  const media = buildMedia(block, { picture, videoLinks });

  const content = document.createElement('div');
  content.className = 'hero-split-video-content';
  const nodes = [...block.querySelectorAll(':scope > div > div')]
    .flatMap((cell) => [...cell.children])
    .filter((el) => el.textContent.trim() || el.querySelector('img, a'));
  content.append(...nodes);

  const children = [...content.children];
  const headingIndex = children.findIndex((el) => /^H[1-6]$/.test(el.tagName));
  if (headingIndex > -1) {
    children[headingIndex].classList.add('hero-split-video-title');
    children.slice(0, headingIndex)
      .filter((el) => el.tagName === 'P')
      .forEach((el) => el.classList.add('hero-split-video-eyebrow'));
    const subtitle = children.slice(headingIndex + 1).find((el) => el.tagName === 'P' && !el.classList.contains('button-wrapper'));
    if (subtitle) subtitle.classList.add('hero-split-video-subtitle');
  }

  block.replaceChildren(content);
  if (media.children.length) block.append(media);
}
