/**
 * Palette state: colors, locks and the harmony rule, plus the operations
 * the UI performs on it. Every function returns a new object; nothing is
 * mutated, which keeps undo and URL sharing simple.
 *
 * Randomness is passed in (`rng`, a function returning 0 <= x < 1) so tests
 * can use a fixed sequence. Picking colors is not security sensitive, so the
 * browser uses Math.random.
 */

import { clamp, hexToHsl, hslToHex, normalizeHex } from './color.js';
import { HARMONIES, harmony, isNeutral, MAX_COLORS, MIN_COLORS } from './harmony.js';

/**
 * @typedef {object} PaletteState
 * @property {string} harmony key of HARMONIES
 * @property {string[]} colors hex, index 0 is the base color
 * @property {boolean[]} locked same length as colors
 */

/** @typedef {() => number} Rng */

export const DEFAULT_HARMONY = 'analogous';
export const DEFAULT_COUNT = 5;
export const DEFAULT_BASE = '#00dca0';

const ROLE_NAMES = ['primary', 'secondary', 'tertiary', 'accent'];

/**
 * Name used for a swatch in exports: primary, secondary, tertiary, accent,
 * then color-5, color-6...
 *
 * @param {number} index
 */
export function colorName(index) {
  return ROLE_NAMES[index] ?? `color-${index + 1}`;
}

/**
 * A pleasant random color: any hue, fairly saturated, mid lightness.
 *
 * @param {Rng} [rng]
 */
export function randomBaseColor(rng = Math.random) {
  const h = rng() * 360;
  const s = 55 + rng() * 35;
  const l = 40 + rng() * 22;
  return hslToHex({ h, s, l });
}

/**
 * Nudges saturation and lightness a little, keeping the hue. Used to vary
 * the other swatches when the base color is locked. A neutral color keeps its
 * saturation: it has no hue of its own, so adding some would tint it red.
 *
 * @param {string} hex
 * @param {Rng} [rng]
 */
export function jitterColor(hex, rng = Math.random) {
  const { h, s, l } = hexToHsl(hex);
  return hslToHex({
    h,
    s: isNeutral(hex) ? s : clamp(s + (rng() * 2 - 1) * 18, 20, 100),
    l: clamp(l + (rng() * 2 - 1) * 14, 14, 90),
  });
}

/**
 * @param {string} [base]
 * @param {string} [type]
 * @param {number} [count]
 * @returns {PaletteState}
 */
export function createPalette(base = DEFAULT_BASE, type = DEFAULT_HARMONY, count = DEFAULT_COUNT) {
  const colors = harmony(base, type, count);
  return { harmony: type, colors, locked: colors.map(() => false) };
}

/**
 * Fills every unlocked slot from the harmony of `base`, keeping locked ones.
 *
 * @param {PaletteState} state
 * @param {string} base
 * @param {number} count
 * @param {string} type
 * @returns {PaletteState}
 */
function refill(state, base, count, type) {
  const fresh = harmony(base, type, count);
  const colors = fresh.map((hex, i) => (state.locked[i] && state.colors[i] ? state.colors[i] : hex));
  const locked = fresh.map((_, i) => Boolean(state.locked[i] && state.colors[i]));
  return { harmony: type, colors, locked };
}

/**
 * New random palette. Locked swatches stay. When the base itself is locked
 * the harmony is rebuilt from it and the unlocked swatches are varied, so
 * pressing regenerate always changes something.
 *
 * @param {PaletteState} state
 * @param {Rng} [rng]
 * @returns {PaletteState}
 */
export function regenerate(state, rng = Math.random) {
  const baseLocked = state.locked[0];
  const base = baseLocked ? state.colors[0] : randomBaseColor(rng);
  const next = refill(state, base, state.colors.length, state.harmony);
  if (!baseLocked) return next;
  return {
    ...next,
    colors: next.colors.map((hex, i) => (i === 0 || next.locked[i] ? hex : jitterColor(hex, rng))),
  };
}

/**
 * Changes the base color and rebuilds the unlocked swatches around it.
 *
 * @param {PaletteState} state
 * @param {string} hex
 * @returns {PaletteState}
 */
export function setBase(state, hex) {
  const base = normalizeHex(hex);
  if (!base) return state;
  const unlockedBase = { ...state, locked: state.locked.map((v, i) => (i === 0 ? false : v)) };
  const next = refill(unlockedBase, base, state.colors.length, state.harmony);
  return { ...next, locked: next.locked.map((v, i) => (i === 0 ? state.locked[0] : v)) };
}

/**
 * Sets one swatch. Editing the base rebuilds the palette; editing any other
 * swatch locks it so the next regenerate keeps the edit.
 *
 * @param {PaletteState} state
 * @param {number} index
 * @param {string} hex
 * @returns {PaletteState}
 */
export function setColor(state, index, hex) {
  const value = normalizeHex(hex);
  if (!value || index < 0 || index >= state.colors.length) return state;
  if (index === 0) return setBase(state, value);
  return {
    ...state,
    colors: state.colors.map((c, i) => (i === index ? value : c)),
    locked: state.locked.map((l, i) => (i === index ? true : l)),
  };
}

/**
 * @param {PaletteState} state
 * @param {number} index
 * @returns {PaletteState}
 */
export function toggleLock(state, index) {
  if (index < 0 || index >= state.colors.length) return state;
  return { ...state, locked: state.locked.map((l, i) => (i === index ? !l : l)) };
}

/**
 * @param {PaletteState} state
 * @param {string} type
 * @returns {PaletteState}
 */
export function setHarmony(state, type) {
  if (!Object.hasOwn(HARMONIES, type)) return state;
  return refill(state, state.colors[0], state.colors.length, type);
}

/**
 * Grows or shrinks the palette. Existing locked swatches inside the new
 * size are kept.
 *
 * @param {PaletteState} state
 * @param {number} count
 * @returns {PaletteState}
 */
export function setCount(state, count) {
  const n = clamp(Math.round(count), MIN_COLORS, MAX_COLORS);
  const trimmed = { ...state, colors: state.colors.slice(0, n), locked: state.locked.slice(0, n) };
  return refill(trimmed, state.colors[0], n, state.harmony);
}

/**
 * Checks and repairs a state from an untrusted source (URL hash, storage).
 * Returns null when it cannot be used.
 *
 * @param {any} input
 * @returns {PaletteState | null}
 */
export function sanitizeState(input) {
  if (!input || typeof input !== 'object' || !Array.isArray(input.colors)) return null;
  const colors = input.colors.map((/** @type {any} */ c) => normalizeHex(String(c)));
  if (colors.length < MIN_COLORS || colors.length > MAX_COLORS || colors.some((c) => c === null)) return null;
  // Own keys only: a hash like #h=constructor must not match Object.prototype.
  const type = Object.hasOwn(HARMONIES, input.harmony) ? input.harmony : DEFAULT_HARMONY;
  const locked = colors.map((_, i) => Boolean(Array.isArray(input.locked) && input.locked[i]));
  return { harmony: type, colors: /** @type {string[]} */ (colors), locked };
}
