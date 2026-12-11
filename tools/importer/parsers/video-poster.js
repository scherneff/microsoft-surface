/* eslint-disable */
/* global WebImporter */

/**
 * video-poster parser (Surface "Do more with Surface" articles).
 *
 * Source: .cascade-media-player > ... > <universal-media-player options="{JSON}">.
 * The options JSON carries the poster URL, the title and the sources list
 * (HLS + MP4 in HQ / HD / SD / LO qualities).
 *
 * Block model (blocks/video-poster/video-poster.js): one row, two cells
 *   cell 1: <picture><img src=poster alt=title></picture>
 *   cell 2: <p><a href=MP4>MP4 URL</a></p> (the URL as text survives the import's link rewriting)
 * MP4 choice: quality HD, else HQ, else the first MP4, else any non-HLS source, else HLS.
 */

function clean(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

function absUrl(url, document) {
  if (!url) return '';
  try {
    return new URL(url, document.baseURI || 'https://www.microsoft.com/').href;
  } catch (e) {
    return url;
  }
}

function readOptions(element) {
  const player = element.querySelector('universal-media-player[options], [options]');
  if (!player) return {};
  try {
    return JSON.parse(player.getAttribute('options')) || {};
  } catch (e) {
    return {};
  }
}

function pickVideo(sources) {
  const list = Array.isArray(sources) ? sources.filter((s) => s && s.src) : [];
  const mp4 = list.filter((s) => /mp4/i.test(s.type || '') || /\.mp4(\?|$)/i.test(s.src));
  const byQuality = (q) => mp4.find((s) => (s.quality || '').toUpperCase() === q);
  const best = byQuality('HD') || byQuality('HQ') || mp4[0]
    || list.find((s) => !/hls/i.test(s.type || '')) || list[0];
  return best ? best.src : '';
}

export default function parse(element, { document }) {
  const options = readOptions(element);
  const title = clean(options.title || options.unlocalizedTitle)
    || clean(element.querySelector('[aria-label]')?.getAttribute('aria-label'));

  // poster: options JSON, else a rendered poster image, else the page og:image
  const renderedImg = element.querySelector('img[src]');
  const ogImage = document.querySelector('meta[property="og:image"]')?.getAttribute('content');
  const posterSrc = options.poster || (renderedImg && renderedImg.getAttribute('src')) || ogImage || '';

  // video: options JSON, else a rendered <video>/<source>
  let videoSrc = pickVideo(options.sources);
  if (!videoSrc) {
    const src = element.querySelector('video source[src], video[src]');
    videoSrc = src ? src.getAttribute('src') : '';
  }

  let posterCell = '';
  if (posterSrc) {
    const picture = document.createElement('picture');
    const img = document.createElement('img');
    img.src = absUrl(posterSrc, document);
    img.alt = title || (renderedImg && renderedImg.getAttribute('alt')) || '';
    picture.append(img);
    posterCell = picture;
  }
  let videoCell = '';
  if (videoSrc) {
    const p = document.createElement('p');
    const a = document.createElement('a');
    a.href = absUrl(videoSrc, document);
    // the full video URL as the link text too: the import rewrites link addresses (a Scene7
    // URL becomes a lowercased site path that no longer resolves) but keeps the text, which the
    // block plays from; the title stays the poster's alt text (the player's accessible name)
    a.textContent = a.href;
    p.append(a);
    videoCell = p;
  }

  // one row: poster | video link (the block accepts one cell or two)
  const cells = [[posterCell, videoCell]];
  const block = WebImporter.Blocks.createBlock(document, { name: 'video-poster', cells });
  element.replaceWith(block);
}
