import { createOptimizedPicture } from '../../scripts/aem.js';
import { animate, observe } from '../../scripts/inview.js';
import { addVideoSources, mobileVideoUrl, videoLinks } from '../../scripts/video.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function removeLink(a) {
  const parent = a.parentElement;
  a.remove();
  if (parent && parent.tagName === 'P' && !parent.textContent.trim() && !parent.children.length) {
    parent.remove();
  }
}

/*
 * two links: landscape (desktop) then portrait (mobile) rendition; one link: the same video in
 * both orientations, smart-cropped in portrait when it is a delivery URL (scripts/video.js)
 */
function buildVideo(urls) {
  const [landscape] = urls;
  const portrait = mobileVideoUrl(urls);
  const video = document.createElement('video');
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.setAttribute('muted', '');
  video.setAttribute('playsinline', '');
  video.setAttribute('preload', 'none');
  video.setAttribute('aria-hidden', 'true');
  if (portrait !== landscape) {
    addVideoSources(video, landscape, '(orientation: landscape)');
    addVideoSources(video, portrait, 'not (orientation: landscape)');
  } else {
    addVideoSources(video, landscape);
  }
  return video;
}

/* expose intrinsic ratios so a single media tile can size itself like the source */
function trackRatio(card, el, prop) {
  const set = (w, h) => { if (w && h) card.style.setProperty(prop, `${w} / ${h}`); };
  if (el.tagName === 'VIDEO') {
    el.addEventListener('loadedmetadata', () => set(el.videoWidth, el.videoHeight));
  } else if (el.complete && el.naturalWidth) {
    set(el.naturalWidth, el.naturalHeight);
  } else {
    el.addEventListener('load', () => set(el.naturalWidth, el.naturalHeight), { once: true });
  }
}

function buildToggle(video) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'cards-bento-toggle';
  const sync = () => {
    const { paused } = video;
    button.dataset.state = paused ? 'paused' : 'playing';
    button.setAttribute('aria-label', paused ? 'Play video' : 'Pause video');
  };
  button.addEventListener('click', () => {
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  });
  video.addEventListener('play', sync);
  video.addEventListener('pause', sync);
  sync();
  return button;
}

function buildMedia(li) {
  const media = document.createElement('div');
  media.className = 'cards-bento-card-media';

  const picture = li.querySelector('picture');
  if (picture) {
    const img = picture.querySelector('img');
    const parent = picture.parentElement;
    // only same-origin (media bus) images can be re-optimized; external URLs keep their picture
    const sameOrigin = new URL(img.src, window.location.href).origin === window.location.origin;
    media.append(sameOrigin
      ? createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }])
      : picture);
    if (sameOrigin) picture.remove();
    if (parent && parent.tagName === 'P' && !parent.textContent.trim()) parent.remove();
  }

  const poster = media.querySelector('img');
  if (poster) trackRatio(li, poster, '--cards-bento-poster-ratio');

  const { links, urls } = videoLinks(li);
  if (links.length) {
    const video = buildVideo(urls);
    links.forEach(removeLink);
    trackRatio(li, video, '--cards-bento-video-ratio');
    media.append(video, buildToggle(video));
    media.classList.add('has-video');
    // like the source, the poster stays over the video and fades out once it is playing
    video.addEventListener('playing', () => media.classList.add('is-video-ready'), { once: true });
    if (!reducedMotion.matches) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) video.play().catch(() => {});
          else video.pause();
        });
      }, { threshold: 0.4 });
      observer.observe(media);
    }
  }
  return media.children.length ? media : null;
}

export default function decorate(block) {
  const ul = document.createElement('ul');
  ul.className = 'cards-bento-grid';
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    li.className = 'cards-bento-card';
    while (row.firstElementChild) li.append(row.firstElementChild);

    const media = buildMedia(li);

    // remaining non-empty cells form the text body, which sits above the media
    const body = document.createElement('div');
    body.className = 'cards-bento-card-body';
    [...li.children].forEach((cell) => {
      if (cell.textContent.trim() || cell.querySelector('img')) body.append(...cell.childNodes);
      cell.remove();
    });

    if (body.childNodes.length) li.append(body);
    if (media) li.append(media);
    ul.append(li);
  });
  // a lone tile with no text is a full-width media feature, not a bento grid
  if (ul.children.length === 1 && !ul.querySelector('.cards-bento-card-body') && ul.querySelector('.cards-bento-card-media')) {
    ul.firstElementChild.classList.add('is-media-only');
  }
  block.replaceChildren(ul);

  // source scroll-in motion: the grid rises 20px and fades in (0.45s) as it comes into view
  animate(ul, 'fade-up');
  observe(block);
}
