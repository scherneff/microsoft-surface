import { createOptimizedPicture } from '../../scripts/aem.js';
import {
  addVideoSources, dynamicMediaVideo, pickVideoUrl, videoLinks,
} from '../../scripts/video.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const desktopMQ = window.matchMedia('(min-width: 900px)');

function removeLink(a) {
  const parent = a.parentElement;
  a.remove();
  if (parent && parent.tagName === 'P' && !parent.textContent.trim() && !parent.children.length) {
    parent.remove();
  }
}

function buildVideo(src) {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.setAttribute('muted', '');
  video.setAttribute('playsinline', '');
  video.setAttribute('preload', 'none');
  video.setAttribute('aria-hidden', 'true');
  // a file, or a Dynamic Media delivery URL (adaptive stream / original MP4)
  addVideoSources(video, src);
  const dm = dynamicMediaVideo(src);
  if (dm) {
    // like the hero: a Dynamic Media stream fetches its (small) manifest up front, so it is ready
    // when its slide comes in, and shows the asset's thumbnail until it plays
    video.setAttribute('preload', 'metadata');
    video.poster = desktopMQ.matches ? dm.poster(1920, 1080) : dm.poster(1080, 1920);
  }
  return video;
}

function buildSlide(row, index) {
  const slide = document.createElement('li');
  slide.className = 'carousel-scroll-slide';
  slide.dataset.slideIndex = index;

  const cells = [...row.children];
  const mediaCell = cells.find((c) => c.querySelector('picture, a[href]') && !c.querySelector('h1, h2, h3, h4, h5, h6'))
    || (cells.length > 1 ? cells[0] : null);
  const contentCell = cells.find((c) => c !== mediaCell) || document.createElement('div');

  const media = document.createElement('div');
  media.className = 'carousel-scroll-slide-media';
  const picture = row.querySelector('picture');
  if (picture) {
    const img = picture.querySelector('img');
    // only same-origin (media bus) images can be re-optimized; external URLs keep their picture
    const sameOrigin = new URL(img.src, window.location.href).origin === window.location.origin;
    if (sameOrigin) {
      media.append(createOptimizedPicture(img.src, img.alt, index === 0, [
        { media: '(min-width: 900px)', width: '2000' },
        { width: '900' },
      ]));
      picture.remove();
    } else {
      if (index > 0) img.loading = 'lazy';
      media.append(picture);
    }
  }
  const { links, urls } = videoLinks(row);
  if (links.length) {
    links.forEach(removeLink);
    // second link on mobile; one delivery URL is smart-cropped there instead (scripts/video.js)
    media.append(buildVideo(pickVideoUrl(urls, !desktopMQ.matches)));
  }

  contentCell.className = 'carousel-scroll-slide-content';
  // headings fade up word by word (source "words-fade-up"); the text itself is unchanged
  contentCell.querySelectorAll('h1, h2, h3, h4').forEach((heading) => {
    if (heading.children.length) return;
    const words = heading.textContent.trim().split(/\s+/);
    heading.replaceChildren(...words.flatMap((word, i) => {
      const span = document.createElement('span');
      span.className = 'carousel-scroll-word';
      span.style.setProperty('--word-index', i);
      span.textContent = word;
      return i ? [document.createTextNode(' '), span] : [span];
    }));
  });
  slide.append(media, contentCell);
  return slide;
}

/**
 * The new slide's progress row starts in the old state (the dash just left still wide, the new
 * one narrow) and transitions to the new one, so the dashes appear to resize like the source.
 */
function animateIndicators(block, from, to) {
  const slide = block.querySelectorAll('.carousel-scroll-slide')[to];
  const row = slide?.querySelector('.carousel-scroll-indicators');
  if (!row || from === to || !Number.isInteger(from)) return;
  const dashes = row.querySelectorAll('.carousel-scroll-indicator');
  row.classList.add('is-switching');
  dashes[from]?.classList.add('was-active');
  requestAnimationFrame(() => requestAnimationFrame(() => {
    row.classList.remove('is-switching');
    dashes[from]?.classList.remove('was-active');
  }));
}

function setActive(block, index) {
  if (block.dataset.activeSlide === String(index)) return;
  const { activeSlide } = block.dataset;
  const previous = activeSlide === undefined ? null : Number(activeSlide);
  block.dataset.activeSlide = index;
  animateIndicators(block, previous, index);
  block.querySelectorAll('.carousel-scroll-slide').forEach((slide, i) => {
    const active = i === index;
    slide.classList.toggle('is-active', active);
    slide.setAttribute('aria-hidden', !active);
    const video = slide.querySelector('video');
    if (!video) return;
    if (active && !reducedMotion.matches && block.dataset.paused !== 'true') {
      // restart from the beginning, but only once something has loaded: seeking a stream that
      // has nothing yet can leave it stalled on a blank frame
      if (video.readyState > 0 && video.currentTime > 0) video.currentTime = 0;
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  });
}

function buildToggle(block) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'carousel-scroll-toggle';
  const sync = () => {
    const paused = block.dataset.paused === 'true';
    button.dataset.state = paused ? 'paused' : 'playing';
    button.setAttribute('aria-label', paused ? 'Play video' : 'Pause video');
  };
  button.addEventListener('click', () => {
    const paused = block.dataset.paused !== 'true';
    block.dataset.paused = paused;
    const video = block.querySelector('.carousel-scroll-slide.is-active video');
    if (video) {
      if (paused) video.pause();
      else video.play().catch(() => {});
    }
    sync();
  });
  block.dataset.paused = reducedMotion.matches;
  sync();
  return button;
}

/*
 * `accordion` option (Surface Laptop's newer design): the slides as an accordion list beside one
 * rounded video card. Clicking a title opens it (closing the others) and plays its video; its x
 * closes it, leaving no video showing. On phones each video sits inside its open item, between
 * the title and the description. Same authoring as the scroll story: one row per slide, a media
 * cell (video link(s) / picture) and a content cell (heading + copy).
 */
let accordionCount = 0;

/* an item's heading as its toggle: the heading keeps its element (and the editor's index
   attributes); its text moves into a button with the + / x icon */
function mountTitle(heading, buttonId, panelId) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'carousel-scroll-accordion-toggle';
  button.id = buttonId;
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', panelId);
  const title = document.createElement('span');
  title.className = 'carousel-scroll-accordion-title';
  title.append(...heading.childNodes);
  const icon = document.createElement('span');
  icon.className = 'carousel-scroll-accordion-icon';
  icon.setAttribute('aria-hidden', 'true');
  button.append(title, icon);
  heading.replaceChildren(button);
  heading.classList.add('carousel-scroll-accordion-heading');
  return button;
}

function decorateAccordion(block) {
  accordionCount += 1;
  const uid = `carousel-scroll-accordion-${accordionCount}`;
  const wideMQ = window.matchMedia('(min-width: 1024px)');

  const list = document.createElement('ul');
  list.className = 'carousel-scroll-accordion-list';
  const card = document.createElement('div');
  card.className = 'carousel-scroll-accordion-card';

  const items = [...block.children].map((row, i) => {
    const cells = [...row.children];
    const mediaCell = cells.find((c) => c.querySelector('picture, a[href]') && !c.querySelector('h1, h2, h3, h4, h5, h6'))
      || (cells.length > 1 ? cells[0] : null);
    const contentCell = cells.find((c) => c !== mediaCell) || document.createElement('div');

    const media = document.createElement('div');
    media.className = 'carousel-scroll-accordion-media';
    const picture = row.querySelector('picture');
    if (picture) {
      const img = picture.querySelector('img');
      const sameOrigin = new URL(img.src, window.location.href).origin === window.location.origin;
      if (sameOrigin) {
        media.append(createOptimizedPicture(img.src, img.alt, false, [{ width: '1200' }]));
        picture.remove();
      } else {
        img.loading = 'lazy';
        media.append(picture);
      }
    }
    let video = null;
    const { links, urls } = videoLinks(row);
    if (links.length) {
      links.forEach(removeLink);
      video = buildVideo(pickVideoUrl(urls, !desktopMQ.matches));
      video.setAttribute('preload', 'metadata');
      media.append(video);
    }

    // the title: the content's first heading (else its first line), as the item's toggle
    const heading = contentCell.querySelector('h1, h2, h3, h4, h5, h6')
      || contentCell.querySelector('p') || document.createElement('h3');
    const buttonId = `${uid}-${i}-button`;
    const panelId = `${uid}-${i}-panel`;
    const button = mountTitle(heading, buttonId, panelId);

    const body = document.createElement('div');
    body.className = 'carousel-scroll-accordion-body';
    body.append(...[...contentCell.childNodes].filter((n) => n !== heading));
    // phones: the item's video goes in this slot, between the title and the description
    const slot = document.createElement('div');
    slot.className = 'carousel-scroll-accordion-slot';
    const inner = document.createElement('div');
    inner.className = 'carousel-scroll-accordion-inner';
    inner.append(slot, body);
    const panel = document.createElement('div');
    panel.className = 'carousel-scroll-accordion-panel';
    panel.id = panelId;
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-labelledby', buttonId);
    panel.inert = true;
    panel.append(inner);

    const item = document.createElement('li');
    item.className = 'carousel-scroll-accordion-item';
    item.append(heading, panel);
    list.append(item);
    return {
      item, button, buttonId, panelId, panel, slot, media, video,
    };
  });

  // play / pause for the open item's video (the item's title toggles open / closed)
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'carousel-scroll-accordion-play';
  card.append(toggle);

  let open = -1;
  let userPaused = false;
  let inView = false;
  const current = () => items[open]?.video || null;
  const syncToggle = () => {
    const v = current();
    const playing = !!v && !v.paused && !v.ended;
    toggle.dataset.state = playing ? 'playing' : 'paused';
    toggle.setAttribute('aria-label', playing ? 'Pause video' : 'Play video');
    toggle.hidden = !v;
  };
  const playCurrent = () => {
    const v = current();
    if (v && inView && !userPaused && !reducedMotion.matches) v.play().catch(() => {});
  };

  // wide screens: every video (and the play / pause button) in the side card; phones: each
  // video inside its own item, the button with the open one
  const placeToggle = () => {
    if (wideMQ.matches) card.append(toggle);
    else if (items[open]) items[open].slot.append(toggle);
  };
  const setOpen = (index) => {
    open = index;
    items.forEach(({
      item, button, panel, media, video,
    }, i) => {
      const active = i === index;
      item.classList.toggle('is-open', active);
      media.classList.toggle('is-active', active);
      button.setAttribute('aria-expanded', String(active));
      panel.inert = !active;
      if (video && !active) video.pause();
    });
    block.classList.toggle('is-empty', index < 0);
    placeToggle();
    const v = current();
    if (v) {
      v.currentTime = 0;
      userPaused = false;
      playCurrent();
    }
    syncToggle();
  };

  const wireTitle = (entry, i) => {
    entry.button.addEventListener('click', () => setOpen(open === i ? -1 : i));
  };
  items.forEach((entry, i) => {
    wireTitle(entry, i);
    if (entry.video) ['play', 'pause', 'ended'].forEach((ev) => entry.video.addEventListener(ev, syncToggle));
  });

  // Experience Workspace edits a heading by swapping it for its own copy, and on closing the
  // editor puts back a plain heading (decorated on its own: no toggle). Turn it back into the
  // item's title, so the row keeps its layout and still opens / closes the item.
  items.forEach((entry, i) => {
    new MutationObserver(() => {
      const heading = [...entry.item.children].find((el) => /^H[1-6]$/.test(el.tagName));
      if (!heading || heading.querySelector('.carousel-scroll-accordion-toggle')) return;
      entry.button = mountTitle(heading, entry.buttonId, entry.panelId);
      entry.button.setAttribute('aria-expanded', String(open === i));
      wireTitle(entry, i);
    }).observe(entry.item, { childList: true });
  });
  toggle.addEventListener('click', () => {
    const v = current();
    if (!v) return;
    if (v.paused || v.ended) {
      userPaused = false;
      v.play().catch(() => {});
    } else {
      userPaused = true;
      v.pause();
    }
  });

  // wide screens: every video in the side card; phones: each inside its own item
  const placeMedia = () => {
    items.forEach(({ media, slot }) => {
      if (wideMQ.matches) card.append(media);
      else slot.append(media);
    });
    placeToggle();
  };
  placeMedia();
  wideMQ.addEventListener('change', placeMedia);

  // videos play only while the block is on screen
  new IntersectionObserver((entries) => {
    inView = entries.some((e) => e.isIntersecting);
    if (inView) playCurrent();
    else current()?.pause();
  }, { threshold: 0.25 }).observe(block);

  block.replaceChildren(list, card);
  setOpen(items.length ? 0 : -1);
}

export default function decorate(block) {
  if (block.classList.contains('accordion')) {
    decorateAccordion(block);
    return;
  }
  const rows = [...block.children];
  const slides = document.createElement('ol');
  slides.className = 'carousel-scroll-slides';
  rows.forEach((row, i) => slides.append(buildSlide(row, i)));

  // the frame is the rounded media box (vertically centred inside the sticky stage)
  const frame = document.createElement('div');
  frame.className = 'carousel-scroll-frame';
  frame.append(slides);

  const stage = document.createElement('div');
  stage.className = 'carousel-scroll-stage';
  stage.append(frame);

  // each slide carries its own progress row (slide i marks dash i active)
  if (rows.length > 1) {
    slides.querySelectorAll('.carousel-scroll-slide').forEach((slide, current) => {
      const indicators = document.createElement('div');
      indicators.className = 'carousel-scroll-indicators';
      indicators.setAttribute('aria-hidden', 'true');
      rows.forEach((_, i) => {
        const ind = document.createElement('span');
        ind.className = 'carousel-scroll-indicator';
        if (i === current) ind.classList.add('is-active');
        else if (i < current) ind.classList.add('is-past');
        indicators.append(ind);
      });
      slide.querySelector('.carousel-scroll-slide-content').prepend(indicators);
    });
  }
  if (frame.querySelector('video')) frame.append(buildToggle(block));

  // the track is a tall scroll area; the stage sticks while the track scrolls past
  const track = document.createElement('div');
  track.className = 'carousel-scroll-track';
  track.style.setProperty('--slide-count', rows.length);
  track.append(stage);
  block.replaceChildren(track);

  const update = () => {
    const rect = track.getBoundingClientRect();
    // like the source: progress runs over the track's scroll range, and each slide takes an
    // equal share of it, starting slightly (1.5%) late; the text fades in over the 425px before
    // the track reaches the top of the viewport
    const scrollable = rect.height - window.innerHeight;
    const raw = scrollable > 0 ? -rect.top / scrollable : 0;
    const progress = Math.min(Math.max(raw - 0.015, 0), 0.9999);
    const textIn = reducedMotion.matches ? 1 : Math.min(Math.max((425 - rect.top) / 425, 0), 1);
    block.style.setProperty('--carousel-scroll-text', textIn.toFixed(3));
    const position = progress * rows.length;
    // fill of the active progress dash (0..1 within the current slide)
    block.style.setProperty('--slide-progress', (position % 1).toFixed(3));
    setActive(block, Math.floor(position));
  };

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      update();
    });
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        window.addEventListener('scroll', onScroll, { passive: true });
        update();
      } else {
        window.removeEventListener('scroll', onScroll);
        block.querySelectorAll('video').forEach((v) => v.pause());
        delete block.dataset.activeSlide;
      }
    });
  }, { rootMargin: '0px 0px 200px' });
  observer.observe(track);

  // the first slide's text reveals once the card comes into view (like the source)
  const inview = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      block.classList.add('is-inview');
      inview.disconnect();
    }
  }, { threshold: 0.33 });
  inview.observe(frame);

  setActive(block, 0);
}
