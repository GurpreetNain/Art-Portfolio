// Build-time palette extraction. For every painting we find its main colours
// (k-means in OKLab on a tiny thumbnail) and derive:
//   ground – a very dark tint of the painting for the page background
//   glow   – the painting's most characteristic colour, as soft "lamplight"
//   swatches – up to five colours, shown as a small strip on the painting page
//   lqip   – a tiny blurred preview so nothing pops in harshly
import sharp from 'sharp';
import { rgbToOklab, labToLch, lchToRgb, hex, contrast, hexToRgb, type Lab, type RGB } from './color';

export interface Palette {
  ground: string;
  glow: string;
  swatches: string[];
  lqip: string;
}

const PAPER: RGB = hexToRgb('#efe6d6'); // main text colour
const MUTED: RGB = hexToRgb('#b8aa94'); // secondary text colour
const cache = new Map<string, Promise<Palette>>();

export function paletteFor(file: string): Promise<Palette> {
  if (!cache.has(file)) cache.set(file, compute(file));
  return cache.get(file)!;
}

async function compute(file: string): Promise<Palette> {
  const { data, info } = await sharp(file)
    .resize(56, 56, { fit: 'inside' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const px: Lab[] = [];
  for (let i = 0; i < data.length; i += info.channels) px.push(rgbToOklab([data[i], data[i + 1], data[i + 2]]));

  const clusters = kmeans(px, 6);
  const total = px.length;
  const ranked = clusters
    .map((c) => ({ lab: c.center, w: c.size / total, ...labToLch(c.center) }))
    .filter((c) => c.w > 0)
    .sort((a, b) => b.w - a.w);

  // Ground: hue of the dominant colour, ignoring near-white paper / near-black shadows.
  const hued = ranked.find((c) => c.C > 0.025 && c.L > 0.22 && c.L < 0.92) ?? ranked[0];
  let ground = lchToRgb(0.2, Math.min(hued.C * 0.55, 0.045), hued.h);

  // Glow: the colour with the most "presence" (chroma weighted by area).
  const glowSrc = [...ranked].sort((a, b) => b.C * Math.sqrt(b.w) - a.C * Math.sqrt(a.w))[0];
  const glow = lchToRgb(0.76, Math.min(Math.max(glowSrc.C, 0.05), 0.13), glowSrc.h);

  // Keep text readable on every ground (WCAG AA: 4.5:1 for small muted text).
  let L = 0.2;
  while ((contrast(MUTED, ground) < 4.6 || contrast(PAPER, ground) < 7) && L > 0.08) {
    L -= 0.01;
    ground = lchToRgb(L, Math.min(hued.C * 0.55, 0.045), hued.h);
  }

  const swatches = ranked.slice(0, 5).map((c) => hex(lchToRgb(c.L, c.C, c.h)));

  const tiny = await sharp(file).resize(14, 14, { fit: 'inside' }).jpeg({ quality: 55 }).toBuffer();
  return {
    ground: hex(ground),
    glow: hex(glow),
    swatches,
    lqip: `data:image/jpeg;base64,${tiny.toString('base64')}`,
  };
}

function kmeans(points: Lab[], k: number) {
  // Deterministic start: centres spread across lightness quantiles.
  const sorted = [...points].sort((a, b) => a[0] - b[0]);
  let centers: Lab[] = Array.from({ length: k }, (_, i) => sorted[Math.floor(((i + 0.5) / k) * sorted.length)]);
  let assign = new Array(points.length).fill(0);
  for (let iter = 0; iter < 14; iter++) {
    assign = points.map((p) => {
      let best = 0, bd = Infinity;
      centers.forEach((c, j) => {
        const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2;
        if (d < bd) { bd = d; best = j; }
      });
      return best;
    });
    centers = centers.map((c, j) => {
      const mine = points.filter((_, i) => assign[i] === j);
      if (!mine.length) return c;
      return [0, 1, 2].map((d) => mine.reduce((s, p) => s + p[d], 0) / mine.length) as Lab;
    });
  }
  return centers.map((center, j) => ({ center, size: assign.filter((a) => a === j).length }));
}
