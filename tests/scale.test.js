import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hexToOklch } from '../js/lib/color.js';
import { relativeLuminance } from '../js/lib/contrast.js';
import { buildScale, CHROMA_FACTOR, LIGHTNESS, nearestStep, scaleObject, STEPS } from '../js/lib/scale.js';

const SAMPLES = ['#00dca0', '#00a67d', '#ff0000', '#2563eb', '#facc15', '#7c3aed', '#777777', '#000000', '#ffffff', '#ec4899', '#0b1a16'];

/** Smallest distance between two hues on the wheel. */
const hueDistance = (/** @type {number} */ a, /** @type {number} */ b) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

test('steps run 50 to 950 and tables line up', () => {
  assert.deepEqual([...STEPS], [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]);
  assert.equal(LIGHTNESS.length, STEPS.length);
  assert.equal(CHROMA_FACTOR.length, STEPS.length);
});

test('buildScale returns eleven valid hex steps', () => {
  const scale = buildScale('#00dca0');
  assert.equal(scale.length, 11);
  scale.forEach((s, i) => {
    assert.equal(s.step, STEPS[i]);
    assert.match(s.hex, /^#[0-9a-f]{6}$/);
  });
});

test('lightness and relative luminance fall monotonically from 50 to 950', () => {
  for (const hex of SAMPLES) {
    const scale = buildScale(hex);
    for (let i = 1; i < scale.length; i++) {
      const prev = scale[i - 1].hex;
      const next = scale[i].hex;
      assert.ok(hexToOklch(next).L < hexToOklch(prev).L, `${hex}: OKLCH L at ${scale[i].step}`);
      assert.ok(relativeLuminance(next) < relativeLuminance(prev), `${hex}: luminance at ${scale[i].step}`);
    }
  }
});

test('steps keep the hue of a saturated source', () => {
  const sourceHue = hexToOklch('#2563eb').h;
  for (const { step, hex } of buildScale('#2563eb')) {
    const { h, C } = hexToOklch(hex);
    if (C > 0.02) assert.ok(hueDistance(h, sourceHue) < 4, `step ${step}: hue ${h} vs ${sourceHue}`);
  }
});

test('greys stay grey', () => {
  for (const { hex } of buildScale('#777777')) {
    assert.ok(hexToOklch(hex).C < 0.003, hex);
  }
});

test('ends of the scale are close to white and black but not equal', () => {
  const scale = buildScale('#00dca0');
  assert.ok(relativeLuminance(scale[0].hex) > 0.85);
  assert.ok(relativeLuminance(scale[10].hex) < 0.05);
  assert.notEqual(scale[0].hex, '#ffffff');
  assert.notEqual(scale[10].hex, '#000000');
});

test('nearestStep finds where the source sits', () => {
  assert.equal(nearestStep('#ffffff'), 50);
  assert.equal(nearestStep('#000000'), 950);
  assert.equal(nearestStep('#2563eb'), 600);
  assert.ok(STEPS.includes(nearestStep('#00dca0')));
});

test('scaleObject keys by step', () => {
  const obj = scaleObject('#7c3aed');
  assert.deepEqual(Object.keys(obj).map(Number), [...STEPS]);
  assert.equal(obj[500], buildScale('#7c3aed')[5].hex);
});

test('bad input throws', () => {
  assert.throws(() => buildScale('nope'), TypeError);
  assert.throws(() => nearestStep('nope'), TypeError);
});
