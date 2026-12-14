// A share image (1200×630) for every painting: the work on its own dark,
// colour-matched wall. Used by WhatsApp, Instagram, X, iMessage previews.
import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { works, palette, sourcePath, type Work } from '../../lib/works';

export function getStaticPaths() {
  return works.map((work) => ({ params: { slug: work.slug }, props: { work } }));
}

export const GET: APIRoute = async ({ props }) => {
  const work = props.work as Work;
  const p = await palette(work);
  const painting = await sharp(sourcePath(work.image))
    .rotate()
    .resize({ width: 1040, height: 534, fit: 'inside' })
    .toBuffer();

  const glow = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
      <defs><radialGradient id="g" cx="50%" cy="50%" r="55%">
        <stop offset="0" stop-color="${p.glow}" stop-opacity=".28"/>
        <stop offset="1" stop-color="${p.glow}" stop-opacity="0"/>
      </radialGradient></defs>
      <rect width="1200" height="630" fill="url(#g)"/>
    </svg>`,
  );

  const out = await sharp({ create: { width: 1200, height: 630, channels: 3, background: p.ground } })
    .composite([{ input: glow }, { input: painting, gravity: 'center' }])
    .jpeg({ quality: 84, mozjpeg: true })
    .toBuffer();

  return new Response(new Uint8Array(out), { headers: { 'Content-Type': 'image/jpeg' } });
};
