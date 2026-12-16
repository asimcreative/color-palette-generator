import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  clamp,
  formatHsl,
  formatRgb,
  hexToHsl,
  hexToOklch,
  hslToHex,
  hslToRgb,
  inSrgbGamut,
  linearToSrgb,
  normalizeHex,
  oklabToRgb,
  oklchToHex,
  parseHex,
  rgbToHex,
  rgbToHsl,
  rgbToOklab,
  srgbToLinear,
  wrapHue,
} from '../js/lib/color.js';

test('clamp and wrapHue', () => {
  assert.equal(clamp(5, 0, 3), 3);
  assert.equal(clamp(-1, 0, 3), 0);
  assert.equal(wrapHue(370), 10);
  assert.equal(wrapHue(-30), 330);
  assert.equal(wrapHue(360), 0);
});

test('parseHex accepts short, long, with or without # and any case', () => {
  assert.deepEqual(parseHex('#00dca0'), { r: 0, g: 220, b: 160 });
  assert.deepEqual(parseHex('00DCA0'), { r: 0, g: 220, b: 160 });
  assert.deepEqual(parseHex('#fff'), { r: 255, g: 255, b: 255 });
  assert.deepEqual(parseHex('  #0a0  '), { r: 0, g: 170, b: 0 });
});

test('parseHex rejects anything that is not a hex color', () => {
  for (const bad of ['', '#', '#12', '#1234', '#12345g', 'red', 'rgb(0,0,0)', '#1234567']) {
    assert.equal(parseHex(bad), null, bad);
  }
  assert.equal(parseHex(/** @type {any} */ (null)), null);
});

test('normalizeHex lowercases and expands', () => {
  assert.equal(normalizeHex('#ABC'), '#aabbcc');
  assert.equal(normalizeHex('030807'), '#030807');
  assert.equal(normalizeHex('nope'), null);
});

test('rgbToHex pads, rounds and clamps', () => {
  assert.equal(rgbToHex({ r: 0, g: 0, b: 0 }), '#000000');
  assert.equal(rgbToHex({ r: 3, g: 8, b: 7 }), '#030807');
  assert.equal(rgbToHex({ r: 254.6, g: 300, b: -4 }), '#ffff00');
});

test('rgbToHsl matches known values', () => {
  const near = (/** @type {number} */ a, /** @type {number} */ b) => assert.ok(Math.abs(a - b) < 0.05, `${a} vs ${b}`);
  const red = rgbToHsl({ r: 255, g: 0, b: 0 });
  near(red.h, 0);
  near(red.s, 100);
  near(red.l, 50);

  const teal = rgbToHsl({ r: 0, g: 128, b: 128 });
  near(teal.h, 180);
  near(teal.s, 100);
  near(teal.l, 25.1);

  const grey = rgbToHsl({ r: 119, g: 119, b: 119 });
  near(grey.h, 0);
  near(grey.s, 0);
  near(grey.l, 46.67);

  const violet = rgbToHsl({ r: 128, g: 0, b: 255 });
  near(violet.h, 270.1);
});

test('hslToRgb matches known values', () => {
  assert.deepEqual(hslToRgb({ h: 120, s: 100, l: 50 }), { r: 0, g: 255, b: 0 });
  assert.deepEqual(hslToRgb({ h: 240, s: 100, l: 25 }), { r: 0, g: 0, b: 128 });
  assert.deepEqual(hslToRgb({ h: 0, s: 0, l: 100 }), { r: 255, g: 255, b: 255 });
  assert.deepEqual(hslToRgb({ h: 420, s: 100, l: 50 }), hslToRgb({ h: 60, s: 100, l: 50 }));
});

test('hex -> HSL -> hex round-trips for a sweep of colors', () => {
  for (let r = 0; r <= 255; r += 17) {
    for (let g = 0; g <= 255; g += 51) {
      for (let b = 0; b <= 255; b += 85) {
        const hex = rgbToHex({ r, g, b });
        assert.equal(hslToHex(hexToHsl(hex)), hex);
      }
    }
  }
});

test('hexToHsl throws on bad input', () => {
  assert.throws(() => hexToHsl('zzz'), TypeError);
  assert.throws(() => hexToOklch('zzz'), TypeError);
});

test('sRGB transfer functions are inverses and use the 0.04045 threshold', () => {
  assert.equal(srgbToLinear(0.04045), 0.04045 / 12.92);
  assert.ok(Math.abs(srgbToLinear(0.5) - 0.214041) < 1e-6);
  for (let c = 0; c <= 1; c += 0.05) {
    assert.ok(Math.abs(linearToSrgb(srgbToLinear(c)) - c) < 1e-9);
  }
});

test('OKLab matches reference values', () => {
  const white = rgbToOklab({ r: 255, g: 255, b: 255 });
  assert.ok(Math.abs(white.L - 1) < 1e-4);
  assert.ok(Math.abs(white.a) < 1e-4 && Math.abs(white.b) < 1e-4);

  const red = rgbToOklab({ r: 255, g: 0, b: 0 });
  assert.ok(Math.abs(red.L - 0.62796) < 1e-3);
  assert.ok(Math.abs(red.a - 0.22486) < 1e-3);
  assert.ok(Math.abs(red.b - 0.12585) < 1e-3);
});

test('hex -> OKLab -> hex round-trips', () => {
  for (const hex of ['#000000', '#ffffff', '#00dca0', '#00a67d', '#030807', '#ff0000', '#123456', '#fedcba']) {
    assert.equal(rgbToHex(oklabToRgb(rgbToOklab(/** @type {any} */ (parseHex(hex))))), hex);
  }
});

test('hex -> OKLCH -> hex round-trips', () => {
  for (const hex of ['#00dca0', '#7c3aed', '#f59e0b', '#777777', '#0b1a16']) {
    assert.equal(oklchToHex(hexToOklch(hex)), hex);
  }
});

test('greys have zero chroma and hue 0', () => {
  const grey = hexToOklch('#808080');
  assert.ok(grey.C < 1e-4);
  assert.equal(grey.h, 0);
});

test('oklchToHex maps out-of-gamut colors back into sRGB keeping hue', () => {
  const wild = { L: 0.7, C: 0.5, h: 150 };
  assert.equal(inSrgbGamut(wild), false);
  const hex = oklchToHex(wild);
  assert.match(hex, /^#[0-9a-f]{6}$/);
  const back = hexToOklch(hex);
  assert.ok(Math.abs(back.L - 0.7) < 0.01, `L ${back.L}`);
  assert.ok(Math.abs(back.h - 150) < 2, `h ${back.h}`);
});

test('formatRgb and formatHsl', () => {
  assert.equal(formatRgb('#00dca0'), 'rgb(0 220 160)');
  assert.equal(formatHsl('#ff0000'), 'hsl(0 100% 50%)');
  assert.equal(formatRgb('nope'), '');
  assert.equal(formatHsl('nope'), '');
});
