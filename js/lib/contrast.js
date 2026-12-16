/**
 * WCAG 2.2 contrast math.
 *
 * Relative luminance (WCAG 2.2, "relative luminance" definition):
 *   each sRGB channel c in 0-1 becomes
 *     c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ^ 2.4
 *   L = 0.2126 R + 0.7152 G + 0.0722 B
 *
 * Contrast ratio = (L1 + 0.05) / (L2 + 0.05), L1 being the lighter color.
 */

import { parseHex, srgbToLinear } from './color.js';

/** WCAG thresholds. Ratios are compared unrounded, as the spec requires. */
export const THRESHOLDS = Object.freeze({
  aaNormal: 4.5,
  aaLarge: 3,
  aaaNormal: 7,
  aaaLarge: 4.5,
  nonText: 3,
});

/**
 * @param {string | import('./color.js').Rgb} color hex string or rgb object
 * @returns {number} 0 (black) to 1 (white)
 */
export function relativeLuminance(color) {
  const rgb = typeof color === 'string' ? parseHex(color) : color;
  if (!rgb) throw new TypeError(`Not a hex color: ${color}`);
  const r = srgbToLinear(rgb.r / 255);
  const g = srgbToLinear(rgb.g / 255);
  const b = srgbToLinear(rgb.b / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Contrast ratio between two colors, from 1 to 21. Order does not matter.
 *
 * @param {string | import('./color.js').Rgb} a
 * @param {string | import('./color.js').Rgb} b
 */
export function contrastRatio(a, b) {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * @typedef {object} WcagResult
 * @property {boolean} aaNormal   AA, body text (4.5:1)
 * @property {boolean} aaLarge    AA, large text: 24px, or 18.66px bold (3:1)
 * @property {boolean} aaaNormal  AAA, body text (7:1)
 * @property {boolean} aaaLarge   AAA, large text (4.5:1)
 * @property {boolean} nonText    AA, UI components and graphics (3:1)
 */

/**
 * @param {number} ratio
 * @returns {WcagResult}
 */
export function wcagLevels(ratio) {
  return {
    aaNormal: ratio >= THRESHOLDS.aaNormal,
    aaLarge: ratio >= THRESHOLDS.aaLarge,
    aaaNormal: ratio >= THRESHOLDS.aaaNormal,
    aaaLarge: ratio >= THRESHOLDS.aaaLarge,
    nonText: ratio >= THRESHOLDS.nonText,
  };
}

/**
 * The best level a ratio reaches for body text: "AAA", "AA", "AA Large" or
 * "Fail".
 *
 * @param {number} ratio
 */
export function ratingLabel(ratio) {
  if (ratio >= THRESHOLDS.aaaNormal) return 'AAA';
  if (ratio >= THRESHOLDS.aaNormal) return 'AA';
  if (ratio >= THRESHOLDS.aaLarge) return 'AA Large';
  return 'Fail';
}

/**
 * Formats a ratio as "4.47:1". Truncates instead of rounding so a value that
 * fails a threshold never displays as if it passes (4.499 shows 4.49, not 4.50).
 *
 * @param {number} ratio
 */
export function formatRatio(ratio) {
  const truncated = Math.floor(ratio * 100 + 1e-9) / 100;
  return `${truncated.toFixed(2)}:1`;
}

/**
 * Black or white, whichever reads better on the given background.
 *
 * @param {string} background hex
 * @returns {'#000000' | '#ffffff'}
 */
export function bestTextColor(background) {
  return contrastRatio(background, '#000000') >= contrastRatio(background, '#ffffff') ? '#000000' : '#ffffff';
}
