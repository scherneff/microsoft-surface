/**
 * Scroll-in text animations of the Surface product pages (the source's "inview" system).
 *
 * A scope (`data-inview`) is revealed once, when it comes within 10% of the viewport bottom;
 * its animated elements (`data-inview-anim`) then play with their own delay:
 *   - `words-fade-up`: the heading settles from 105% while its words rise 28px and fade in,
 *     one after another
 *   - `fade`: opacity only
 *   - `fade-up`: rises 20px and fades in
 *   - `slide-up`: rises 40px (no fade)
 *   - `scale-down`: settles from 108% (media)
 * The end state is the element's normal layout, so nothing moves once it has played.
 * The styles live in styles/surface-product.css (reduced motion: no animation). Only Surface
 * product pages (body.surface-product) animate; elsewhere these helpers do nothing.
 */

let observer;

const enabled = () => document.body.classList.contains('surface-product');

function reveal(scope) {
  scope.setAttribute('data-inview-visible', '');
}

function getObserver() {
  if (!observer && 'IntersectionObserver' in window) {
    observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        reveal(entry.target);
      });
    }, { rootMargin: '0px 0px -10% 0px' });
  }
  return observer;
}

/**
 * Wraps each word of a heading in a span, keeping the text (and inline markup such as links or
 * superscripts) as it is: only text nodes are split.
 * @param {Element} el The heading
 * @returns {number} The number of words
 */
function splitWords(el) {
  if (el.querySelector('.inview-word')) return el.querySelectorAll('.inview-word').length;
  let index = 0;
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode()) texts.push(walker.currentNode);
  texts.forEach((text) => {
    const parts = text.textContent.split(/(\s+)/);
    if (!parts.some((part) => part.trim())) return;
    const frag = document.createDocumentFragment();
    parts.forEach((part) => {
      if (!part) return;
      if (!part.trim()) {
        frag.append(part);
        return;
      }
      const word = document.createElement('span');
      word.className = 'inview-word';
      word.style.setProperty('--inview-word-index', index);
      index += 1;
      word.textContent = part;
      frag.append(word);
    });
    text.replaceWith(frag);
  });
  return index;
}

/**
 * Marks an element to animate when its scope is revealed.
 * @param {Element} el The element
 * @param {string} type words-fade-up | fade | fade-up | slide-up | scale-down
 * @param {Object} [options]
 * @param {number} [options.delay] Delay in seconds
 * @param {number} [options.duration] Duration in seconds (default: 0.45s; words 0.7s)
 * @param {number} [options.stagger] Delay between words in seconds (default 0.04s)
 */
export function animate(el, type, { delay, duration, stagger } = {}) {
  if (!el || !enabled()) return;
  if (type === 'words-fade-up') splitWords(el);
  el.setAttribute('data-inview-anim', type);
  if (delay) el.style.setProperty('--inview-delay', `${delay}s`);
  if (duration) el.style.setProperty('--inview-duration', `${duration}s`);
  if (stagger) el.style.setProperty('--inview-stagger', `${stagger}s`);
}

/**
 * Reveals a scope's animations once it scrolls into view.
 * @param {Element} scope The element whose entry into the viewport plays its animations
 */
export function observe(scope) {
  if (!scope || !enabled() || scope.hasAttribute('data-inview')) return;
  scope.setAttribute('data-inview', '');
  const io = getObserver();
  if (io) io.observe(scope);
  else reveal(scope);
}

/**
 * Section headings and copy (default content) of a Surface product page: a heading fades up
 * word by word and its intro copy fades in; copy after a block (no heading) fades up; the
 * footnotes fade up.
 * @param {Element} main The main element
 */
export function decorateDefaultContent(main) {
  main.querySelectorAll('.section > .default-content-wrapper').forEach((wrapper) => {
    const els = [...wrapper.children];
    const headings = els.filter((el) => /^H[1-3]$/.test(el.tagName));
    const copy = els.filter((el) => el.tagName === 'P' && !el.querySelector('picture'));
    if (wrapper.closest('.section.footnotes')) {
      els.forEach((el) => animate(el, 'fade-up'));
    } else if (headings.length) {
      headings.forEach((h) => animate(h, 'words-fade-up'));
      copy.forEach((p) => animate(p, 'fade'));
    } else if (copy.length && copy.length === els.length) {
      copy.forEach((p) => animate(p, 'fade-up'));
    } else {
      return;
    }
    observe(wrapper);
  });
}
