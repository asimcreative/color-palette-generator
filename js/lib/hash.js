/**
 * Shareable state in the URL hash, e.g.
 *
 *   #h=triadic&c=00dca0-dc003c-3c00dc&l=02&fg=ffffff&bg=030807
 *
 *   h   harmony rule
 *   c   colors without "#", joined by "-" (base first)
 *   l   indexes of locked swatches, one digit each
 *   fg  contrast checker text color (optional)
 *   bg  contrast checker background color (optional)
 *
 * The hash never reaches a server: browsers do not send it with requests.
 */

import { normalizeHex } from './color.js';
import { sanitizeState } from './palette.js';

/**
 * @typedef {object} SharedState
 * @property {import('./palette.js').PaletteState} palette
 * @property {{ fg: string, bg: string } | null} contrast
 */

/**
 * @param {SharedState} shared
 * @returns {string} hash without the leading "#"
 */
export function encodeHash({ palette, contrast }) {
  const params = new URLSearchParams();
  params.set('h', palette.harmony);
  params.set('c', palette.colors.map((c) => c.replace('#', '')).join('-'));
  const locked = palette.locked.flatMap((l, i) => (l ? [String(i)] : [])).join('');
  if (locked) params.set('l', locked);
  if (contrast) {
    params.set('fg', contrast.fg.replace('#', ''));
    params.set('bg', contrast.bg.replace('#', ''));
  }
  return params.toString();
}

/**
 * Reads a hash (with or without "#"). Returns null when there is no usable
 * palette in it; a broken contrast pair is dropped on its own.
 *
 * @param {string} hash
 * @returns {SharedState | null}
 */
export function decodeHash(hash) {
  if (typeof hash !== 'string' || hash.length > 2000) return null;
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const raw = params.get('c');
  if (!raw) return null;

  const colors = raw.split('-');
  const lockedDigits = new Set((params.get('l') ?? '').split('').map(Number));
  const palette = sanitizeState({
    harmony: params.get('h'),
    colors,
    locked: colors.map((_, i) => lockedDigits.has(i)),
  });
  if (!palette) return null;

  const fg = normalizeHex(params.get('fg') ?? '');
  const bg = normalizeHex(params.get('bg') ?? '');
  return { palette, contrast: fg && bg ? { fg, bg } : null };
}
