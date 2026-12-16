/**
 * Turns a palette into code: CSS custom properties, a Tailwind CSS config,
 * a Tailwind v4 @theme block, SCSS variables or JSON.
 */

import { colorName } from './palette.js';
import { buildScale } from './scale.js';

/**
 * @typedef {object} ExportOptions
 * @property {boolean} [shades] include the 50-950 scale of every color
 */

/**
 * @typedef {object} ExportFormat
 * @property {string} label
 * @property {string} filename suggested download name
 * @property {string} mime
 * @property {(colors: string[], options?: ExportOptions) => string} render
 */

/**
 * Named entries for a palette, with an optional scale per color.
 *
 * @param {string[]} colors
 * @param {ExportOptions} [options]
 * @returns {{ name: string, hex: string, scale: { step: number, hex: string }[] }[]}
 */
export function namedColors(colors, options = {}) {
  return colors.map((hex, i) => ({
    name: colorName(i),
    hex,
    scale: options.shades ? buildScale(hex) : [],
  }));
}

/**
 * @param {string[]} colors
 * @param {ExportOptions} [options]
 */
export function toCss(colors, options = {}) {
  const lines = [':root {'];
  for (const { name, hex, scale } of namedColors(colors, options)) {
    lines.push(`  --${name}: ${hex};`);
    for (const s of scale) lines.push(`  --${name}-${s.step}: ${s.hex};`);
  }
  lines.push('}');
  return `${lines.join('\n')}\n`;
}

/**
 * Tailwind CSS v3 style config (also read by v4 through @config).
 *
 * @param {string[]} colors
 * @param {ExportOptions} [options]
 */
export function toTailwind(colors, options = {}) {
  const lines = [
    '/** @type {import(\'tailwindcss\').Config} */',
    'module.exports = {',
    '  theme: {',
    '    extend: {',
    '      colors: {',
  ];
  for (const { name, hex, scale } of namedColors(colors, options)) {
    const key = /^[a-z][a-z0-9]*$/.test(name) ? name : `'${name}'`;
    if (scale.length === 0) {
      lines.push(`        ${key}: '${hex}',`);
      continue;
    }
    lines.push(`        ${key}: {`);
    lines.push(`          DEFAULT: '${hex}',`);
    for (const s of scale) lines.push(`          ${s.step}: '${s.hex}',`);
    lines.push('        },');
  }
  lines.push('      },', '    },', '  },', '};');
  return `${lines.join('\n')}\n`;
}

/**
 * Tailwind CSS v4 theme variables (`bg-primary`, `text-primary-600`...).
 *
 * @param {string[]} colors
 * @param {ExportOptions} [options]
 */
export function toTailwind4(colors, options = {}) {
  const lines = ['@import "tailwindcss";', '', '@theme {'];
  for (const { name, hex, scale } of namedColors(colors, options)) {
    lines.push(`  --color-${name}: ${hex};`);
    for (const s of scale) lines.push(`  --color-${name}-${s.step}: ${s.hex};`);
  }
  lines.push('}');
  return `${lines.join('\n')}\n`;
}

/**
 * SCSS variables plus a map for loops.
 *
 * @param {string[]} colors
 * @param {ExportOptions} [options]
 */
export function toScss(colors, options = {}) {
  const entries = namedColors(colors, options);
  const lines = [];
  for (const { name, hex, scale } of entries) {
    lines.push(`$${name}: ${hex};`);
    for (const s of scale) lines.push(`$${name}-${s.step}: ${s.hex};`);
  }
  lines.push('', '$palette: (');
  entries.forEach(({ name }, i) => {
    lines.push(`  "${name}": $${name}${i < entries.length - 1 ? ',' : ''}`);
  });
  lines.push(');');
  return `${lines.join('\n')}\n`;
}

/**
 * @param {string[]} colors
 * @param {ExportOptions} [options]
 */
export function toJson(colors, options = {}) {
  /** @type {Record<string, string | Record<string, string>>} */
  const out = {};
  for (const { name, hex, scale } of namedColors(colors, options)) {
    if (scale.length === 0) {
      out[name] = hex;
    } else {
      /** @type {Record<string, string>} */
      const group = { DEFAULT: hex };
      for (const s of scale) group[String(s.step)] = s.hex;
      out[name] = group;
    }
  }
  return `${JSON.stringify(out, null, 2)}\n`;
}

/** @type {Readonly<Record<string, ExportFormat>>} */
export const FORMATS = Object.freeze({
  css: { label: 'CSS variables', filename: 'palette.css', mime: 'text/css', render: toCss },
  tailwind: { label: 'Tailwind config', filename: 'tailwind.config.js', mime: 'text/javascript', render: toTailwind },
  tailwind4: { label: 'Tailwind v4 @theme', filename: 'theme.css', mime: 'text/css', render: toTailwind4 },
  scss: { label: 'SCSS', filename: '_palette.scss', mime: 'text/x-scss', render: toScss },
  json: { label: 'JSON', filename: 'palette.json', mime: 'application/json', render: toJson },
});

export const FORMAT_KEYS = Object.freeze(Object.keys(FORMATS));

/**
 * @param {string} format key of FORMATS
 * @param {string[]} colors
 * @param {ExportOptions} [options]
 */
export function exportPalette(format, colors, options = {}) {
  const entry = FORMATS[format];
  if (!entry) throw new RangeError(`Unknown export format: ${format}`);
  return entry.render(colors, options);
}
