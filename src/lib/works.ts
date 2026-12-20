import path from 'node:path';
import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import data from '../../artworks.json';
import roomData from '../../rooms.json';
import { paletteFor } from './palette';

export interface MoreImage { file: string; caption?: string; alt: string }
export interface Work {
  slug: string;
  title: string;
  year: string;
  medium: string;
  dimensions: string;
  series: string;
  note: string;
  related_substack_url: string;
  available: string;
  featured: boolean;
  image: string;
  alt: string;
  more_images?: MoreImage[];
  studio_video?: string;
  /** Small label and heading over the extra photos: [kicker, heading]. */
  more_heading?: string[];
  /** One short line shown under the title in the rooms. */
  line?: string;
  /** Hand-picked colour strip for the painting page, instead of the automatic one. */
  swatches?: string[];
  /** A closing passage set apart from the text in the display font. A blank line starts a smaller last line. */
  coda?: string;
  /** The same painting in another light (for example its night negative), crossfaded over the main image. */
  night_image?: string;
  /** Small label and heading over the studio video: [kicker, heading]. */
  video_heading?: string[];
  /** Optional two-colour room for this painting: [left, right]. */
  backdrop?: string[];
  /** Optional light effect in the room while this painting is lit, e.g. "sunrise". */
  effect?: string;
  /** A coloured gallery light on the canvas: which corner it comes from, and its colour. */
  light?: { from: 'tl' | 't' | 'tr'; color: string };
}
export interface Room {
  slug: string;
  title: string;
  number: string;
  epigraph: string;
  source?: string;
  source_url?: string;
}

const files = import.meta.glob<{ default: ImageMetadata }>(
  '/artworks/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}',
  { eager: true },
);

/** The optimisable image for a file in /artworks, with a friendly error if it's missing. */
export function imageFor(file: string): ImageMetadata {
  const hit = files[`/artworks/${file}`];
  if (!hit) {
    throw new Error(
      `\n\n  Can't find the picture "artworks/${file}".\n  Check that the file is in the artworks folder and that its name in artworks.json matches exactly (including .jpg).\n`,
    );
  }
  return hit.default;
}
export const sourcePath = (file: string) => path.join(process.cwd(), 'artworks', file);

export const rooms: Room[] = roomData.rooms;
const all: Work[] = (data.artworks as Work[]).filter((w) => w.slug && w.image);

for (const w of all) {
  if (!rooms.some((r) => r.slug === w.series)) {
    console.warn(`[artworks.json] "${w.slug}" has series "${w.series}", which isn't a room in rooms.json. It will appear at the end.`);
  }
}

/** All works, in room order, then the order they appear in artworks.json. */
export const works: Work[] = [
  ...rooms.flatMap((r) => all.filter((w) => w.series === r.slug)),
  ...all.filter((w) => !rooms.some((r) => r.slug === w.series)),
];

export const featured = works.filter((w) => w.featured);
export const roomFor = (w: Work) => rooms.find((r) => r.slug === w.series);
export const worksIn = (r: Room) => works.filter((w) => w.series === r.slug);

export function neighbours(w: Work) {
  const i = works.indexOf(w);
  return { prev: works[i - 1], next: works[i + 1] };
}

export const palette = (w: Work) => paletteFor(sourcePath(w.image));

export const metaLine = (w: Work) => [w.year, w.medium, w.dimensions].filter(Boolean).join(' · ');

export function availability(w: Work) {
  switch ((w.available || '').toLowerCase()) {
    case 'yes': return 'Available';
    case 'sold': return 'Sold';
    case 'no': return 'Not for sale';
    default: return '';
  }
}

/** One shared set of sizes for every painting, so each size is only made once. */
export const PAINTING_QUALITY = 80;
export const paintingWidths = (img: ImageMetadata) =>
  [480, 800, 1200, 1600].filter((w) => w < img.width).concat(Math.min(img.width, 2000));

/** The largest WebP, used by the full-screen viewer (same file as the biggest srcset entry). */
export async function viewerSrc(file: string) {
  const img = imageFor(file);
  const out = await getImage({ src: img, width: Math.min(img.width, 2000), format: 'webp', quality: PAINTING_QUALITY });
  return out.src;
}

/** True when a note reads like verse (short lines) rather than prose. */
export const isVerse = (note: string) => {
  const lines = note.split('\n').filter((l) => l.trim());
  return lines.length >= 3 && lines.every((l) => l.length < 75);
};

export const roomHref = (r: Room) => `/rooms/${r.slug}/`;
export const workHref = (w: Work) => `/work/${w.slug}/`;
