/**
 * Lightweight dominant-colour extraction for Material You–style dynamic
 * accents. The wallpaper is drawn to a tiny offscreen canvas and sampled;
 * results are cached per URL so repeated wallpaper changes stay cheap.
 *
 * Remote wallpapers that do not send CORS headers will taint the canvas.
 * In that case we silently fall back to `null` so the user's manual accent
 * is preserved instead of showing an error for a purely cosmetic feature.
 */

const cache = new Map<string, string | null>();

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (value: number) =>
    Math.max(0, Math.min(255, Math.round(value)))
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
    }
    h /= 6;
  }
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = l * 255;
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let temp = t;
    if (temp < 0) temp += 1;
    if (temp > 1) temp -= 1;
    if (temp < 1 / 6) return p + (q - p) * 6 * temp;
    if (temp < 1 / 2) return q;
    if (temp < 2 / 3) return p + (q - p) * (2 / 3 - temp) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    hue2rgb(p, q, h + 1 / 3) * 255,
    hue2rgb(p, q, h) * 255,
    hue2rgb(p, q, h - 1 / 3) * 255,
  ];
}

/** Nudge a colour into a pleasant accent range (readable on both themes). */
function tuneAccent(r: number, g: number, b: number): string {
  const [h, s, l] = rgbToHsl(r, g, b);
  const sat = Math.min(0.62, Math.max(0.34, s));
  const light = Math.min(0.5, Math.max(0.4, l));
  const [tr, tg, tb] = hslToRgb(h, sat, light);
  return rgbToHex(tr, tg, tb);
}

function sampleImage(image: HTMLImageElement): string | null {
  const size = 48;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  try {
    context.drawImage(image, 0, 0, size, size);
    const { data } = context.getImageData(0, 0, size, size);
    let r = 0;
    let g = 0;
    let b = 0;
    let weight = 0;
    for (let i = 0; i < data.length; i += 4) {
      const alpha = data[i + 3];
      if (alpha < 128) continue;
      const pr = data[i];
      const pg = data[i + 1];
      const pb = data[i + 2];
      const [, s] = rgbToHsl(pr, pg, pb);
      // Prefer saturated pixels so muted grey photos still yield a hue.
      const w = 0.25 + s * 2;
      r += pr * w;
      g += pg * w;
      b += pb * w;
      weight += w;
    }
    if (!weight) return null;
    return tuneAccent(r / weight, g / weight, b / weight);
  } catch {
    // Tainted canvas (cross-origin wallpaper without CORS).
    return null;
  }
}

export function extractAccentFromImage(url: string): Promise<string | null> {
  if (!url) return Promise.resolve(null);
  if (cache.has(url)) return Promise.resolve(cache.get(url) ?? null);
  return new Promise((resolve) => {
    const image = new Image();
    // Same-origin (bundled) wallpapers always work; remote ones need CORS.
    image.crossOrigin = "anonymous";
    image.decoding = "async";
    image.onload = () => {
      const accent = sampleImage(image);
      cache.set(url, accent);
      resolve(accent);
    };
    image.onerror = () => {
      cache.set(url, null);
      resolve(null);
    };
    image.src = url;
  });
}
