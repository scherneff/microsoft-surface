import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * Story hero: a rounded wide image with gradient overlays, then title and standfirst below.
 * Finds the image and the text anywhere in the authored rows so omitted/extra cells are tolerated.
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const picture = block.querySelector('picture') || block.querySelector('img');

  const media = document.createElement('div');
  media.className = 'story-hero-media';
  if (picture) {
    const pictureCell = picture.closest('p') || picture;
    media.append(picture);
    if (pictureCell !== picture && !pictureCell.textContent.trim()) pictureCell.remove();
    const overlayTop = document.createElement('div');
    overlayTop.className = 'story-hero-overlay story-hero-overlay-top';
    const overlayBottom = document.createElement('div');
    overlayBottom.className = 'story-hero-overlay story-hero-overlay-bottom';
    media.append(overlayTop, overlayBottom);
  }

  const content = document.createElement('div');
  content.className = 'story-hero-content';
  block.querySelectorAll(':scope > div > div').forEach((cell) => {
    [...cell.children].forEach((child) => {
      if (child.textContent.trim() || child.querySelector('a')) content.append(child);
    });
    // bare text directly in a cell
    if (cell.childElementCount === 0 && cell.textContent.trim()) {
      const p = document.createElement('p');
      p.textContent = cell.textContent.trim();
      content.append(p);
    }
  });

  const title = content.querySelector('h1, h2, h3, h4, h5, h6');
  if (title) title.classList.add('story-hero-title');
  content.querySelectorAll('p').forEach((p) => {
    if (!p.classList.contains('button-wrapper')) p.classList.add('story-hero-standfirst');
  });

  media.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    img.loading = 'eager';
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, true, [{ media: '(min-width: 600px)', width: '2000' }, { width: '750' }]));
  });

  const children = [];
  if (picture) children.push(media);
  if (content.childElementCount) children.push(content);
  block.replaceChildren(...children);
}
