import site from '../../site.config.mjs';
import type { Work } from './works';

const abs = (p: string) => new URL(p, site.url).toString();

export const person = {
  '@type': 'Person',
  '@id': abs('/#artist'),
  name: site.name,
  url: abs('/'),
  jobTitle: 'Painter and writer',
  sameAs: [`https://www.instagram.com/${site.instagram}/`, site.substack],
};

export const personLd = {
  '@context': 'https://schema.org',
  ...person,
  image: abs('/og/site.jpg'),
  description: site.description,
};

export function artworkLd(w: Work) {
  return {
    '@context': 'https://schema.org',
    '@type': 'VisualArtwork',
    name: w.title,
    url: abs(`/work/${w.slug}/`),
    image: abs(`/og/${w.slug}.jpg`),
    description: w.alt,
    creator: person,
    ...(w.year && { dateCreated: w.year }),
    ...(w.medium && { artMedium: w.medium }),
    ...(w.dimensions && { size: w.dimensions }),
    ...(w.related_substack_url && { subjectOf: { '@type': 'BlogPosting', url: w.related_substack_url } }),
  };
}
