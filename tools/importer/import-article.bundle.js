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

  // tools/importer/import-article.js
  var import_article_exports = {};
  __export(import_article_exports, {
    default: () => import_article_default
  });

  // tools/importer/parsers/video-poster.js
  function clean(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function absUrl(url, document2) {
    if (!url) return "";
    try {
      return new URL(url, document2.baseURI || "https://www.microsoft.com/").href;
    } catch (e) {
      return url;
    }
  }
  function readOptions(element) {
    const player = element.querySelector("universal-media-player[options], [options]");
    if (!player) return {};
    try {
      return JSON.parse(player.getAttribute("options")) || {};
    } catch (e) {
      return {};
    }
  }
  function pickVideo(sources) {
    const list = Array.isArray(sources) ? sources.filter((s) => s && s.src) : [];
    const mp4 = list.filter((s) => /mp4/i.test(s.type || "") || /\.mp4(\?|$)/i.test(s.src));
    const byQuality = (q) => mp4.find((s) => (s.quality || "").toUpperCase() === q);
    const best = byQuality("HD") || byQuality("HQ") || mp4[0] || list.find((s) => !/hls/i.test(s.type || "")) || list[0];
    return best ? best.src : "";
  }
  function parse(element, { document: document2 }) {
    var _a, _b;
    const options = readOptions(element);
    const title = clean(options.title || options.unlocalizedTitle) || clean((_a = element.querySelector("[aria-label]")) == null ? void 0 : _a.getAttribute("aria-label"));
    const renderedImg = element.querySelector("img[src]");
    const ogImage = (_b = document2.querySelector('meta[property="og:image"]')) == null ? void 0 : _b.getAttribute("content");
    const posterSrc = options.poster || renderedImg && renderedImg.getAttribute("src") || ogImage || "";
    let videoSrc = pickVideo(options.sources);
    if (!videoSrc) {
      const src = element.querySelector("video source[src], video[src]");
      videoSrc = src ? src.getAttribute("src") : "";
    }
    let posterCell = "";
    if (posterSrc) {
      const picture = document2.createElement("picture");
      const img = document2.createElement("img");
      img.src = absUrl(posterSrc, document2);
      img.alt = title || renderedImg && renderedImg.getAttribute("alt") || "";
      picture.append(img);
      posterCell = picture;
    }
    let videoCell = "";
    if (videoSrc) {
      const p = document2.createElement("p");
      const a = document2.createElement("a");
      a.href = absUrl(videoSrc, document2);
      a.textContent = title || a.href;
      p.append(a);
      videoCell = p;
    }
    const cells = [[posterCell, videoCell]];
    const block = WebImporter.Blocks.createBlock(document2, { name: "video-poster", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/breadcrumb.js
  var MIGRATED_PREFIX = "/en-us/surface/do-more-with-surface";
  function clean2(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function crumbHref(raw, isLast, document2) {
    if (!raw) return "";
    let url;
    try {
      url = new URL(raw, document2.baseURI || "https://www.microsoft.com/");
    } catch (e) {
      return raw;
    }
    const onSite = /(^|\.)microsoft\.com$/i.test(url.hostname);
    const path = url.pathname.replace(/\/+$/, "");
    if (!isLast && onSite && (path === MIGRATED_PREFIX || path.startsWith(`${MIGRATED_PREFIX}/`))) {
      return `${path}${url.search}${url.hash}`;
    }
    return url.href;
  }
  function parse2(element, { document: document2 }) {
    const nav = element.matches("nav") ? element : element.querySelector("nav.cmp-breadcrumb, nav") || element;
    let links = [...nav.querySelectorAll(".breadcrumb-link-parent a[href]")];
    if (!links.length) links = [...nav.querySelectorAll("a[href]")];
    const content = links.map((a, i) => {
      const p = document2.createElement("p");
      const link = document2.createElement("a");
      link.href = crumbHref(a.getAttribute("href") || a.getAttribute("data-target-uri"), i === links.length - 1, document2);
      link.textContent = clean2(a.textContent) || clean2(a.getAttribute("aria-label"));
      p.append(link);
      return p;
    }).filter((p) => p.textContent);
    const cells = [[content.length ? content : ""]];
    const block = WebImporter.Blocks.createBlock(document2, { name: "breadcrumb", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/follow-share.js
  function clean3(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function absUrl2(url, document2) {
    if (!url) return "";
    try {
      return new URL(url, document2.baseURI || "https://www.microsoft.com/").href;
    } catch (e) {
      return url;
    }
  }
  function parse3(element, { document: document2 }) {
    const root = element.querySelector(".wdg-social-links") || element;
    const content = [];
    const titleEl = [...root.querySelectorAll("h1, h2, h3, h4, h5, h6, p")].find((el) => !el.querySelector("a, img") && clean3(el.textContent));
    const title = document2.createElement("p");
    title.textContent = titleEl ? clean3(titleEl.textContent) : "Share this page";
    content.push(title);
    root.querySelectorAll("a[href]").forEach((a) => {
      const link = document2.createElement("a");
      link.href = absUrl2(a.getAttribute("href"), document2);
      const label = clean3(a.getAttribute("aria-label"));
      if (label) link.title = label;
      const img = a.querySelector("img");
      if (img && img.getAttribute("src")) {
        const picture = document2.createElement("picture");
        const icon = document2.createElement("img");
        icon.src = absUrl2(img.getAttribute("src"), document2);
        icon.alt = clean3(img.getAttribute("alt")) || label;
        picture.append(icon);
        link.append(picture);
      } else {
        link.textContent = clean3(a.textContent) || label || link.href;
      }
      const p = document2.createElement("p");
      p.append(link);
      content.push(p);
    });
    const cells = [[content]];
    const block = WebImporter.Blocks.createBlock(document2, { name: "follow-share", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/info-list.js
  function clean4(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function absUrl3(url, document2) {
    if (!url) return "";
    if (url.startsWith("#")) return url;
    try {
      return new URL(url, document2.baseURI || "https://www.microsoft.com/").href;
    } catch (e) {
      return url;
    }
  }
  function sanitize(node, document2) {
    const clone = node.cloneNode(true);
    clone.querySelectorAll("script, style, svg, button").forEach((el) => el.remove());
    clone.querySelectorAll("span, div, font").forEach((el) => el.replaceWith(...el.childNodes));
    [clone, ...clone.querySelectorAll("*")].forEach((el) => {
      [...el.attributes].forEach((attr) => {
        if (attr.name !== "href") el.removeAttribute(attr.name);
      });
    });
    clone.querySelectorAll("a[href]").forEach((a) => a.setAttribute("href", absUrl3(a.getAttribute("href"), document2)));
    return clone;
  }
  function parse4(element, { document: document2 }) {
    const content = [];
    const headingEl = element.querySelector(".component-heading, h1, h2, h3, h4, h5, h6");
    if (headingEl && clean4(headingEl.textContent)) {
      const level = /^H[1-6]$/.test(headingEl.tagName) ? headingEl.tagName.toLowerCase() : "h5";
      const h = document2.createElement(level);
      h.textContent = clean4(headingEl.textContent);
      content.push(h);
    }
    const rich = element.querySelector(".info-rich-field") || element.querySelector(".bullet-list") || element;
    [...rich.querySelectorAll("ul, ol, p")].filter((el) => !el.parentElement.closest("ul, ol") && clean4(el.textContent)).filter((el) => !headingEl || !headingEl.contains(el)).forEach((el) => content.push(sanitize(el, document2)));
    const cells = [[content.length ? content : ""]];
    const block = WebImporter.Blocks.createBlock(document2, { name: "info-list", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/accordion-faq.js
  function clean5(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function cleanText(el) {
    if (!el) return "";
    const sr = el.querySelector(".sr-only");
    return clean5(sr ? sr.textContent : el.textContent);
  }
  function absUrl4(url, document2) {
    if (!url) return "";
    if (url.startsWith("#")) return url;
    try {
      return new URL(url, document2.baseURI || "https://www.microsoft.com/").href;
    } catch (e) {
      return url;
    }
  }
  function copyAnswer(rich, document2) {
    const clone = rich.cloneNode(true);
    clone.querySelectorAll("button, svg, script, style").forEach((el) => el.remove());
    clone.querySelectorAll("sup").forEach((sup) => {
      const a = sup.querySelector("a[href]");
      if (!a) {
        sup.replaceWith(document2.createTextNode(sup.textContent));
        return;
      }
      const link = document2.createElement("a");
      link.href = a.getAttribute("href");
      const s = document2.createElement("sup");
      s.textContent = clean5(a.textContent);
      link.append(s);
      sup.replaceWith(link);
    });
    clone.querySelectorAll("br").forEach((br) => br.remove());
    clone.querySelectorAll("li > p").forEach((p) => {
      const li = p.parentElement;
      if (p.previousSibling && li.childNodes.length > 1) p.before(document2.createTextNode(" "));
      p.replaceWith(...p.childNodes);
    });
    clone.querySelectorAll("span, div").forEach((el) => el.replaceWith(...el.childNodes));
    [clone, ...clone.querySelectorAll("*")].forEach((el) => {
      [...el.attributes].forEach((attr) => {
        if (attr.name !== "href") el.removeAttribute(attr.name);
      });
    });
    clone.querySelectorAll("a[href]").forEach((a) => a.setAttribute("href", absUrl4(a.getAttribute("href"), document2)));
    const out = [];
    let loose = null;
    [...clone.childNodes].forEach((n) => {
      if (n.nodeType === 8) return;
      if (n.nodeType === 1 && /^(P|UL|OL|H[1-6]|TABLE)$/.test(n.tagName)) {
        loose = null;
        if (clean5(n.textContent)) out.push(n);
        return;
      }
      if (n.nodeType === 3 && !clean5(n.textContent)) return;
      if (!loose) {
        loose = document2.createElement("p");
        out.push(loose);
      }
      loose.append(n);
    });
    return out.filter((el) => clean5(el.textContent));
  }
  function parse5(element, { document: document2 }) {
    const isArticle = !element.querySelector(".rich-text-content") && (element.matches(".accordion-component") || !!element.querySelector("ul.accordion .accordion-body"));
    const accordion = element.querySelector('[id$="-accordion"]') || element;
    const headerSel = isArticle ? ".accordion-header, h2, h3, h4, h5, h6" : "h3";
    const items = [...accordion.querySelectorAll(headerSel)].filter((h, i, all) => h.querySelector("button") && !all.some((o) => o !== h && o.contains(h))).map((h) => h.parentElement);
    const cells = items.map((item) => {
      const question = document2.createElement("p");
      const button = item.querySelector(isArticle ? ".accordion-header button, h2 button, h3 button, h4 button, h5 button, h6 button" : "h3 button");
      const label = button.querySelector("span") || button;
      question.textContent = cleanText(label) || cleanText(button);
      const rich = item.querySelector(".rich-text-content") || (isArticle ? item.querySelector(".accordion-body") : null);
      const answer = rich ? copyAnswer(rich, document2) : [];
      return [question, answer.length ? answer : ""];
    });
    const heading = [...element.querySelectorAll("h1, h2, h3")].find((h) => !h.querySelector("button") && !accordion.contains(h));
    if (heading && cleanText(heading)) {
      const h = document2.createElement(heading.tagName.toLowerCase());
      h.textContent = cleanText(heading);
      element.before(h);
    }
    const block = WebImporter.Blocks.createBlock(document2, { name: "accordion-faq", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/bing-footnotes.js
  function clean6(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function absUrl5(url, document2) {
    if (!url) return "";
    if (url.startsWith("#")) return url;
    try {
      return new URL(url, document2.baseURI || "https://www.microsoft.com/").href;
    } catch (e) {
      return url;
    }
  }
  function inlineCopy(node, document2) {
    const clone = node.cloneNode(true);
    clone.querySelectorAll("script, style, svg, button").forEach((el) => el.remove());
    [...clone.querySelectorAll("*")].reverse().forEach((el) => {
      if (!/^(A|STRONG|B|EM|I|SUP|SUB|BR|U)$/.test(el.tagName)) el.replaceWith(...el.childNodes);
    });
    [clone, ...clone.querySelectorAll("*")].forEach((el) => {
      [...el.attributes].forEach((attr) => {
        if (attr.name !== "href") el.removeAttribute(attr.name);
      });
    });
    clone.querySelectorAll("a[href]").forEach((a) => a.setAttribute("href", absUrl5(a.getAttribute("href"), document2)));
    const walker = document2.createTreeWalker(clone, 4);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach((t) => {
      t.textContent = t.textContent.replace(/\s+/g, " ");
    });
    return [...clone.childNodes];
  }
  function trimEdges(input) {
    const holder = input[0] && input[0].ownerDocument ? input[0].ownerDocument.createElement("span") : null;
    let nodes = input;
    if (holder) {
      holder.append(...input);
      holder.normalize();
      nodes = [...holder.childNodes];
    }
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (first && first.nodeType === 3) first.textContent = first.textContent.replace(/^\s+/, "");
    if (last && last.nodeType === 3) last.textContent = last.textContent.replace(/\s+$/, "");
    return nodes;
  }
  function parse6(element, { document: document2 }) {
    const root = element.querySelector("section") || element;
    const content = [];
    const list = root.querySelector("ul, ol");
    [...root.querySelectorAll(":scope > div, :scope > p, :scope > span")].filter((el) => (!list || !el.contains(list)) && clean6(el.textContent)).forEach((el) => {
      const p = document2.createElement("p");
      p.append(...trimEdges(inlineCopy(el, document2)));
      content.push(p);
    });
    if (list) {
      const ul = document2.createElement("ul");
      [...list.querySelectorAll(":scope > li")].forEach((li) => {
        const item = document2.createElement("li");
        const marker = li.querySelector("a.superscript, sup");
        const n = marker ? clean6(marker.textContent).replace(/^\[|\]$/g, "") : "";
        const body = li.cloneNode(true);
        const bodyMarker = body.querySelector("a.superscript, sup");
        if (marker && bodyMarker) bodyMarker.remove();
        if (n) {
          const sup = document2.createElement("sup");
          sup.textContent = n;
          item.append(sup);
        }
        item.append(...trimEdges(inlineCopy(body, document2)));
        if (clean6(item.textContent)) ul.append(item);
      });
      if (ul.children.length) content.push(ul);
    }
    const cells = [[content.length ? content : ""]];
    const block = WebImporter.Blocks.createBlock(document2, { name: "bing-footnotes", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-mentioned.js
  function clean7(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function absUrl6(url, document2) {
    if (!url) return "";
    try {
      return new URL(url, document2.baseURI || "https://www.microsoft.com/").href;
    } catch (e) {
      return url;
    }
  }
  function imageSrc(img) {
    if (!img) return "";
    const src = (img.getAttribute("src") || "").trim();
    if (src && !/^data:/i.test(src)) return src;
    const lazy = img.getAttribute("data-src") || img.getAttribute("data-srcset") || img.getAttribute("srcset") || "";
    return lazy.split(",")[0].trim().split(/\s+/)[0] || "";
  }
  function parse7(element, { document: document2 }) {
    const cards = [...element.querySelectorAll(".card")].filter((c) => {
      const outer = c.parentElement.closest(".card");
      return !outer || outer === element || !element.contains(outer);
    });
    const cells = cards.map((card) => {
      let media = "";
      const img = card.querySelector("picture img, img");
      const src = imageSrc(img);
      if (src) {
        const picture = document2.createElement("picture");
        const out = document2.createElement("img");
        out.src = absUrl6(src, document2);
        out.alt = clean7(img.getAttribute("alt"));
        picture.append(out);
        media = picture;
      }
      const text = [];
      const headingEl = card.querySelector(".card-body h1, .card-body h2, .card-body h3, .card-body h4, .card-body h5, .card-body h6") || card.querySelector("h1, h2, h3, h4, h5, h6");
      if (headingEl && clean7(headingEl.textContent)) {
        const h = document2.createElement(headingEl.tagName.toLowerCase());
        h.textContent = clean7(headingEl.textContent);
        text.push(h);
      }
      card.querySelectorAll(".card-body p, .card-body > div:not(.link-group)").forEach((el) => {
        if (el.querySelector("a, h1, h2, h3, h4, h5, h6") || !clean7(el.textContent)) return;
        const p = document2.createElement("p");
        p.textContent = clean7(el.textContent);
        text.push(p);
      });
      const ctas = [...card.querySelectorAll(".link-group a[href], a.cta[href]")].filter((a, i, all) => all.indexOf(a) === i);
      let ctaLinks = ctas;
      if (!ctaLinks.length && card.getAttribute("data-target-uri")) {
        const a = document2.createElement("a");
        a.setAttribute("href", card.getAttribute("data-target-uri"));
        a.textContent = clean7(card.getAttribute("data-bi-ecn")) || "Learn more";
        ctaLinks = [a];
      }
      ctaLinks.forEach((a) => {
        const label = clean7(a.textContent);
        if (!label) return;
        const p = document2.createElement("p");
        const link = document2.createElement("a");
        link.href = absUrl6(a.getAttribute("href"), document2);
        link.textContent = label;
        p.append(link);
        text.push(p);
      });
      return [media, text.length ? text : ""];
    }).filter(([media, text]) => media || text);
    const block = WebImporter.Blocks.createBlock(document2, { name: "cards-mentioned", cells });
    element.replaceWith(block);
  }

  // tools/importer/article-categories.js
  var ARTICLE_CATEGORIES = {
    "12-inch-vs-13-inch-tablet-which-is-best": "choose-the-best",
    "5-reasons-to-upgrade-to-copilot-plus-pc": "choose-the-best",
    "8-best-surface-features-for-teachers": "choose-the-best",
    "a-laptop-for-everyone-on-your-list": "choose-the-best",
    "benefits-of-refurbished-surface-laptops": "choose-the-best",
    "benefits-of-touchscreen-computers": "choose-the-best",
    "benefits-using-surface-pro-flex-keyboard-with-2-in-1-pc": "choose-the-best",
    "best-2-in-1-laptops-for-2026": "choose-the-best",
    "best-accessories-for-cozy-desk-setup": "choose-the-best",
    "best-features-of-a-2-in-1-device": "choose-the-best",
    "best-laptops-a-buying-guide": "choose-the-best",
    "best-laptops-for-high-school-students": "choose-the-best",
    "best-laptops-for-home-chefs": "choose-the-best",
    "best-pc-features-for-vr-gaming": "choose-the-best",
    "best-surface-copilot-plus-pc-features-for-fashion": "choose-the-best",
    "best-surface-features-artists-designers": "choose-the-best",
    "best-surface-features-for-podcasting": "choose-the-best",
    "best-surface-features-for-programmers": "choose-the-best",
    "best-surface-laptop-features-writers": "choose-the-best",
    "best-surface-pro-features-for-gardeners": "choose-the-best",
    "best-tech-gift-ideas-for-dad": "choose-the-best",
    "buying-a-new-laptop-try-surface": "choose-the-best",
    "choose-surface-for-filmmaking": "choose-the-best",
    "choosing-the-best-mouse-for-surface": "choose-the-best",
    "copilot-plus-pcs-accessibility-features": "choose-the-best",
    "copilot-plus-pcs-unleash-the-power-of-ai": "choose-the-best",
    "difference-between-surface-laptop-vs-surface-pro": "choose-the-best",
    "differences-between-laptops-vs-notebooks": "choose-the-best",
    "digital-nomads-choose-surface-pro": "choose-the-best",
    "eight-signs-its-time-to-upgrade-your-computer": "choose-the-best",
    "environmentally-friendly-laptops": "choose-the-best",
    "flickering-laptop-screen": "choose-the-best",
    "gift-the-best-surface-accessories": "choose-the-best",
    "how-2-in-1-helps-your-dollar-go-further": "choose-the-best",
    "how-surface-slim-pen-was-designed": "choose-the-best",
    "how-to-choose-an-eco-friendly-computer": "choose-the-best",
    "how-to-choose-the-best-laptop-screen-size": "choose-the-best",
    "how-to-choose-the-right-processor": "choose-the-best",
    "how-to-pick-the-perfect-microsoft-surface-to-gift": "choose-the-best",
    "laptop-sound-not-working": "choose-the-best",
    "laptops-for-architecture-students": "choose-the-best",
    "laptops-for-computer-science-students": "choose-the-best",
    "laptops-for-engineering-students": "choose-the-best",
    "laptops-for-high-school-students": "choose-the-best",
    "laptops-for-nursing-students": "choose-the-best",
    "new-year-new-computer": "choose-the-best",
    "pc-tablets-vs-laptops-pros-and-cons": "choose-the-best",
    "power-of-color-surface-laptop-5": "choose-the-best",
    "score-best-deals-with-refurbished-surface": "choose-the-best",
    "seven-things-to-look-for-in-a-versatile-PC": "choose-the-best",
    "six-must-have-laptop-features-for-self-care": "choose-the-best",
    "surface-features-college-students": "choose-the-best",
    "surface-features-gaming-school": "choose-the-best",
    "surface-features-medical-students": "choose-the-best",
    "surface-for-your-major": "choose-the-best",
    "surface-laptop-7th-edition-vs-surface-laptop-5": "choose-the-best",
    "surface-laptop-for-cybersecurity-students": "choose-the-best",
    "surface-laptop-for-your-budget": "choose-the-best",
    "surface-laptop-studio-for-creatives": "choose-the-best",
    "surface-pro-11th-edition-vs-surface-pro-9": "choose-the-best",
    "surface-pro-8-vs-surface-pro-9": "choose-the-best",
    "surface-pro-a-comprehensive-guide": "choose-the-best",
    "surface-pro-the-best-2-in-1-laptop-for-students": "choose-the-best",
    "surface-sony-wh1000xm6-le-audio": "choose-the-best",
    "the-best-pc-features-for-digital-nomads": "choose-the-best",
    "the-best-surface-features-for-musicians": "choose-the-best",
    "the-best-time-to-buy-a-surface": "choose-the-best",
    "touchscreen-laptops-top-picks-for-work-and-entertainment": "choose-the-best",
    "usbc-powerful-wired-connections": "choose-the-best",
    "what-are-all-in-one-computers": "choose-the-best",
    "what-is-quantum-computing-and-benefits": "choose-the-best",
    "what-to-consider-when-choosing-an-all-in-one-computer": "choose-the-best",
    "what-to-do-if-your-laptop-mouse-isnt-working": "choose-the-best",
    "what-to-do-if-your-pc-camera-isnt-working": "choose-the-best",
    "what-to-look-for-in-a-new-computer": "choose-the-best",
    "whats-a-2-in-1-laptop": "choose-the-best",
    "whats-in-the-box-surface-laptop-5": "choose-the-best",
    "whats-in-the-box-surface-pro-9": "choose-the-best",
    "which-surface-laptop-is-best-for-you": "choose-the-best",
    "why-are-surface-copilot-plus-pcs-so-lightweight": "choose-the-best",
    "why-microsoft-surface-is-the-best-windows-device-experience": "choose-the-best",
    "why-surface-copilot-plus-pcs-fit-busy-lives": "choose-the-best",
    "what-is-snapdragon": "set-up",
    "touchscreen-laptop-with-pen-support-a-more-natural-way-to-work": "set-up",
    "a-laptop-buying-guide-compare-key-specs": "set-up",
    "getting-the-most-from-surface-pen": "set-up",
    "best-laptops-for-video-editing": "set-up",
    "build-a-mobile-office-with-your-laptop": "set-up",
    "laptop-battery-life-explained": "set-up",
    "laptop-setup-tips-for-new-students": "set-up",
    "how-to-keep-your-laptop-cool": "set-up",
    "how-to-set-up-child-account-on-your-windows-laptop": "set-up",
    "how-to-customize-the-windows-experience": "set-up",
    "ways-to-revamp-your-desktop": "set-up",
    "tips-for-making-pc-faster": "set-up",
    "how-to-keep-your-laptop-and-phone-synced": "set-up",
    "7-ideas-for-giving-your-computer-a-new-look": "set-up",
    "how-to-use-nearby-sharing": "set-up",
    "ways-to-personalize-your-surface-laptop": "set-up",
    "how-to-leverage-ai-virtual-meetings": "set-up",
    "what-is-wi-fi-7": "set-up",
    "how-to-move-files-from-macbook-to-windows-laptop": "set-up",
    "what-are-npus": "set-up",
    "what-is-the-average-lifespan-of-a-laptop": "set-up",
    "how-to-maintain-your-devices-battery-life": "set-up",
    "how-to-clean-computer-screen": "set-up",
    "what-is-5G-and-why-does-it-matter-for-your-device": "set-up",
    "how-to-clean-your-laptop-keyboard": "set-up",
    "how-to-maximize-your-pcs-storage": "set-up",
    "how-to-get-the-most-out-your-docking-station": "set-up",
    "how-to-use-a-split-screen": "set-up",
    "how-to-recycle-a-windows-laptop": "set-up",
    "how-to-build-your-ideal-laptop-gaming-setup": "set-up",
    "what-is-operating-system": "set-up",
    "best-accessories-for-a-productive-school-year": "set-up",
    "how-to-customize-your-laptop-for-school": "set-up",
    "choosing-between-touch-and-type": "set-up",
    "how-to-attach-and-use-your-surface-keyboard": "set-up",
    "how-to-choose-a-laptop-processor": "set-up",
    "tips-for-your-surface-pro-signature-keyboard": "set-up",
    "7-things-you-can-connect-to-your-laptop-USB-port": "set-up",
    "what-your-surface-colors-say-about-you": "set-up",
    "color-accuracy-in-surface-laptop-5": "set-up",
    "personal-budgeting-with-excel": "set-up",
    "how-to-reset-your-surface": "set-up",
    "how-to-save-up-to-buy-a-laptop-replacement": "set-up",
    "how-to-create-financial-plan-for-small-business": "set-up",
    "what-you-can-do-with-a-4k-monitor": "set-up",
    "how-to-use-a-desktop-replacement-laptop": "set-up",
    "surface-accessories-for-work-from-home-space": "set-up",
    "5-ways-to-use-a-surface-touchscreen": "set-up",
    "best-ways-to-configure-your-dual-monitor-desk-setup": "set-up",
    "the-right-processor-surface-device": "set-up",
    "surface-pro-unlocks-secrets-of-spanish-caves": "productive",
    "surface-pro-turns-crowds-into-creators-of-public-art": "productive",
    "bringing-shark-science-and-art-together-with-surface-pro": "productive",
    "get-the-most-out-of-ai-tablets": "productive",
    "how-large-screen-tablets-make-everyday-tasks-easier": "productive",
    "how-to-use-tablet-computers-in-2026": "productive",
    "best-drawing-tablets-for-designers-and-artists-why-surface-pro-stands-out": "productive",
    "how-to-choose-the-best-laptop-for-graphic-design": "productive",
    "benefits-of-using-laptop-with-a-stylus": "productive",
    "best-travel-laptops": "productive",
    "surface-study-hacks-and-organization-tools": "productive",
    "best-surface-laptops-for-hybrid-work": "productive",
    "best-laptop-for-travel": "productive",
    "creative-workflows-on-2-in-1-laptops": "productive",
    "how-artists-use-tablets-and-laptops": "productive",
    "why-laptop-battery-life-matters": "productive",
    "whats-a-great-laptop-for-photo-editing": "productive",
    "how-a-laptop-can-boost-online-learning": "productive",
    "how-to-connect-a-monitor-to-any-laptop": "productive",
    "top-features-for-remote-learning-success": "productive",
    "enhance-study-flow-with-dual-monitors": "productive",
    "boost-productivity-with-surface-and-ai": "productive",
    "productive-holiday-travel-surface-pro": "productive",
    "explore-surface-hub-3-collaboration": "productive",
    "maximize-battery-life-copilot-plus-PC-surface": "productive",
    "how-to-scan-using-your-2-in-1-pc": "productive",
    "how-to-take-better-notes-using-surface-pens": "productive",
    "hobbies-you-can-do-on-a-laptop": "productive",
    "improve-presentations-using-ai": "productive",
    "how-to-find-quick-data-insights-using-ai": "productive",
    "how-to-use-a-laptop-in-a-bright-environment": "productive",
    "how-to-start-learning-code": "productive",
    "how-to-fix-a-slow-laptop": "productive",
    "how-to-take-advantage-of-ambient-computing": "productive",
    "ergonomic-computing-tips": "productive",
    "how-to-type-faster-on-your-laptop": "productive",
    "how-to-record-a-podcast": "productive",
    "add-focus-music-to-windows-11-focus-sessions": "productive",
    "how-to-create-digital-art": "productive",
    "pen-and-paper-in-a-digital-age": "productive",
    "features-that-make-a-keyboard-comfortable-to-use": "productive",
    "digital-calligraphy": "productive",
    "why-get-a-2-in-1-laptop-with-5g": "productive",
    "using-accessibility-tools-with-your-surface": "productive",
    "tips-on-overcoming-video-conference-fatigue": "productive",
    "tips-for-getting-most-out-of-surface-pro": "productive",
    "making-the-most-out-of-surface-pen": "productive",
    "how-to-use-2-in-1-as-convertible-laptop": "productive",
    "how-to-create-shared-photo-album-on-laptop": "productive",
    "how-to-improve-your-productivity-with-apps": "productive",
    "surface-features-to-stay-connected-anywhere": "productive",
    "choose-surface-laptop-video-editing": "productive",
    "microsoft-pluton-the-heart-of-surface-security": "secure",
    "working-remote-securely-surface": "secure",
    "understanding-defender-on-surface": "secure",
    "Role-of-cybersecurity-Surface-devices": "secure",
    "what-is-phishing-attack": "secure",
    "what-is-an-online-scam": "secure",
    "what-is-spyware": "secure",
    "5-windows-cybersecurity-features-that-keep-your-data-safer": "secure",
    "all-about-firewalls-and-how-to-configure-yours": "secure",
    "the-unofficial-history-of-passwords": "secure",
    "does-windows-11-need-antivirus-on-laptops": "secure",
    "what-is-secure-boot": "secure",
    "how-to-change-your-surface-device-password": "secure",
    "how-to-update-drivers-on-your-surface-device": "secure",
    "top-five-security-features": "secure",
    "sports-movies-more-pc-viewing-tips": "play",
    "graphic-design-tips-for-laptop-users": "play",
    "expand-gaming-with-surface-dial": "play",
    "mix-music-with-surface-dial": "play",
    "how-to-screen-cast-to-tv": "play",
    "make-video-game-laptop": "play",
    "plan-road-trip-windows-maps": "play",
    "how-to-personalize-invitations-using-surface-pro-11th-edition": "play",
    "creative-ways-to-use-your-surface-studio-camera": "play",
    "how-to-become-a-content-creator": "play",
    "enhance-photos-with-ai": "play",
    "how-to-create-with-ai": "play",
    "top-seven-reasons-to-go-paperless": "play",
    "best-tech-accessories-for-mothers-day": "play",
    "how-to-game-on-the-go": "play",
    "show-your-pet-some-love-with-your-windows-11-computer": "play",
    "how-to-use-your-laptop-for-music-production": "play",
    "surface-slim-pen-2-everything-you-need-to-know": "play",
    "how-to-use-a-laptop-for-fashion-design": "play",
    "how-to-edit-music": "play",
    "benefits-of-2-in-1-gaming": "play",
    "creative-gift-wrapping-ideas": "play",
    "digital-painting-with-surface": "play",
    "how-to-watch-movies-with-friends-online": "play",
    "use-surface-excel-tracking-investments": "play",
    "devices-to-entertain-kids": "play",
    "best-2-in-1-pcs-for-reading": "play",
    "surface-pc-features-for-home-cooks": "play",
    "how-to-use-family-sharing-between-laptops-and-pcs": "play",
    "best-surface-features-for-photography": "play",
    "best-lightweight-surface-for-traveling": "play"
  };
  var article_categories_default = ARTICLE_CATEGORIES;

  // tools/importer/do-more-categories.js
  var HUB_PATH = "/en-us/surface/do-more-with-surface";
  var ARTICLE_REDIRECTS = {
    "advantages-of-copilot-plus-pcs": "why-microsoft-surface-is-the-best-windows-device-experience"
  };
  var MIGRATED_ARTICLES = new Set(Object.keys(article_categories_default).map((k) => k.toLowerCase()));
  function localizeArticleUrl(href) {
    let url;
    try {
      url = new URL(href, "https://www.microsoft.com");
    } catch (e) {
      return href;
    }
    if (!/(^|\.)microsoft\.com$/.test(url.hostname)) return href;
    const m = url.pathname.replace(/\/$/, "").match(/^\/en-us\/surface\/do-more-with-surface\/([^/]+)$/i);
    if (!m) return href;
    let slug = m[1].toLowerCase();
    if (ARTICLE_REDIRECTS[slug]) slug = ARTICLE_REDIRECTS[slug];
    if (!MIGRATED_ARTICLES.has(slug)) return href;
    return `${HUB_PATH}/${slug}${url.hash}`;
  }

  // tools/importer/parsers/material-cards.js
  function clean8(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function absUrl7(url, document2) {
    if (!url) return "";
    try {
      return new URL(url, document2.baseURI || "https://www.microsoft.com/").href;
    } catch (e) {
      return url;
    }
  }
  function firstFromSrcset(srcset) {
    var _a;
    return ((_a = (srcset || "").split(",").map((s) => s.trim()).filter(Boolean)[0]) == null ? void 0 : _a.split(/\s+/)[0]) || "";
  }
  function imageSrc2(card) {
    var _a;
    const img = card.querySelector("picture img, img");
    let src = img ? (img.getAttribute("src") || "").trim() : "";
    if (!src || /^data:/i.test(src)) {
      src = img && (img.getAttribute("data-src") || firstFromSrcset(img.getAttribute("data-srcset"))) || firstFromSrcset((_a = card.querySelector("picture source")) == null ? void 0 : _a.getAttribute("srcset")) || "";
    }
    return { src, alt: img ? clean8(img.getAttribute("alt")) : "" };
  }
  function parse8(element, { document: document2 }) {
    const cards = [...element.querySelectorAll(".card")].filter((c) => {
      const outer = c.parentElement.closest(".card");
      return !outer || outer === element || !element.contains(outer);
    });
    const cells = cards.map((card) => {
      let media = "";
      const { src, alt } = imageSrc2(card);
      if (src) {
        const picture = document2.createElement("picture");
        const img = document2.createElement("img");
        img.src = absUrl7(src, document2);
        img.alt = alt;
        picture.append(img);
        media = picture;
      }
      const text = [];
      const body = card.querySelector(".card-body") || card;
      const headingEl = body.querySelector("h1, h2, h3, h4, h5, h6");
      if (headingEl && clean8(headingEl.textContent)) {
        const h = document2.createElement(headingEl.tagName.toLowerCase());
        h.textContent = clean8(headingEl.textContent);
        text.push(h);
      }
      [...body.querySelectorAll("p, div")].filter((el) => !el.querySelector("p, div, h1, h2, h3, h4, h5, h6") && !el.closest(".link-group")).filter((el) => !headingEl || !headingEl.contains(el)).forEach((el) => {
        if (!clean8(el.textContent)) return;
        const p = document2.createElement("p");
        p.textContent = clean8(el.textContent);
        text.push(p);
      });
      let ctas = [...card.querySelectorAll(".card-footer a[href], .link-group a[href]")].filter((a, i, all) => all.indexOf(a) === i && clean8(a.textContent));
      if (!ctas.length && card.getAttribute("data-target-uri")) {
        const a = document2.createElement("a");
        a.setAttribute("href", card.getAttribute("data-target-uri"));
        a.textContent = clean8(card.getAttribute("data-bi-ecn")) || "Learn more";
        ctas = [a];
      }
      ctas.forEach((a) => {
        const p = document2.createElement("p");
        const link = document2.createElement("a");
        link.href = localizeArticleUrl(absUrl7(a.getAttribute("href"), document2));
        link.textContent = clean8(a.textContent);
        p.append(link);
        text.push(p);
      });
      return [media, text.length ? text : ""];
    }).filter(([media, text]) => media || text);
    const block = WebImporter.Blocks.createBlock(document2, { name: "material-cards", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/social-follow.js
  function clean9(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function parse9(element, { document: document2 }) {
    const source = element.querySelector('a[href^="#"]') || element.querySelector("a[href]");
    const p = document2.createElement("p");
    const a = document2.createElement("a");
    const href = source ? source.getAttribute("href") : "";
    a.setAttribute("href", href && href.startsWith("#") ? href : "#page-top");
    a.textContent = source && (clean9(source.textContent) || clean9(source.getAttribute("aria-label"))) || "Back to top";
    p.append(a);
    const cells = [[p]];
    const block = WebImporter.Blocks.createBlock(document2, { name: "social-follow", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/newsletter-banner.js
  var clean10 = (t) => (t || "").replace(/\s+/g, " ").trim();
  function lazySrc(img) {
    if (!img) return "";
    const src = img.getAttribute("data-src") || img.getAttribute("src") || "";
    const srcset = img.getAttribute("data-srcset") || img.getAttribute("srcset") || "";
    const pick = src && !src.endsWith("/") ? src : srcset.split(/\s+/)[0];
    return pick ? encodeURI(decodeURI(pick)) : "";
  }
  function parse10(element, { document: document2 }) {
    const imgSrc = element.querySelector(".interactivehero-media img, picture img, img");
    const media = [];
    const url = lazySrc(imgSrc);
    if (url) {
      const img = document2.createElement("img");
      img.src = url;
      img.alt = imgSrc.getAttribute("alt") || "";
      media.push(img);
    }
    const body = [];
    const heading = element.querySelector(".heading h1, .heading h2, .heading h3, .heading h4, h2, h3, h4");
    if (heading) {
      const h = document2.createElement("h3");
      h.textContent = clean10(heading.textContent);
      body.push(h);
    }
    element.querySelectorAll(".tab-pivot-description p, .tab-pivot-description").forEach((d) => {
      if (d.tagName !== "P" && d.querySelector("p")) return;
      const text = clean10(d.textContent);
      if (!text) return;
      const p = document2.createElement("p");
      p.textContent = text;
      body.push(p);
    });
    const cta = element.querySelector(".link-group a[href], a.btn[href]");
    if (cta) {
      let href = cta.getAttribute("href") || "";
      if (href.startsWith("#")) {
        const modal = document2.getElementById(href.slice(1));
        const frame = modal && modal.querySelector("iframe[src]");
        if (frame) href = frame.getAttribute("src");
        const component = modal && (modal.closest(".modal-component") || modal);
        if (component && !component.contains(element)) component.remove();
      }
      const p = document2.createElement("p");
      const a = document2.createElement("a");
      a.href = href;
      a.textContent = clean10(cta.textContent) || clean10(cta.getAttribute("aria-label"));
      p.append(a);
      body.push(p);
    }
    const block = WebImporter.Blocks.createBlock(document2, { name: "newsletter-banner", cells: [[media.length ? media : "", body]] });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-profile.js
  var clean11 = (t) => (t || "").replace(/\s+/g, " ").trim();
  function portraitSrc(card) {
    const img = card.querySelector("picture img, img");
    const candidates = [
      img && img.getAttribute("data-src"),
      ...[...card.querySelectorAll("picture source")].map((s) => (s.getAttribute("data-srcset") || s.getAttribute("srcset") || "").split(/\s+/)[0]),
      img && img.getAttribute("src")
    ].filter((u) => u && /^https?:/.test(u) && !u.endsWith("/"));
    return candidates[0] ? encodeURI(decodeURI(candidates[0])) : "";
  }
  function parse11(element, { document: document2 }) {
    const cells = [];
    element.querySelectorAll(".custom-card-bg").forEach((card) => {
      const nameEl = card.querySelector(".card-eyebrow h1, .card-eyebrow h2, .card-eyebrow h3, .card-eyebrow h4, h3, h4");
      const name = clean11(nameEl && nameEl.textContent);
      const src = portraitSrc(card);
      let media = "";
      if (src) {
        const img = document2.createElement("img");
        img.src = src;
        img.alt = name || card.querySelector("img") && card.querySelector("img").getAttribute("alt") || "";
        media = [img];
      }
      const body = [];
      if (name) {
        const h3 = document2.createElement("h3");
        h3.textContent = name;
        body.push(h3);
      }
      card.querySelectorAll(".card-content-inner > p, .card-content-inner p").forEach((p) => {
        const text = clean11(p.textContent);
        if (!text || body.some((b) => b.textContent === text)) return;
        const out = document2.createElement("p");
        out.textContent = text;
        body.push(out);
      });
      card.querySelectorAll(".link-group a[href]").forEach((a) => {
        const p = document2.createElement("p");
        const link = document2.createElement("a");
        link.href = a.getAttribute("href");
        link.textContent = clean11(a.textContent) || clean11(a.getAttribute("aria-label"));
        p.append(link);
        body.push(p);
      });
      if (media || body.length) cells.push([media, body]);
    });
    const block = WebImporter.Blocks.createBlock(document2, { name: "cards-profile", cells });
    element.replaceWith(block);
  }

  // tools/importer/transformers/article-cleanup.js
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
  var PLACEHOLDER_SRC = /^(data:|about:blank)|(^|\/)(blank|spacer|placeholder|transparent|pixel)\.(gif|png|svg)/i;
  function firstFromSrcset2(srcset) {
    if (!srcset) return "";
    const first = srcset.split(",").map((s) => s.trim()).filter(Boolean)[0] || "";
    return first.split(/\s+/)[0] || "";
  }
  function resolveLazyImages(root) {
    root.querySelectorAll("img").forEach((img) => {
      const src = (img.getAttribute("src") || "").trim();
      if (src && !PLACEHOLDER_SRC.test(src)) {
        img.removeAttribute("loading");
        return;
      }
      let real = (img.getAttribute("data-src") || img.getAttribute("data-lazy-src") || img.getAttribute("data-original") || "").trim();
      if (!real) real = firstFromSrcset2(img.getAttribute("data-srcset"));
      if (!real) real = firstFromSrcset2(img.getAttribute("srcset"));
      if (!real) {
        const picture = img.closest("picture");
        if (picture) {
          const source = [...picture.querySelectorAll("source")].find((s) => firstFromSrcset2(s.getAttribute("srcset") || s.getAttribute("data-srcset")));
          if (source) real = firstFromSrcset2(source.getAttribute("srcset") || source.getAttribute("data-srcset"));
        }
      }
      if (real) img.setAttribute("src", real);
      ["data-src", "data-lazy-src", "data-original", "data-srcset", "loading"].forEach((a) => img.removeAttribute(a));
    });
  }
  var HEADING_SPAN = "span.h2, span.h3, span.h4";
  function headingLevel(el) {
    const m = (el.getAttribute("class") || "").match(/(^|\s)h([2-4])(\s|$)/);
    return m ? m[2] : null;
  }
  function convertSubheadings(root, doc) {
    root.querySelectorAll(".richtext").forEach((rt) => {
      rt.querySelectorAll(HEADING_SPAN).forEach((span) => {
        const level = headingLevel(span);
        if (!level || !span.textContent.trim()) return;
        const p = span.parentElement;
        const h = doc.createElement(`h${level}`);
        h.innerHTML = span.innerHTML.trim();
        if (p && p.tagName === "P" && p.textContent.trim() === span.textContent.trim()) {
          p.replaceWith(h);
        } else if (p && p.tagName !== "P") {
          span.replaceWith(h);
        }
      });
      rt.querySelectorAll("p.h2, p.h3, p.h4").forEach((p) => {
        const level = headingLevel(p);
        if (!level || !p.textContent.trim()) return;
        const h = doc.createElement(`h${level}`);
        h.innerHTML = p.innerHTML.trim();
        p.replaceWith(h);
      });
    });
  }
  function rewriteFootnoteRefs(root, doc) {
    root.querySelectorAll("sup").forEach((sup) => {
      if (sup.closest(".footnotes-component")) return;
      const a = sup.querySelector('a[href^="#sup"]');
      if (!a) return;
      const n = (a.getAttribute("href").match(/^#sup(\d+)$/) || [])[1];
      if (!n) return;
      const link = doc.createElement("a");
      link.setAttribute("href", `#footnote-${n}`);
      const s = doc.createElement("sup");
      s.textContent = a.textContent.trim() || n;
      link.append(s);
      sup.replaceWith(link);
    });
  }
  function transform(hookName, element, payload) {
    const doc = element.ownerDocument || payload && payload.document || document;
    if (hookName === "beforeTransform") {
      removeAll(element, [
        ".universalheader",
        "uhf-header",
        "a.uhf-skip-link",
        "uhf-cookie-banner",
        "#msccBannerV2",
        ".meControl-configInfo",
        ".userInfo-config",
        ".universalfooter",
        "uhf-footer",
        "#uhf-footer",
        "#customFeatureControl",
        ".oneds-config",
        "iframe#cascadeauthsso",
        "#ClickTaleDiv",
        "span.geo-info",
        "#msChatContainer",
        "#storeassistantroot"
      ]);
      [...element.querySelectorAll(":scope > span, body > span")].filter((s) => /^\s*This is the Trace Id/i.test(s.textContent)).forEach((s) => s.remove());
      removeAll(element, [
        ".schemamarkup",
        "#SchemaMarkup",
        "#primaryArea .feature.d-none"
      ]);
      element.querySelectorAll("#primaryArea .responsivegrid.col-md-2").forEach((col) => {
        col.querySelectorAll(".link-group").forEach((lg) => {
          if (!lg.textContent.trim() && !lg.querySelector("img, picture, video, iframe")) lg.remove();
        });
        if (!col.textContent.trim() && !col.querySelector("img, picture, video, iframe")) col.remove();
      });
      resolveLazyImages(element);
      convertSubheadings(element, doc);
      rewriteFootnoteRefs(element, doc);
      removeAll(element, ["script", "style", "noscript", "link"]);
    }
    if (hookName === "afterTransform") {
      removeAll(element, ["script", "style", "noscript", "link"]);
      removeAll(element, [".modal-component", ".areaheading.dynamic-price-container:empty"]);
      element.querySelectorAll("*").forEach((el) => {
        [...el.attributes].forEach((attr) => {
          const n = attr.name;
          if (n.startsWith("data-bi-") || n.startsWith("data-m") || n === "onclick") {
            el.removeAttribute(n);
          }
        });
      });
    }
  }

  // tools/importer/transformers/article-sections.js
  var MARKER = "data-excat-section-id";
  function manualHas(root, selector) {
    let m = selector.match(/^(.*):not\(:has\((.+)\)\)$/);
    if (m) {
      return [...root.querySelectorAll(m[1])].filter((el) => !el.querySelector(m[2]));
    }
    m = selector.match(/^(.*):has\((.+)\)$/);
    if (m) {
      return [...root.querySelectorAll(m[1])].filter((el) => el.querySelector(m[2]));
    }
    return [];
  }
  function findSectionElement(root, section) {
    const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
    for (const sel of selectors) {
      if (!sel) continue;
      let el = null;
      try {
        el = root.querySelector(sel);
      } catch (e) {
        [el] = manualHas(root, sel);
      }
      if (el) return el;
    }
    return null;
  }
  function transform2(hookName, element, payload) {
    const template = payload && payload.template;
    const sections = template && Array.isArray(template.sections) ? template.sections : [];
    if (sections.length < 2) return;
    const doc = element.ownerDocument || payload.document;
    if (hookName === "beforeTransform") {
      const resolved = sections.map((s) => findSectionElement(element, s));
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const el = resolved[i];
        if (!el || !el.parentNode) continue;
        const isFirst = i === 0;
        if (isFirst && !sections[i].style) continue;
        const hr = doc.createElement("hr");
        hr.setAttribute(MARKER, sections[i].id);
        el.parentNode.insertBefore(hr, el);
        if (!isFirst) {
          el.setAttribute(`${MARKER}-el`, sections[i].id);
        }
      }
    }
    if (hookName === "afterTransform") {
      const markers = [...element.querySelectorAll(`hr[${MARKER}]`)];
      const markerById = {};
      markers.forEach((hr) => {
        markerById[hr.getAttribute(MARKER)] = hr;
      });
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        if (!section.style) continue;
        const block = WebImporter.Blocks.createBlock(doc, {
          name: "Section Metadata",
          cells: { style: section.style }
        });
        let nextMarker = null;
        for (let j = i + 1; j < sections.length; j += 1) {
          if (markerById[sections[j].id]) {
            nextMarker = markerById[sections[j].id];
            break;
          }
        }
        if (nextMarker && nextMarker.parentNode) {
          nextMarker.parentNode.insertBefore(block, nextMarker);
          continue;
        }
        const surviving = element.querySelector(`[${MARKER}-el="${section.id}"]`);
        const own = markerById[section.id];
        if (surviving && surviving.parentNode) {
          surviving.after(block);
        } else if (own && own.parentNode) {
          own.parentNode.appendChild(block);
        }
      }
      const first = sections[0];
      if (first && markerById[first.id] && markerById[first.id].parentNode) {
        markerById[first.id].remove();
      }
      element.querySelectorAll(`[${MARKER}]`).forEach((el) => el.removeAttribute(MARKER));
      element.querySelectorAll(`[${MARKER}-el]`).forEach((el) => el.removeAttribute(`${MARKER}-el`));
    }
  }

  // tools/importer/import-article.js
  var PAGE_TEMPLATE = {
    "name": "article",
    "description": "Do more with Surface article: hero image or video, breadcrumb, date, H1, share rail, optional In-this-article box, rich-text body, optional FAQ accordion, footnotes, Mentioned-in-this-article product cards, Related topics / You may also like cards, back to top; long-form stories add an MSFT:FWD newsletter banner and contributor profile cards",
    "representativeUrl": "https://www.microsoft.com/en-us/surface/do-more-with-surface/which-surface-laptop-is-best-for-you",
    "urlPattern": "https://www.microsoft.com/en-us/surface/do-more-with-surface/*",
    "urls": [
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/12-inch-vs-13-inch-tablet-which-is-best",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/5-reasons-to-upgrade-to-copilot-plus-pc",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/8-best-surface-features-for-teachers",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/a-laptop-for-everyone-on-your-list",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/benefits-of-refurbished-surface-laptops",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/benefits-of-touchscreen-computers",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/benefits-using-surface-pro-flex-keyboard-with-2-in-1-pc",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-2-in-1-laptops-for-2026",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-accessories-for-cozy-desk-setup",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-features-of-a-2-in-1-device",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-laptops-a-buying-guide",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-laptops-for-high-school-students",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-laptops-for-home-chefs",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-pc-features-for-vr-gaming",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-surface-copilot-plus-pc-features-for-fashion",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-surface-features-artists-designers",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-surface-features-for-podcasting",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-surface-features-for-programmers",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-surface-laptop-features-writers",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-surface-pro-features-for-gardeners",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-tech-gift-ideas-for-dad",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/buying-a-new-laptop-try-surface",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/choose-surface-for-filmmaking",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/choosing-the-best-mouse-for-surface",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/copilot-plus-pcs-accessibility-features",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/copilot-plus-pcs-unleash-the-power-of-ai",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/difference-between-surface-laptop-vs-surface-pro",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/differences-between-laptops-vs-notebooks",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/digital-nomads-choose-surface-pro",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/eight-signs-its-time-to-upgrade-your-computer",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/environmentally-friendly-laptops",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/flickering-laptop-screen",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/gift-the-best-surface-accessories",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-2-in-1-helps-your-dollar-go-further",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-surface-slim-pen-was-designed",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-choose-an-eco-friendly-computer",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-choose-the-best-laptop-screen-size",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-choose-the-right-processor",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-pick-the-perfect-microsoft-surface-to-gift",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/laptop-sound-not-working",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/laptops-for-architecture-students",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/laptops-for-computer-science-students",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/laptops-for-engineering-students",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/laptops-for-high-school-students",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/laptops-for-nursing-students",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/new-year-new-computer",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/pc-tablets-vs-laptops-pros-and-cons",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/power-of-color-surface-laptop-5",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/score-best-deals-with-refurbished-surface",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/seven-things-to-look-for-in-a-versatile-PC",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/six-must-have-laptop-features-for-self-care",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-features-college-students",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-features-gaming-school",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-features-medical-students",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-for-your-major",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-laptop-7th-edition-vs-surface-laptop-5",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-laptop-for-cybersecurity-students",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-laptop-for-your-budget",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-laptop-studio-for-creatives",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-pro-11th-edition-vs-surface-pro-9",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-pro-8-vs-surface-pro-9",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-pro-a-comprehensive-guide",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-pro-the-best-2-in-1-laptop-for-students",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-sony-wh1000xm6-le-audio",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/the-best-pc-features-for-digital-nomads",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/the-best-surface-features-for-musicians",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/the-best-time-to-buy-a-surface",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/touchscreen-laptops-top-picks-for-work-and-entertainment",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/usbc-powerful-wired-connections",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-are-all-in-one-computers",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-is-quantum-computing-and-benefits",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-to-consider-when-choosing-an-all-in-one-computer",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-to-do-if-your-laptop-mouse-isnt-working",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-to-do-if-your-pc-camera-isnt-working",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-to-look-for-in-a-new-computer",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/whats-a-2-in-1-laptop",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/whats-in-the-box-surface-laptop-5",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/whats-in-the-box-surface-pro-9",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/which-surface-laptop-is-best-for-you",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/why-are-surface-copilot-plus-pcs-so-lightweight",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/why-microsoft-surface-is-the-best-windows-device-experience",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/why-surface-copilot-plus-pcs-fit-busy-lives",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-is-snapdragon",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/touchscreen-laptop-with-pen-support-a-more-natural-way-to-work",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/a-laptop-buying-guide-compare-key-specs",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/getting-the-most-from-surface-pen",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-laptops-for-video-editing",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/build-a-mobile-office-with-your-laptop",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/laptop-battery-life-explained",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/laptop-setup-tips-for-new-students",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-keep-your-laptop-cool",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-set-up-child-account-on-your-windows-laptop",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-customize-the-windows-experience",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/ways-to-revamp-your-desktop",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/tips-for-making-pc-faster",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-keep-your-laptop-and-phone-synced",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/7-ideas-for-giving-your-computer-a-new-look",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-use-nearby-sharing",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/ways-to-personalize-your-surface-laptop",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-leverage-ai-virtual-meetings",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-is-wi-fi-7",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-move-files-from-macbook-to-windows-laptop",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-are-npus",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-is-the-average-lifespan-of-a-laptop",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-maintain-your-devices-battery-life",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-clean-computer-screen",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-is-5G-and-why-does-it-matter-for-your-device",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-clean-your-laptop-keyboard",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-maximize-your-pcs-storage",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-get-the-most-out-your-docking-station",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-use-a-split-screen",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-recycle-a-windows-laptop",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-build-your-ideal-laptop-gaming-setup",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-is-operating-system",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-accessories-for-a-productive-school-year",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-customize-your-laptop-for-school",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/choosing-between-touch-and-type",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-attach-and-use-your-surface-keyboard",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-choose-a-laptop-processor",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/tips-for-your-surface-pro-signature-keyboard",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/7-things-you-can-connect-to-your-laptop-USB-port",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-your-surface-colors-say-about-you",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/color-accuracy-in-surface-laptop-5",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/personal-budgeting-with-excel",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-reset-your-surface",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-save-up-to-buy-a-laptop-replacement",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-create-financial-plan-for-small-business",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/what-you-can-do-with-a-4k-monitor",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/how-to-use-a-desktop-replacement-laptop",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/surface-accessories-for-work-from-home-space",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/5-ways-to-use-a-surface-touchscreen",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/best-ways-to-configure-your-dual-monitor-desk-setup",
      "https://www.microsoft.com/en-us/surface/do-more-with-surface/the-right-processor-surface-device"
    ],
    "blocks": [
      {
        "name": "video-poster",
        "instances": [
          ".cascade-media-player"
        ]
      },
      {
        "name": "breadcrumb",
        "instances": [
          ".breadcrumb.aem-GridColumn",
          "nav.cmp-breadcrumb"
        ]
      },
      {
        "name": "follow-share",
        "instances": [
          ".stickysocial"
        ]
      },
      {
        "name": "info-list",
        "instances": [
          ".infolist"
        ]
      },
      {
        "name": "accordion-faq",
        "instances": [
          ".accordion-component"
        ]
      },
      {
        "name": "newsletter-banner",
        "instances": [
          ".interactivehero"
        ]
      },
      {
        "name": "cards-profile",
        "instances": [
          ".adaptablegrid"
        ]
      },
      {
        "name": "bing-footnotes",
        "instances": [
          ".footnotes-component"
        ]
      },
      {
        "name": "cards-mentioned",
        "instances": [
          "#primaryArea .responsivegrid.container .content-card"
        ]
      },
      {
        "name": "material-cards",
        "instances": [
          "#primaryArea .responsivegrid.bg-gray-100 .content-card"
        ]
      },
      {
        "name": "social-follow",
        "instances": [
          ".back-to-top-button"
        ]
      }
    ],
    "sections": [
      {
        "id": "s1",
        "name": "Article",
        "selector": [
          "#primaryArea .responsivegrid.container.aem-GridColumn--default--12"
        ],
        "style": null,
        "blocks": [
          "video-poster",
          "breadcrumb",
          "follow-share",
          "info-list",
          "accordion-faq",
          "bing-footnotes",
          "cards-mentioned",
          "newsletter-banner",
          "cards-profile"
        ],
        "defaultContent": [
          ".image.aem-GridColumn",
          ".richtext",
          ".heading"
        ]
      },
      {
        "id": "s2",
        "name": "Related articles",
        "selector": [
          "#primaryArea .responsivegrid.bg-gray-100"
        ],
        "style": "light-grey",
        "blocks": [
          "material-cards",
          "social-follow"
        ],
        "defaultContent": [
          ".heading"
        ]
      }
    ]
  };
  var EXTRA_METADATA = { nav: "/nav-surface", pagetype: "article" };
  function articleCategory(originalURL) {
    const slug = new URL(originalURL).pathname.replace(/\/$/, "").split("/").pop();
    return article_categories_default[slug] || article_categories_default[slug.toLowerCase()] || "";
  }
  var parsers = {
    "video-poster": parse,
    "breadcrumb": parse2,
    "follow-share": parse3,
    "info-list": parse4,
    "accordion-faq": parse5,
    "bing-footnotes": parse6,
    "cards-mentioned": parse7,
    "material-cards": parse8,
    "social-follow": parse9,
    "newsletter-banner": parse10,
    "cards-profile": parse11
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
  var import_article_default = {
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
      const meta = __spreadValues(__spreadValues({}, WebImporter.Blocks.getMetadata(document2)), EXTRA_METADATA);
      const category = articleCategory(params.originalURL);
      if (category) meta.articlecategory = category;
      main.append(WebImporter.Blocks.getMetadataBlock(document2, meta));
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
  return __toCommonJS(import_article_exports);
})();
