// Runs automatically before every build (npm run build).
// Fetches the latest Substack posts and saves them, with their cover images,
// so the Reading Room is always up to date. If Substack can't be reached,
// it keeps the last saved posts and the build carries on.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import site from '../site.config.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataFile = path.join(root, 'src', 'data', 'substack.json');
const coverDir = path.join(root, 'public', 'reading-room');
const feedUrl = `${site.substack.replace(/\/$/, '')}/feed`;
const MAX_POSTS = 12;

const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s = '') =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => entities[n.toLowerCase()] ?? m);

function tag(xml, name) {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`));
  if (!m) return '';
  return m[1].replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1').trim();
}
const attr = (xml, name, a) => xml.match(new RegExp(`<${name}[^>]*\\s${a}="([^"]+)"`))?.[1] ?? '';
const plain = (html) =>
  decode(
    html
      // drop Substack's share / subscribe buttons and image captions
      .replace(/<p class="button-wrapper"[\s\S]*?<\/p>/gi, ' ')
      .replace(/<div class="subscription-widget[\s\S]*?<\/div>\s*<\/div>/gi, ' ')
      .replace(/<figcaption[\s\S]*?<\/figcaption>/gi, ' ')
      .replace(/<(br|\/p|\/h\d|\/li)[^>]*>/gi, ' ')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/\s+/g, ' ')
    .trim();

function excerpt(text, words = 46) {
  const w = text.split(' ');
  return w.length <= words ? text : w.slice(0, words).join(' ').replace(/[,;:.!?…-]+$/, '') + '…';
}

async function readExisting() {
  try { return JSON.parse(await fs.readFile(dataFile, 'utf8')); } catch { return { posts: [] }; }
}

async function main() {
  const existing = await readExisting();
  let xml;
  try {
    const res = await fetch(feedUrl, { signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'portfolio-site-build' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    xml = await res.text();
    if (!xml.includes('<item')) throw new Error('feed had no posts');
  } catch (err) {
    console.warn(`[reading room] Couldn't fetch ${feedUrl} (${err.message}). Using the ${existing.posts.length} saved posts.`);
    return;
  }

  await fs.mkdir(coverDir, { recursive: true });
  const items = xml.split(/<item>/).slice(1).map((c) => c.split('</item>')[0]).slice(0, MAX_POSTS);
  const posts = [];

  for (const it of items) {
    const link = tag(it, 'link');
    const slug = (link.split('/p/')[1] || link.split('/').filter(Boolean).pop() || 'post').replace(/[^a-z0-9-]/gi, '').slice(0, 80);
    const post = {
      slug,
      title: decode(tag(it, 'title')).trim(),
      subtitle: decode(tag(it, 'description')).trim(),
      url: link,
      date: new Date(tag(it, 'pubDate')).toISOString(),
      excerpt: excerpt(plain(tag(it, 'content:encoded'))),
      cover: null,
    };

    const coverUrl = attr(it, 'enclosure', 'url');
    const coverFile = `${slug}.webp`;
    const coverPath = path.join(coverDir, coverFile);
    if (coverUrl) {
      try {
        const r = await fetch(coverUrl, { signal: AbortSignal.timeout(20000) });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const buf = Buffer.from(await r.arrayBuffer());
        const info = await sharp(buf).rotate().resize({ width: 720, withoutEnlargement: true }).webp({ quality: 78 }).toFile(coverPath);
        post.cover = { src: `/reading-room/${coverFile}`, width: info.width, height: info.height };
      } catch (err) {
        const old = existing.posts.find((p) => p.slug === slug)?.cover;
        if (old) post.cover = old;
        console.warn(`[reading room] Cover for "${post.title}" not updated (${err.message}).`);
      }
    }
    posts.push(post);
  }

  await fs.mkdir(path.dirname(dataFile), { recursive: true });
  await fs.writeFile(dataFile, JSON.stringify({ fetchedAt: new Date().toISOString(), feed: feedUrl, posts }, null, 2) + '\n');
  console.log(`[reading room] Saved ${posts.length} posts from Substack.`);
}

main().catch((err) => {
  console.warn(`[reading room] Skipped (${err.message}). The site will use the last saved posts.`);
});
