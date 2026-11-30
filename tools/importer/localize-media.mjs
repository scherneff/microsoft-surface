#!/usr/bin/env node
/* eslint-disable no-console */
/**
 * Copies a migrated page's external media (images and MP4 videos) into the workspace media
 * folder (content/media-da/<page path>/…), so Edge Delivery serves them same-origin from the
 * Media Bus, and writes a URL map the page's import script uses to point the content at the
 * copies (re-imports keep them).
 *
 * Usage (from the project root):
 *   node tools/importer/localize-media.mjs --map tools/importer/media-maps/<name>.js \
 *     <page path> [<page path> …]
 *   e.g. en-us/windows/shop-pcs/gaming-pcs en-us/windows/fragments/why-windows-carousel
 *
 * Reads content/<page path>.plain.html, downloads every external <img src>, <source srcset>
 * and MP4 link, checks Edge Delivery's Media Bus limits (images: JPG/PNG/WEBP/AVIF ≤ 20 MB;
 * videos: MP4 ≤ 36 MB), stores each file once as content/media-da/<page path>/<name>-<hash>.<ext>
 * and writes the map as an ES module: export default { "<source url>": "/media-da/…" }.
 * Files already downloaded are reused.
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const LIMITS = { image: 20 * 1024 * 1024, video: 36 * 1024 * 1024 };
const TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'video/mp4': 'mp4',
};
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36';

const args = process.argv.slice(2);
const mapIdx = args.indexOf('--map');
if (mapIdx < 0 || !args[mapIdx + 1]) {
  console.error('Usage: node tools/importer/localize-media.mjs --map <map.js> <page path> […]');
  process.exit(2);
}
const mapFile = args[mapIdx + 1];
const pages = args.filter((a, i) => i !== mapIdx && i !== mapIdx + 1);

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const isExternal = (u) => /^https?:\/\//i.test(u);
const isVideo = (u) => /\.mp4(\?|#|$)/i.test(u) || /^https?:\/\/videos\.ctfassets\.net\//i.test(u);

function slugFor(url) {
  const { pathname } = new URL(url);
  const last = decodeURIComponent(pathname.split('/').filter(Boolean).pop() || 'media');
  return last.replace(/\.[a-z0-9]{2,5}$/i, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'media';
}

function collect(html) {
  const urls = new Set();
  for (const m of html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/gi)) urls.add(decode(m[1]));
  for (const m of html.matchAll(/<source\b[^>]*\bsrcset="([^"]+)"/gi)) {
    decode(m[1]).split(',').map((s) => s.trim().split(/\s+/)[0]).forEach((u) => urls.add(u));
  }
  for (const m of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)) {
    const u = decode(m[1]);
    if (isVideo(u)) urls.add(u);
  }
  return [...urls].filter(isExternal);
}

async function download(url) {
  const resp = await fetch(url, { headers: { 'user-agent': UA, accept: '*/*' }, redirect: 'follow' });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const type = (resp.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  const buf = Buffer.from(await resp.arrayBuffer());
  return { type, buf };
}

const existing = {};
if (fs.existsSync(mapFile)) {
  const text = fs.readFileSync(mapFile, 'utf8');
  const json = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  try { Object.assign(existing, JSON.parse(json)); } catch (e) { /* rebuild */ }
}

const map = { ...existing };
const report = [];
for (const page of pages) {
  const file = path.join('content', `${page}.plain.html`);
  if (!fs.existsSync(file)) {
    console.error(`❌ ${file} not found`);
    process.exitCode = 1;
    continue;
  }
  const dir = path.join('content', 'media-da', page);
  for (const url of collect(fs.readFileSync(file, 'utf8'))) {
    if (map[url] && fs.existsSync(path.join('content', map[url]))) {
      report.push({ page, url, local: map[url], status: 'reused' });
      continue;
    }
    try {
      // eslint-disable-next-line no-await-in-loop
      const { type, buf } = await download(url);
      const ext = TYPES[type];
      const kind = ext === 'mp4' ? 'video' : 'image';
      if (!ext) throw new Error(`unsupported type ${type || 'unknown'}`);
      if (buf.length > LIMITS[kind]) throw new Error(`${(buf.length / 1048576).toFixed(1)} MB exceeds the ${kind} limit`);
      const hash = crypto.createHash('sha1').update(url).digest('hex').slice(0, 8);
      const name = `${slugFor(url)}-${hash}.${ext}`;
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, name), buf);
      map[url] = `/media-da/${page}/${name}`;
      report.push({ page, url, local: map[url], status: 'downloaded', type, size: buf.length });
    } catch (e) {
      report.push({ page, url, status: 'failed', error: e.message });
      process.exitCode = 1;
    }
  }
}

fs.mkdirSync(path.dirname(mapFile), { recursive: true });
fs.writeFileSync(mapFile, `/* eslint-disable */
/**
 * External media of these pages → local copies in content/media-da (served same-origin by the
 * Edge Delivery Media Bus). Generated by tools/importer/localize-media.mjs; used by the import
 * script to rewrite <img>, <source> and video links. Re-run the script to refresh.
 * Pages: ${pages.join(', ')}
 */
export default ${JSON.stringify(map, null, 2)};
`);

report.forEach((r) => {
  const size = r.size ? ` ${(r.size / 1024).toFixed(0)} KB` : '';
  console.log(`${r.status === 'failed' ? '❌' : '✅'} ${r.status}${size} ${r.local || r.error}  ← ${r.url.slice(0, 90)}`);
});
console.log(`\n${report.filter((r) => r.status !== 'failed').length}/${report.length} media localized → ${mapFile}`);
