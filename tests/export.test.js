import assert from 'node:assert/strict';
import vm from 'node:vm';
import { test } from 'node:test';
import {
  exportPalette,
  FORMAT_KEYS,
  FORMATS,
  namedColors,
  toCss,
  toJson,
  toScss,
  toTailwind,
  toTailwind4,
} from '../js/lib/export.js';
import { buildScale } from '../js/lib/scale.js';

const COLORS = ['#00dca0', '#2563eb', '#f59e0b', '#ec4899', '#111827'];

test('namedColors names swatches and optionally adds scales', () => {
  const plain = namedColors(COLORS);
  assert.deepEqual(
    plain.map((c) => c.name),
    ['primary', 'secondary', 'tertiary', 'accent', 'color-5'],
  );
  assert.equal(plain[0].scale.length, 0);
  assert.equal(namedColors(COLORS, { shades: true })[1].scale.length, 11);
});

test('CSS variables', () => {
  assert.equal(
    toCss(COLORS.slice(0, 3)),
    ':root {\n  --primary: #00dca0;\n  --secondary: #2563eb;\n  --tertiary: #f59e0b;\n}\n',
  );
  const withShades = toCss(['#00dca0', '#2563eb', '#f59e0b'], { shades: true });
  assert.match(withShades, /--primary-50: #[0-9a-f]{6};/);
  assert.match(withShades, /--tertiary-950: #[0-9a-f]{6};/);
  assert.ok(withShades.includes(`--secondary-500: ${buildScale('#2563eb')[5].hex};`));
});

test('Tailwind config evaluates to the expected object', () => {
  const run = (/** @type {string} */ code) => {
    const sandbox = { module: { exports: {} } };
    vm.runInNewContext(code, sandbox);
    return /** @type {any} */ (sandbox.module.exports);
  };

  const plain = run(toTailwind(COLORS));
  assert.equal(plain.theme.extend.colors.primary, '#00dca0');
  assert.equal(plain.theme.extend.colors['color-5'], '#111827');

  const shaded = run(toTailwind(COLORS, { shades: true }));
  assert.equal(shaded.theme.extend.colors.secondary.DEFAULT, '#2563eb');
  assert.equal(shaded.theme.extend.colors.secondary[950], buildScale('#2563eb')[10].hex);
  assert.deepEqual(Object.keys(shaded.theme.extend.colors.accent), ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950', 'DEFAULT']);
});

test('Tailwind v4 theme block', () => {
  const out = toTailwind4(COLORS.slice(0, 3), { shades: true });
  assert.ok(out.startsWith('@import "tailwindcss";\n\n@theme {\n  --color-primary: #00dca0;\n'));
  assert.match(out, /--color-secondary-700: #[0-9a-f]{6};/);
  assert.ok(out.endsWith('}\n'));
});

test('SCSS variables and map', () => {
  assert.equal(
    toScss(COLORS.slice(0, 3)),
    '$primary: #00dca0;\n$secondary: #2563eb;\n$tertiary: #f59e0b;\n\n$palette: (\n  "primary": $primary,\n  "secondary": $secondary,\n  "tertiary": $tertiary\n);\n',
  );
  assert.match(toScss(COLORS, { shades: true }), /\$accent-400: #[0-9a-f]{6};/);
});

test('JSON parses back to the palette', () => {
  assert.deepEqual(JSON.parse(toJson(COLORS)), {
    primary: '#00dca0',
    secondary: '#2563eb',
    tertiary: '#f59e0b',
    accent: '#ec4899',
    'color-5': '#111827',
  });
  const shaded = JSON.parse(toJson(COLORS, { shades: true }));
  assert.equal(shaded.primary.DEFAULT, '#00dca0');
  assert.equal(shaded.primary['50'], buildScale('#00dca0')[0].hex);
});

test('exportPalette dispatches by key and every format has metadata', () => {
  assert.deepEqual([...FORMAT_KEYS], ['css', 'tailwind', 'tailwind4', 'scss', 'json']);
  for (const key of FORMAT_KEYS) {
    assert.ok(FORMATS[key].label && FORMATS[key].filename && FORMATS[key].mime);
    assert.equal(exportPalette(key, COLORS), FORMATS[key].render(COLORS));
  }
  assert.throws(() => exportPalette('pdf', COLORS), RangeError);
});
