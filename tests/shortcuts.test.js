import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isActivatable, isTextEntry, shortcutAction } from '../js/lib/shortcuts.js';

const BODY = { tagName: 'BODY' };

test('Space regenerates when nothing interactive has focus', () => {
  assert.deepEqual(shortcutAction({ key: ' ' }, BODY), { type: 'regenerate' });
  assert.deepEqual(shortcutAction({ key: 'Spacebar' }, BODY), { type: 'regenerate' });
  assert.deepEqual(shortcutAction({ key: ' ' }, { tagName: 'SECTION' }), { type: 'regenerate' });
});

test('Space is left alone on buttons, links, checkboxes and summaries', () => {
  for (const target of [
    { tagName: 'BUTTON' },
    { tagName: 'A' },
    { tagName: 'SUMMARY' },
    { tagName: 'INPUT', type: 'checkbox' },
    { tagName: 'INPUT', type: 'color' },
    { tagName: 'DIV', role: 'radio' },
  ]) {
    assert.equal(shortcutAction({ key: ' ' }, target), null, JSON.stringify(target));
  }
});

test('letter shortcuts still work while a button has focus', () => {
  assert.deepEqual(shortcutAction({ key: 'l' }, { tagName: 'BUTTON' }), { type: 'lock' });
});

test('nothing fires while typing', () => {
  for (const target of [
    { tagName: 'INPUT', type: 'text' },
    { tagName: 'INPUT' },
    { tagName: 'TEXTAREA' },
    { tagName: 'SELECT' },
    { tagName: 'DIV', isContentEditable: true },
  ]) {
    for (const key of [' ', 'l', 'c', '1', 'z']) {
      assert.equal(shortcutAction({ key }, target), null, `${key} in ${JSON.stringify(target)}`);
    }
  }
});

test('number keys select swatches within the palette size', () => {
  assert.deepEqual(shortcutAction({ key: '1' }, BODY, 5), { type: 'select', index: 0 });
  assert.deepEqual(shortcutAction({ key: '5' }, BODY, 5), { type: 'select', index: 4 });
  assert.equal(shortcutAction({ key: '6' }, BODY, 5), null);
  assert.equal(shortcutAction({ key: '9' }, BODY, 8), null);
  assert.equal(shortcutAction({ key: '0' }, BODY, 8), null);
});

test('letters map to actions, case-insensitively', () => {
  assert.deepEqual(shortcutAction({ key: 'L' }, BODY), { type: 'lock' });
  assert.deepEqual(shortcutAction({ key: 'c' }, BODY), { type: 'copy' });
  assert.deepEqual(shortcutAction({ key: 's' }, BODY), { type: 'share' });
  assert.deepEqual(shortcutAction({ key: 'h' }, BODY), { type: 'harmony', step: 1 });
  assert.deepEqual(shortcutAction({ key: 'H', shiftKey: true }, BODY), { type: 'harmony', step: -1 });
  assert.equal(shortcutAction({ key: 'q' }, BODY), null);
  assert.equal(shortcutAction({ key: 'Enter' }, BODY), null);
});

test('undo and redo with and without modifiers', () => {
  assert.deepEqual(shortcutAction({ key: 'z' }, BODY), { type: 'undo' });
  assert.deepEqual(shortcutAction({ key: 'Z', shiftKey: true }, BODY), { type: 'redo' });
  assert.deepEqual(shortcutAction({ key: 'z', ctrlKey: true }, BODY), { type: 'undo' });
  assert.deepEqual(shortcutAction({ key: 'z', metaKey: true, shiftKey: true }, BODY), { type: 'redo' });
  assert.deepEqual(shortcutAction({ key: 'y', ctrlKey: true }, BODY), { type: 'redo' });
});

test('browser shortcuts like Ctrl+C and Alt combos pass through', () => {
  assert.equal(shortcutAction({ key: 'c', ctrlKey: true }, BODY), null);
  assert.equal(shortcutAction({ key: 's', metaKey: true }, BODY), null);
  assert.equal(shortcutAction({ key: 'l', altKey: true }, BODY), null);
});

test('isTextEntry and isActivatable', () => {
  assert.equal(isTextEntry({ tagName: 'input', type: 'TEXT' }), true);
  assert.equal(isTextEntry({ tagName: 'INPUT', type: 'checkbox' }), false);
  assert.equal(isTextEntry({}), false);
  assert.equal(isActivatable({ tagName: 'button' }), true);
  assert.equal(isActivatable({ tagName: 'DIV' }), false);
});
