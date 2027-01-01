/**
 * Undo / redo history as plain data.
 *
 * @template T
 * @typedef {object} History
 * @property {T[]} past oldest first
 * @property {T} present
 * @property {T[]} future next redo first
 */

export const HISTORY_LIMIT = 50;

/**
 * @template T
 * @param {T} present
 * @returns {History<T>}
 */
export function createHistory(present) {
  return { past: [], present, future: [] };
}

/**
 * Records a new present. Clears redo, drops the oldest entries past the limit
 * and ignores a value identical to the current one (compared as JSON).
 *
 * @template T
 * @param {History<T>} history
 * @param {T} next
 * @param {number} [limit]
 * @returns {History<T>}
 */
export function pushHistory(history, next, limit = HISTORY_LIMIT) {
  if (JSON.stringify(next) === JSON.stringify(history.present)) return history;
  const past = [...history.past, history.present].slice(-limit);
  return { past, present: next, future: [] };
}

/**
 * Records a change that may be one of many, such as dragging a color picker.
 * The whole edit is one undo step: the first real change adds it and the
 * following ones replace the present.
 *
 * @template T
 * @param {History<T>} history
 * @param {T} next
 * @param {boolean} open true when this edit already has its undo step
 * @param {boolean} more true when further changes of the same edit may follow
 * @returns {{ history: History<T>, open: boolean }}
 */
export function editHistory(history, next, open, more) {
  const result = open && more ? { ...history, present: next } : pushHistory(history, next);
  // A change to the same value adds no step, so the edit is not open yet.
  return { history: result, open: more && (open || result !== history) };
}

/**
 * @template T
 * @param {History<T>} history
 * @returns {History<T>}
 */
export function undo(history) {
  if (history.past.length === 0) return history;
  const previous = history.past[history.past.length - 1];
  return { past: history.past.slice(0, -1), present: previous, future: [history.present, ...history.future] };
}

/**
 * @template T
 * @param {History<T>} history
 * @returns {History<T>}
 */
export function redo(history) {
  if (history.future.length === 0) return history;
  const [next, ...rest] = history.future;
  return { past: [...history.past, history.present], present: next, future: rest };
}

/** @param {History<unknown>} history */
export const canUndo = (history) => history.past.length > 0;

/** @param {History<unknown>} history */
export const canRedo = (history) => history.future.length > 0;
