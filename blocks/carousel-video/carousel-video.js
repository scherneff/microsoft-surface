import { createOptimizedPicture } from '../../scripts/aem.js';

const VIDEO_RE = /\.(mp4|webm|mov)(\?|#|$)/i;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let instance = 0;

function isVideoLink(a) {
  return VIDEO_RE.test(a.getAttribute('href') || '') || VIDEO_RE.test(a.textContent.trim());
}

function removeLink(a) {
  const parent = a.closest('p') || a.parentElement;
  a.remove();
  if (parent && parent.tagName === 'P' && !parent.textContent.trim() && !parent.children.length) {
    parent.remove();
  }
}

function buildPoster(picture, eager) {
  const img = picture.querySelector('img');
  if (!img) return picture;
  const url = new URL(img.src, window.location.href);
  if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) {
    img.loading = eager ? 'eager' : 'lazy';
    return picture;
  }
  return createOptimizedPicture(img.src, img.alt, eager, [
    { media: '(min-width: 900px)', width: '1600' },
    { width: '900' },
  ]);
}

function buildVideo(src, poster) {
  const video = document.createElement('video');
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.setAttribute('muted', '');
  video.setAttribute('loop', '');
  video.setAttribute('playsinline', '');
  video.setAttribute('preload', 'none');
  // the poster image carries the alt text; the video itself is decorative motion
  video.setAttribute('aria-hidden', 'true');
  video.tabIndex = -1;
  if (poster) video.poster = poster;
  const source = document.createElement('source');
  source.src = src;
  source.type = `video/${src.split('?')[0].split('.').pop().toLowerCase()}`;
  video.append(source);
  return video;
}

function buildToggle(video, slide) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'carousel-video-toggle';
  const sync = () => {
    const { paused } = video;
    button.dataset.state = paused ? 'paused' : 'playing';
    button.setAttribute('aria-label', paused ? 'Play video' : 'Pause video');
    slide.classList.toggle('is-playing', !paused);
  };
  button.addEventListener('click', () => {
    // the visitor's choice sticks for this slide until they change it again
    slide.dataset.userPaused = !video.paused;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  });
  video.addEventListener('play', sync);
  video.addEventListener('pause', sync);
  sync();
  return button;
}

function buildSlide(row, index, count) {
  const slide = document.createElement('li');
  slide.className = 'carousel-video-slide';
  slide.dataset.slideIndex = index;
  slide.setAttribute('role', 'group');
  slide.setAttribute('aria-roledescription', 'slide');
  slide.setAttribute('aria-label', `${index + 1} of ${count}`);

  const cells = [...row.children];
  const hasHeading = (c) => c.querySelector('h1, h2, h3, h4, h5, h6');
  const mediaCell = cells.find((c) => (c.querySelector('picture') || [...c.querySelectorAll('a[href]')].some(isVideoLink)) && !hasHeading(c))
    || (cells.length > 1 ? cells[0] : null);
  const contentCells = cells.filter((c) => c !== mediaCell);

  const media = document.createElement('div');
  media.className = 'carousel-video-slide-media';
  const picture = row.querySelector('picture');
  // loadFragment rebases `./media_*` images to the fragment's folder but not links, so a
  // relative video link authored in the fragment resolves against the poster's URL instead
  const authoredImg = picture && picture.querySelector('img');
  const base = authoredImg ? authoredImg.src : window.location.href;
  let posterSrc = '';
  if (picture) {
    const poster = buildPoster(picture, index === 0);
    picture.remove();
    const img = poster.querySelector('img');
    posterSrc = img ? img.src : '';
    media.append(poster);
  }
  const links = [...row.querySelectorAll('a[href]')].filter(isVideoLink);
  if (links.length) {
    const raw = links[0].getAttribute('href');
    const src = /^\.\/media_/.test(raw) ? new URL(raw, base).href : links[0].href;
    links.forEach(removeLink);
    const video = buildVideo(src, posterSrc);
    media.append(video, buildToggle(video, slide));
  }

  const content = document.createElement('div');
  content.className = 'carousel-video-slide-content';
  contentCells.forEach((cell) => content.append(...cell.childNodes));
  // stray text left in the media cell (e.g. a caption) belongs with the copy
  if (mediaCell) {
    content.append(...[...mediaCell.children].filter((el) => el.textContent.trim()));
  }
  const heading = content.querySelector('h1, h2, h3, h4, h5, h6');
  if (heading) heading.classList.add('carousel-video-slide-title');
  // everything but the title is one copy column (title left, copy right on desktop)
  const titleEl = heading && [...content.children].find((c) => c.contains(heading));
  const body = document.createElement('div');
  body.className = 'carousel-video-slide-body';
  body.append(...[...content.childNodes].filter((n) => n !== titleEl));
  if (body.textContent.trim() || body.querySelector('img, picture')) content.append(body);

  slide.append(media, content);
  return slide;
}

function buildNav(id) {
  const nav = document.createElement('div');
  nav.className = 'carousel-video-nav';

  const prev = document.createElement('button');
  prev.type = 'button';
  prev.className = 'carousel-video-prev';
  prev.setAttribute('aria-label', 'Previous slide');
  prev.setAttribute('aria-controls', id);

  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'carousel-video-next';
  next.setAttribute('aria-label', 'Next slide');
  next.setAttribute('aria-controls', id);

  // progress pagination: a track with a thumb that moves to the active slide
  const progress = document.createElement('div');
  progress.className = 'carousel-video-progress';
  progress.setAttribute('aria-hidden', 'true');
  const thumb = document.createElement('span');
  thumb.className = 'carousel-video-progress-thumb';
  progress.append(thumb);

  const status = document.createElement('p');
  status.className = 'carousel-video-status sr-only';
  status.setAttribute('aria-live', 'polite');

  nav.append(prev, progress, next, status);
  return {
    nav, prev, next, status,
  };
}

export default function decorate(block) {
  instance += 1;
  const id = `carousel-video-slides-${instance}`;
  const rows = [...block.children]
    .filter((row) => row.textContent.trim() || row.querySelector('picture, a[href]'));

  const slides = document.createElement('ul');
  slides.className = 'carousel-video-slides';
  slides.id = id;
  rows.forEach((row, i) => slides.append(buildSlide(row, i, rows.length)));
  const slideEls = [...slides.children];

  block.setAttribute('role', 'region');
  block.setAttribute('aria-roledescription', 'carousel');
  if (!block.hasAttribute('aria-label')) block.setAttribute('aria-label', 'Carousel');
  block.style.setProperty('--slide-count', slideEls.length);
  block.replaceChildren(slides);

  let inView = false;
  const playActive = () => {
    const active = Number(block.dataset.activeSlide || 0);
    slideEls.forEach((slide, i) => {
      const video = slide.querySelector('video');
      if (!video) return;
      const shouldPlay = inView && i === active && !reducedMotion.matches
        && slide.dataset.userPaused !== 'true';
      if (shouldPlay) video.play().catch(() => {});
      else video.pause();
    });
  };

  let controls = null;
  const setActive = (index, announce) => {
    const clamped = Math.max(0, Math.min(index, slideEls.length - 1));
    if (block.dataset.activeSlide === String(clamped)) return;
    block.dataset.activeSlide = clamped;
    block.style.setProperty('--active-slide', clamped);
    slideEls.forEach((slide, i) => slide.classList.toggle('is-active', i === clamped));
    if (controls) {
      controls.prev.disabled = clamped === 0;
      controls.next.disabled = clamped === slideEls.length - 1;
      if (announce) controls.status.textContent = `Slide ${clamped + 1} of ${slideEls.length}`;
    }
    playActive();
  };

  const offsetOf = (slide) => slide.offsetLeft - slides.firstElementChild.offsetLeft;
  const goTo = (index) => {
    const target = slideEls[Math.max(0, Math.min(index, slideEls.length - 1))];
    if (!target) return;
    slides.scrollTo({ left: offsetOf(target), behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    setActive(slideEls.indexOf(target), true);
  };

  if (slideEls.length > 1) {
    controls = buildNav(id);
    controls.prev.addEventListener('click', () => goTo(Number(block.dataset.activeSlide) - 1));
    controls.next.addEventListener('click', () => goTo(Number(block.dataset.activeSlide) + 1));
    block.append(controls.nav);

    // swipes / trackpad scrolls update the active slide to the one nearest the start edge
    let ticking = false;
    slides.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const { scrollLeft, scrollWidth, clientWidth } = slides;
        if (scrollLeft + clientWidth >= scrollWidth - 2) {
          setActive(slideEls.length - 1, false);
          return;
        }
        const distance = (slide) => Math.abs(offsetOf(slide) - scrollLeft);
        let nearest = 0;
        slideEls.forEach((slide, i) => {
          if (distance(slide) < distance(slideEls[nearest])) nearest = i;
        });
        setActive(nearest, false);
      });
    }, { passive: true });

    block.addEventListener('keydown', (e) => {
      if (e.target.closest('a, input, textarea, select')) return;
      if (e.key === 'ArrowRight') goTo(Number(block.dataset.activeSlide) + 1);
      else if (e.key === 'ArrowLeft') goTo(Number(block.dataset.activeSlide) - 1);
    });
  }

  // autoplay only while the carousel is on screen. Observing the block (not the document)
  // also works when it is decorated detached, e.g. inside a fragment that is inlined later.
  const observer = new IntersectionObserver((entries) => {
    inView = entries.some((entry) => entry.isIntersecting);
    playActive();
  }, { threshold: 0.25 });
  observer.observe(block);
  reducedMotion.addEventListener('change', playActive);

  setActive(0, false);
}
