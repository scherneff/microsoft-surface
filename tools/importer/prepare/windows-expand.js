/* eslint-disable */
/**
 * Windows "Shop PCs" pages (Tailwind / Next.js): reveal content that only mounts on interaction,
 * before the transform runs (called from the import script's async onLoad hook, on the live page).
 *
 * - Product cards (#productlisting [data-slot="product-card"]): the "Key Highlights" popup only
 *   exists once its button is clicked. Click each one in turn, keep a hidden copy of the popup
 *   content inside the card (<div data-excat-key-highlights hidden>), close it again.
 * - A card whose "Buy" is a <button> opens a retailer chooser instead of linking out. Open it,
 *   record the first retailer link on the card (data-excat-buy-href / data-excat-buy-retailer),
 *   close it again.
 * - Overlay links (an empty <a> stretched over a tile, e.g. #collections-bottom) are removed by
 *   the importer because they have no text: record their href on the tile (data-excat-href).
 * - Videos: record each video's source URL on its decorative wrapper (data-excat-video) so the
 *   parsers still find it when <video>/<script> elements are cleaned up.
 * - Split-word animated headings (aria-hidden .st-word copy + .sr-only copy): keep one copy.
 *
 * Every wait has an explicit timeout and the whole run has a time budget; it never hangs and
 * does nothing when the elements are absent.
 */

const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

const BUDGET_MS = 60000;
let deadline = 0;
const outOfTime = () => Date.now() > deadline;

async function waitFor(test, timeout = 3000, step = 100) {
  const end = Math.min(Date.now() + timeout, deadline || Infinity);
  while (Date.now() < end) {
    let found = null;
    try { found = test(); } catch (e) { found = null; }
    if (found) return found;
    // eslint-disable-next-line no-await-in-loop
    await sleep(step);
  }
  try { return test(); } catch (e) { return null; }
}

const clean = (t) => (t || '').replace(/\s+/g, ' ').trim();

function isShown(el) {
  if (!el || !el.isConnected) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}

/** Open product-card dialogs; prefer the one inside the card, else any newly shown one. */
function findDialog(document, card, before) {
  const dialogs = [...document.querySelectorAll('[data-slot="product-card-dialog"], [role="dialog"]')]
    .filter((d) => isShown(d) && !d.closest('[data-excat-key-highlights]'));
  return dialogs.find((d) => card.contains(d))
    || dialogs.find((d) => !before.has(d))
    || null;
}

async function closeDialog(document, dialog, trigger) {
  const close = [...dialog.querySelectorAll('button')]
    .find((b) => /^close$/i.test(clean(b.textContent)) || /close/i.test(b.getAttribute('aria-label') || ''));
  if (close) close.click();
  let gone = await waitFor(() => !isShown(dialog), 1500);
  if (!gone) {
    const esc = { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true };
    dialog.dispatchEvent(new KeyboardEvent('keydown', esc));
    document.dispatchEvent(new KeyboardEvent('keydown', esc));
    gone = await waitFor(() => !isShown(dialog), 1000);
  }
  if (!gone && trigger && trigger.getAttribute('aria-expanded') === 'true') {
    trigger.click();
    gone = await waitFor(() => !isShown(dialog), 1000);
  }
  await sleep(150);
  return !!gone;
}

async function openDialog(document, card, button, accept) {
  const before = new Set([...document.querySelectorAll('[data-slot="product-card-dialog"], [role="dialog"]')]
    .filter(isShown));
  button.scrollIntoView({ block: 'center' });
  button.click();
  return waitFor(() => {
    const d = findDialog(document, card, before);
    return d && accept(d) ? d : null;
  }, 3000);
}

async function captureKeyHighlights(document) {
  const cards = [...document.querySelectorAll('#productlisting [data-slot="product-card"], [data-slot="product-card"]')]
    .filter((c, i, all) => all.indexOf(c) === i);
  let count = 0;
  for (const card of cards) {
    if (outOfTime()) break;
    if (card.querySelector('[data-excat-key-highlights]')) continue;
    const button = [...card.querySelectorAll('button')].find((b) => /key\s*highlights/i.test(b.textContent));
    if (!button) continue;
    try {
      // eslint-disable-next-line no-await-in-loop
      const dialog = await openDialog(document, card, button, (d) => d.querySelector('ul, p'));
      if (!dialog) continue;
      const copy = document.createElement('div');
      copy.setAttribute('data-excat-key-highlights', '');
      copy.hidden = true;
      const content = dialog.cloneNode(true);
      content.querySelectorAll('button, script, style').forEach((el) => el.remove());
      content.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
      copy.append(...content.childNodes);
      // eslint-disable-next-line no-await-in-loop
      await closeDialog(document, dialog, button);
      card.append(copy);
      count += 1;
    } catch (e) { /* keep going */ }
  }
  return count;
}

async function captureBuyChooser(document) {
  const cards = [...document.querySelectorAll('[data-slot="product-card"]')];
  let count = 0;
  for (const card of cards) {
    if (outOfTime()) break;
    if (card.dataset.excatBuyHref) continue;
    const button = [...card.querySelectorAll('button')].find((b) => /^buy\b/i.test(clean(b.textContent)));
    if (!button) continue;
    try {
      // eslint-disable-next-line no-await-in-loop
      const dialog = await openDialog(document, card, button, (d) => d.querySelector('a[href]:not([href^="#"])'));
      if (!dialog) continue;
      const link = dialog.querySelector('a[data-retailer][href]') || dialog.querySelector('a[href]:not([href^="#"])');
      if (link) {
        card.dataset.excatBuyHref = link.href;
        card.dataset.excatBuyRetailer = link.getAttribute('data-retailer') || clean(link.textContent);
        count += 1;
      }
      // eslint-disable-next-line no-await-in-loop
      await closeDialog(document, dialog, button);
    } catch (e) { /* keep going */ }
  }
  return count;
}

/** Empty overlay links (no text, no image) are dropped by the importer: keep their href on the tile. */
function annotateOverlayLinks(document) {
  let count = 0;
  document.querySelectorAll('[role="listitem"] a[href]').forEach((a) => {
    if (clean(a.textContent) || a.querySelector('img, picture, svg')) return;
    const item = a.closest('[role="listitem"]');
    if (!item || item.dataset.excatHref) return;
    item.dataset.excatHref = a.href;
    const label = a.getAttribute('text') || a.getAttribute('aria-label') || '';
    if (label) item.dataset.excatHrefLabel = label;
    count += 1;
  });
  return count;
}

function annotateVideos(document) {
  let count = 0;
  document.querySelectorAll('video').forEach((video) => {
    const src = video.querySelector('source[src]')?.src || video.currentSrc || video.src;
    if (!src) return;
    const holder = video.closest('[data-video-ready], [data-decorative-wrapper]') || video.parentElement;
    if (!holder || holder.dataset.excatVideo) return;
    holder.dataset.excatVideo = src;
    count += 1;
  });
  return count;
}

/**
 * Split-word animation markup (<span aria-hidden><div class="st-line"><div class="st-word">… plus
 * <span class="sr-only">full text</span>) puts <div>s inside headings / paragraphs. Keep only the
 * sr-only text so the heading is not duplicated (or emptied when the HTML is re-parsed).
 */
function flattenSplitText(document) {
  let count = 0;
  document.querySelectorAll('span.sr-only').forEach((sr) => {
    const parent = sr.parentElement;
    if (!parent) return;
    const animated = [...parent.children]
      .filter((c) => c !== sr && (c.matches('.st-line, [data-split]') || c.querySelector('.st-line, .st-word')));
    if (!animated.length) return;
    animated.forEach((a) => a.remove());
    sr.replaceWith(document.createTextNode(clean(sr.textContent)));
    count += 1;
  });
  return count;
}

/* ---------- filter bar ---------- */

// product-feed codes whose filter option label is not just the code spelled out
const FEATURE_LABELS = {
  hello: 'Windows Hello',
  longbatterylife: 'Long battery life (10+ hours)',
  touch: 'Touchscreen',
};
const norm = (t) => clean(t).toLowerCase().replace(/[^a-z0-9]/g, '');

/** The product feed the listing renders from (Next.js flight data: "devices":[…]). */
function readDevices(document) {
  // after hydration self.__next_f is no longer the raw array: read the inline flight scripts
  const pushRe = /self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/g;
  const text = [...document.querySelectorAll('script:not([src])')].map((s) => {
    let out = '';
    let m = pushRe.exec(s.textContent);
    while (m) {
      try { out += JSON.parse(`"${m[1]}"`); } catch (e) { /* skip */ }
      m = pushRe.exec(s.textContent);
    }
    pushRe.lastIndex = 0;
    return out;
  }).join('');
  const start = text.indexOf('"devices":[');
  if (start < 0) return [];
  let i = start + '"devices":'.length;
  let depth = 0;
  let inStr = false;
  for (let k = i; k < text.length; k += 1) {
    const ch = text[k];
    if (inStr) {
      if (ch === '\\') k += 1;
      else if (ch === '"') inStr = false;
    } else if (ch === '"') inStr = true;
    else if (ch === '[') depth += 1;
    else if (ch === ']') {
      depth -= 1;
      if (depth === 0) {
        try { return JSON.parse(text.slice(i, k + 1)); } catch (e) { return []; }
      }
    }
  }
  return [];
}

/**
 * Opens each filter of the desktop filter bar in turn and records its options on the form
 * (data-excat-filters = [{ label, type: 'checkbox'|'radio', options: [{ label, footnote, checked }] }]),
 * so the filter-bar parser can author them. Marks the form data-excat="filter-bar".
 */
async function captureFilterBar(document) {
  const forms = [...document.querySelectorAll('#productlisting form')];
  const form = forms.find((f) => isShown(f)) || forms[0];
  if (!form) return 0;
  form.setAttribute('data-excat', 'filter-bar');
  const triggers = [...form.querySelectorAll('button')]
    .filter((b) => !b.closest('[id$="-filterbar-panel"]') && clean(b.textContent));
  const groups = [];
  for (const trigger of triggers) {
    if (outOfTime()) break;
    // the label without the hidden "(n)" count; sort trigger reads "Sort By <current>"
    const parts = [...trigger.querySelectorAll('span')].map((s) => clean(s.textContent)).filter(Boolean);
    let label = clean(trigger.textContent).replace(/\(\s*\d+\s*\)\s*$/, '').trim();
    if (/^sort by/i.test(label)) label = 'Sort By';
    else if (parts.length) label = parts[0].replace(/\(\s*\d+\s*\)\s*$/, '').trim();
    trigger.scrollIntoView({ block: 'center' });
    trigger.click();
    // eslint-disable-next-line no-await-in-loop
    const panel = await waitFor(() => [...form.querySelectorAll('[id$="-filterbar-panel"]')]
      .find((p) => !p.hasAttribute('inert') && isShown(p) && p.querySelector('input')), 2500);
    if (panel) {
      const options = [...panel.querySelectorAll('input')].map((input) => {
        // each option is a <button> (the visible control) followed by its hidden <input>
        const prev = input.previousElementSibling;
        const btn = (prev && prev.tagName === 'BUTTON' && prev)
          || (input.parentElement && input.parentElement.querySelector(':scope > button'));
        const sup = btn && btn.querySelector('sup');
        const footnote = sup ? clean(sup.textContent) : '';
        let text = clean(btn ? btn.textContent : input.value);
        if (footnote && text.endsWith(footnote)) text = clean(text.slice(0, -footnote.length));
        return {
          label: text,
          footnote,
          checked: !!input.checked,
          name: input.getAttribute('name') || '',
        };
      }).filter((o) => o.label);
      const type = panel.querySelector('input[type="radio"]') ? 'radio' : 'checkbox';
      groups.push({ label, type, name: options[0] ? options[0].name : '', options });
    }
    const esc = { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true };
    (panel || form).dispatchEvent(new KeyboardEvent('keydown', esc));
    document.dispatchEvent(new KeyboardEvent('keydown', esc));
    // eslint-disable-next-line no-await-in-loop
    await waitFor(() => !panel || panel.hasAttribute('inert') || !isShown(panel), 1500);
    // eslint-disable-next-line no-await-in-loop
    await sleep(150);
  }
  form.setAttribute('data-excat-filters', JSON.stringify(groups));
  return groups.length;
}

/**
 * Records each visible product card's filter values (from the product feed, matched by the
 * Compare link's sku) as data-excat-facets = { "<filter label>": [option labels] }.
 */
function annotateFacets(document) {
  const devices = readDevices(document);
  if (!devices.length) return 0;
  const form = document.querySelector('#productlisting form[data-excat="filter-bar"]');
  let groups = [];
  try { groups = JSON.parse((form && form.getAttribute('data-excat-filters')) || '[]'); } catch (e) { groups = []; }
  const optionsOf = (name) => ((groups.find((g) => g.name === name) || {}).options || []).map((o) => o.label);
  const toLabels = (codes, name, map = {}) => {
    const labels = optionsOf(name);
    return [...new Set((codes || []).filter(Boolean).map((code) => {
      const mapped = map[norm(code)];
      if (mapped) return mapped;
      return labels.find((l) => norm(l) === norm(code)) || clean(code);
    }))];
  };
  let count = 0;
  document.querySelectorAll('#productlisting [data-slot="product-card"]').forEach((card) => {
    const compare = card.querySelector('a[href*="sku="]');
    const sku = compare ? new URL(compare.href, 'https://www.microsoft.com').searchParams.get('sku') : '';
    const name = clean((card.querySelector('.heading-6, h3, h4') || {}).textContent);
    const device = devices.find((d) => sku && (d.ProductID === sku || d.ID === sku))
      || devices.find((d) => clean(d.DeviceName) === name);
    if (!device) return;
    // keyed by the filter group's visible label ("Primary use", "Brand", …), as authored
    const labelOf = (name, fallback) => (groups.find((g) => g.name === name) || {}).label || fallback;
    const facets = {
      [labelOf('primaryUse', 'Primary use')]: toLabels(device.PrimaryActivities, 'primaryUse'),
      [labelOf('brand', 'Brand')]: toLabels([device.Brand], 'brand'),
      [labelOf('feature', 'Features')]: toLabels(device.Feature, 'feature', FEATURE_LABELS),
      [labelOf('pcType', 'PC type')]: toLabels([device.Category, ...(device.AdditionalCategories || [])], 'pcType'),
    };
    card.setAttribute('data-excat-facets', JSON.stringify(facets));
    count += 1;
  });
  const grid = document.querySelector('#productlisting [data-slot="product-card"]')?.closest('.inview-root')?.parentElement;
  if (grid) grid.setAttribute('data-excat', 'shop-grid');
  return count;
}

export default async function expandInteractive({ document }) {
  deadline = Date.now() + BUDGET_MS;
  const log = (msg) => console.log(`[windows-expand] ${msg}`); // eslint-disable-line no-console
  let n = 0;
  try { n = annotateVideos(document); } catch (e) { /* keep going */ }
  log(`videos annotated: ${n}`);
  try { n = annotateOverlayLinks(document); } catch (e) { n = 0; }
  log(`overlay links recorded: ${n}`);
  n = await captureBuyChooser(document).catch(() => 0);
  log(`buy choosers recorded: ${n}`);
  n = await captureKeyHighlights(document).catch(() => 0);
  log(`key highlights captured: ${n}`);
  n = await captureFilterBar(document).catch(() => 0);
  log(`filter groups captured: ${n}`);
  try { n = annotateFacets(document); } catch (e) { n = 0; }
  log(`cards with filter values: ${n}`);
  try { n = flattenSplitText(document); } catch (e) { n = 0; }
  log(`split texts flattened: ${n}`);
}
