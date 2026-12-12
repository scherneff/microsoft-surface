import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * Story media: one rounded wide image with gradient overlays and an optional caption.
 * Image and caption are looked up anywhere in the authored rows.
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const picture = block.querySelector('picture') || block.querySelector('img');
  const figure = document.createElement('figure');

  if (picture) {
    const frame = document.createElement('div');
    frame.className = 'story-media-frame';
    const holder = picture.closest('p');
    frame.append(picture);
    if (holder && !holder.textContent.trim()) holder.remove();
    const top = document.createElement('div');
    top.className = 'story-media-overlay story-media-overlay-top';
    const bottom = document.createElement('div');
    bottom.className = 'story-media-overlay story-media-overlay-bottom';
    frame.append(top, bottom);
    figure.append(frame);

    frame.querySelectorAll('picture > img').forEach((img) => {
      const url = new URL(img.src, window.location.href);
      if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
      img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ media: '(min-width: 600px)', width: '2000' }, { width: '750' }]));
    });
  }

  const captionText = [...block.querySelectorAll(':scope > div > div')]
    .filter((cell) => cell.textContent.trim());
  if (captionText.length) {
    const caption = document.createElement('figcaption');
    captionText.forEach((cell) => caption.append(...cell.childNodes));
    figure.append(caption);
  }

  block.replaceChildren(figure);
}
