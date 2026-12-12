/* eslint-disable */
var CustomImportScript = (() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // tools/importer/import-surface-feature-story.js
  var import_surface_feature_story_exports = {};
  __export(import_surface_feature_story_exports, {
    default: () => import_surface_feature_story_default
  });

  // tools/importer/parsers/story-breadcrumb.js
  function parse(element, { document: document2 }) {
    const items = [...element.querySelectorAll("nav ol > li, ol > li")].filter((li, i, arr) => arr.indexOf(li) === i);
    const row = [];
    items.forEach((li) => {
      const link = li.querySelector("a[href]");
      if (link) {
        const a = document2.createElement("a");
        a.href = link.getAttribute("href");
        a.textContent = link.textContent.trim();
        row.push(a);
        return;
      }
      const spans = [...li.querySelectorAll("span")].map((s) => s.textContent.trim()).filter((t) => t && t !== "/");
      const text = spans[0] || li.textContent.replace(/\//g, "").trim();
      if (text) row.push(text);
    });
    const cells = row.length ? [row] : [[element.textContent.trim()]];
    const block = WebImporter.Blocks.createBlock(document2, { name: "story-breadcrumb", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/story-hero.js
  function parse2(element, { document: document2 }) {
    const cells = [];
    const img = element.querySelector("picture img, img");
    if (img) {
      const picture = img.closest("picture");
      cells.push([picture || img]);
    }
    const content = [];
    const heading = element.querySelector("h1, h2, h3");
    if (heading) {
      const h1 = document2.createElement("h1");
      h1.innerHTML = heading.innerHTML;
      content.push(h1);
    }
    element.querySelectorAll("p").forEach((p) => {
      if (p.textContent.trim()) content.push(p);
    });
    if (content.length) cells.push([content]);
    const block = WebImporter.Blocks.createBlock(document2, { name: "story-hero", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/story-newsletter.js
  function headingText(h) {
    const sr = h.querySelector(".sr-only");
    if (sr && sr.textContent.trim()) return sr.textContent.replace(/\s+/g, " ").trim();
    const spans = [...h.children].filter((c) => c.tagName === "SPAN" && !c.querySelector("div"));
    if (spans.length) return spans[spans.length - 1].textContent.replace(/\s+/g, " ").trim();
    return h.textContent.replace(/\s+/g, " ").trim();
  }
  function parse3(element, { document: document2 }) {
    const srcHeading = element.querySelector("h1, h2, h3, h4, h5, h6");
    let heading = "";
    if (srcHeading) {
      heading = document2.createElement(srcHeading.tagName.toLowerCase());
      heading.textContent = headingText(srcHeading);
    }
    const paras = [...element.querySelectorAll("p")].filter((p) => p.textContent.trim());
    const link = element.querySelector("a[href]");
    let cta = "";
    if (link) {
      cta = document2.createElement("a");
      cta.href = link.getAttribute("href");
      cta.textContent = link.textContent.replace(/\s+/g, " ").trim();
    }
    const cells = [[heading, paras.length ? paras : "", cta]];
    const block = WebImporter.Blocks.createBlock(document2, { name: "story-newsletter", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/story-quote.js
  function parse4(element, { document: document2 }) {
    const cells = [];
    const quoteRoot = element.querySelector("blockquote") || element;
    const attribution = element.querySelector("cite, figcaption, footer");
    let paras = [...quoteRoot.querySelectorAll("p")].filter((p) => p.textContent.trim() && !(attribution && attribution.contains(p)));
    if (!paras.length) {
      const text = quoteRoot.textContent.replace(/\s+/g, " ").trim();
      if (text) {
        const p = document2.createElement("p");
        p.textContent = text;
        paras = [p];
      }
    }
    if (paras.length) cells.push([paras]);
    if (attribution && attribution.textContent.trim()) {
      const p = document2.createElement("p");
      p.textContent = attribution.textContent.replace(/\s+/g, " ").trim();
      cells.push([p]);
    }
    const block = WebImporter.Blocks.createBlock(document2, { name: "story-quote", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/story-media.js
  function parse5(element, { document: document2 }) {
    const cells = [];
    const img = element.querySelector("picture img, img");
    if (img) cells.push([img.closest("picture") || img]);
    const caption = element.querySelector("figcaption");
    const captionParts = caption ? [caption] : [...element.querySelectorAll("p")].filter((p) => p.textContent.trim());
    if (captionParts.length) {
      const nodes = captionParts.map((c) => {
        if (c.tagName === "P") return c;
        const p = document2.createElement("p");
        p.innerHTML = c.innerHTML;
        return p;
      });
      cells.push([nodes]);
    }
    const block = WebImporter.Blocks.createBlock(document2, { name: "story-media", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/story-table.js
  var NBSP = / /g;
  function cleanCell(cell, document2, isHeader) {
    const wrap = document2.createElement("div");
    wrap.innerHTML = cell.innerHTML;
    wrap.querySelectorAll("br").forEach((br) => br.remove());
    wrap.querySelectorAll("strong, b, u, em, i, span").forEach((el) => {
      if (!el.textContent.trim() && !el.querySelector("img")) el.remove();
    });
    wrap.querySelectorAll("a span").forEach((span) => span.replaceWith(...span.childNodes));
    if (isHeader) return wrap.textContent.replace(NBSP, " ").replace(/\s+/g, " ").trim();
    const paras = [...wrap.querySelectorAll(":scope > p")].filter((p) => p.textContent.replace(NBSP, " ").trim() || p.querySelector("img"));
    paras.forEach((p) => {
      const first = p.firstChild;
      if (first && first.nodeType === 3) first.textContent = first.textContent.replace(/^[\s ]+/, "");
      const last = p.lastChild;
      if (last && last.nodeType === 3) last.textContent = last.textContent.replace(/[\s ]+$/, "");
    });
    if (paras.length) return paras;
    const text = wrap.textContent.replace(NBSP, " ").trim();
    return text ? [...wrap.childNodes] : "";
  }
  function parse6(element, { document: document2 }) {
    const table = element.matches("table") ? element : element.querySelector("table");
    const cells = [];
    if (table) {
      const rows = [...table.querySelectorAll(":scope > thead > tr, :scope > tbody > tr, :scope > tr, :scope > tfoot > tr")];
      rows.forEach((tr) => {
        const isHeader = tr.parentElement.tagName === "THEAD" || [...tr.children].every((c) => c.tagName === "TH");
        const row = [...tr.children].filter((c) => c.tagName === "TH" || c.tagName === "TD").map((c) => cleanCell(c, document2, isHeader));
        if (row.some((c) => Array.isArray(c) ? c.length : c)) cells.push(row);
      });
    }
    const width = cells.reduce((m, r) => Math.max(m, r.length), 0);
    cells.forEach((r) => {
      while (r.length < width) r.push("");
    });
    const block = WebImporter.Blocks.createBlock(document2, { name: "story-table", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/story-authors.js
  function parse7(element, { document: document2 }) {
    const list = element.querySelector(":scope > ul") || element.querySelector("ul");
    const items = list ? [...list.children].filter((c) => c.tagName === "LI") : [];
    const cells = [];
    items.forEach((item) => {
      const linkList = item.querySelector("ul");
      const paras = [...item.querySelectorAll("p")].filter((p) => !(linkList && linkList.contains(p))).filter((p) => p.textContent.trim() && !p.querySelector("p"));
      const content = [];
      paras.forEach((p) => {
        const np = document2.createElement("p");
        np.innerHTML = p.innerHTML.trim();
        content.push(np);
      });
      const links = linkList ? [...linkList.querySelectorAll("a[href]")] : [];
      if (links.length) {
        const ul = document2.createElement("ul");
        links.forEach((link) => {
          const label = (link.querySelector("span") || link).textContent.replace(/\s+/g, " ").trim();
          if (!label) return;
          const li = document2.createElement("li");
          const a = document2.createElement("a");
          a.href = link.getAttribute("href");
          a.textContent = label;
          li.append(a);
          ul.append(li);
        });
        if (ul.childElementCount) content.push(ul);
      }
      if (content.length) cells.push([content]);
    });
    const block = WebImporter.Blocks.createBlock(document2, { name: "story-authors", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/story-footnotes.js
  function headingText2(h) {
    const sr = h.querySelector(".sr-only");
    if (sr && sr.textContent.trim()) return sr.textContent.replace(/\s+/g, " ").trim();
    const spans = [...h.children].filter((c) => c.tagName === "SPAN" && !c.querySelector("div"));
    if (spans.length) return spans[spans.length - 1].textContent.replace(/\s+/g, " ").trim();
    return h.textContent.replace(/\s+/g, " ").trim();
  }
  function clean(text) {
    return text.replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  function parse8(element, { document: document2 }) {
    const cells = [];
    const srcHeading = element.querySelector("h1, h2, h3, h4, h5, h6");
    if (srcHeading) {
      const h = document2.createElement(srcHeading.tagName.toLowerCase());
      h.textContent = headingText2(srcHeading);
      cells.push([h, ""]);
    }
    const rows = [...element.querySelectorAll("table tr")];
    rows.forEach((tr) => {
      const tds = [...tr.children].filter((c) => c.tagName === "TD" || c.tagName === "TH");
      if (!tds.length) return;
      if (tds.length === 1) {
        const t = clean(tds[0].textContent);
        const m = t.match(/^\[?(\d+)\]?\s+(.*)$/);
        if (m) cells.push([m[1], m[2]]);
        else if (t) cells.push(["", t]);
        return;
      }
      const number = clean(tds[0].textContent);
      const textCell = tds.slice(1);
      const paras = [];
      textCell.forEach((td) => {
        const ps = [...td.querySelectorAll("p")].filter((p) => clean(p.textContent));
        if (ps.length) {
          ps.forEach((p) => {
            const np = document2.createElement("p");
            np.innerHTML = p.innerHTML;
            const last = np.lastChild;
            if (last && last.nodeType === 3) last.textContent = last.textContent.replace(/[\s ]+$/, "");
            paras.push(np);
          });
        } else if (clean(td.textContent)) {
          const np = document2.createElement("p");
          np.textContent = clean(td.textContent);
          paras.push(np);
        }
      });
      if (number || paras.length) cells.push([number, paras.length ? paras : ""]);
    });
    const block = WebImporter.Blocks.createBlock(document2, { name: "story-footnotes", cells });
    element.replaceWith(block);
  }

  // tools/importer/transformers/story-cleanup.js
  function removeAll(root, selectors) {
    selectors.forEach((sel) => {
      let nodes = [];
      try {
        nodes = [...root.querySelectorAll(sel)];
      } catch (e) {
        return;
      }
      nodes.forEach((n) => n.remove());
    });
  }
  function keepOnlyMain(root) {
    const main = root.querySelector("main#primaryArea");
    if (!main) return;
    let node = main;
    while (node && node !== root && node.parentElement) {
      const parent = node.parentElement;
      [...parent.childNodes].forEach((child) => {
        if (child === node) return;
        if (child.nodeType === 3 && !child.textContent.trim()) return;
        parent.removeChild(child);
      });
      if (parent === root) break;
      node = parent;
    }
  }
  function normalizeSplitWordText(root) {
    const doc = root.ownerDocument || document;
    root.querySelectorAll("span.sr-only").forEach((sr) => {
      const parent = sr.parentElement;
      if (!parent) return;
      const animated = [...parent.children].filter(
        (c) => c !== sr && (c.matches(".st-line, .st-word") || c.querySelector(".st-line, .st-word"))
      );
      if (!animated.length) return;
      animated.forEach((a) => a.remove());
      sr.replaceWith(doc.createTextNode(sr.textContent.replace(/\s+/g, " ").trim()));
    });
  }
  function transform(hookName, element, payload) {
    if (hookName === "beforeTransform") {
      removeAll(element, [
        "#msccBannerV2",
        "uhf-cookie-banner",
        "div.cge-uhf-header",
        "uhf-header",
        "a.uhf-skip-link",
        "div.cge-uhf-footer",
        "uhf-footer",
        "#uhf-footer"
      ]);
      removeAll(element, [
        "#guid-hub-modal",
        ".ms-signup-popup-backdrop"
      ]);
      keepOnlyMain(element);
      normalizeSplitWordText(element);
      element.querySelectorAll('[id^="hub-article-textBlock-cta"] a[href]').forEach((a) => {
        if (a.closest("strong")) return;
        const strong = a.ownerDocument.createElement("strong");
        a.replaceWith(strong);
        strong.append(a);
      });
      removeAll(element, [
        "script",
        "style",
        "noscript",
        "link",
        'iframe[src*="tracking" i]',
        'img[width="1"][height="1"]',
        'img[src*="bat.bing.com"]',
        'img[src*="facebook.com/tr"]',
        'img[src*="doubleclick.net"]'
      ]);
    }
    if (hookName === "afterTransform") {
      removeAll(element, [
        "script",
        "style",
        "noscript",
        "link"
      ]);
      element.querySelectorAll("*").forEach((el) => {
        [...el.attributes].forEach((attr) => {
          const n = attr.name;
          if (n.startsWith("data-bi-") || n.startsWith("data-m") || n.startsWith("on") || n === "con_e357" || n === "wf-e344") {
            el.removeAttribute(n);
          }
        });
      });
    }
  }

  // tools/importer/transformers/story-sections.js
  var MARKER = "data-excat-section-id";
  function findSectionEl(root, section) {
    const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
    for (const sel of selectors) {
      if (!sel) continue;
      try {
        const el = root.querySelector(sel);
        if (el) return el;
      } catch (e) {
      }
    }
    return null;
  }
  function transform2(hookName, element, payload) {
    const template = payload && payload.template;
    const sections = template && template.sections || [];
    if (!sections.length) return;
    const doc = element.ownerDocument || document;
    if (hookName === "beforeTransform") {
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        const el = findSectionEl(element, section);
        if (!el || !el.parentNode) continue;
        if (i === 0 && !section.style) continue;
        const hr = doc.createElement("hr");
        if (section.style) hr.setAttribute(MARKER, section.id);
        if (i === 0) hr.setAttribute("data-excat-first", "true");
        el.parentNode.insertBefore(hr, el);
      }
    }
    if (hookName === "afterTransform") {
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        if (!section.style) continue;
        const marker = element.querySelector(`hr[${MARKER}="${section.id}"]`);
        const anchor = marker && marker.nextElementSibling || findSectionEl(element, section);
        if (!anchor || !anchor.parentNode) continue;
        let end = anchor;
        while (end.nextElementSibling && end.nextElementSibling.tagName !== "HR") {
          end = end.nextElementSibling;
        }
        const meta = WebImporter.Blocks.createBlock(doc, {
          name: "Section Metadata",
          cells: { style: section.style }
        });
        end.parentNode.insertBefore(meta, end.nextSibling);
        if (marker) {
          if (marker.getAttribute("data-excat-first") === "true") marker.remove();
          else marker.removeAttribute(MARKER);
        }
      }
      element.querySelectorAll("hr[data-excat-first]").forEach((hr) => hr.remove());
    }
  }

  // tools/importer/import-surface-feature-story.js
  var PAGE_TEMPLATE = {
    "name": "surface-feature-story",
    "urls": [
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-laptop-ultra-was-built-with-filmmakers"
    ],
    "representativeUrl": "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-laptop-ultra-was-built-with-filmmakers",
    "description": 'Surface feature story (Do more with Surface) with its own design, kept separate from the standard article template: e.g. "Surface Laptop Ultra was built with filmmakers"',
    "blocks": [
      {
        "name": "story-breadcrumb",
        "instances": [
          "main#primaryArea > section > #hub-article-breadcrumbs-filmmakers",
          'main#primaryArea > section > [id^="hub-article-breadcrumbs"]'
        ]
      },
      {
        "name": "story-hero",
        "instances": [
          "main#primaryArea > section > #hub-article-filmmakers-hero",
          'main#primaryArea > section > [id^="hub-article-"][id$="-hero"]'
        ]
      },
      {
        "name": "story-newsletter",
        "instances": [
          "main#primaryArea > section > #guid-hub"
        ]
      },
      {
        "name": "story-quote",
        "instances": [
          "main#primaryArea > section > #pullQuote-filmmakers",
          'main#primaryArea > section > [id^="pullQuote"]'
        ]
      },
      {
        "name": "story-media",
        "instances": [
          'main#primaryArea > section > [id^="hero-module-image"]'
        ]
      },
      {
        "name": "story-table",
        "instances": [
          "main#primaryArea > section > #hub-article-textBlock-table table"
        ]
      },
      {
        "name": "story-authors",
        "instances": [
          "main#primaryArea > section > #hub-article-authors"
        ]
      },
      {
        "name": "story-footnotes",
        "instances": [
          "main#primaryArea > section > #hub-article-textBlock-footnotes"
        ]
      }
    ],
    "urlPattern": "/en-us/surface/do-more-with-surface/*",
    "sections": [
      {
        "id": "rc1",
        "name": "article-body",
        "selector": [
          "main#primaryArea.hub-articles > section",
          "main#primaryArea > section",
          "body > div.surface-layout > div.bg-white-contrast"
        ],
        "style": null,
        "blocks": [
          "story-breadcrumb",
          "story-hero",
          "story-newsletter",
          "story-quote",
          "story-media",
          "story-table",
          "story-authors",
          "story-footnotes"
        ],
        "defaultContent": [
          "main#primaryArea > section > #rte-hero-text",
          "main#primaryArea > section > #rte-second-text",
          "main#primaryArea > section > #rte-third-text",
          "main#primaryArea > section > #hub-article-textBlock-cta1",
          "main#primaryArea > section > #rte-fourth-text",
          "main#primaryArea > section > #rte-fifth-text",
          "main#primaryArea > section > #rte-sixth-text",
          "main#primaryArea > section > #hub-article-textBlock-cta2",
          "main#primaryArea > section > #rte-seventh-text",
          "main#primaryArea > section > #rte-eighth-text",
          "main#primaryArea > section > #hub-article-textBlock-table h4",
          "main#primaryArea > section > #rte-ninth-text",
          "main#primaryArea > section > #rte-tenth-text",
          "main#primaryArea > section > #hub-article-textBlock-cta3"
        ]
      }
    ]
  };
  var parsers = {
    "story-breadcrumb": parse,
    "story-hero": parse2,
    "story-newsletter": parse3,
    "story-quote": parse4,
    "story-media": parse5,
    "story-table": parse6,
    "story-authors": parse7,
    "story-footnotes": parse8
  };
  var sectionTransformers = [transform2];
  var fragmentTransformers = [];
  var lateTransformers = [...sectionTransformers, ...fragmentTransformers];
  var correctionTransformers = [];
  var transformers = [transform, ...lateTransformers, ...correctionTransformers];
  var earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
  var CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));
  function executeTransformers(hookName, element, payload, list = transformers) {
    var _a, _b;
    const enhancedPayload = __spreadProps(__spreadValues({}, payload), { template: ((_b = (_a = payload.params) == null ? void 0 : _a.targets) == null ? void 0 : _b.template) || PAGE_TEMPLATE });
    list.forEach((fn) => {
      try {
        fn(hookName, element, enhancedPayload);
      } catch (e) {
        console.error(`Transformer failed at ${hookName}:`, e);
      }
    });
  }
  function findBlocksOnPage(document2, template, url) {
    const pageBlocks = [];
    const pageKey = (u) => {
      try {
        const { origin, pathname } = new URL(u);
        return `${origin}${pathname.replace(/\/$/, "")}`;
      } catch (e) {
        return u;
      }
    };
    const key = pageKey(url);
    const claim = (blockDef, selector) => {
      let matches = [];
      try {
        matches = document2.querySelectorAll(selector);
      } catch (e) {
        return;
      }
      matches.forEach((element) => {
        if (pageBlocks.some((b) => b.element === element || b.element.contains(element) || element.contains(b.element))) return;
        pageBlocks.push({ name: blockDef.name, selector, element });
      });
    };
    template.blocks.forEach((blockDef) => {
      const entry = Object.entries(blockDef.pageInstances || {}).find(([u]) => pageKey(u) === key);
      (entry ? entry[1] : []).forEach((selector) => claim(blockDef, selector));
    });
    template.blocks.forEach((blockDef) => (blockDef.instances || []).forEach((selector) => claim(blockDef, selector)));
    return pageBlocks;
  }
  function markPageTargets(payload) {
    const { document: document2, params } = payload;
    executeTransformers("beforeTransform", document2.body, payload, earlyTransformers);
    const blocks = findBlocksOnPage(document2, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
      element.setAttribute("data-excat-block", String(i));
      return { name, selector };
    });
    const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
      const target = (section.selector || []).map((s) => {
        try {
          return document2.querySelector(s);
        } catch (e) {
          return null;
        }
      }).find(Boolean);
      if (!target) return section;
      target.setAttribute("data-excat-section", String(i));
      return __spreadProps(__spreadValues({}, section), { selector: [`[data-excat-section="${i}"]`] });
    });
    params.targets = { blocks, template: __spreadProps(__spreadValues({}, PAGE_TEMPLATE), { sections }) };
  }
  var import_surface_feature_story_default = {
    preprocess: (payload) => {
      if (CATALOG) markPageTargets(payload);
    },
    transform: (payload) => {
      const { document: document2, url, params } = payload;
      const main = document2.body;
      params.fragments = [];
      if (!params.targets) markPageTargets(payload);
      const pageBlocks = params.targets.blocks.map((block, i) => __spreadProps(__spreadValues({}, block), { element: document2.querySelector(`[data-excat-block="${i}"]`) })).filter((block) => block.element);
      executeTransformers("beforeTransform", main, __spreadProps(__spreadValues({}, payload), { pageBlocks }), lateTransformers);
      pageBlocks.forEach((block) => {
        if (!main.contains(block.element)) return;
        const parser = parsers[block.name];
        if (!parser) return;
        try {
          parser(block.element, { document: document2, url, params });
        } catch (e) {
          console.error(`Failed to parse ${block.name} (${block.selector}):`, e);
        }
      });
      executeTransformers("afterTransform", main, payload);
      main.appendChild(document2.createElement("hr"));
      WebImporter.rules.createMetadata(main, document2);
      const metadata = [...main.querySelectorAll("table")].find((t) => {
        var _a;
        return ((_a = t.querySelector("tr")) == null ? void 0 : _a.textContent.trim().toLowerCase()) === "metadata";
      });
      if (metadata) {
        [["Template", PAGE_TEMPLATE.name], ["nav", "/nav-surface"]].forEach((pair) => {
          const row = document2.createElement("tr");
          pair.forEach((text) => {
            const cell = document2.createElement("td");
            cell.textContent = text;
            row.append(cell);
          });
          (metadata.querySelector("tbody") || metadata).append(row);
        });
      }
      WebImporter.rules.transformBackgroundImages(main, document2);
      WebImporter.rules.adjustImageUrls(main, url, params.originalURL);
      params.fragments.forEach(({ element }) => {
        executeTransformers("afterTransform", element, payload, earlyTransformers);
        WebImporter.rules.transformBackgroundImages(element, document2);
        WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
      });
      const rawPath = new URL(params.originalURL).pathname.replace(/\/$/, "").replace(/\.html?$/, "");
      const path = WebImporter.FileUtils.sanitizePath(rawPath === "" ? "/index" : rawPath);
      return [{
        element: main,
        path,
        report: { title: document2.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) }
      }, ...params.fragments];
    }
  };
  return __toCommonJS(import_surface_feature_story_exports);
})();
