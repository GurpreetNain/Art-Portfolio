// The share image for the home page and other pages: three featured paintings
// hung side by side on a dark wall.
import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { featured, works, sourcePath } from '../../lib/works';

export const GET: APIRoute = async () => {
  const picks = (featured.length >= 3 ? featured : works).slice(0, 3);
  const h = 470;
  const tiles = await Promise.all(
    picks.map((w) => sharp(sourcePath(w.image)).rotate().resize({ height: h, width: 360, fit: 'inside' }).toBuffer({ resolveWithObject: true })),
  );
  const gap = 36;
  const total = tiles.reduce((s, t) => s + t.info.width, 0) + gap * (tiles.length - 1);
  let x = Math.round((1200 - total) / 2);
  const layers = tiles.map((t) => {
    const layer = { input: t.data, left: x, top: Math.round((630 - t.info.height) / 2) };
    x += t.info.width + gap;
    return layer;
  });
  const glow = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><radialGradient id="g" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#d9a25e" stop-opacity=".22"/><stop offset="1" stop-color="#d9a25e" stop-opacity="0"/></radialGradient></defs><rect width="1200" height="630" fill="url(#g)"/></svg>`,
  );
  const out = await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#14100d' } })
    .composite([{ input: glow }, ...layers])
    .jpeg({ quality: 84, mozjpeg: true })
    .toBuffer();
  return new Response(new Uint8Array(out), { headers: { 'Content-Type': 'image/jpeg' } });
};
