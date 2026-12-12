/**
 * Wraps each word of the heading in a span (text nodes only, so inline markup is kept).
 * @param {Element} heading The heading
 */
function splitWords(heading) {
  if (heading.querySelector('.story-newsletter-word')) return;
  let index = 0;
  const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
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
      word.className = 'story-newsletter-word';
      word.style.setProperty('--story-newsletter-word-index', index);
      index += 1;
      word.textContent = part;
      frag.append(word);
    });
    text.replaceWith(frag);
  });
}

/**
 * Scroll-in reveal (as on the source): armed only when it can play (IntersectionObserver, no
 * reduced motion, not inside the in-context editor) and revealed once the block comes within 10%
 * of the viewport bottom. Everything stays visible otherwise.
 * @param {Element} block The block element
 * @param {Element} [heading] The block heading
 */
function setUpReveal(block, heading) {
  const inEditor = block.closest('[contenteditable], .prosemirror-editor')
    || block.querySelector('[contenteditable], .prosemirror-editor');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (inEditor || reduced || !('IntersectionObserver' in window)) {
    block.classList.remove('story-newsletter-reveal');
    block.classList.add('is-visible');
    return;
  }
  if (block.classList.contains('is-visible')) return;
  if (heading) splitWords(heading);
  block.classList.add('story-newsletter-reveal');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      block.classList.add('is-visible');
    });
  }, { rootMargin: '0px 0px -10% 0px' });
  observer.observe(block);
}

/**
 * Story newsletter promo: heading, short paragraph and a sign-up button.
 * The sign-up popup is opened site-wide by links to a /modals/ page, so the link is kept as-is.
 * Cells can arrive in one row or several; content is collected in document order.
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const content = document.createElement('div');
  content.className = 'story-newsletter-content';

  block.querySelectorAll(':scope > div > div').forEach((cell) => {
    if (cell.childElementCount === 0) {
      const text = cell.textContent.trim();
      if (!text) return;
      const p = document.createElement('p');
      p.textContent = text;
      content.append(p);
      return;
    }
    [...cell.children].forEach((child) => {
      if (child.textContent.trim() || child.querySelector('a, img')) content.append(child);
    });
  });

  const heading = content.querySelector('h1, h2, h3, h4, h5, h6');
  if (heading) heading.classList.add('story-newsletter-heading');

  const links = [...content.querySelectorAll('a[href]')];
  const cta = links[links.length - 1];
  if (cta) {
    let wrapper = cta.closest('p');
    if (!wrapper || wrapper.textContent.trim() !== cta.textContent.trim()) {
      wrapper = document.createElement('p');
      cta.replaceWith(wrapper);
      wrapper.append(cta);
    }
    // unwrap authored <strong>/<em> around the link
    const fmt = cta.parentElement;
    if (fmt !== wrapper && fmt.matches('strong, em')) fmt.replaceWith(cta);
    wrapper.className = 'story-newsletter-action';
    cta.classList.add('story-newsletter-button');
    if (cta.getAttribute('href').includes('/modals/')) cta.setAttribute('aria-haspopup', 'dialog');
  }

  content.querySelectorAll('p').forEach((p) => {
    if (!p.classList.contains('story-newsletter-action') && !p.closest('.story-newsletter-action')) {
      p.classList.add('story-newsletter-text');
    }
  });

  block.replaceChildren(content);
  setUpReveal(block, heading);
}
