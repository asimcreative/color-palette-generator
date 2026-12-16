/**
 * The row of palette swatches. Elements are created once per palette size
 * and then updated in place, so an open color picker or a focused button
 * survives every change.
 */

import { formatHsl, formatRgb } from '../lib/color.js';
import { bestTextColor, contrastRatio, formatRatio } from '../lib/contrast.js';
import { colorName } from '../lib/palette.js';
import { el, icon } from './dom.js';

/**
 * @typedef {object} SwatchHandlers
 * @property {(index: number) => void} onSelect
 * @property {(index: number) => void} onCopy
 * @property {(index: number) => void} onLock
 * @property {(index: number, hex: string, done: boolean) => void} onEdit
 */

/**
 * @param {number} index
 * @param {SwatchHandlers} handlers
 */
function createSwatch(index, handlers) {
  const picker = /** @type {HTMLInputElement} */ (
    el('input', {
      type: 'color',
      'data-role': 'picker',
      'data-focus': `edit-${index}`,
      oninput: (/** @type {Event} */ e) => handlers.onEdit(index, /** @type {HTMLInputElement} */ (e.target).value, false),
      onchange: (/** @type {Event} */ e) => handlers.onEdit(index, /** @type {HTMLInputElement} */ (e.target).value, true),
    })
  );

  return el(
    'li',
    { class: 'swatch' },
    el(
      'button',
      { type: 'button', class: 'swatch-color', 'data-role': 'select', 'data-focus': `select-${index}`, onclick: () => handlers.onSelect(index) },
      el('span', { class: 'swatch-index', 'aria-hidden': 'true', text: String(index + 1) }),
      el('span', { class: 'swatch-lock-badge', 'aria-hidden': 'true' }, icon('lock')),
    ),
    el(
      'div',
      { class: 'swatch-meta' },
      el('p', { class: 'swatch-hex', 'data-role': 'hex' }),
      el('p', { class: 'swatch-name', 'data-role': 'name' }),
      el(
        'div',
        { class: 'swatch-actions' },
        el('button', { type: 'button', class: 'mini-btn', 'data-role': 'copy', 'data-focus': `copy-${index}`, onclick: () => handlers.onCopy(index) }, icon('copy')),
        el('button', { type: 'button', class: 'mini-btn', 'data-role': 'lock', 'data-focus': `lock-${index}`, onclick: () => handlers.onLock(index) }, icon('unlock')),
        el('label', { class: 'mini-btn', 'data-role': 'edit-label', title: 'Edit color' }, icon('edit'), picker),
      ),
    ),
  );
}

/**
 * @param {HTMLElement} list the <ul>
 * @param {SwatchHandlers} handlers
 */
export function createSwatchView(list, handlers) {
  /**
   * @param {import('../lib/palette.js').PaletteState} palette
   * @param {number} selected
   */
  return function render(palette, selected) {
    const { colors, locked } = palette;
    while (list.children.length > colors.length) list.lastElementChild?.remove();
    while (list.children.length < colors.length) list.append(createSwatch(list.children.length, handlers));
    list.style.setProperty('--count', String(colors.length));

    colors.forEach((hex, i) => {
      const item = /** @type {HTMLElement} */ (list.children[i]);
      const q = (/** @type {string} */ role) => /** @type {HTMLElement} */ (item.querySelector(`[data-role="${role}"]`));
      const name = colorName(i);
      const text = bestTextColor(hex);
      const isLocked = locked[i];
      const upper = hex.toUpperCase();

      item.classList.toggle('is-selected', i === selected);
      item.classList.toggle('is-locked', isLocked);

      const select = q('select');
      select.style.backgroundColor = hex;
      select.style.color = text;
      select.setAttribute('aria-pressed', String(i === selected));
      select.setAttribute(
        'aria-label',
        `${i + 1}: ${name}${i === 0 ? ', base color' : ''}, ${upper}${isLocked ? ', locked' : ''}. Show its shades.`,
      );
      select.title = `${formatRgb(hex)} · ${formatHsl(hex)} · ${formatRatio(contrastRatio(hex, text))} with ${text === '#000000' ? 'black' : 'white'} text`;

      q('hex').textContent = upper;
      q('name').textContent = `${name}${i === 0 ? ' · base' : ''}`;

      const copy = q('copy');
      copy.setAttribute('aria-label', `Copy ${upper}`);
      copy.title = 'Copy hex (C)';

      const lock = q('lock');
      lock.setAttribute('aria-pressed', String(isLocked));
      lock.setAttribute('aria-label', `Lock ${name}`);
      lock.title = isLocked ? 'Unlock (L)' : 'Lock (L)';
      lock.querySelector('use')?.setAttribute('href', isLocked ? '#i-lock' : '#i-unlock');

      const picker = /** @type {HTMLInputElement} */ (q('picker'));
      picker.setAttribute('aria-label', `Edit ${name}, ${upper}`);
      if (document.activeElement !== picker) picker.value = hex;
    });
  };
}
