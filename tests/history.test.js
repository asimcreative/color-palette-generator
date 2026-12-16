import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canRedo, canUndo, createHistory, pushHistory, redo, undo } from '../js/lib/history.js';

test('starts with nothing to undo or redo', () => {
  const h = createHistory('a');
  assert.equal(h.present, 'a');
  assert.equal(canUndo(h), false);
  assert.equal(canRedo(h), false);
  assert.equal(undo(h), h);
  assert.equal(redo(h), h);
});

test('push, undo and redo walk the timeline', () => {
  let h = createHistory('a');
  h = pushHistory(h, 'b');
  h = pushHistory(h, 'c');
  assert.deepEqual(h.past, ['a', 'b']);
  h = undo(h);
  assert.equal(h.present, 'b');
  assert.equal(canRedo(h), true);
  h = undo(h);
  assert.equal(h.present, 'a');
  assert.equal(canUndo(h), false);
  h = redo(h);
  h = redo(h);
  assert.equal(h.present, 'c');
  assert.equal(canRedo(h), false);
});

test('pushing after undo clears redo', () => {
  let h = pushHistory(pushHistory(createHistory(1), 2), 3);
  h = pushHistory(undo(h), 9);
  assert.deepEqual(h.past, [1, 2]);
  assert.equal(h.present, 9);
  assert.deepEqual(h.future, []);
});

test('identical states are not recorded twice', () => {
  const h = pushHistory(createHistory({ colors: ['#000000'] }), { colors: ['#000000'] });
  assert.equal(canUndo(h), false);
});

test('history is capped', () => {
  let h = createHistory(0);
  for (let i = 1; i <= 10; i++) h = pushHistory(h, i, 3);
  assert.deepEqual(h.past, [7, 8, 9]);
  assert.equal(h.present, 10);
});
