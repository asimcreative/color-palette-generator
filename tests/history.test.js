import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canRedo, canUndo, createHistory, editHistory, pushHistory, redo, undo } from '../js/lib/history.js';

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

test('a drag is one undo step', () => {
  let h = createHistory('a');
  let open = false;
  for (const value of ['b', 'c', 'd']) ({ history: h, open } = editHistory(h, value, open, true));
  ({ history: h, open } = editHistory(h, 'd', open, false));
  assert.equal(open, false);
  assert.deepEqual(h.past, ['a']);
  assert.equal(h.present, 'd');
});

test('an edit that starts with the current value still keeps it for undo', () => {
  // Typing "#f00" over "#ff0000" and then going on to another color.
  let { history: h, open } = editHistory(createHistory('#ff0000'), '#ff0000', false, true);
  ({ history: h, open } = editHistory(h, '#ff00aa', open, true));
  assert.equal(undo(h).present, '#ff0000');
});

test('history is capped', () => {
  let h = createHistory(0);
  for (let i = 1; i <= 10; i++) h = pushHistory(h, i, 3);
  assert.deepEqual(h.past, [7, 8, 9]);
  assert.equal(h.present, 10);
});
