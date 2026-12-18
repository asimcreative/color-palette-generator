import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hexToHsl, hslToHex } from '../js/lib/color.js';
import {
  HARMONIES,
  HARMONY_KEYS,
  harmony,
  hueOffsets,
  isNeutral,
  MAX_COLORS,
  MIN_COLORS,
  monochromeLightness,
  shiftLightness,
  tierShift,
} from '../js/lib/harmony.js';

/** Smallest distance between two hues on the wheel. */
const hueDistance = (/** @type {number} */ a, /** @type {number} */ b) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

// A saturated mid-lightness base so 8-bit rounding barely moves the hue.
const BASE = hslToHex({ h: 200, s: 80, l: 50 });

test('every harmony keeps the base first and returns the requested count', () => {
  for (const type of HARMONY_KEYS) {
    for (let n = MIN_COLORS; n <= MAX_COLORS; n++) {
      const colors = harmony(BASE, type, n);
      assert.equal(colors.length, n, `${type} ${n}`);
      assert.equal(colors[0], BASE);
      for (const c of colors) assert.match(c, /^#[0-9a-f]{6}$/);
    }
  }
});

test('count is clamped to the supported range', () => {
  assert.equal(harmony(BASE, 'triadic', 1).length, MIN_COLORS);
  assert.equal(harmony(BASE, 'triadic', 99).length, MAX_COLORS);
});

test('complementary second color sits 180° away', () => {
  const [, comp] = harmony(BASE, 'complementary', 5);
  assert.ok(hueDistance(hexToHsl(comp).h, 20) < 1.5, `hue ${hexToHsl(comp).h}`);
});

test('triadic hues are 120° apart', () => {
  const [a, b, c] = harmony(BASE, 'triadic', 3).map((hex) => hexToHsl(hex).h);
  assert.ok(hueDistance(b, a + 120) < 1.5);
  assert.ok(hueDistance(c, a + 240) < 1.5);
});

test('analogous hues stay within 60° of the base', () => {
  const hues = harmony(BASE, 'analogous', 5).map((hex) => hexToHsl(hex).h);
  const expected = [200, 230, 170, 260, 140];
  hues.forEach((h, i) => assert.ok(hueDistance(h, expected[i]) < 1.5, `${h} vs ${expected[i]}`));
});

test('split complementary and tetradic offsets', () => {
  const split = harmony(BASE, 'splitComplementary', 3).map((hex) => hexToHsl(hex).h);
  assert.ok(hueDistance(split[1], 350) < 1.5);
  assert.ok(hueDistance(split[2], 50) < 1.5);

  const square = harmony(BASE, 'tetradic', 4).map((hex) => hexToHsl(hex).h);
  [200, 290, 20, 110].forEach((h, i) => assert.ok(hueDistance(square[i], h) < 1.5));
});

test('hue wraps around 360°', () => {
  const red = hslToHex({ h: 350, s: 80, l: 50 });
  const [, comp] = harmony(red, 'complementary', 3);
  assert.ok(hueDistance(hexToHsl(comp).h, 170) < 1.5);
});

test('monochrome keeps the hue and gives distinct lightness values', () => {
  const colors = harmony(BASE, 'monochrome', 6);
  assert.equal(new Set(colors).size, 6);
  for (const hex of colors.slice(1)) {
    assert.ok(hueDistance(hexToHsl(hex).h, 200) < 3, hex);
  }
});

test('monochromeLightness stays in range and keeps the base value first', () => {
  for (const base of [2, 12, 50, 92, 99]) {
    for (let n = 3; n <= 8; n++) {
      const values = monochromeLightness(base, n);
      assert.equal(values.length, n);
      assert.equal(values[0], base);
      for (const v of values.slice(1)) assert.ok(v >= 12 && v <= 92, `${base}/${n}: ${v}`);
      assert.equal(new Set(values.map((v) => Math.round(v))).size, n, `${base}/${n}: ${values}`);
    }
  }
});

test('repeated hues get lighter and darker tiers', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(tierShift), [0, 16, -16, 32, -32]);
  const colors = harmony(BASE, 'complementary', 5);
  assert.equal(new Set(colors).size, 5);
  assert.ok(hexToHsl(colors[2]).l > hexToHsl(colors[0]).l, 'third color is a lighter base');
});

test('shiftLightness reflects instead of clipping', () => {
  assert.equal(shiftLightness(50, 16), 66);
  assert.equal(shiftLightness(85, 16), 69);
  assert.equal(shiftLightness(10, -16), 26);
});

test('hueOffsets repeats the rule', () => {
  assert.deepEqual(hueOffsets('triadic', 5), [0, 120, 240, 0, 120]);
  assert.throws(() => hueOffsets('nope', 3), RangeError);
});

test('errors on bad input', () => {
  assert.throws(() => harmony('nope', 'triadic'), TypeError);
  assert.throws(() => harmony(BASE, 'nope'), RangeError);
});

test('every rule has a label and description', () => {
  for (const key of HARMONY_KEYS) {
    assert.ok(HARMONIES[key].label.length > 0);
    assert.ok(HARMONIES[key].description.length > 0);
  }
});

test('neutral bases (white, black, grays) still give distinct swatches with every rule', () => {
  for (const base of ['#ffffff', '#000000', '#808080', '#111111', '#7f8081']) {
    assert.equal(isNeutral(base), true, base);
    for (const type of HARMONY_KEYS) {
      for (let count = MIN_COLORS; count <= MAX_COLORS; count++) {
        const colors = harmony(base, type, count);
        assert.equal(colors[0], base, `${base} ${type} ${count}: base first`);
        assert.equal(new Set(colors).size, colors.length, `${base} ${type} ${count}: ${colors.join(' ')}`);
      }
    }
  }
  // A muted but clearly colored base keeps its hue rule.
  assert.equal(isNeutral('#8a7f75'), false);
  assert.notEqual(harmony('#8a7f75', 'triadic', 3)[1], harmony('#8a7f75', 'monochrome', 3)[1]);
});
