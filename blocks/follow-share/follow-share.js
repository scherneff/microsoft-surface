/**
 * follow-share — "Share this page" rail (vertical, sticky in the left gutter on wide screens).
 * Same content model as follow: a heading (kept for screen readers, visually hidden) + linked
 * icons (a link wrapping a picture, in a list or paragraphs). The authored share URLs embed the
 * source page, so each recognised network's href is rebuilt from window.location to share the
 * page being viewed. If no links are authored, text links for Facebook, X and Pinterest are made.
 */
const NETWORKS = [
  {
    id: 'facebook',
    label: 'Facebook',
    match: /facebook\.com/i,
    hint: /facebook/i,
    url: (u) => `https://www.facebook.com/sharer/sharer.php?u=${u}`,
  },
  {
    id: 'x',
    label: 'X',
    match: /(twitter\.com|(^|\.)x\.com)/i,
    hint: /\b(x|twitter)\b/i,
    url: (u) => `https://twitter.com/share?url=${u}`,
  },
  {
    id: 'pinterest',
    label: 'Pinterest',
    match: /pinterest\./i,
    hint: /pinterest/i,
    url: (u) => `https://pinterest.com/pin/create/link/?url=${u}`,
  },
];

function findNetwork(a) {
  let host = '';
  try {
    host = new URL(a.href, window.location.href).hostname;
  } catch (e) { /* keep empty */ }
  const hint = `${a.title} ${a.querySelector('img')?.alt || ''} ${a.textContent}`;
  return NETWORKS.find((n) => n.match.test(host)) || NETWORKS.find((n) => n.hint.test(hint));
}

function pageUrl() {
  const { origin, pathname, search } = window.location;
  return encodeURIComponent(`${origin}${pathname}${search}`);
}

export default function decorate(block) {
  if (block.querySelector(':scope > .follow-share-links')) return;
  const url = pageUrl();

  const heading = block.querySelector('h1, h2, h3, h4, h5, h6')
    || [...block.querySelectorAll('p')].find((p) => !p.querySelector('a, picture, img') && p.textContent.trim());
  const headingText = heading ? heading.textContent.trim() : 'Share this page';
  const title = document.createElement('p');
  title.className = 'follow-share-title';
  title.textContent = headingText;

  const list = document.createElement('ul');
  list.className = 'follow-share-links';

  const addLink = (a, network) => {
    if (network) {
      a.href = network.url(url);
      if (!a.getAttribute('aria-label')) a.setAttribute('aria-label', `Share on ${network.label}`);
      a.dataset.network = network.id;
    } else if (a.title && !a.getAttribute('aria-label')) {
      a.setAttribute('aria-label', a.title);
    }
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    const li = document.createElement('li');
    li.append(a);
    list.append(li);
  };

  const authored = [...block.querySelectorAll('a[href]')];
  if (authored.length) {
    authored.forEach((a) => addLink(a, findNetwork(a)));
  } else {
    NETWORKS.forEach((network) => {
      const a = document.createElement('a');
      a.textContent = network.label;
      addLink(a, network);
    });
  }

  block.setAttribute('role', 'region');
  block.setAttribute('aria-label', headingText);
  block.replaceChildren(title, list);
}
