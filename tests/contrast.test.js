import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  bestTextColor,
  contrastRatio,
  formatRatio,
  ratingLabel,
  relativeLuminance,
  THRESHOLDS,
  wcagLevels,
} from '../js/lib/contrast.js';

const near = (/** @type {number} */ actual, /** @type {number} */ expected, eps = 0.005) =>
  assert.ok(Math.abs(actual - expected) < eps, `${actual} is not close to ${expected}`);

test('relative luminance of black, white and primaries', () => {
  assert.equal(relativeLuminance('#000000'), 0);
  near(relativeLuminance('#ffffff'), 1, 1e-12);
  near(relativeLuminance('#ff0000'), 0.2126, 1e-12);
  near(relativeLuminance('#00ff00'), 0.7152, 1e-12);
  near(relativeLuminance('#0000ff'), 0.0722, 1e-12);
});

test('relative luminance uses the 0.04045 linear segment', () => {
  // 10 / 255 = 0.0392 falls in the linear part: 0.0392 / 12.92
  near(relativeLuminance('#0a0a0a'), 10 / 255 / 12.92, 1e-12);
  // mid grey #808080: ((0.50196 + 0.055) / 1.055) ^ 2.4 = 0.21586
  near(relativeLuminance('#808080'), 0.21586, 1e-4);
});

test('relative luminance accepts rgb objects and rejects bad input', () => {
  assert.equal(relativeLuminance({ r: 255, g: 255, b: 255 }), relativeLuminance('#fff'));
  assert.throws(() => relativeLuminance('nope'), TypeError);
});

test('contrast ratio known values', () => {
  near(contrastRatio('#000000', '#ffffff'), 21, 1e-9);
  near(contrastRatio('#ffffff', '#ffffff'), 1, 1e-12);
  near(contrastRatio('#777777', '#ffffff'), 4.478, 0.001);
  near(contrastRatio('#767676', '#ffffff'), 4.542, 0.001);
  near(contrastRatio('#0000ff', '#ffffff'), 8.592, 0.001);
  near(contrastRatio('#ff0000', '#ffffff'), 3.998, 0.001);
});

test('contrast ratio is symmetric', () => {
  assert.equal(contrastRatio('#00dca0', '#030807'), contrastRatio('#030807', '#00dca0'));
});

test('wcagLevels thresholds are inclusive and unrounded', () => {
  assert.deepEqual(wcagLevels(21), { aaNormal: true, aaLarge: true, aaaNormal: true, aaaLarge: true, nonText: true });
  assert.deepEqual(wcagLevels(4.5), { aaNormal: true, aaLarge: true, aaaNormal: false, aaaLarge: true, nonText: true });
  assert.deepEqual(wcagLevels(4.499), { aaNormal: false, aaLarge: true, aaaNormal: false, aaaLarge: false, nonText: true });
  assert.deepEqual(wcagLevels(2.99), { aaNormal: false, aaLarge: false, aaaNormal: false, aaaLarge: false, nonText: false });
  assert.equal(THRESHOLDS.aaaNormal, 7);
});

test('#777 on white fails AA body text, #767676 passes', () => {
  assert.equal(wcagLevels(contrastRatio('#777777', '#ffffff')).aaNormal, false);
  assert.equal(wcagLevels(contrastRatio('#767676', '#ffffff')).aaNormal, true);
});

test('ratingLabel', () => {
  assert.equal(ratingLabel(21), 'AAA');
  assert.equal(ratingLabel(7), 'AAA');
  assert.equal(ratingLabel(6.99), 'AA');
  assert.equal(ratingLabel(4.5), 'AA');
  assert.equal(ratingLabel(3.2), 'AA Large');
  assert.equal(ratingLabel(1.5), 'Fail');
});

test('formatRatio truncates to two decimals', () => {
  assert.equal(formatRatio(21), '21.00:1');
  assert.equal(formatRatio(4.4999), '4.49:1');
  assert.equal(formatRatio(contrastRatio('#777777', '#ffffff')), '4.47:1');
  assert.equal(formatRatio(1), '1.00:1');
  assert.equal(formatRatio(4.5), '4.50:1');
});

test('bestTextColor picks the more readable of black and white', () => {
  assert.equal(bestTextColor('#ffffff'), '#000000');
  assert.equal(bestTextColor('#030807'), '#ffffff');
  assert.equal(bestTextColor('#00dca0'), '#000000');
  assert.equal(bestTextColor('#1e3a8a'), '#ffffff');
});
