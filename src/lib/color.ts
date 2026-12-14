// Small colour toolkit (sRGB ⇄ OKLab/OKLCH, contrast) used at build time
// to turn each painting's palette into page colours that stay readable.

export type RGB = [number, number, number]; // 0–255
export type Lab = [number, number, number]; // OKLab

const toLinear = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export function rgbToOklab([r, g, b]: RGB): Lab {
  const R = toLinear(r), G = toLinear(g), B = toLinear(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function oklabToLinear([L, a, b]: Lab): [number, number, number] {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

export const labToLch = ([L, a, b]: Lab) => ({ L, C: Math.hypot(a, b), h: Math.atan2(b, a) });

/** OKLCH → sRGB, reducing chroma until the colour fits inside the sRGB gamut. */
export function lchToRgb(L: number, C: number, h: number): RGB {
  let c = C;
  for (let i = 0; i < 40; i++) {
    const lin = oklabToLinear([L, c * Math.cos(h), c * Math.sin(h)]);
    if (lin.every((v) => v >= -0.0005 && v <= 1.0005)) {
      return lin.map((v) => Math.round(Math.min(1, Math.max(0, toGamma(v))) * 255)) as RGB;
    }
    c *= 0.9;
  }
  const lin = oklabToLinear([L, 0, 0]);
  return lin.map((v) => Math.round(Math.min(1, Math.max(0, toGamma(v))) * 255)) as RGB;
}

export const hex = (rgb: RGB) => '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('');

export function luminance([r, g, b]: RGB) {
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}
export function contrast(a: RGB, b: RGB) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
export function hexToRgb(h: string): RGB {
  const v = h.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16)) as RGB;
}
