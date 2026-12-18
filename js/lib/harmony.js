/**
 * Color harmony rules on the HSL color wheel.
 *
 * Every rule returns the base color first, so index 0 is always the color
 * the palette was built from. Rules with fewer hues than swatches repeat
 * their hues in lighter and darker tiers.
 */

import { clamp, hexToHsl, hslToHex, normalizeHex, parseHex, wrapHue } from './color.js';

/**
 * @typedef {object} HarmonyRule
 * @property {string} label
 * @property {string} description
 * @property {number[]} hues hue offsets in degrees, base first
 */

/** @type {Readonly<Record<string, HarmonyRule>>} */
export const HARMONIES = Object.freeze({
  complementary: {
    label: 'Complementary',
    description: 'The base and the hue opposite it on the color wheel (180°), plus lighter and darker tones.',
    hues: [0, 180],
  },
  analogous: {
    label: 'Analogous',
    description: 'Neighbouring hues 30° and 60° either side of the base. Calm and cohesive.',
    hues: [0, 30, -30, 60, -60],
  },
  triadic: {
    label: 'Triadic',
    description: 'Three hues spaced evenly, 120° apart. Vivid and balanced.',
    hues: [0, 120, 240],
  },
  splitComplementary: {
    label: 'Split complementary',
    description: 'The base plus the two hues either side of its complement (150° and 210°).',
    hues: [0, 150, 210],
  },
  tetradic: {
    label: 'Tetradic (square)',
    description: 'Four hues spaced 90° apart. Rich, works best with one dominant color.',
    hues: [0, 90, 180, 270],
  },
  monochrome: {
    label: 'Monochrome',
    description: 'One hue at different lightness levels. Safe and elegant.',
    hues: [0],
  },
});

export const HARMONY_KEYS = Object.freeze(Object.keys(HARMONIES));

export const MIN_COLORS = 3;
export const MAX_COLORS = 8;

/**
 * Largest RGB channel spread (0-255) that still counts as a neutral color.
 * Rotating the hue of white, black or a gray changes nothing visible, so
 * hue-based rules would repeat the same swatch.
 */
const NEUTRAL_CHROMA = 12;

/**
 * True for white, black, grays and colors so close to gray that a hue
 * rotation gives (almost) the same color.
 *
 * @param {string} hex
 */
export function isNeutral(hex) {
  const rgb = parseHex(hex);
  if (!rgb) return false;
  return Math.max(rgb.r, rgb.g, rgb.b) - Math.min(rgb.r, rgb.g, rgb.b) <= NEUTRAL_CHROMA;
}

/** Lightness range kept for derived colors, so nothing becomes pure black or white. */
const L_MIN = 12;
const L_MAX = 92;
const TIER_STEP = 16;

/**
 * Lightness shift for a repeated hue: tier 0 = 0, 1 = +16, 2 = -16, 3 = +32...
 *
 * @param {number} tier
 */
export function tierShift(tier) {
  if (tier === 0) return 0;
  const size = Math.ceil(tier / 2) * TIER_STEP;
  return tier % 2 === 1 ? size : -size;
}

/**
 * Applies a lightness shift, reflecting it to the other side of the base
 * when it would leave the allowed range.
 *
 * @param {number} l base lightness
 * @param {number} shift
 */
export function shiftLightness(l, shift) {
  let next = l + shift;
  if (next > L_MAX || next < L_MIN) next = l - shift;
  return clamp(next, L_MIN, L_MAX);
}

/**
 * Evenly spread lightness values around the base for a monochrome palette.
 * The base keeps its exact value; the others are spaced by `step` and the
 * whole window slides to stay inside L_MIN..L_MAX.
 *
 * @param {number} baseL
 * @param {number} count
 * @returns {number[]} base first, then the rest from light to dark
 */
export function monochromeLightness(baseL, count) {
  const step = Math.min(14, (L_MAX - L_MIN) / Math.max(1, count - 1));
  const below = Math.floor((count - 1) / 2);
  let start = baseL - below * step;
  let end = start + (count - 1) * step;
  if (start < L_MIN) {
    end += L_MIN - start;
    start = L_MIN;
  }
  if (end > L_MAX) {
    start -= end - L_MAX;
    end = L_MAX;
  }
  start = Math.max(L_MIN, start);

  const values = [];
  for (let i = 0; i < count; i++) values.push(start + i * step);

  // Swap the slot closest to the base for the exact base value.
  let closest = 0;
  values.forEach((v, i) => {
    if (Math.abs(v - baseL) < Math.abs(values[closest] - baseL)) closest = i;
  });
  const others = values.filter((_, i) => i !== closest).sort((a, b) => b - a);
  return [baseL, ...others];
}

/**
 * Builds a palette from a base color with the given harmony rule.
 *
 * @param {string} baseHex
 * @param {string} type key of HARMONIES
 * @param {number} [count]
 * @returns {string[]} hex colors, base first
 */
export function harmony(baseHex, type, count = 5) {
  const base = normalizeHex(baseHex);
  if (!base) throw new TypeError(`Not a hex color: ${baseHex}`);
  const rule = HARMONIES[type];
  if (!rule) throw new RangeError(`Unknown harmony: ${type}`);
  const n = clamp(Math.round(count), MIN_COLORS, MAX_COLORS);
  const { h, s, l } = hexToHsl(base);

  // A neutral base has no hue to rotate: spread it over lightness instead,
  // so every rule still gives distinct swatches.
  if (type === 'monochrome' || isNeutral(base)) {
    return monochromeLightness(l, n).map((light, i) => (i === 0 ? base : hslToHex({ h, s, l: light })));
  }

  const colors = [base];
  for (let i = 1; i < n; i++) {
    const offset = rule.hues[i % rule.hues.length];
    const tier = Math.floor(i / rule.hues.length);
    colors.push(hslToHex({ h: wrapHue(h + offset), s, l: shiftLightness(l, tierShift(tier)) }));
  }
  return colors;
}

/**
 * The hue offsets a rule uses for `count` swatches (for tests and the UI
 * color wheel).
 *
 * @param {string} type
 * @param {number} count
 */
export function hueOffsets(type, count) {
  const rule = HARMONIES[type];
  if (!rule) throw new RangeError(`Unknown harmony: ${type}`);
  return Array.from({ length: count }, (_, i) => rule.hues[i % rule.hues.length]);
}
