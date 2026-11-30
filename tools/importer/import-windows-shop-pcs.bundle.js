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
  var __async = (__this, __arguments, generator) => {
    return new Promise((resolve, reject) => {
      var fulfilled = (value) => {
        try {
          step(generator.next(value));
        } catch (e) {
          reject(e);
        }
      };
      var rejected = (value) => {
        try {
          step(generator.throw(value));
        } catch (e) {
          reject(e);
        }
      };
      var step = (x) => x.done ? resolve(x.value) : Promise.resolve(x.value).then(fulfilled, rejected);
      step((generator = generator.apply(__this, __arguments)).next());
    });
  };

  // tools/importer/import-windows-shop-pcs.js
  var import_windows_shop_pcs_exports = {};
  __export(import_windows_shop_pcs_exports, {
    default: () => import_windows_shop_pcs_default
  });

  // tools/importer/parsers/hero-split-video.js
  var INLINE = /^(A|STRONG|B|EM|I|SUP|SUB|BR|U)$/;
  var BLOCKS = /^(P|UL|OL|LI|H[1-6]|TABLE|THEAD|TBODY|TR|TD|TH)$/;
  function clean(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function absUrl(url, document) {
    if (!url) return "";
    if (url.startsWith("#")) return url;
    try {
      return new URL(url, document.baseURI && !document.baseURI.startsWith("about:") ? document.baseURI : "https://www.microsoft.com/").href;
    } catch (e) {
      return url;
    }
  }
  function textOnce(el) {
    if (!el) return "";
    const sr = el.querySelector(".sr-only");
    if (sr && clean(sr.textContent)) return clean(sr.textContent);
    const clone = el.cloneNode(true);
    clone.querySelectorAll('[aria-hidden="true"], [data-split], .st-line, .st-word, sup, button, svg, script, style').forEach((n) => n.remove());
    return clean(clone.textContent) || clean(el.textContent);
  }
  function footnoteRef(sup, document) {
    const a = sup.querySelector("a[href]");
    const n = clean((a || sup).textContent);
    if (!n) return null;
    const out = document.createElement("sup");
    if (a) {
      const link = document.createElement("a");
      const href = a.getAttribute("href") || "";
      link.href = href.startsWith("#") ? href : `#footnote-${n}`;
      link.textContent = n;
      out.append(link);
    } else {
      out.textContent = n;
    }
    return out;
  }
  function richCopy(node, document, block = false) {
    const clone = node.cloneNode(true);
    clone.querySelectorAll('button, svg, script, style, video, noscript, [data-split], .st-line, [aria-hidden="true"]').forEach((el) => el.remove());
    clone.querySelectorAll("sup").forEach((sup) => {
      const ref = footnoteRef(sup, document);
      if (ref) sup.replaceWith(ref);
      else sup.remove();
    });
    [...clone.querySelectorAll("*")].reverse().forEach((el) => {
      if (el.closest("sup") && el.tagName !== "SUP" && el.tagName !== "A") {
        el.replaceWith(...el.childNodes);
        return;
      }
      const keep = INLINE.test(el.tagName) || block && BLOCKS.test(el.tagName);
      if (!keep) el.replaceWith(...el.childNodes);
    });
    [clone, ...clone.querySelectorAll("*")].forEach((el) => {
      [...el.attributes].forEach((attr) => {
        if (attr.name !== "href") el.removeAttribute(attr.name);
      });
    });
    clone.querySelectorAll("a[href]").forEach((a) => a.setAttribute("href", absUrl(a.getAttribute("href"), document)));
    if (block) {
      clone.querySelectorAll("li > p").forEach((p) => {
        if (p.previousSibling) p.before(document.createTextNode(" "));
        p.replaceWith(...p.childNodes);
      });
    }
    clone.normalize();
    const walker = document.createTreeWalker(clone, 4);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach((t) => {
      t.textContent = t.textContent.replace(/\s+/g, " ");
    });
    return clone;
  }
  function trimNodes(parent) {
    const first = parent.firstChild;
    const last = parent.lastChild;
    if (first && first.nodeType === 3) first.textContent = first.textContent.replace(/^\s+/, "");
    if (last && last.nodeType === 3) last.textContent = last.textContent.replace(/\s+$/, "");
    return parent;
  }
  function inlineAs(tag, node, document) {
    const el = document.createElement(tag);
    el.append(...richCopy(node, document, false).childNodes);
    trimNodes(el);
    return el;
  }
  function image(img, document) {
    if (!img) return null;
    const out = document.createElement("img");
    const src = img.getAttribute("src") || img.getAttribute("data-src") || (img.getAttribute("srcset") || "").split(/\s+/)[0];
    if (!src) return null;
    out.src = absUrl(src, document);
    out.alt = clean(img.getAttribute("alt"));
    return out;
  }
  function videoUrl(root, document) {
    const own = root.matches && root.matches("[data-excat-video]") ? root : null;
    const holder = own || root.querySelector("[data-excat-video]");
    if (holder) return absUrl(holder.getAttribute("data-excat-video"), document);
    const source = root.querySelector("video source[src], video[src]");
    if (source) return absUrl(source.getAttribute("src"), document);
    for (const script of root.querySelectorAll('script[type="application/ld+json"]')) {
      try {
        const data = JSON.parse(script.textContent);
        if (data && data.contentUrl) return absUrl(data.contentUrl, document);
      } catch (e) {
      }
    }
    const m = (root.innerHTML || "").match(/https?:\/\/[^"'\s)]+?\.(mp4|webm)\b/i);
    return m ? m[0] : "";
  }
  function videoLink(src, document) {
    const p = document.createElement("p");
    const a = document.createElement("a");
    a.href = src;
    a.textContent = src;
    p.append(a);
    return p;
  }
  function parse(element, { document }) {
    const media = [];
    const poster = image(element.querySelector("picture img, img"), document);
    if (poster) {
      const p = document.createElement("p");
      p.append(poster);
      media.push(p);
    }
    const src = videoUrl(element, document);
    if (src) media.push(videoLink(src, document));
    const heading = element.querySelector("h1, h2");
    const textRoot = heading && heading.closest(".flex-col") || element;
    const text = [];
    const seen = /* @__PURE__ */ new Set();
    [...textRoot.querySelectorAll("h1, h2, h3, p")].forEach((el) => {
      if (el.closest('button, [aria-hidden="true"], [data-excat-key-highlights]')) return;
      if ([...seen].some((s) => s.contains(el))) return;
      seen.add(el);
      if (/^H[1-6]$/.test(el.tagName)) {
        const h = document.createElement(el === heading ? "h1" : el.tagName.toLowerCase());
        h.textContent = textOnce(el);
        if (h.textContent) text.push(h);
      } else {
        const p = inlineAs("p", el, document);
        if (clean(p.textContent)) text.push(p);
      }
    });
    const cells = [];
    if (media.length) cells.push([media]);
    cells.push([text.length ? text : ""]);
    const block = WebImporter.Blocks.createBlock(document, { name: "hero-split-video", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/filter-bar.js
  var clean2 = (t) => (t || "").replace(/\s+/g, " ").trim();
  var MATCH_ALL = ["primaryUse", "feature", "primary use", "features"];
  function fromDom(element) {
    return [...element.querySelectorAll("button")].filter((b) => !b.closest('[id$="-filterbar-panel"]') && clean2(b.textContent)).map((b) => {
      let label = clean2(b.textContent).replace(/\(\s*\d+\s*\)\s*$/, "").trim();
      if (/^sort by/i.test(label)) label = "Sort By";
      return { label, type: /^sort/i.test(label) ? "radio" : "checkbox", options: [] };
    });
  }
  function parse2(element, { document }) {
    let groups = [];
    try {
      groups = JSON.parse(element.getAttribute("data-excat-filters") || "[]");
    } catch (e) {
      groups = [];
    }
    if (!groups.length) groups = fromDom(element);
    const cells = groups.filter((g) => clean2(g.label)).map((g) => {
      const label = document.createElement("p");
      label.textContent = clean2(g.label);
      const ul = document.createElement("ul");
      (g.options || []).forEach((o) => {
        const li = document.createElement("li");
        const text = document.createTextNode(clean2(o.label));
        if (o.checked) {
          const strong = document.createElement("strong");
          strong.append(text);
          li.append(strong);
        } else {
          li.append(text);
        }
        if (o.footnote) {
          const a = document.createElement("a");
          a.href = `#footnote-${clean2(o.footnote)}`;
          const sup = document.createElement("sup");
          sup.textContent = clean2(o.footnote);
          a.append(sup);
          li.append(a);
        }
        ul.append(li);
      });
      const all = MATCH_ALL.includes(g.name) || MATCH_ALL.includes(clean2(g.label).toLowerCase());
      return all ? [label, ul.children.length ? ul : "", "all"] : [label, ul.children.length ? ul : ""];
    });
    if (!cells.length) {
      element.remove();
      return;
    }
    const block = WebImporter.Blocks.createBlock(document, { name: "filter-bar", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-shop-pc.js
  var INLINE2 = /^(A|STRONG|B|EM|I|SUP|SUB|BR|U)$/;
  var BLOCKS2 = /^(P|UL|OL|LI|H[1-6]|TABLE|THEAD|TBODY|TR|TD|TH)$/;
  function clean3(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function absUrl2(url, document) {
    if (!url) return "";
    if (url.startsWith("#")) return url;
    try {
      return new URL(url, document.baseURI && !document.baseURI.startsWith("about:") ? document.baseURI : "https://www.microsoft.com/").href;
    } catch (e) {
      return url;
    }
  }
  function textOnce2(el) {
    if (!el) return "";
    const sr = el.querySelector(".sr-only");
    if (sr && clean3(sr.textContent)) return clean3(sr.textContent);
    const clone = el.cloneNode(true);
    clone.querySelectorAll('[aria-hidden="true"], [data-split], .st-line, .st-word, sup, button, svg, script, style').forEach((n) => n.remove());
    return clean3(clone.textContent) || clean3(el.textContent);
  }
  function footnoteRef2(sup, document) {
    const a = sup.querySelector("a[href]");
    const n = clean3((a || sup).textContent);
    if (!n) return null;
    const out = document.createElement("sup");
    if (a) {
      const link = document.createElement("a");
      const href = a.getAttribute("href") || "";
      link.href = href.startsWith("#") ? href : `#footnote-${n}`;
      link.textContent = n;
      out.append(link);
    } else {
      out.textContent = n;
    }
    return out;
  }
  function richCopy2(node, document, block = false) {
    const clone = node.cloneNode(true);
    clone.querySelectorAll('button, svg, script, style, video, noscript, [data-split], .st-line, [aria-hidden="true"]').forEach((el) => el.remove());
    clone.querySelectorAll("sup").forEach((sup) => {
      const ref = footnoteRef2(sup, document);
      if (ref) sup.replaceWith(ref);
      else sup.remove();
    });
    [...clone.querySelectorAll("*")].reverse().forEach((el) => {
      if (el.closest("sup") && el.tagName !== "SUP" && el.tagName !== "A") {
        el.replaceWith(...el.childNodes);
        return;
      }
      const keep = INLINE2.test(el.tagName) || block && BLOCKS2.test(el.tagName);
      if (!keep) el.replaceWith(...el.childNodes);
    });
    [clone, ...clone.querySelectorAll("*")].forEach((el) => {
      [...el.attributes].forEach((attr) => {
        if (attr.name !== "href") el.removeAttribute(attr.name);
      });
    });
    clone.querySelectorAll("a[href]").forEach((a) => a.setAttribute("href", absUrl2(a.getAttribute("href"), document)));
    if (block) {
      clone.querySelectorAll("li > p").forEach((p) => {
        if (p.previousSibling) p.before(document.createTextNode(" "));
        p.replaceWith(...p.childNodes);
      });
    }
    clone.normalize();
    const walker = document.createTreeWalker(clone, 4);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach((t) => {
      t.textContent = t.textContent.replace(/\s+/g, " ");
    });
    return clone;
  }
  function trimNodes2(parent) {
    const first = parent.firstChild;
    const last = parent.lastChild;
    if (first && first.nodeType === 3) first.textContent = first.textContent.replace(/^\s+/, "");
    if (last && last.nodeType === 3) last.textContent = last.textContent.replace(/\s+$/, "");
    return parent;
  }
  function inlineAs2(tag, node, document) {
    const el = document.createElement(tag);
    el.append(...richCopy2(node, document, false).childNodes);
    trimNodes2(el);
    return el;
  }
  function blockCopy(node, document) {
    const clone = richCopy2(node, document, true);
    const out = [];
    let loose = null;
    [...clone.childNodes].forEach((n) => {
      if (n.nodeType === 1 && BLOCKS2.test(n.tagName) && n.tagName !== "LI") {
        loose = null;
        trimNodes2(n);
        out.push(n);
        return;
      }
      if (n.nodeType === 3 && !clean3(n.textContent)) {
        if (loose) loose.append(n);
        return;
      }
      if (n.nodeType !== 1 && n.nodeType !== 3) return;
      if (!loose) {
        loose = document.createElement("p");
        out.push(loose);
      }
      loose.append(n);
    });
    out.forEach((el) => trimNodes2(el));
    return out.filter((el) => clean3(el.textContent) || el.querySelector("img"));
  }
  function image2(img, document) {
    if (!img) return null;
    const out = document.createElement("img");
    const src = img.getAttribute("src") || img.getAttribute("data-src") || (img.getAttribute("srcset") || "").split(/\s+/)[0];
    if (!src) return null;
    out.src = absUrl2(src, document);
    out.alt = clean3(img.getAttribute("alt"));
    return out;
  }
  var PRICE_RE = /(^from\b|[$€£¥]\s?\d)/i;
  function linkPara(href, label, document, bold) {
    const p = document.createElement("p");
    const a = document.createElement("a");
    a.href = absUrl2(href, document);
    a.textContent = label;
    if (bold) {
      const strong = document.createElement("strong");
      strong.append(a);
      p.append(strong);
    } else {
      p.append(a);
    }
    return p;
  }
  function ratingPara(content, document) {
    const stars = content.querySelector('[role="img"][aria-label*="star" i]');
    if (!stars) return null;
    const value = ((stars.getAttribute("aria-label") || "").match(/(\d+(?:[.,]\d+)?)/) || [])[1];
    if (!value) return null;
    const wrap = stars.parentElement;
    const countEl = [...wrap.children].find((c) => c !== stars && /\(\s*\d[\d,]*\s*\)/.test(c.textContent));
    const p = document.createElement("p");
    let text = value;
    if (countEl) {
      const count = (countEl.textContent.match(/\(\s*(\d[\d,]*)\s*\)/) || [])[1];
      if (count) text += ` (${count})`;
    }
    p.append(document.createTextNode(text));
    const sup = (countEl || wrap).querySelector("sup");
    const ref = sup ? footnoteRef2(sup, document) : null;
    if (ref) p.append(ref);
    return p;
  }
  function keyHighlights(card, document) {
    const holder = card.querySelector("[data-excat-key-highlights]") || card.querySelector('[data-slot="product-card-dialog"]');
    if (!holder) return "";
    const content = blockCopy(holder, document);
    return content.length ? content : "";
  }
  function productRow(card, document) {
    const imageCell = [];
    const img = image2(card.querySelector('[data-slot="product-card-media-image"] img') || card.querySelector('[data-slot="product-card-image"] img, img'), document);
    if (img) imageCell.push(img);
    const body = [];
    const badge = [...card.querySelectorAll('[data-slot="product-card-image"] button')].map((b) => textOnce2(b)).find((t) => t && !/^(play|pause)$/i.test(t));
    if (badge) {
      const p = document.createElement("p");
      const em = document.createElement("em");
      em.textContent = badge;
      p.append(em);
      body.push(p);
    }
    const content = card.querySelector('[data-slot="product-card-content"]') || card;
    const paras = [...content.querySelectorAll("p")].filter((p) => !p.closest('[data-excat-key-highlights], [data-slot="product-card-dialog"], [role="dialog"]'));
    const nameEl = paras.find((p) => !PRICE_RE.test(textOnce2(p)));
    const priceEl = paras.find((p) => p !== nameEl && PRICE_RE.test(textOnce2(p)));
    const name = nameEl ? textOnce2(nameEl) : clean3(img && img.alt);
    if (name) {
      const h3 = document.createElement("h3");
      h3.textContent = name;
      body.push(h3);
    }
    const rating = ratingPara(content, document);
    if (rating) body.push(rating);
    if (priceEl) body.push(inlineAs2("p", priceEl, document));
    const links = [...content.querySelectorAll("a[href]")].filter((a) => !a.closest('sup, [data-excat-key-highlights], [role="dialog"]'));
    const buy = links.find((a) => /^buy\b/i.test(clean3(a.textContent)));
    const buyHref = buy ? buy.getAttribute("href") : card.getAttribute("data-excat-buy-href");
    const buyLabel = buy ? clean3(buy.textContent) : "Buy";
    if (buyHref) body.push(linkPara(buyHref, buyLabel, document, true));
    const compare = links.find((a) => /compare/i.test(clean3(a.textContent)) || /compare-devices/i.test(a.getAttribute("href") || ""));
    if (compare) body.push(linkPara(compare.getAttribute("href"), clean3(compare.textContent) || "Compare", document, false));
    return [imageCell.length ? imageCell : "", body, keyHighlights(card, document), filterValues(card, document)];
  }
  function filterValues(card, document) {
    let facets = {};
    try {
      facets = JSON.parse(card.getAttribute("data-excat-facets") || "{}");
    } catch (e) {
      facets = {};
    }
    const out = Object.entries(facets).filter(([, values]) => Array.isArray(values) && values.length).map(([label, values]) => {
      const p = document.createElement("p");
      p.textContent = `${label}: ${values.join(", ")}`;
      return p;
    });
    return out.length ? out : "";
  }
  function promoRow(item, document) {
    const img = image2(item.querySelector("img"), document);
    const body = [];
    const heading = item.querySelector("h1, h2, h3, h4, h5, h6");
    if (heading) {
      const h3 = document.createElement("h3");
      h3.textContent = textOnce2(heading);
      body.push(h3);
    }
    [...item.querySelectorAll("p")].forEach((p) => {
      if (heading && heading.contains(p)) return;
      const copy = inlineAs2("p", p, document);
      if (clean3(copy.textContent)) body.push(copy);
    });
    [...item.querySelectorAll("a[href]")].filter((a) => !a.closest("sup, p") && clean3(a.textContent)).forEach((a) => body.push(linkPara(a.getAttribute("href"), clean3(a.textContent), document, true)));
    return [img ? [img] : "", body, "", ""];
  }
  function parse3(element, { document }) {
    const list = element.querySelector('[role="list"]') || element;
    const items = [...list.querySelectorAll('[role="listitem"]')].filter((item, i, all) => !all.some((o) => o !== item && o.contains(item)));
    const cells = [];
    items.forEach((item) => {
      const card = item.matches('[data-slot="product-card"]') ? item : item.querySelector('[data-slot="product-card"]');
      if (card) cells.push(productRow(card, document));
      else if (clean3(item.textContent) || item.querySelector("img")) cells.push(promoRow(item, document));
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "cards-shop-pc", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/carousel-video.js
  var INLINE3 = /^(A|STRONG|B|EM|I|SUP|SUB|BR|U)$/;
  var BLOCKS3 = /^(P|UL|OL|LI|H[1-6]|TABLE|THEAD|TBODY|TR|TD|TH)$/;
  function clean4(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function absUrl3(url, document) {
    if (!url) return "";
    if (url.startsWith("#")) return url;
    try {
      return new URL(url, document.baseURI && !document.baseURI.startsWith("about:") ? document.baseURI : "https://www.microsoft.com/").href;
    } catch (e) {
      return url;
    }
  }
  function textOnce3(el) {
    if (!el) return "";
    const sr = el.querySelector(".sr-only");
    if (sr && clean4(sr.textContent)) return clean4(sr.textContent);
    const clone = el.cloneNode(true);
    clone.querySelectorAll('[aria-hidden="true"], [data-split], .st-line, .st-word, sup, button, svg, script, style').forEach((n) => n.remove());
    return clean4(clone.textContent) || clean4(el.textContent);
  }
  function footnoteRef3(sup, document) {
    const a = sup.querySelector("a[href]");
    const n = clean4((a || sup).textContent);
    if (!n) return null;
    const out = document.createElement("sup");
    if (a) {
      const link = document.createElement("a");
      const href = a.getAttribute("href") || "";
      link.href = href.startsWith("#") ? href : `#footnote-${n}`;
      link.textContent = n;
      out.append(link);
    } else {
      out.textContent = n;
    }
    return out;
  }
  function richCopy3(node, document, block = false) {
    const clone = node.cloneNode(true);
    clone.querySelectorAll('button, svg, script, style, video, noscript, [data-split], .st-line, [aria-hidden="true"]').forEach((el) => el.remove());
    clone.querySelectorAll("sup").forEach((sup) => {
      const ref = footnoteRef3(sup, document);
      if (ref) sup.replaceWith(ref);
      else sup.remove();
    });
    [...clone.querySelectorAll("*")].reverse().forEach((el) => {
      if (el.closest("sup") && el.tagName !== "SUP" && el.tagName !== "A") {
        el.replaceWith(...el.childNodes);
        return;
      }
      const keep = INLINE3.test(el.tagName) || block && BLOCKS3.test(el.tagName);
      if (!keep) el.replaceWith(...el.childNodes);
    });
    [clone, ...clone.querySelectorAll("*")].forEach((el) => {
      [...el.attributes].forEach((attr) => {
        if (attr.name !== "href") el.removeAttribute(attr.name);
      });
    });
    clone.querySelectorAll("a[href]").forEach((a) => a.setAttribute("href", absUrl3(a.getAttribute("href"), document)));
    if (block) {
      clone.querySelectorAll("li > p").forEach((p) => {
        if (p.previousSibling) p.before(document.createTextNode(" "));
        p.replaceWith(...p.childNodes);
      });
    }
    clone.normalize();
    const walker = document.createTreeWalker(clone, 4);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach((t) => {
      t.textContent = t.textContent.replace(/\s+/g, " ");
    });
    return clone;
  }
  function trimNodes3(parent) {
    const first = parent.firstChild;
    const last = parent.lastChild;
    if (first && first.nodeType === 3) first.textContent = first.textContent.replace(/^\s+/, "");
    if (last && last.nodeType === 3) last.textContent = last.textContent.replace(/\s+$/, "");
    return parent;
  }
  function inlineAs3(tag, node, document) {
    const el = document.createElement(tag);
    el.append(...richCopy3(node, document, false).childNodes);
    trimNodes3(el);
    return el;
  }
  function image3(img, document) {
    if (!img) return null;
    const out = document.createElement("img");
    const src = img.getAttribute("src") || img.getAttribute("data-src") || (img.getAttribute("srcset") || "").split(/\s+/)[0];
    if (!src) return null;
    out.src = absUrl3(src, document);
    out.alt = clean4(img.getAttribute("alt"));
    return out;
  }
  function videoUrl2(root, document) {
    const own = root.matches && root.matches("[data-excat-video]") ? root : null;
    const holder = own || root.querySelector("[data-excat-video]");
    if (holder) return absUrl3(holder.getAttribute("data-excat-video"), document);
    const source = root.querySelector("video source[src], video[src]");
    if (source) return absUrl3(source.getAttribute("src"), document);
    for (const script of root.querySelectorAll('script[type="application/ld+json"]')) {
      try {
        const data = JSON.parse(script.textContent);
        if (data && data.contentUrl) return absUrl3(data.contentUrl, document);
      } catch (e) {
      }
    }
    const m = (root.innerHTML || "").match(/https?:\/\/[^"'\s)]+?\.(mp4|webm)\b/i);
    return m ? m[0] : "";
  }
  function videoLink2(src, document) {
    const p = document.createElement("p");
    const a = document.createElement("a");
    a.href = src;
    a.textContent = src;
    p.append(a);
    return p;
  }
  var FRAGMENT_PATH = "/en-us/windows/fragments/why-windows-carousel";
  function slideRow(slide, document) {
    const media = [];
    const poster = image3(slide.querySelector("picture img, img"), document);
    if (poster) {
      const p = document.createElement("p");
      p.append(poster);
      media.push(p);
    }
    const src = videoUrl2(slide, document);
    if (src) media.push(videoLink2(src, document));
    const text = [];
    const heading = slide.querySelector("h1, h2, h3, h4, h5, h6");
    const title = heading ? textOnce3(heading) : clean4(slide.getAttribute("aria-label"));
    if (title) {
      const h3 = document.createElement("h3");
      h3.textContent = title;
      text.push(h3);
    }
    [...slide.querySelectorAll("p")].forEach((p) => {
      if (heading && heading.contains(p)) return;
      const copy = inlineAs3("p", p, document);
      if (clean4(copy.textContent)) text.push(copy);
    });
    return [media.length ? media : "", text.length ? text : ""];
  }
  function parse4(element, { document, params }) {
    const slides = [...element.querySelectorAll('[data-slide="true"], [role="listitem"]')].filter((s, i, all) => !all.some((o) => o !== s && o.contains(s)));
    const cells = slides.map((slide) => slideRow(slide, document));
    const block = WebImporter.Blocks.createBlock(document, { name: "carousel-video", cells });
    if (params && Array.isArray(params.fragments)) {
      const container = document.createElement("div");
      container.append(block);
      params.fragments.push({ element: container, path: FRAGMENT_PATH });
      const a = document.createElement("a");
      a.href = FRAGMENT_PATH;
      a.textContent = FRAGMENT_PATH;
      const fragment = WebImporter.Blocks.createBlock(document, { name: "fragment", cells: [[a]] });
      element.replaceWith(fragment);
    } else {
      element.replaceWith(block);
    }
  }

  // tools/importer/parsers/cards-collection.js
  var INLINE4 = /^(A|STRONG|B|EM|I|SUP|SUB|BR|U)$/;
  var BLOCKS4 = /^(P|UL|OL|LI|H[1-6]|TABLE|THEAD|TBODY|TR|TD|TH)$/;
  function clean5(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function absUrl4(url, document) {
    if (!url) return "";
    if (url.startsWith("#")) return url;
    try {
      return new URL(url, document.baseURI && !document.baseURI.startsWith("about:") ? document.baseURI : "https://www.microsoft.com/").href;
    } catch (e) {
      return url;
    }
  }
  function textOnce4(el) {
    if (!el) return "";
    const sr = el.querySelector(".sr-only");
    if (sr && clean5(sr.textContent)) return clean5(sr.textContent);
    const clone = el.cloneNode(true);
    clone.querySelectorAll('[aria-hidden="true"], [data-split], .st-line, .st-word, sup, button, svg, script, style').forEach((n) => n.remove());
    return clean5(clone.textContent) || clean5(el.textContent);
  }
  function footnoteRef4(sup, document) {
    const a = sup.querySelector("a[href]");
    const n = clean5((a || sup).textContent);
    if (!n) return null;
    const out = document.createElement("sup");
    if (a) {
      const link = document.createElement("a");
      const href = a.getAttribute("href") || "";
      link.href = href.startsWith("#") ? href : `#footnote-${n}`;
      link.textContent = n;
      out.append(link);
    } else {
      out.textContent = n;
    }
    return out;
  }
  function richCopy4(node, document, block = false) {
    const clone = node.cloneNode(true);
    clone.querySelectorAll('button, svg, script, style, video, noscript, [data-split], .st-line, [aria-hidden="true"]').forEach((el) => el.remove());
    clone.querySelectorAll("sup").forEach((sup) => {
      const ref = footnoteRef4(sup, document);
      if (ref) sup.replaceWith(ref);
      else sup.remove();
    });
    [...clone.querySelectorAll("*")].reverse().forEach((el) => {
      if (el.closest("sup") && el.tagName !== "SUP" && el.tagName !== "A") {
        el.replaceWith(...el.childNodes);
        return;
      }
      const keep = INLINE4.test(el.tagName) || block && BLOCKS4.test(el.tagName);
      if (!keep) el.replaceWith(...el.childNodes);
    });
    [clone, ...clone.querySelectorAll("*")].forEach((el) => {
      [...el.attributes].forEach((attr) => {
        if (attr.name !== "href") el.removeAttribute(attr.name);
      });
    });
    clone.querySelectorAll("a[href]").forEach((a) => a.setAttribute("href", absUrl4(a.getAttribute("href"), document)));
    if (block) {
      clone.querySelectorAll("li > p").forEach((p) => {
        if (p.previousSibling) p.before(document.createTextNode(" "));
        p.replaceWith(...p.childNodes);
      });
    }
    clone.normalize();
    const walker = document.createTreeWalker(clone, 4);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach((t) => {
      t.textContent = t.textContent.replace(/\s+/g, " ");
    });
    return clone;
  }
  function trimNodes4(parent) {
    const first = parent.firstChild;
    const last = parent.lastChild;
    if (first && first.nodeType === 3) first.textContent = first.textContent.replace(/^\s+/, "");
    if (last && last.nodeType === 3) last.textContent = last.textContent.replace(/\s+$/, "");
    return parent;
  }
  function inlineAs4(tag, node, document) {
    const el = document.createElement(tag);
    el.append(...richCopy4(node, document, false).childNodes);
    trimNodes4(el);
    return el;
  }
  function image4(img, document) {
    if (!img) return null;
    const out = document.createElement("img");
    const src = img.getAttribute("src") || img.getAttribute("data-src") || (img.getAttribute("srcset") || "").split(/\s+/)[0];
    if (!src) return null;
    out.src = absUrl4(src, document);
    out.alt = clean5(img.getAttribute("alt"));
    return out;
  }
  function parse5(element, { document }) {
    const list = element.querySelector('[role="list"]') || element;
    const items = [...list.querySelectorAll('[role="listitem"]')].filter((item, i, all) => !all.some((o) => o !== item && o.contains(item)));
    const heading = [...element.querySelectorAll("h1, h2, h3, h4, h5, h6")].find((h) => !items.some((it) => it.contains(h)));
    if (heading && textOnce4(heading)) {
      const h = document.createElement("h2");
      h.textContent = textOnce4(heading);
      element.before(h);
    }
    const cells = items.map((item) => {
      const img = image4(item.querySelector("img"), document);
      const titleEl = item.querySelector("h1, h2, h3, h4, h5, h6");
      const overlay = [...item.querySelectorAll("a[href]")].find((a) => !a.closest("sup"));
      const href = item.getAttribute("data-excat-href") || overlay && overlay.getAttribute("href");
      const title = titleEl ? textOnce4(titleEl) : clean5(overlay && (overlay.getAttribute("text") || overlay.textContent) || item.getAttribute("data-excat-href-label"));
      const body = [];
      if (title) {
        const p = document.createElement("p");
        const strong = document.createElement("strong");
        if (href) {
          const a = document.createElement("a");
          a.href = absUrl4(href, document);
          a.textContent = title;
          strong.append(a);
        } else {
          strong.textContent = title;
        }
        p.append(strong);
        body.push(p);
      }
      [...item.querySelectorAll("p")].forEach((p) => {
        if (titleEl && titleEl.contains(p)) return;
        const copy = inlineAs4("p", p, document);
        if (clean5(copy.textContent)) body.push(copy);
      });
      return [img ? [img] : "", body.length ? body : ""];
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "cards-collection", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/accordion-faq-windows.js
  var INLINE5 = /^(A|STRONG|B|EM|I|SUP|SUB|BR|U)$/;
  var BLOCKS5 = /^(P|UL|OL|LI|H[1-6]|TABLE|THEAD|TBODY|TR|TD|TH)$/;
  function clean6(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function absUrl5(url, document) {
    if (!url) return "";
    if (url.startsWith("#")) return url;
    try {
      return new URL(url, document.baseURI && !document.baseURI.startsWith("about:") ? document.baseURI : "https://www.microsoft.com/").href;
    } catch (e) {
      return url;
    }
  }
  function textOnce5(el) {
    if (!el) return "";
    const sr = el.querySelector(".sr-only");
    if (sr && clean6(sr.textContent)) return clean6(sr.textContent);
    const clone = el.cloneNode(true);
    clone.querySelectorAll('[aria-hidden="true"], [data-split], .st-line, .st-word, sup, button, svg, script, style').forEach((n) => n.remove());
    return clean6(clone.textContent) || clean6(el.textContent);
  }
  function footnoteRef5(sup, document) {
    const a = sup.querySelector("a[href]");
    const n = clean6((a || sup).textContent);
    if (!n) return null;
    const out = document.createElement("sup");
    if (a) {
      const link = document.createElement("a");
      const href = a.getAttribute("href") || "";
      link.href = href.startsWith("#") ? href : `#footnote-${n}`;
      link.textContent = n;
      out.append(link);
    } else {
      out.textContent = n;
    }
    return out;
  }
  function richCopy5(node, document, block = false) {
    const clone = node.cloneNode(true);
    clone.querySelectorAll('button, svg, script, style, video, noscript, [data-split], .st-line, [aria-hidden="true"]').forEach((el) => el.remove());
    clone.querySelectorAll("sup").forEach((sup) => {
      const ref = footnoteRef5(sup, document);
      if (ref) sup.replaceWith(ref);
      else sup.remove();
    });
    [...clone.querySelectorAll("*")].reverse().forEach((el) => {
      if (el.closest("sup") && el.tagName !== "SUP" && el.tagName !== "A") {
        el.replaceWith(...el.childNodes);
        return;
      }
      const keep = INLINE5.test(el.tagName) || block && BLOCKS5.test(el.tagName);
      if (!keep) el.replaceWith(...el.childNodes);
    });
    [clone, ...clone.querySelectorAll("*")].forEach((el) => {
      [...el.attributes].forEach((attr) => {
        if (attr.name !== "href") el.removeAttribute(attr.name);
      });
    });
    clone.querySelectorAll("a[href]").forEach((a) => a.setAttribute("href", absUrl5(a.getAttribute("href"), document)));
    if (block) {
      clone.querySelectorAll("li > p").forEach((p) => {
        if (p.previousSibling) p.before(document.createTextNode(" "));
        p.replaceWith(...p.childNodes);
      });
    }
    clone.normalize();
    const walker = document.createTreeWalker(clone, 4);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach((t) => {
      t.textContent = t.textContent.replace(/\s+/g, " ");
    });
    return clone;
  }
  function trimNodes5(parent) {
    const first = parent.firstChild;
    const last = parent.lastChild;
    if (first && first.nodeType === 3) first.textContent = first.textContent.replace(/^\s+/, "");
    if (last && last.nodeType === 3) last.textContent = last.textContent.replace(/\s+$/, "");
    return parent;
  }
  function blockCopy2(node, document) {
    const clone = richCopy5(node, document, true);
    const out = [];
    let loose = null;
    [...clone.childNodes].forEach((n) => {
      if (n.nodeType === 1 && BLOCKS5.test(n.tagName) && n.tagName !== "LI") {
        loose = null;
        trimNodes5(n);
        out.push(n);
        return;
      }
      if (n.nodeType === 3 && !clean6(n.textContent)) {
        if (loose) loose.append(n);
        return;
      }
      if (n.nodeType !== 1 && n.nodeType !== 3) return;
      if (!loose) {
        loose = document.createElement("p");
        out.push(loose);
      }
      loose.append(n);
    });
    out.forEach((el) => trimNodes5(el));
    return out.filter((el) => clean6(el.textContent) || el.querySelector("img"));
  }
  function parse6(element, { document }) {
    const accordion = element.querySelector('[id$="-accordion"]') || element;
    const items = [...accordion.querySelectorAll("h1 button, h2 button, h3 button, h4 button, h5 button, h6 button")].map((b) => b.closest("h1, h2, h3, h4, h5, h6").parentElement).filter((item, i, all) => item && all.indexOf(item) === i);
    const cells = items.map((item) => {
      const button = item.querySelector("h1 button, h2 button, h3 button, h4 button, h5 button, h6 button");
      const question = document.createElement("p");
      question.textContent = textOnce5(button.querySelector("span") || button) || textOnce5(button);
      const panel = item.querySelector(".rich-text-content") || [...item.children].find((c) => !/^H[1-6]$/.test(c.tagName));
      const answer = panel ? blockCopy2(panel, document) : [];
      return [question, answer.length ? answer : ""];
    });
    const heading = [...element.querySelectorAll("h1, h2, h3, h4")].find((h) => !h.querySelector("button") && !accordion.contains(h));
    if (heading && textOnce5(heading)) {
      const h = document.createElement("h2");
      h.textContent = textOnce5(heading);
      element.before(h);
    }
    const block = WebImporter.Blocks.createBlock(document, { name: "accordion-faq", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/bing-footnotes-windows.js
  var INLINE6 = /^(A|STRONG|B|EM|I|SUP|SUB|BR|U)$/;
  var BLOCKS6 = /^(P|UL|OL|LI|H[1-6]|TABLE|THEAD|TBODY|TR|TD|TH)$/;
  function clean7(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function absUrl6(url, document) {
    if (!url) return "";
    if (url.startsWith("#")) return url;
    try {
      return new URL(url, document.baseURI && !document.baseURI.startsWith("about:") ? document.baseURI : "https://www.microsoft.com/").href;
    } catch (e) {
      return url;
    }
  }
  function footnoteRef6(sup, document) {
    const a = sup.querySelector("a[href]");
    const n = clean7((a || sup).textContent);
    if (!n) return null;
    const out = document.createElement("sup");
    if (a) {
      const link = document.createElement("a");
      const href = a.getAttribute("href") || "";
      link.href = href.startsWith("#") ? href : `#footnote-${n}`;
      link.textContent = n;
      out.append(link);
    } else {
      out.textContent = n;
    }
    return out;
  }
  function richCopy6(node, document, block = false) {
    const clone = node.cloneNode(true);
    clone.querySelectorAll('button, svg, script, style, video, noscript, [data-split], .st-line, [aria-hidden="true"]').forEach((el) => el.remove());
    clone.querySelectorAll("sup").forEach((sup) => {
      const ref = footnoteRef6(sup, document);
      if (ref) sup.replaceWith(ref);
      else sup.remove();
    });
    [...clone.querySelectorAll("*")].reverse().forEach((el) => {
      if (el.closest("sup") && el.tagName !== "SUP" && el.tagName !== "A") {
        el.replaceWith(...el.childNodes);
        return;
      }
      const keep = INLINE6.test(el.tagName) || block && BLOCKS6.test(el.tagName);
      if (!keep) el.replaceWith(...el.childNodes);
    });
    [clone, ...clone.querySelectorAll("*")].forEach((el) => {
      [...el.attributes].forEach((attr) => {
        if (attr.name !== "href") el.removeAttribute(attr.name);
      });
    });
    clone.querySelectorAll("a[href]").forEach((a) => a.setAttribute("href", absUrl6(a.getAttribute("href"), document)));
    if (block) {
      clone.querySelectorAll("li > p").forEach((p) => {
        if (p.previousSibling) p.before(document.createTextNode(" "));
        p.replaceWith(...p.childNodes);
      });
    }
    clone.normalize();
    const walker = document.createTreeWalker(clone, 4);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach((t) => {
      t.textContent = t.textContent.replace(/\s+/g, " ");
    });
    return clone;
  }
  function trimNodes6(parent) {
    const first = parent.firstChild;
    const last = parent.lastChild;
    if (first && first.nodeType === 3) first.textContent = first.textContent.replace(/^\s+/, "");
    if (last && last.nodeType === 3) last.textContent = last.textContent.replace(/\s+$/, "");
    return parent;
  }
  function inlineAs5(tag, node, document) {
    const el = document.createElement(tag);
    el.append(...richCopy6(node, document, false).childNodes);
    trimNodes6(el);
    return el;
  }
  function parse7(element, { document }) {
    const root = element.querySelector("section") || element;
    const list = root.querySelector("ol, ul");
    const content = [];
    [...root.querySelectorAll("p")].filter((p) => !list || !list.contains(p)).forEach((p) => {
      const copy = inlineAs5("p", p, document);
      if (clean7(copy.textContent)) content.push(copy);
    });
    if (list) {
      const ul = document.createElement("ul");
      [...list.querySelectorAll(":scope > li")].forEach((li) => {
        const marker = li.querySelector('a[id^="footnote-"], a[href^="#ref-"], a.superscript');
        const n = marker ? clean7(marker.textContent).replace(/^\[\s*|\s*\]$/g, "") : ((li.id || "").match(/footnote-(.+)$/) || [])[1];
        const body = li.cloneNode(true);
        const bodyMarker = body.querySelector('a[id^="footnote-"], a[href^="#ref-"], a.superscript');
        if (bodyMarker) bodyMarker.remove();
        const item = document.createElement("li");
        if (n) {
          const sup = document.createElement("sup");
          sup.textContent = n;
          item.append(sup);
        }
        const parts = [...body.querySelectorAll("p")];
        (parts.length ? parts : [body]).forEach((part, i) => {
          if (i) item.append(document.createElement("br"));
          const copy = inlineAs5("span", part, document);
          item.append(...copy.childNodes);
        });
        if (clean7(body.textContent)) ul.append(item);
      });
      if (ul.children.length) content.push(ul);
    }
    const cells = [[content.length ? content : ""]];
    const block = WebImporter.Blocks.createBlock(document, { name: "bing-footnotes", cells });
    element.replaceWith(block);
  }

  // tools/importer/transformers/windows-cleanup.js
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
  function transform(hookName, element, payload) {
    if (hookName === "beforeTransform") {
      removeAll(element, [
        "header",
        "footer",
        "uhf-header",
        "uhf-footer",
        "#uhf-footer",
        ".universalheader",
        ".universalfooter",
        "a.uhf-skip-link",
        "uhf-cookie-banner",
        "#msccBannerV2",
        "#msChatContainer",
        "#storeassistantroot",
        "#store-virtual-agent-windows-pages",
        "next-route-announcer",
        "body > div[hidden]",
        ".windows-layout > div[hidden]"
      ]);
      element.querySelectorAll('[data-split][aria-hidden="true"]').forEach((n) => n.remove());
      removeAll(element, ['#productlisting form:not([data-excat="filter-bar"])']);
      [...element.querySelectorAll("#productlisting button")].filter((b) => /^\s*load more\s*$/i.test(b.textContent)).forEach((b) => b.remove());
      [...element.querySelectorAll("a[href]")].filter((a) => /(^|\s)bg-brand(\s|$)/.test(a.getAttribute("class") || "") && !a.closest("strong")).forEach((a) => {
        const strong = element.ownerDocument.createElement("strong");
        a.replaceWith(strong);
        strong.append(a);
      });
      removeAll(element, ["script", "style", "link", "noscript", "svg"]);
    }
    if (hookName === "afterTransform") {
      removeAll(element, ["script", "style", "noscript", "link", "svg", "iframe"]);
      element.querySelectorAll("*").forEach((el) => {
        [...el.attributes].forEach((attr) => {
          const n = attr.name;
          if (n.startsWith("data-bi-") || n.startsWith("data-inview") || n === "onclick") {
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

  // tools/importer/prepare/windows-expand.js
  var sleep = (ms) => new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
  var BUDGET_MS = 6e4;
  var deadline = 0;
  var outOfTime = () => Date.now() > deadline;
  function waitFor(test, timeout = 3e3, step = 100) {
    return __async(this, null, function* () {
      const end = Math.min(Date.now() + timeout, deadline || Infinity);
      while (Date.now() < end) {
        let found = null;
        try {
          found = test();
        } catch (e) {
          found = null;
        }
        if (found) return found;
        yield sleep(step);
      }
      try {
        return test();
      } catch (e) {
        return null;
      }
    });
  }
  var clean8 = (t) => (t || "").replace(/\s+/g, " ").trim();
  function isShown(el) {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }
  function findDialog(document, card, before) {
    const dialogs = [...document.querySelectorAll('[data-slot="product-card-dialog"], [role="dialog"]')].filter((d) => isShown(d) && !d.closest("[data-excat-key-highlights]"));
    return dialogs.find((d) => card.contains(d)) || dialogs.find((d) => !before.has(d)) || null;
  }
  function closeDialog(document, dialog, trigger) {
    return __async(this, null, function* () {
      const close = [...dialog.querySelectorAll("button")].find((b) => /^close$/i.test(clean8(b.textContent)) || /close/i.test(b.getAttribute("aria-label") || ""));
      if (close) close.click();
      let gone = yield waitFor(() => !isShown(dialog), 1500);
      if (!gone) {
        const esc = { key: "Escape", code: "Escape", keyCode: 27, bubbles: true };
        dialog.dispatchEvent(new KeyboardEvent("keydown", esc));
        document.dispatchEvent(new KeyboardEvent("keydown", esc));
        gone = yield waitFor(() => !isShown(dialog), 1e3);
      }
      if (!gone && trigger && trigger.getAttribute("aria-expanded") === "true") {
        trigger.click();
        gone = yield waitFor(() => !isShown(dialog), 1e3);
      }
      yield sleep(150);
      return !!gone;
    });
  }
  function openDialog(document, card, button, accept) {
    return __async(this, null, function* () {
      const before = new Set([...document.querySelectorAll('[data-slot="product-card-dialog"], [role="dialog"]')].filter(isShown));
      button.scrollIntoView({ block: "center" });
      button.click();
      return waitFor(() => {
        const d = findDialog(document, card, before);
        return d && accept(d) ? d : null;
      }, 3e3);
    });
  }
  function captureKeyHighlights(document) {
    return __async(this, null, function* () {
      const cards = [...document.querySelectorAll('#productlisting [data-slot="product-card"], [data-slot="product-card"]')].filter((c, i, all) => all.indexOf(c) === i);
      let count = 0;
      for (const card of cards) {
        if (outOfTime()) break;
        if (card.querySelector("[data-excat-key-highlights]")) continue;
        const button = [...card.querySelectorAll("button")].find((b) => /key\s*highlights/i.test(b.textContent));
        if (!button) continue;
        try {
          const dialog = yield openDialog(document, card, button, (d) => d.querySelector("ul, p"));
          if (!dialog) continue;
          const copy = document.createElement("div");
          copy.setAttribute("data-excat-key-highlights", "");
          copy.hidden = true;
          const content = dialog.cloneNode(true);
          content.querySelectorAll("button, script, style").forEach((el) => el.remove());
          content.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
          copy.append(...content.childNodes);
          yield closeDialog(document, dialog, button);
          card.append(copy);
          count += 1;
        } catch (e) {
        }
      }
      return count;
    });
  }
  function captureBuyChooser(document) {
    return __async(this, null, function* () {
      const cards = [...document.querySelectorAll('[data-slot="product-card"]')];
      let count = 0;
      for (const card of cards) {
        if (outOfTime()) break;
        if (card.dataset.excatBuyHref) continue;
        const button = [...card.querySelectorAll("button")].find((b) => /^buy\b/i.test(clean8(b.textContent)));
        if (!button) continue;
        try {
          const dialog = yield openDialog(document, card, button, (d) => d.querySelector('a[href]:not([href^="#"])'));
          if (!dialog) continue;
          const link = dialog.querySelector("a[data-retailer][href]") || dialog.querySelector('a[href]:not([href^="#"])');
          if (link) {
            card.dataset.excatBuyHref = link.href;
            card.dataset.excatBuyRetailer = link.getAttribute("data-retailer") || clean8(link.textContent);
            count += 1;
          }
          yield closeDialog(document, dialog, button);
        } catch (e) {
        }
      }
      return count;
    });
  }
  function annotateOverlayLinks(document) {
    let count = 0;
    document.querySelectorAll('[role="listitem"] a[href]').forEach((a) => {
      if (clean8(a.textContent) || a.querySelector("img, picture, svg")) return;
      const item = a.closest('[role="listitem"]');
      if (!item || item.dataset.excatHref) return;
      item.dataset.excatHref = a.href;
      const label = a.getAttribute("text") || a.getAttribute("aria-label") || "";
      if (label) item.dataset.excatHrefLabel = label;
      count += 1;
    });
    return count;
  }
  function annotateVideos(document) {
    let count = 0;
    document.querySelectorAll("video").forEach((video) => {
      var _a;
      const src = ((_a = video.querySelector("source[src]")) == null ? void 0 : _a.src) || video.currentSrc || video.src;
      if (!src) return;
      const holder = video.closest("[data-video-ready], [data-decorative-wrapper]") || video.parentElement;
      if (!holder || holder.dataset.excatVideo) return;
      holder.dataset.excatVideo = src;
      count += 1;
    });
    return count;
  }
  function flattenSplitText(document) {
    let count = 0;
    document.querySelectorAll("span.sr-only").forEach((sr) => {
      const parent = sr.parentElement;
      if (!parent) return;
      const animated = [...parent.children].filter((c) => c !== sr && (c.matches(".st-line, [data-split]") || c.querySelector(".st-line, .st-word")));
      if (!animated.length) return;
      animated.forEach((a) => a.remove());
      sr.replaceWith(document.createTextNode(clean8(sr.textContent)));
      count += 1;
    });
    return count;
  }
  var FEATURE_LABELS = {
    hello: "Windows Hello",
    longbatterylife: "Long battery life (10+ hours)",
    touch: "Touchscreen"
  };
  var norm = (t) => clean8(t).toLowerCase().replace(/[^a-z0-9]/g, "");
  function readDevices(document) {
    const pushRe = /self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/g;
    const text = [...document.querySelectorAll("script:not([src])")].map((s) => {
      let out = "";
      let m = pushRe.exec(s.textContent);
      while (m) {
        try {
          out += JSON.parse(`"${m[1]}"`);
        } catch (e) {
        }
        m = pushRe.exec(s.textContent);
      }
      pushRe.lastIndex = 0;
      return out;
    }).join("");
    const start = text.indexOf('"devices":[');
    if (start < 0) return [];
    let i = start + '"devices":'.length;
    let depth = 0;
    let inStr = false;
    for (let k = i; k < text.length; k += 1) {
      const ch = text[k];
      if (inStr) {
        if (ch === "\\") k += 1;
        else if (ch === '"') inStr = false;
      } else if (ch === '"') inStr = true;
      else if (ch === "[") depth += 1;
      else if (ch === "]") {
        depth -= 1;
        if (depth === 0) {
          try {
            return JSON.parse(text.slice(i, k + 1));
          } catch (e) {
            return [];
          }
        }
      }
    }
    return [];
  }
  function captureFilterBar(document) {
    return __async(this, null, function* () {
      const forms = [...document.querySelectorAll("#productlisting form")];
      const form = forms.find((f) => isShown(f)) || forms[0];
      if (!form) return 0;
      form.setAttribute("data-excat", "filter-bar");
      const triggers = [...form.querySelectorAll("button")].filter((b) => !b.closest('[id$="-filterbar-panel"]') && clean8(b.textContent));
      const groups = [];
      for (const trigger of triggers) {
        if (outOfTime()) break;
        const parts = [...trigger.querySelectorAll("span")].map((s) => clean8(s.textContent)).filter(Boolean);
        let label = clean8(trigger.textContent).replace(/\(\s*\d+\s*\)\s*$/, "").trim();
        if (/^sort by/i.test(label)) label = "Sort By";
        else if (parts.length) label = parts[0].replace(/\(\s*\d+\s*\)\s*$/, "").trim();
        trigger.scrollIntoView({ block: "center" });
        trigger.click();
        const panel = yield waitFor(() => [...form.querySelectorAll('[id$="-filterbar-panel"]')].find((p) => !p.hasAttribute("inert") && isShown(p) && p.querySelector("input")), 2500);
        if (panel) {
          const options = [...panel.querySelectorAll("input")].map((input) => {
            const prev = input.previousElementSibling;
            const btn = prev && prev.tagName === "BUTTON" && prev || input.parentElement && input.parentElement.querySelector(":scope > button");
            const sup = btn && btn.querySelector("sup");
            const footnote = sup ? clean8(sup.textContent) : "";
            let text = clean8(btn ? btn.textContent : input.value);
            if (footnote && text.endsWith(footnote)) text = clean8(text.slice(0, -footnote.length));
            return {
              label: text,
              footnote,
              checked: !!input.checked,
              name: input.getAttribute("name") || ""
            };
          }).filter((o) => o.label);
          const type = panel.querySelector('input[type="radio"]') ? "radio" : "checkbox";
          groups.push({ label, type, name: options[0] ? options[0].name : "", options });
        }
        const esc = { key: "Escape", code: "Escape", keyCode: 27, bubbles: true };
        (panel || form).dispatchEvent(new KeyboardEvent("keydown", esc));
        document.dispatchEvent(new KeyboardEvent("keydown", esc));
        yield waitFor(() => !panel || panel.hasAttribute("inert") || !isShown(panel), 1500);
        yield sleep(150);
      }
      form.setAttribute("data-excat-filters", JSON.stringify(groups));
      return groups.length;
    });
  }
  function annotateFacets(document) {
    var _a, _b;
    const devices = readDevices(document);
    if (!devices.length) return 0;
    const form = document.querySelector('#productlisting form[data-excat="filter-bar"]');
    let groups = [];
    try {
      groups = JSON.parse(form && form.getAttribute("data-excat-filters") || "[]");
    } catch (e) {
      groups = [];
    }
    const optionsOf = (name) => ((groups.find((g) => g.name === name) || {}).options || []).map((o) => o.label);
    const toLabels = (codes, name, map = {}) => {
      const labels = optionsOf(name);
      return [...new Set((codes || []).filter(Boolean).map((code) => {
        const mapped = map[norm(code)];
        if (mapped) return mapped;
        return labels.find((l) => norm(l) === norm(code)) || clean8(code);
      }))];
    };
    let count = 0;
    document.querySelectorAll('#productlisting [data-slot="product-card"]').forEach((card) => {
      const compare = card.querySelector('a[href*="sku="]');
      const sku = compare ? new URL(compare.href, "https://www.microsoft.com").searchParams.get("sku") : "";
      const name = clean8((card.querySelector(".heading-6, h3, h4") || {}).textContent);
      const device = devices.find((d) => sku && (d.ProductID === sku || d.ID === sku)) || devices.find((d) => clean8(d.DeviceName) === name);
      if (!device) return;
      const labelOf = (name2, fallback) => (groups.find((g) => g.name === name2) || {}).label || fallback;
      const facets = {
        [labelOf("primaryUse", "Primary use")]: toLabels(device.PrimaryActivities, "primaryUse"),
        [labelOf("brand", "Brand")]: toLabels([device.Brand], "brand"),
        [labelOf("feature", "Features")]: toLabels(device.Feature, "feature", FEATURE_LABELS),
        [labelOf("pcType", "PC type")]: toLabels([device.Category, ...device.AdditionalCategories || []], "pcType")
      };
      card.setAttribute("data-excat-facets", JSON.stringify(facets));
      count += 1;
    });
    const grid = (_b = (_a = document.querySelector('#productlisting [data-slot="product-card"]')) == null ? void 0 : _a.closest(".inview-root")) == null ? void 0 : _b.parentElement;
    if (grid) grid.setAttribute("data-excat", "shop-grid");
    return count;
  }
  function expandInteractive(_0) {
    return __async(this, arguments, function* ({ document }) {
      deadline = Date.now() + BUDGET_MS;
      const log = (msg) => console.log(`[windows-expand] ${msg}`);
      let n = 0;
      try {
        n = annotateVideos(document);
      } catch (e) {
      }
      log(`videos annotated: ${n}`);
      try {
        n = annotateOverlayLinks(document);
      } catch (e) {
        n = 0;
      }
      log(`overlay links recorded: ${n}`);
      n = yield captureBuyChooser(document).catch(() => 0);
      log(`buy choosers recorded: ${n}`);
      n = yield captureKeyHighlights(document).catch(() => 0);
      log(`key highlights captured: ${n}`);
      n = yield captureFilterBar(document).catch(() => 0);
      log(`filter groups captured: ${n}`);
      try {
        n = annotateFacets(document);
      } catch (e) {
        n = 0;
      }
      log(`cards with filter values: ${n}`);
      try {
        n = flattenSplitText(document);
      } catch (e) {
        n = 0;
      }
      log(`split texts flattened: ${n}`);
    });
  }

  // tools/importer/media-maps/windows-shop-pcs.js
  var windows_shop_pcs_default = {
    "https://images.ctfassets.net/oaw3z7v3x0ep/aZzVX5lt6qfoa8S6WrlnR/33f621741f6e63d71ac5bda5f5781e1d/MS_SHOP_GAMING_5x8_POSTER.jpg": "/media-da/en-us/windows/shop-pcs/gaming-pcs/ms-shop-gaming-5x8-poster-8fcc4f40.jpg",
    "https://cdn-dynmedia-1.microsoft.com/is/image/microsoftcorp/MSFT-Acer_Nitro_V_16inch_noBackground?scl=1&fmt=png-alpha": "/media-da/en-us/windows/shop-pcs/gaming-pcs/msft-acer-nitro-v-16inch-nobackground-f64be910.webp",
    "https://images.ctfassets.net/oaw3z7v3x0ep/2iHahMK7KPoI0Cm0gMVij8/e6474f280fcd8383982f7b2ddd734319/Msft-DELL_Alienware_Aurora_Gaming_Desktop_noBackground.png": "/media-da/en-us/windows/shop-pcs/gaming-pcs/msft-dell-alienware-aurora-gaming-desktop-nobackground-aecb2088.png",
    "https://images.icecat.biz/img/gallery_raw/cef7753d72497791651b6b10d63732508589f80b.png": "/media-da/en-us/windows/shop-pcs/gaming-pcs/cef7753d72497791651b6b10d63732508589f80b-26d5f14b.png",
    "https://images.ctfassets.net/oaw3z7v3x0ep/1UyymtBc8wGzRZazHUU68x/8ebbbd82b736f88678b11f12f49d52ea/MSFT-DELL_Alienware_Area_51_16_black_noBackground.png": "/media-da/en-us/windows/shop-pcs/gaming-pcs/msft-dell-alienware-area-51-16-black-nobackground-9434c27d.png",
    "https://images.ctfassets.net/oaw3z7v3x0ep/7dTOcXsDXaFaVegsCLCzAd/ddc2578f069b424a28f59b5a1bfca9cb/Win_Search_inline_card_tp_bg.png": "/media-da/en-us/windows/shop-pcs/gaming-pcs/win-search-inline-card-tp-bg-204590c5.png",
    "https://images.ctfassets.net/oaw3z7v3x0ep/2X4GMKlbY5rUCRvChNAfjh/ad4705e28b262feeda2a812877014af1/MSFT-DELL_Alienware_Aurora_desktop_black_noBackground.png": "/media-da/en-us/windows/shop-pcs/gaming-pcs/msft-dell-alienware-aurora-desktop-black-nobackground-24839a6d.png",
    "https://images.ctfassets.net/oaw3z7v3x0ep/7cYYvbtNubdptkAzSE58LW/d0a6e70f95d7fa0a01308643d22b11cf/Acer_Nitro_5_black.png": "/media-da/en-us/windows/shop-pcs/gaming-pcs/acer-nitro-5-black-121db1e7.png",
    "https://images.ctfassets.net/oaw3z7v3x0ep/6PGoo5s8IwnD8jA74C1QsO/eb0a2fc8c9e107b9aca9e95446e49da9/ASUS_ROG_Zephyrus_G14_white.png": "/media-da/en-us/windows/shop-pcs/gaming-pcs/asus-rog-zephyrus-g14-white-4fa41862.png",
    "https://images.ctfassets.net/oaw3z7v3x0ep/5C4tir08u8jB6xH8iC4iSi/a6b4728498e5d925c9076d359efdc69c/Lenovo_Legion_Go_S_8_white.png": "/media-da/en-us/windows/shop-pcs/gaming-pcs/lenovo-legion-go-s-8-white-97a5806f.png",
    "https://images.ctfassets.net/oaw3z7v3x0ep/oKWplMw5HPmNFEPpDRKW0/f9dfcf73ff485ac8a9e28cdfb06c9627/Premium_Performance_200x110.png": "/media-da/en-us/windows/shop-pcs/gaming-pcs/premium-performance-200x110-d83b4921.png",
    "https://images.ctfassets.net/oaw3z7v3x0ep/2In2qzHBnJKM19IrFh7wSO/76ad52b43646fc877261d8dfa8b07e07/Everyday_Productivity_PCs_200x110.png": "/media-da/en-us/windows/shop-pcs/gaming-pcs/everyday-productivity-pcs-200x110-26bb6ce7.png",
    "https://images.ctfassets.net/oaw3z7v3x0ep/UwFytPC3DzxKQ29wTDg4K/e94f16ba02b783574ad1f42dd5fb099a/Power_Gaming_PCs_200x110.png": "/media-da/en-us/windows/shop-pcs/gaming-pcs/power-gaming-pcs-200x110-f9efd1f0.png",
    "https://images.ctfassets.net/oaw3z7v3x0ep/7DMYPPepyUmKlNvXDtBRoc/60442fff15faf62c244b285a66ba0581/Creator_Pro_PCs_200x110.png": "/media-da/en-us/windows/shop-pcs/gaming-pcs/creator-pro-pcs-200x110-844632ca.png",
    "https://images.ctfassets.net/oaw3z7v3x0ep/6T4sW7wffPOmUJ4sg3yTqe/3f9be14c0a5fc549275a850069df3f87/Core_Essentials_200x110.png": "/media-da/en-us/windows/shop-pcs/gaming-pcs/core-essentials-200x110-618e3d69.png",
    "https://images.ctfassets.net/oaw3z7v3x0ep/2ZZpGmNN7sRLsKkBQj2Euy/ddee590f63fdec8a4d7908e87d569916/Windows-ShopPC-Hero-Gaming-desktop-static.png": "/media-da/en-us/windows/shop-pcs/gaming-pcs/windows-shoppc-hero-gaming-desktop-static-109d839c.png",
    "https://videos.ctfassets.net/oaw3z7v3x0ep/QU0BZhJ9FSxRvZeqm2ReF/318a792e443e40b7a6064a8920c8ba32/Windows-FY27-CONS-C2-AgnosticRender-PowerGamer-Laptop-Front_1408x792.mp4": "/media-da/en-us/windows/shop-pcs/gaming-pcs/windows-fy27-cons-c2-agnosticrender-powergamer-laptop-front--448b6210.mp4",
    "https://images.ctfassets.net/oaw3z7v3x0ep/3IXhZn2q6Neu81PndRRTDz/4bd94b326b881d7b8754dfbc5037e055/Windows-Shop-Video_card-Carousel-Click2-2.png": "/media-da/en-us/windows/fragments/why-windows-carousel/windows-shop-video-card-carousel-click2-2-339e4992.png",
    "https://images.ctfassets.net/oaw3z7v3x0ep/1G8PlShs5c8yu08Zm8C2ZS/6fbc0b2a20d3fe89a6465e18b7c885ad/Windows-Shop-Video_card-Carousel-Snap-3__1_.png": "/media-da/en-us/windows/fragments/why-windows-carousel/windows-shop-video-card-carousel-snap-3-1-2e115628.png",
    "https://videos.ctfassets.net/oaw3z7v3x0ep/33DbBaAnKoZ8DJan5qsdzl/36a9333798aa123868e11716f8e56f00/Windows-FY27-CONS-ScenarioVideo-GenPop-IWS-16x9-15s_5SEC_1_-C.mp4": "/media-da/en-us/windows/fragments/why-windows-carousel/windows-fy27-cons-scenariovideo-genpop-iws-16x9-15s-5sec-1-c-a1d4e898.mp4",
    "https://videos.ctfassets.net/oaw3z7v3x0ep/59bQCSRKg8zhxiDM590gY1/98e53652c7de1fce2b6bbf1609ba197d/Windows-FY27-CONS-ScenarioVideo-GenPop-Snap-16x9-5s_1056x600.mp4": "/media-da/en-us/windows/fragments/why-windows-carousel/windows-fy27-cons-scenariovideo-genpop-snap-16x9-5s-1056x600-f0023b8b.mp4"
  };

  // tools/importer/import-windows-shop-pcs.js
  var PAGE_TEMPLATE = {
    "name": "windows-shop-pcs",
    "description": 'Windows "Shop PCs" collection page (dark Windows design): split video hero, filter / sort bar, product card grid (initially visible cards only), text block, why-Windows video carousel (fragment), PC collection tiles, FAQ, disclaimers',
    "representativeUrl": "https://www.microsoft.com/en-us/windows/shop-pcs/gaming-pcs",
    "urls": [
      "https://www.microsoft.com/en-us/windows/shop-pcs/gaming-pcs"
    ],
    "blocks": [
      {
        "name": "hero-split-video",
        "instances": [
          "#shop-pc-splitHero"
        ]
      },
      {
        "name": "filter-bar",
        "instances": [
          '#productlisting form[data-excat="filter-bar"]'
        ]
      },
      {
        "name": "cards-shop-pc",
        "instances": [
          '#productlisting [data-excat="shop-grid"]',
          "#productlisting"
        ]
      },
      {
        "name": "carousel-video",
        "instances": [
          "#whywindowscarousel"
        ]
      },
      {
        "name": "cards-collection",
        "instances": [
          "#collections-bottom"
        ]
      },
      {
        "name": "accordion-faq",
        "instances": [
          "#faq"
        ]
      },
      {
        "name": "bing-footnotes",
        "instances": [
          "#disclaimers"
        ]
      }
    ],
    "sections": [
      {
        "id": "s1",
        "name": "Split hero",
        "selector": [
          "#shop-pc-splitHero"
        ],
        "style": "dark",
        "blocks": [
          "hero-split-video"
        ],
        "defaultContent": []
      },
      {
        "id": "s2",
        "name": "Product listing",
        "selector": [
          "#productlisting"
        ],
        "style": "dark",
        "blocks": [
          "filter-bar",
          "cards-shop-pc"
        ],
        "defaultContent": []
      },
      {
        "id": "s3",
        "name": "The Windows difference",
        "selector": [
          "#text-block-component-group"
        ],
        "style": "dark, centered",
        "blocks": [],
        "defaultContent": [
          "#text-block-component-group"
        ]
      },
      {
        "id": "s4",
        "name": "Why Windows video carousel (fragment)",
        "selector": [
          "#whywindowscarousel"
        ],
        "style": "dark",
        "blocks": [
          "carousel-video"
        ],
        "defaultContent": []
      },
      {
        "id": "s5",
        "name": "Shop PC collections",
        "selector": [
          "#collections-bottom"
        ],
        "style": "dark-navy",
        "blocks": [
          "cards-collection"
        ],
        "defaultContent": [
          "#collections-bottom h2"
        ]
      },
      {
        "id": "s6",
        "name": "FAQ",
        "selector": [
          "#faq"
        ],
        "style": "dark",
        "blocks": [
          "accordion-faq"
        ],
        "defaultContent": [
          "#faq h2"
        ]
      },
      {
        "id": "s7",
        "name": "Disclaimers",
        "selector": [
          "#disclaimers"
        ],
        "style": "dark",
        "blocks": [
          "bing-footnotes"
        ],
        "defaultContent": []
      }
    ]
  };
  var EXTRA_METADATA = { theme: "dark, windows" };
  var parsers = {
    "hero-split-video": parse,
    "filter-bar": parse2,
    "cards-shop-pc": parse3,
    "carousel-video": parse4,
    "cards-collection": parse5,
    "accordion-faq": parse6,
    "bing-footnotes": parse7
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
  function findBlocksOnPage(document, template, url) {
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
        matches = document.querySelectorAll(selector);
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
    const { document, params } = payload;
    executeTransformers("beforeTransform", document.body, payload, earlyTransformers);
    const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
      element.setAttribute("data-excat-block", String(i));
      return { name, selector };
    });
    const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
      const target = (section.selector || []).map((s) => {
        try {
          return document.querySelector(s);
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
  function localMedia(u) {
    if (!u) return null;
    if (windows_shop_pcs_default[u]) return windows_shop_pcs_default[u];
    try {
      const parsed = new URL(u);
      return windows_shop_pcs_default[parsed.href] || windows_shop_pcs_default[`${parsed.origin}${parsed.pathname}`] || null;
    } catch (e) {
      return null;
    }
  }
  function localizeMedia(root) {
    root.querySelectorAll("img[src]").forEach((img) => {
      const local = localMedia(img.getAttribute("src"));
      if (local) img.setAttribute("src", local);
    });
    root.querySelectorAll("source[srcset]").forEach((source) => {
      const local = localMedia(source.getAttribute("srcset").split(",")[0].trim().split(/\s+/)[0]);
      if (local) source.setAttribute("srcset", local);
    });
    root.querySelectorAll("a[href]").forEach((a) => {
      const href = a.getAttribute("href");
      const local = localMedia(href);
      if (!local) return;
      if (a.textContent.trim() === href) a.textContent = local;
      a.setAttribute("href", local);
    });
  }
  var import_windows_shop_pcs_default = {
    // Live page only: open each product card's Key Highlights popup (and the retailer chooser
    // behind a Buy button) so their content is in the DOM for the parsers.
    onLoad: (_0) => __async(null, [_0], function* ({ document }) {
      yield expandInteractive({ document });
    }),
    preprocess: (payload) => {
      if (CATALOG) markPageTargets(payload);
    },
    transform: (payload) => {
      const { document, url, params } = payload;
      const main = document.body;
      params.fragments = [];
      if (!params.targets) markPageTargets(payload);
      const pageBlocks = params.targets.blocks.map((block, i) => __spreadProps(__spreadValues({}, block), { element: document.querySelector(`[data-excat-block="${i}"]`) })).filter((block) => block.element);
      executeTransformers("beforeTransform", main, __spreadProps(__spreadValues({}, payload), { pageBlocks }), lateTransformers);
      pageBlocks.forEach((block) => {
        if (!main.contains(block.element)) return;
        const parser = parsers[block.name];
        if (!parser) return;
        try {
          parser(block.element, { document, url, params });
        } catch (e) {
          console.error(`Failed to parse ${block.name} (${block.selector}):`, e);
        }
      });
      executeTransformers("afterTransform", main, payload);
      main.appendChild(document.createElement("hr"));
      const meta = __spreadValues(__spreadValues({}, WebImporter.Blocks.getMetadata(document)), EXTRA_METADATA);
      main.append(WebImporter.Blocks.getMetadataBlock(document, meta));
      WebImporter.rules.transformBackgroundImages(main, document);
      WebImporter.rules.adjustImageUrls(main, url, params.originalURL);
      localizeMedia(main);
      params.fragments.forEach(({ element }) => {
        executeTransformers("afterTransform", element, payload, earlyTransformers);
        WebImporter.rules.transformBackgroundImages(element, document);
        WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
        localizeMedia(element);
      });
      const rawPath = new URL(params.originalURL).pathname.replace(/\/$/, "").replace(/\.html?$/, "");
      const path = WebImporter.FileUtils.sanitizePath(rawPath === "" ? "/index" : rawPath);
      return [{
        element: main,
        path,
        report: { title: document.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) }
      }, ...params.fragments];
    }
  };
  return __toCommonJS(import_windows_shop_pcs_exports);
})();
