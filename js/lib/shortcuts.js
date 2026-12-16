/**
 * Maps key presses to palette actions. Works on plain objects so it can be
 * tested without a DOM: pass the KeyboardEvent and a description of the
 * focused element.
 */

/**
 * @typedef {object} KeyInfo
 * @property {string} key
 * @property {boolean} [ctrlKey]
 * @property {boolean} [metaKey]
 * @property {boolean} [altKey]
 * @property {boolean} [shiftKey]
 */

/**
 * @typedef {object} TargetInfo
 * @property {string} [tagName]
 * @property {string} [type] input type
 * @property {boolean} [isContentEditable]
 * @property {string | null} [role]
 */

/**
 * @typedef {{ type: 'regenerate' | 'lock' | 'copy' | 'undo' | 'redo' | 'share' }
 *   | { type: 'select', index: number }
 *   | { type: 'harmony', step: 1 | -1 }} Action
 */

const TEXT_INPUT_TYPES = new Set(['', 'text', 'search', 'url', 'email', 'tel', 'password', 'number', 'date', 'time']);

/**
 * True when the focused element takes typed characters, so no shortcut
 * should fire at all.
 *
 * @param {TargetInfo} target
 */
export function isTextEntry(target) {
  const tag = (target.tagName ?? '').toUpperCase();
  if (target.isContentEditable) return true;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') return TEXT_INPUT_TYPES.has((target.type ?? '').toLowerCase());
  return false;
}

/**
 * True when Space or Enter already does something on the focused element
 * (buttons, links, checkboxes, summary, color inputs).
 *
 * @param {TargetInfo} target
 */
export function isActivatable(target) {
  const tag = (target.tagName ?? '').toUpperCase();
  if (['BUTTON', 'A', 'SUMMARY', 'INPUT', 'LABEL'].includes(tag)) return true;
  return ['button', 'link', 'checkbox', 'radio', 'switch', 'tab', 'menuitem'].includes(target.role ?? '');
}

/**
 * @param {KeyInfo} event
 * @param {TargetInfo} [target]
 * @param {number} [count] swatches in the palette, for number keys
 * @returns {Action | null}
 */
export function shortcutAction(event, target = {}, count = 8) {
  if (isTextEntry(target) || event.altKey) return null;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  const mod = Boolean(event.ctrlKey || event.metaKey);

  if (mod) {
    if (key === 'z') return { type: event.shiftKey ? 'redo' : 'undo' };
    if (key === 'y') return { type: 'redo' };
    return null;
  }

  if (key === ' ' || key === 'Spacebar') {
    return isActivatable(target) ? null : { type: 'regenerate' };
  }

  if (/^[1-8]$/.test(key)) {
    const index = Number(key) - 1;
    return index < count ? { type: 'select', index } : null;
  }

  switch (key) {
    case 'l':
      return { type: 'lock' };
    case 'c':
      return { type: 'copy' };
    case 'z':
      return { type: event.shiftKey ? 'redo' : 'undo' };
    case 'h':
      return { type: 'harmony', step: event.shiftKey ? -1 : 1 };
    case 's':
      return { type: 'share' };
    default:
      return null;
  }
}
