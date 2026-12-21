import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeHash, encodeHash } from '../js/lib/hash.js';
import { createPalette, regenerate, toggleLock } from '../js/lib/palette.js';

test('encodeHash writes a compact, readable hash', () => {
  const palette = { harmony: 'triadic', colors: ['#00dca0', '#dc003c', '#3c00dc'], locked: [true, false, true] };
  assert.equal(encodeHash({ palette, contrast: null }), 'h=triadic&c=00dca0-dc003c-3c00dc&l=02');
  assert.equal(
    encodeHash({ palette, contrast: { fg: '#ffffff', bg: '#030807' } }),
    'h=triadic&c=00dca0-dc003c-3c00dc&l=02&fg=ffffff&bg=030807',
  );
});

test('no locks means no l parameter', () => {
  assert.equal(encodeHash({ palette: createPalette('#000000', 'monochrome', 3), contrast: null }).includes('l='), false);
});

test('round-trips palette and contrast pair', () => {
  let palette = createPalette('#2563eb', 'splitComplementary', 7);
  palette = toggleLock(toggleLock(palette, 0), 6);
  const shared = { palette, contrast: { fg: '#111827', bg: '#f9fafb' } };
  assert.deepEqual(decodeHash(`#${encodeHash(shared)}`), shared);
  assert.deepEqual(decodeHash(encodeHash(shared)), shared);
});

test('decodeHash tolerates short hex and upper case', () => {
  const shared = decodeHash('#h=analogous&c=FFF-000-abc');
  assert.deepEqual(shared?.palette.colors, ['#ffffff', '#000000', '#aabbcc']);
  assert.deepEqual(shared?.palette.locked, [false, false, false]);
});

test('decodeHash drops a bad contrast pair but keeps the palette', () => {
  const shared = decodeHash('h=triadic&c=00dca0-dc003c-3c00dc&fg=zzz&bg=ffffff');
  assert.equal(shared?.contrast, null);
  assert.equal(shared?.palette.colors.length, 3);
});

test('decodeHash returns null for missing or invalid palettes', () => {
  for (const bad of ['', '#', '#h=triadic', '#c=00dca0', '#c=00dca0-zzzzzz-000000', '#c=' + Array(9).fill('000000').join('-')]) {
    assert.equal(decodeHash(bad), null, bad);
  }
  assert.equal(decodeHash('#c=' + 'a'.repeat(3000)), null);
  assert.equal(decodeHash(/** @type {any} */ (undefined)), null);
});

test('a harmony named after an Object.prototype key falls back to the default', () => {
  for (const name of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
    const shared = decodeHash(`#h=${name}&c=112233-223344-334455`);
    assert.equal(shared?.palette.harmony, 'analogous', name);
    assert.equal(regenerate(shared.palette).colors.length, 3);
  }
});

test('unknown harmony falls back to the default and stray lock digits are ignored', () => {
  const shared = decodeHash('#h=bogus&c=111111-222222-333333&l=29x');
  assert.equal(shared?.palette.harmony, 'analogous');
  assert.deepEqual(shared?.palette.locked, [false, false, true]);
});
