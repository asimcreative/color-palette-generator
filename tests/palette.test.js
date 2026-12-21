import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hexToHsl } from '../js/lib/color.js';
import { harmony, isNeutral } from '../js/lib/harmony.js';
import {
  colorName,
  createPalette,
  DEFAULT_BASE,
  jitterColor,
  randomBaseColor,
  regenerate,
  sanitizeState,
  setBase,
  setColor,
  setCount,
  setHarmony,
  toggleLock,
} from '../js/lib/palette.js';

/** Deterministic pseudo-random sequence (LCG) for repeatable tests. */
function seeded(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

test('colorName gives roles, then numbered names', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 7].map(colorName), ['primary', 'secondary', 'tertiary', 'accent', 'color-5', 'color-8']);
});

test('createPalette uses the harmony and starts unlocked', () => {
  const p = createPalette('#2563eb', 'triadic', 4);
  assert.deepEqual(p.colors, harmony('#2563eb', 'triadic', 4));
  assert.deepEqual(p.locked, [false, false, false, false]);
  assert.equal(p.harmony, 'triadic');
  assert.equal(createPalette().colors[0], DEFAULT_BASE);
});

test('randomBaseColor is deterministic for a given rng and stays in range', () => {
  assert.equal(randomBaseColor(seeded(1)), randomBaseColor(seeded(1)));
  const rng = seeded(7);
  for (let i = 0; i < 200; i++) {
    const { s, l } = hexToHsl(randomBaseColor(rng));
    assert.ok(s >= 50 && s <= 95, `s ${s}`);
    assert.ok(l >= 38 && l <= 64, `l ${l}`);
  }
});

test('randomBaseColor covers the whole hue wheel', () => {
  const rng = seeded(3);
  const buckets = new Set();
  for (let i = 0; i < 300; i++) buckets.add(Math.floor(hexToHsl(randomBaseColor(rng)).h / 30));
  assert.equal(buckets.size, 12);
});

test('regenerate replaces unlocked swatches and keeps locked ones', () => {
  let p = createPalette('#2563eb', 'analogous', 5);
  p = toggleLock(p, 2);
  p = toggleLock(p, 4);
  const next = regenerate(p, seeded(9));
  assert.equal(next.colors[2], p.colors[2]);
  assert.equal(next.colors[4], p.colors[4]);
  assert.notEqual(next.colors[0], p.colors[0]);
  assert.deepEqual(next.locked, p.locked);
  assert.equal(next.colors.length, 5);
});

test('regenerate with a locked base keeps it and still changes the rest', () => {
  const p = toggleLock(createPalette('#2563eb', 'triadic', 5), 0);
  const next = regenerate(p, seeded(11));
  assert.equal(next.colors[0], '#2563eb');
  assert.ok(next.colors.slice(1).some((c, i) => c !== p.colors[i + 1]));
});

test('regenerate with everything locked changes nothing', () => {
  let p = createPalette('#2563eb', 'triadic', 3);
  for (let i = 0; i < 3; i++) p = toggleLock(p, i);
  assert.deepEqual(regenerate(p, seeded(5)).colors, p.colors);
});

test('regenerate does not mutate its input', () => {
  const p = createPalette();
  const copy = structuredClone(p);
  regenerate(p, seeded(2));
  assert.deepEqual(p, copy);
});

test('jitterColor keeps the hue roughly', () => {
  const rng = seeded(4);
  for (let i = 0; i < 50; i++) {
    const h = hexToHsl(jitterColor('#2563eb', rng)).h;
    assert.ok(Math.abs(h - hexToHsl('#2563eb').h) < 4, `h ${h}`);
  }
});

test('shuffling with a locked neutral base keeps every swatch neutral', () => {
  for (const base of ['#808080', '#ffffff', '#000000']) {
    const state = toggleLock(createPalette(base, 'triadic', 5), 0);
    const next = regenerate(state, seeded(3));
    assert.equal(next.colors[0], base);
    assert.notDeepEqual(next.colors, state.colors);
    for (const hex of next.colors) assert.ok(isNeutral(hex), `${base} gave ${hex}`);
  }
});

test('setBase rebuilds unlocked swatches around the new base', () => {
  let p = toggleLock(createPalette('#2563eb', 'complementary', 4), 3);
  const kept = p.colors[3];
  p = setBase(p, '#ff0000');
  assert.equal(p.colors[0], '#ff0000');
  assert.equal(p.colors[3], kept);
  assert.equal(p.colors[1], harmony('#ff0000', 'complementary', 4)[1]);
  assert.equal(setBase(p, 'nope'), p);
});

test('setBase keeps the lock flag of the base', () => {
  const p = setBase(toggleLock(createPalette(), 0), '#123456');
  assert.equal(p.locked[0], true);
  assert.equal(p.colors[0], '#123456');
});

test('setColor on a non-base swatch locks it', () => {
  const p = setColor(createPalette(), 2, '#ABCDEF');
  assert.equal(p.colors[2], '#abcdef');
  assert.equal(p.locked[2], true);
  assert.equal(setColor(p, 9, '#000000'), p);
  assert.equal(setColor(p, 1, 'zz'), p);
});

test('setColor on the base behaves like setBase', () => {
  const p = createPalette();
  assert.deepEqual(setColor(p, 0, '#ff0000'), setBase(p, '#ff0000'));
});

test('toggleLock flips one flag', () => {
  const p = toggleLock(createPalette(), 1);
  assert.deepEqual(p.locked, [false, true, false, false, false]);
  assert.deepEqual(toggleLock(p, 1).locked, [false, false, false, false, false]);
  assert.equal(toggleLock(p, 99), p);
});

test('setHarmony rebuilds with the new rule, keeping locks', () => {
  let p = toggleLock(createPalette('#2563eb', 'analogous', 5), 1);
  const kept = p.colors[1];
  p = setHarmony(p, 'triadic');
  assert.equal(p.harmony, 'triadic');
  assert.equal(p.colors[1], kept);
  assert.equal(p.colors[2], harmony('#2563eb', 'triadic', 5)[2]);
  assert.equal(setHarmony(p, 'nope'), p);
});

test('setCount grows and shrinks within 3-8', () => {
  let p = toggleLock(createPalette('#2563eb', 'analogous', 5), 1);
  const kept = p.colors[1];
  p = setCount(p, 8);
  assert.equal(p.colors.length, 8);
  assert.equal(p.locked.length, 8);
  assert.equal(p.colors[1], kept);
  p = setCount(p, 2);
  assert.equal(p.colors.length, 3);
  assert.equal(p.colors[1], kept);
  assert.equal(setCount(p, 100).colors.length, 8);
});

test('sanitizeState accepts good input and rejects bad', () => {
  const good = sanitizeState({ harmony: 'triadic', colors: ['#FFF', '000000', '#123456'], locked: [true, 0, 'x'] });
  assert.deepEqual(good, { harmony: 'triadic', colors: ['#ffffff', '#000000', '#123456'], locked: [true, false, true] });

  assert.equal(sanitizeState(null), null);
  assert.equal(sanitizeState({ colors: ['#fff'] }), null);
  assert.equal(sanitizeState({ colors: ['#fff', '#000', 'nope'] }), null);
  assert.equal(sanitizeState({ colors: Array(9).fill('#fff') }), null);
  assert.equal(sanitizeState({ harmony: 'weird', colors: ['#fff', '#000', '#111'] })?.harmony, 'analogous');
});
