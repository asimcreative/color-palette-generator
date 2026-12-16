/**
 * Color conversions between hex, sRGB, HSL and OKLab / OKLCH.
 * Pure functions, no DOM, so they run the same in the browser and in Node.
 *
 * Conventions:
 *   hex   "#rrggbb", lowercase
 *   rgb   { r, g, b } integers 0-255
 *   hsl   { h: 0-360, s: 0-100, l: 0-100 }
 *   oklab { L: 0-1, a, b }
 *   oklch { L: 0-1, C: >= 0, h: 0-360 }
 */

/** @typedef {{ r: number, g: number, b: number }} Rgb */
/** @typedef {{ h: number, s: number, l: number }} Hsl */
/** @typedef {{ L: number, a: number, b: number }} Oklab */
/** @typedef {{ L: number, C: number, h: number }} Oklch */

/**
 * @param {number} value
 * @param {number} min
 * @param {number} max
 */
export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Wraps any angle into the 0 (inclusive) to 360 (exclusive) range.
 *
 * @param {number} hue
 */
export function wrapHue(hue) {
  const h = hue % 360;
  return h < 0 ? h + 360 : h;
}

/**
 * Parses "#abc", "abc", "#aabbcc" or "aabbcc" (any case, surrounding space
 * allowed). Returns null for anything else.
 *
 * @param {string} input
 * @returns {Rgb | null}
 */
export function parseHex(input) {
  if (typeof input !== 'string') return null;
  let hex = input.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(hex)) {
    hex = hex
      .split('')
      .map((c) => c + c)
      .join('');
  }
  if (!/^[0-9a-f]{6}$/i.test(hex)) return null;
  const n = parseInt(hex, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

/**
 * Normalises user input to "#rrggbb", or null when it is not a hex color.
 *
 * @param {string} input
 */
export function normalizeHex(input) {
  const rgb = parseHex(input);
  return rgb ? rgbToHex(rgb) : null;
}

/**
 * @param {Rgb} rgb
 * @returns {string}
 */
export function rgbToHex({ r, g, b }) {
  const part = (/** @type {number} */ v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return `#${part(r)}${part(g)}${part(b)}`;
}

/**
 * @param {Rgb} rgb
 * @returns {Hsl} unrounded values
 */
export function rgbToHsl({ r, g, b }) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;

  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
  }

  return { h: wrapHue(h), s: s * 100, l: l * 100 };
}

/**
 * @param {Hsl} hsl
 * @returns {Rgb} rounded integers
 */
export function hslToRgb({ h, s, l }) {
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;
  const hue = wrapHue(h);
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = ln - c / 2;
  let rgb;

  if (hue < 60) rgb = [c, x, 0];
  else if (hue < 120) rgb = [x, c, 0];
  else if (hue < 180) rgb = [0, c, x];
  else if (hue < 240) rgb = [0, x, c];
  else if (hue < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];

  return {
    r: Math.round((rgb[0] + m) * 255),
    g: Math.round((rgb[1] + m) * 255),
    b: Math.round((rgb[2] + m) * 255),
  };
}

/**
 * @param {string} hex
 * @returns {Hsl}
 */
export function hexToHsl(hex) {
  const rgb = parseHex(hex);
  if (!rgb) throw new TypeError(`Not a hex color: ${hex}`);
  return rgbToHsl(rgb);
}

/**
 * @param {Hsl} hsl
 */
export function hslToHex(hsl) {
  return rgbToHex(hslToRgb(hsl));
}

/**
 * sRGB transfer function: 0-1 encoded channel to linear light.
 * The 0.04045 threshold is the one used by the sRGB standard and by WCAG 2.2.
 *
 * @param {number} c encoded channel, 0-1
 */
export function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/**
 * @param {number} c linear channel, 0-1
 */
export function linearToSrgb(c) {
  return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
}

/**
 * sRGB to OKLab (Björn Ottosson, 2020).
 *
 * @param {Rgb} rgb
 * @returns {Oklab}
 */
export function rgbToOklab({ r, g, b }) {
  const lr = srgbToLinear(r / 255);
  const lg = srgbToLinear(g / 255);
  const lb = srgbToLinear(b / 255);

  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);

  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

/**
 * OKLab to linear-light sRGB channels (0-1, may fall outside the gamut).
 *
 * @param {Oklab} lab
 * @returns {[number, number, number]}
 */
export function oklabToLinearRgb({ L, a, b }) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;

  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/**
 * @param {Oklab} lab
 * @returns {Rgb} rounded and clamped to 0-255
 */
export function oklabToRgb(lab) {
  const [r, g, b] = oklabToLinearRgb(lab).map((c) => clamp(linearToSrgb(clamp(c, 0, 1)), 0, 1) * 255);
  return { r: Math.round(r), g: Math.round(g), b: Math.round(b) };
}

/**
 * @param {Oklab} lab
 * @returns {Oklch}
 */
export function oklabToOklch({ L, a, b }) {
  const C = Math.hypot(a, b);
  const h = C < 1e-7 ? 0 : wrapHue((Math.atan2(b, a) * 180) / Math.PI);
  return { L, C, h };
}

/**
 * @param {Oklch} lch
 * @returns {Oklab}
 */
export function oklchToOklab({ L, C, h }) {
  const rad = (h * Math.PI) / 180;
  return { L, a: C * Math.cos(rad), b: C * Math.sin(rad) };
}

/**
 * @param {string} hex
 * @returns {Oklch}
 */
export function hexToOklch(hex) {
  const rgb = parseHex(hex);
  if (!rgb) throw new TypeError(`Not a hex color: ${hex}`);
  return oklabToOklch(rgbToOklab(rgb));
}

/**
 * True when an OKLCH color fits inside the sRGB gamut.
 *
 * @param {Oklch} lch
 */
export function inSrgbGamut(lch) {
  const eps = 1e-6;
  return oklabToLinearRgb(oklchToOklab(lch)).every((c) => c >= -eps && c <= 1 + eps);
}

/**
 * Converts OKLCH to hex. Colors outside sRGB keep their lightness and hue
 * and lose chroma until they fit (binary search), which looks far better
 * than clipping each channel.
 *
 * @param {Oklch} lch
 */
export function oklchToHex({ L, C, h }) {
  const light = clamp(L, 0, 1);
  let chroma = Math.max(0, C);

  if (!inSrgbGamut({ L: light, C: chroma, h })) {
    let lo = 0;
    let hi = chroma;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (inSrgbGamut({ L: light, C: mid, h })) lo = mid;
      else hi = mid;
    }
    chroma = lo;
  }

  return rgbToHex(oklabToRgb(oklchToOklab({ L: light, C: chroma, h })));
}

/**
 * Formats a hex color as a CSS rgb() string, for display.
 *
 * @param {string} hex
 */
export function formatRgb(hex) {
  const rgb = parseHex(hex);
  if (!rgb) return '';
  return `rgb(${rgb.r} ${rgb.g} ${rgb.b})`;
}

/**
 * Formats a hex color as a CSS hsl() string with whole-number values.
 *
 * @param {string} hex
 */
export function formatHsl(hex) {
  const rgb = parseHex(hex);
  if (!rgb) return '';
  const { h, s, l } = rgbToHsl(rgb);
  return `hsl(${Math.round(h) % 360} ${Math.round(s)}% ${Math.round(l)}%)`;
}
