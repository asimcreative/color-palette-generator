/**
 * Shade and tint scales from 50 (lightest) to 950 (darkest), the naming
 * used by Tailwind CSS and most design systems.
 *
 * Steps are built in OKLCH: the hue of the source color is kept, lightness
 * follows a fixed perceptual curve and chroma tapers towards both ends so
 * tints do not turn neon and shades do not go muddy. Anything outside sRGB
 * is brought back in by lowering chroma, never by shifting hue.
 */

import { hexToOklch, normalizeHex, oklchToHex } from './color.js';

export const STEPS = Object.freeze([50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]);

/** Target OKLCH lightness for each step. */
export const LIGHTNESS = Object.freeze([0.971, 0.936, 0.885, 0.808, 0.71, 0.62, 0.54, 0.46, 0.385, 0.325, 0.24]);

/** Share of the source chroma kept at each step. */
export const CHROMA_FACTOR = Object.freeze([0.28, 0.42, 0.62, 0.84, 0.96, 1, 0.97, 0.88, 0.76, 0.64, 0.5]);

/**
 * @typedef {object} ScaleStep
 * @property {number} step 50, 100, ... 950
 * @property {string} hex
 */

/**
 * @param {string} hex
 * @returns {ScaleStep[]}
 */
export function buildScale(hex) {
  const source = normalizeHex(hex);
  if (!source) throw new TypeError(`Not a hex color: ${hex}`);
  const { C, h } = hexToOklch(source);

  return STEPS.map((step, i) => ({
    step,
    hex: oklchToHex({ L: LIGHTNESS[i], C: C * CHROMA_FACTOR[i], h }),
  }));
}

/**
 * The step whose lightness is closest to the source color, so the UI can
 * point out where the original sits in its own scale.
 *
 * @param {string} hex
 */
export function nearestStep(hex) {
  const source = normalizeHex(hex);
  if (!source) throw new TypeError(`Not a hex color: ${hex}`);
  const { L } = hexToOklch(source);
  let best = 0;
  LIGHTNESS.forEach((value, i) => {
    if (Math.abs(value - L) < Math.abs(LIGHTNESS[best] - L)) best = i;
  });
  return STEPS[best];
}

/**
 * Scale as a plain object: { 50: '#...', 100: '#...', ... }.
 *
 * @param {string} hex
 * @returns {Record<number, string>}
 */
export function scaleObject(hex) {
  /** @type {Record<number, string>} */
  const out = {};
  for (const { step, hex: value } of buildScale(hex)) out[step] = value;
  return out;
}
