/*
 * Filter / sort bar for the cards-shop-pc product grid (Windows "Shop PCs").
 * Authoring: one row per filter (label | list of options | optional match mode); a row whose
 * label starts with "Sort" is the single-choice sort. <strong> marks a selection.
 * Match mode (third cell): "all" = a product must have every option picked in that filter
 * (e.g. Primary use, Features), "any" (default) = one of them (e.g. Brand, PC type).
 * Options that would leave no product are disabled, like on the source.
 */

const DESKTOP = window.matchMedia('(width >= 1024px)');
const CLOSE_ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8" viewBox="0 0 8 8" focusable="false" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M7.62 1.09 4.7 3.99l2.9 2.92-.7.7L4 4.72 1.09 7.6l-.7-.7L3.28 4 .4 1.09l.7-.7L4 3.29 6.92.4l.7.7Z" clip-rule="evenodd"/></svg>';
const CHEVRON = '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="7" viewBox="0 0 15 7" focusable="false" aria-hidden="true"><path fill="currentColor" d="m14.58.81-7 5-.29.21-.29-.2-7-5L.58 0 7.3 4.8 14 0z"/></svg>';

let instance = 0;

/* text without footnote superscripts */
function ownText(el) {
  const clone = el.cloneNode(true);
  clone.querySelectorAll('sup').forEach((s) => s.remove());
  return clone.textContent.replace(/\s+/g, ' ').trim();
}

const norm = (v) => String(v).replace(/\s+/g, ' ').trim().toLowerCase();

/* "Primary use" -> primaryUse, "PC type" -> pcType */
function camelCase(label) {
  const words = label.split(/[^a-z0-9]+/i).filter(Boolean).map((w) => w.toLowerCase());
  return words.map((w, i) => (i ? w.charAt(0).toUpperCase() + w.slice(1) : w)).join('');
}

function sortMode(text) {
  if (/low\s*to\s*high/i.test(text)) return 'asc';
  if (/high\s*to\s*low/i.test(text)) return 'desc';
  return 'default';
}

function make(tag, className, attrs = {}) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  return node;
}

function readRows(block) {
  const filters = [];
  let sort = null;
  [...block.children].forEach((row) => {
    const [labelCell, listCell, modeCell] = row.children;
    const label = labelCell ? ownText(labelCell) : '';
    if (!label || !listCell) return;
    let items = [...listCell.querySelectorAll('li')];
    if (!items.length) items = [...listCell.querySelectorAll('p')];
    if (!items.length && ownText(listCell)) items = [listCell];
    const options = items.map((item) => ({
      value: ownText(item),
      // footnote links stay next to the option
      notes: [...item.querySelectorAll('a[href]')]
        .filter((a) => a.querySelector('sup') || a.closest('sup')),
      selected: !!item.querySelector('strong, b'),
    })).filter((o) => o.value);
    if (!options.length) return;
    if (/^sort/i.test(label)) {
      if (!sort) sort = { label, key: 'sort', options };
    } else {
      const match = modeCell && /\ball\b/i.test(ownText(modeCell)) ? 'all' : 'any';
      filters.push({
        label, key: camelCase(label), options, match,
      });
    }
  });
  return { filters, sort };
}

function findTarget(block) {
  const section = block.closest('.section');
  const inSection = section && section.querySelector('.cards-shop-pc');
  if (inSection) return inSection;
  return [...document.querySelectorAll('.cards-shop-pc')]
    // eslint-disable-next-line no-bitwise
    .find((c) => block.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING) || null;
}

export default function decorate(block) {
  instance += 1;
  const uid = `filter-bar-${instance}`;
  const { filters, sort } = readRows(block);
  if (!filters.length && !sort) {
    block.replaceChildren();
    return;
  }

  /* ---------- state ---------- */
  filters.forEach((f) => {
    f.selected = new Set(f.options.filter((o) => o.selected).map((o) => o.value));
  });
  let sortValue = sort ? (sort.options.find((o) => o.selected) || sort.options[0]).value : null;

  // URL query overrides the authored selection
  const params = new URLSearchParams(window.location.search);
  filters.forEach((f) => {
    if (!params.has(f.key)) return;
    const wanted = params.get(f.key).split(',').map(norm);
    f.selected = new Set(f.options
      .filter((o) => wanted.includes(norm(o.value))).map((o) => o.value));
  });
  if (sort && params.has('sort')) {
    const wanted = norm(params.get('sort'));
    const match = sort.options
      .find((o) => norm(o.value) === wanted || norm(camelCase(o.value)) === wanted);
    if (match) sortValue = match.value;
  }

  /* ---------- DOM ---------- */
  const sticky = make('div', 'filter-bar-sticky');
  const bar = make('div', 'filter-bar-bar');
  const controls = make('div', 'filter-bar-controls');
  const panelId = `${uid}-panel`;
  const panel = make('div', 'filter-bar-panel', { id: panelId });
  panel.hidden = true;
  bar.append(controls, panel);
  sticky.append(bar);

  const status = make('div', 'filter-bar-status', { 'aria-live': 'polite', 'aria-atomic': 'true' });
  const empty = make('div', 'filter-bar-empty');
  empty.hidden = true;
  const emptyText = make('p', 'filter-bar-empty-title');
  emptyText.textContent = 'No Sellers Found';
  const reset = make('button', 'filter-bar-reset', { type: 'button' });
  reset.textContent = 'Reset';
  empty.append(emptyText, reset);

  const triggers = []; // { button, view }
  const makeTrigger = (className, view) => {
    const button = make('button', `filter-bar-trigger ${className}`, {
      type: 'button', 'aria-expanded': 'false', 'aria-controls': panelId,
    });
    triggers.push({ button, view });
    return button;
  };

  // desktop: one trigger per filter
  filters.forEach((f, i) => {
    const wrap = make('div', 'filter-bar-filter');
    const button = makeTrigger('filter-bar-filter-trigger', `filter-${i}`);
    const text = make('span', 'filter-bar-trigger-label');
    text.textContent = f.label;
    const count = make('span', 'filter-bar-count');
    button.append(text, count);
    button.insertAdjacentHTML('beforeend', CHEVRON);
    const clear = make('button', 'filter-bar-clear', {
      type: 'button', 'aria-label': `Clear ${f.label} filter`,
    });
    clear.innerHTML = CLOSE_ICON;
    clear.hidden = true;
    wrap.append(clear, button);
    controls.append(wrap);
    f.ui = {
      wrap, button, count, clear,
    };
  });

  // mobile: a single "Filter" trigger
  let mobileTrigger = null;
  if (filters.length) {
    const wrap = make('div', 'filter-bar-filter filter-bar-mobile');
    mobileTrigger = makeTrigger('filter-bar-mobile-trigger', 'mobile');
    const text = make('span', 'filter-bar-trigger-label');
    text.textContent = 'Filter';
    const count = make('span', 'filter-bar-count');
    mobileTrigger.append(text, count);
    mobileTrigger.insertAdjacentHTML('beforeend', CHEVRON);
    const clear = make('button', 'filter-bar-clear', { type: 'button', 'aria-label': 'Clear all filters' });
    clear.innerHTML = CLOSE_ICON;
    clear.hidden = true;
    wrap.append(clear, mobileTrigger);
    controls.prepend(wrap);
    mobileTrigger.countEl = count;
    mobileTrigger.clearEl = clear;
  }

  // sort trigger
  let sortTrigger = null;
  let sortValueEl = null;
  if (sort) {
    sortTrigger = makeTrigger('filter-bar-sort-trigger', 'sort');
    const label = make('span', 'filter-bar-sort-label');
    label.textContent = sort.label;
    sortValueEl = make('span', 'filter-bar-sort-value');
    sortTrigger.append(label, sortValueEl);
    sortTrigger.insertAdjacentHTML('beforeend', CHEVRON);
    controls.append(sortTrigger);
  }

  // panel groups (shared between desktop dropdown and mobile accordion)
  const buildGroup = (def, index, type) => {
    const group = make('div', 'filter-bar-group');
    const bodyId = `${uid}-group-${index}`;
    const toggle = make('button', 'filter-bar-group-toggle', {
      type: 'button', 'aria-expanded': 'false', 'aria-controls': bodyId,
    });
    toggle.textContent = def.label;
    toggle.insertAdjacentHTML('beforeend', CHEVRON);
    const body = make('div', 'filter-bar-group-body', { id: bodyId });
    const fieldset = make('fieldset', 'filter-bar-options');
    const legend = make('legend', 'filter-bar-legend');
    legend.textContent = def.label;
    fieldset.append(legend);
    def.inputs = def.options.map((o, j) => {
      const id = `${uid}-${index}-${j}`;
      const option = make('div', 'filter-bar-option');
      const input = make('input', 'filter-bar-input', { type, id, name: `${uid}-${def.key}` });
      input.value = o.value;
      const label = make('label', 'filter-bar-option-label', { for: id });
      label.textContent = o.value;
      option.append(input, label, ...o.notes);
      fieldset.append(option);
      return input;
    });
    body.append(fieldset);
    group.append(toggle, body);
    panel.append(group);
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      body.hidden = !open;
    });
    def.group = { group, toggle, body };
  };
  filters.forEach((f, i) => buildGroup(f, i, 'checkbox'));
  if (sort) buildGroup(sort, filters.length, 'radio');

  block.replaceChildren(sticky, status, empty);

  /* ---------- panel open / close ---------- */
  let openView = null;
  let openTrigger = null;

  const showView = (view) => {
    panel.dataset.view = view === 'mobile' ? 'accordion' : 'dropdown';
    filters.forEach((f, i) => {
      const { group, toggle, body } = f.group;
      if (view === 'mobile') {
        group.hidden = false;
        toggle.hidden = false;
        body.hidden = toggle.getAttribute('aria-expanded') !== 'true';
      } else {
        group.hidden = view !== `filter-${i}`;
        toggle.hidden = true;
        body.hidden = false;
      }
    });
    if (sort) {
      sort.group.group.hidden = view !== 'sort';
      sort.group.toggle.hidden = true;
      sort.group.body.hidden = false;
    }
  };

  const close = (restoreFocus) => {
    if (!openView) return;
    const trigger = openTrigger;
    openView = null;
    openTrigger = null;
    panel.hidden = true;
    bar.classList.remove('is-open');
    triggers.forEach(({ button }) => {
      button.setAttribute('aria-expanded', 'false');
      button.closest('.filter-bar-filter, .filter-bar-sort-trigger')?.classList.remove('is-open');
    });
    if (restoreFocus && trigger) trigger.focus();
  };

  const open = (view, trigger) => {
    openView = view;
    openTrigger = trigger;
    showView(view);
    panel.hidden = false;
    bar.classList.add('is-open');
    triggers.forEach(({ button }) => {
      const current = button === trigger;
      button.setAttribute('aria-expanded', String(current));
      button.closest('.filter-bar-filter, .filter-bar-sort-trigger')?.classList.toggle('is-open', current);
    });
  };

  triggers.forEach(({ button, view }) => {
    button.addEventListener('click', () => {
      if (openView === view) close(false);
      else open(view, button);
    });
    button.addEventListener('keydown', (e) => {
      // arrow down moves into the open panel
      if (e.key !== 'ArrowDown') return;
      e.preventDefault();
      if (openView !== view) open(view, button);
      const first = [...panel.querySelectorAll('input, button')].find((n) => n.offsetParent);
      if (first) first.focus();
    });
  });

  // Tab order follows the visual one: open trigger -> its panel -> next control
  const panelStops = () => [...panel.querySelectorAll('input, button, a[href]')]
    .filter((n) => n.offsetParent && (n.type !== 'radio' || n.checked));
  const controlStops = () => [...controls.querySelectorAll('button')].filter((n) => n.offsetParent);
  controls.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || e.shiftKey || !openView || e.target !== openTrigger) return;
    const [first] = panelStops();
    if (!first) return;
    e.preventDefault();
    first.focus();
  });
  panel.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || !openView) return;
    const stops = panelStops();
    if (e.shiftKey && e.target === stops[0]) {
      e.preventDefault();
      openTrigger.focus();
    } else if (!e.shiftKey && e.target === stops[stops.length - 1]) {
      const ctrls = controlStops();
      const next = ctrls[ctrls.indexOf(openTrigger) + 1];
      if (!next) return; // leave the bar the natural way
      e.preventDefault();
      close(false);
      next.focus();
    }
  });

  block.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && openView) {
      e.stopPropagation();
      close(true);
    }
  });
  document.addEventListener('click', (e) => {
    if (openView && !bar.contains(e.target)) close(false);
  });
  bar.addEventListener('focusout', (e) => {
    // tabbing away closes; a click inside the panel may focus an ancestor (main[tabindex])
    const to = e.relatedTarget;
    if (openView && to && !bar.contains(to) && !to.contains(bar)) close(false);
  });
  DESKTOP.addEventListener('change', () => close(false));

  /* ---------- filtering ---------- */
  let target = null;

  const syncUrl = () => {
    const url = new URL(window.location.href);
    filters.forEach((f) => {
      if (f.selected.size) url.searchParams.set(f.key, [...f.selected].join(','));
      else url.searchParams.delete(f.key);
    });
    if (sort) {
      if (sortMode(sortValue) === 'default') url.searchParams.delete('sort');
      else url.searchParams.set('sort', camelCase(sortValue));
    }
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url);
  };

  const renderControls = () => {
    let total = 0;
    filters.forEach((f) => {
      const n = f.selected.size;
      total += n;
      f.ui.wrap.classList.toggle('is-active', n > 0);
      f.ui.count.textContent = n ? `(${n})` : '';
      f.ui.clear.hidden = !n;
      f.inputs.forEach((input) => { input.checked = f.selected.has(input.value); });
    });
    if (mobileTrigger) {
      mobileTrigger.countEl.textContent = total ? `(${total})` : '';
      mobileTrigger.closest('.filter-bar-filter').classList.toggle('is-active', total > 0);
      mobileTrigger.clearEl.hidden = !total;
    }
    if (sort) {
      sortValueEl.textContent = sortValue;
      sort.inputs.forEach((input) => { input.checked = input.value === sortValue; });
    }
  };

  const apply = (announce) => {
    renderControls();
    syncUrl();
    if (!target) return;
    const ul = target.querySelector(':scope > ul');
    if (!ul) return;
    const items = [...ul.children];
    const active = filters.filter((f) => f.selected.size);
    const mode = sort ? sortMode(sortValue) : 'default';
    const keepPromo = !active.length && mode === 'default';

    const valuesOf = (li) => {
      let data = {};
      try { data = JSON.parse(li.dataset.filters || '{}'); } catch (err) { data = {}; }
      const values = {};
      Object.entries(data).forEach(([k, v]) => { values[norm(k)] = (v || []).map(norm); });
      return values;
    };
    // a product matches when every filter matches: "all" filters need each picked option,
    // "any" filters one of them; `extra` tries one more option on one filter
    const matches = (values, extra) => filters.every((f) => {
      const picked = [...f.selected];
      if (extra && extra.filter === f) picked.push(extra.value);
      if (!picked.length) return true;
      const have = values[norm(f.label)] || [];
      const has = (v) => have.includes(norm(v));
      return f.match === 'all' ? picked.every(has) : picked.some(has);
    });
    const products = items.filter((li) => li.dataset.promo !== 'true')
      .map((li) => ({ li, values: valuesOf(li) }));

    let shown = 0;
    items.forEach((li) => {
      if (li.dataset.promo === 'true') li.hidden = !keepPromo;
    });
    products.forEach(({ li, values }) => {
      const match = matches(values);
      li.hidden = !match;
      if (match) shown += 1;
    });

    // options that would leave no product are disabled (selected ones stay usable)
    filters.forEach((f) => {
      f.inputs.forEach((input) => {
        const off = !f.selected.has(input.value) && shown > 0
          && !products.some(({ values }) => matches(values, { filter: f, value: input.value }));
        input.disabled = off;
        input.closest('.filter-bar-option')?.classList.toggle('is-disabled', off);
      });
    });

    const index = (li) => Number(li.dataset.index) || 0;
    const price = (li) => (li.dataset.price === undefined ? NaN : Number(li.dataset.price));
    const ordered = items.slice().sort((a, b) => {
      if (mode !== 'default') {
        const pa = price(a);
        const pb = price(b);
        const na = Number.isNaN(pa);
        const nb = Number.isNaN(pb);
        if (na !== nb) return na ? 1 : -1;
        if (!na && pa !== pb) return mode === 'asc' ? pa - pb : pb - pa;
      }
      return index(a) - index(b);
    });
    if (ordered.some((li, i) => li !== items[i])) ul.append(...ordered);

    empty.hidden = shown > 0;
    if (announce) {
      status.textContent = shown
        ? `${shown} ${shown === 1 ? 'result' : 'results'} shown`
        : 'No Sellers Found';
    }
  };

  filters.forEach((f) => {
    f.inputs.forEach((input) => {
      input.addEventListener('change', () => {
        if (input.checked) f.selected.add(input.value);
        else f.selected.delete(input.value);
        apply(true);
      });
    });
    f.ui.clear.addEventListener('click', () => {
      f.selected.clear();
      apply(true);
      f.ui.button.focus();
    });
  });
  if (sort) {
    sort.inputs.forEach((input) => {
      input.addEventListener('change', () => {
        if (!input.checked) return;
        sortValue = input.value;
        apply(true);
      });
    });
  }
  if (mobileTrigger) {
    mobileTrigger.clearEl.addEventListener('click', () => {
      filters.forEach((f) => f.selected.clear());
      apply(true);
      mobileTrigger.focus();
    });
  }
  reset.addEventListener('click', () => {
    filters.forEach((f) => f.selected.clear());
    apply(true);
    const first = triggers.find(({ button }) => button.offsetParent);
    if (first) first.button.focus();
  });

  renderControls();
  const connect = () => {
    target = findTarget(block);
    if (target && target.dataset.cardsShopPcReady === 'true') {
      apply(false);
      return true;
    }
    return false;
  };
  if (!connect()) {
    // cards-shop-pc loads after this block; wait for it to finish decorating
    document.addEventListener('cards-shop-pc:ready', function onReady(e) {
      const candidate = findTarget(block);
      if (candidate && candidate !== e.target) return;
      document.removeEventListener('cards-shop-pc:ready', onReady);
      connect();
    });
  }
}
