import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * newsletter-banner — MSFT:FWD newsletter promo in long-form story articles.
 *
 * Authoring: one row, two cells (either order, either may be missing)
 *   - picture cell: logo artwork (shown on the right at desktop)
 *   - text cell: heading + paragraph(s) + CTA paragraph link (href = sign-up form URL)
 *
 * The CTA opens its href in an iframe inside a modal <dialog> (close button, Esc,
 * backdrop click, focus returns to the CTA). Without JS, or on a modifier/middle
 * click, the link works as a plain link.
 */

const IFRAME_SANDBOX = 'allow-same-origin allow-scripts allow-popups allow-forms allow-popups-to-escape-sandbox allow-downloads';

const CLOSE_ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 11 11" aria-hidden="true" focusable="false"><path fill="currentColor" d="M10.85.85 10.15.15 5.5 4.79.85.15.15.85 4.79 5.5.15 10.15l.7.7L5.5 6.21l4.65 4.64.7-.7L6.21 5.5z"/></svg>';

function optimize(picture) {
  const img = picture.querySelector('img');
  if (!img || !img.src) return picture;
  let url;
  try {
    url = new URL(img.src, window.location.href);
  } catch (e) {
    return picture;
  }
  if (url.origin !== window.location.origin || url.pathname.toLowerCase().endsWith('.svg')) return picture;
  return createOptimizedPicture(img.src, img.alt, false, [{ media: '(width >= 1084px)', width: '600' }, { width: '750' }]);
}

const isLinkOnly = (p) => {
  const links = [...p.querySelectorAll('a[href]')];
  if (!links.length || p.querySelector('picture')) return false;
  const linkText = links.map((a) => a.textContent.trim()).join('');
  return p.textContent.replace(/\s+/g, '') === linkText.replace(/\s+/g, '');
};

/** a usable http(s) URL for the iframe, or null (fragment/mailto/etc. stay plain links) */
function frameUrl(a) {
  const raw = a.getAttribute('href') || '';
  if (!raw || raw.startsWith('#')) return null;
  try {
    const url = new URL(raw, window.location.href);
    return /^https?:$/.test(url.protocol) ? url.href : null;
  } catch (e) {
    return null;
  }
}

function buildDialog(block, src, title) {
  const dialog = document.createElement('dialog');
  dialog.className = 'newsletter-banner-dialog';
  dialog.setAttribute('aria-label', title);

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'newsletter-banner-close';
  close.setAttribute('aria-label', 'Close dialog window');
  close.title = 'Close';
  close.innerHTML = CLOSE_ICON;

  const body = document.createElement('div');
  body.className = 'newsletter-banner-dialog-body';

  const iframe = document.createElement('iframe');
  iframe.className = 'newsletter-banner-frame';
  iframe.title = title;
  iframe.setAttribute('sandbox', IFRAME_SANDBOX);
  iframe.setAttribute('loading', 'lazy');
  // src is set on first open so the form only loads when asked for
  iframe.dataset.src = src;
  body.append(iframe);

  dialog.append(close, body);
  close.addEventListener('click', () => dialog.close());
  // a click on the backdrop lands on the dialog element itself
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  block.append(dialog);
  return dialog;
}

function wireModal(block, cta, title) {
  const src = frameUrl(cta);
  if (!src) return;
  let dialog;
  let opener;

  cta.setAttribute('aria-haspopup', 'dialog');
  cta.addEventListener('click', (e) => {
    const modified = e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
    if (e.defaultPrevented || e.button !== 0 || modified) return;
    if (!dialog) {
      dialog = buildDialog(block, src, title);
      dialog.addEventListener('close', () => {
        document.documentElement.classList.remove('newsletter-banner-modal-open');
        if (opener && opener.isConnected) opener.focus();
      });
    }
    if (typeof dialog.showModal !== 'function') return; // no <dialog> support: follow the link
    e.preventDefault();
    opener = cta;
    const iframe = dialog.querySelector('iframe');
    if (!iframe.getAttribute('src')) iframe.src = iframe.dataset.src;
    dialog.showModal();
    document.documentElement.classList.add('newsletter-banner-modal-open');
    dialog.querySelector('.newsletter-banner-close').focus();
  });
}

export default function decorate(block) {
  const pictures = [...block.querySelectorAll('picture')];
  const elements = [...block.querySelectorAll('h1, h2, h3, h4, h5, h6, p, ul, ol')]
    .filter((el) => !el.closest('ul p, ol p, li'))
    .filter((el) => !(el.tagName === 'P' && el.querySelector('picture') && el.textContent.trim() === ''));

  const content = document.createElement('div');
  content.className = 'newsletter-banner-content';
  const actions = document.createElement('div');
  actions.className = 'newsletter-banner-actions';

  elements.forEach((el) => {
    if (el.tagName === 'P' && isLinkOnly(el)) {
      el.className = '';
      actions.append(el);
    } else {
      content.append(el);
    }
  });

  // bare text in a cell (no wrapping element) — keep it as a paragraph
  if (!elements.length) {
    const text = block.textContent.trim();
    if (text) {
      const p = document.createElement('p');
      p.textContent = text;
      content.append(p);
    }
  }

  const heading = content.querySelector('h1, h2, h3, h4, h5, h6');
  if (heading) heading.classList.add('newsletter-banner-title');

  const cta = actions.querySelector('a[href]');
  if (cta) {
    // the block owns its button styling; drop global button decoration
    actions.querySelectorAll('a').forEach((a) => a.classList.remove('button', 'primary', 'secondary', 'accent'));
    cta.classList.add('newsletter-banner-cta');
    content.append(actions);
  }

  const children = [];
  if (content.children.length) children.push(content);
  if (pictures.length) {
    const media = document.createElement('div');
    media.className = 'newsletter-banner-media';
    media.append(optimize(pictures[0]));
    children.push(media);
  } else {
    block.classList.add('no-media');
  }
  block.replaceChildren(...children);

  if (cta) {
    const title = (heading && heading.textContent.trim()) || cta.textContent.trim() || 'Sign up';
    wireModal(block, cta, title);
  }
}
