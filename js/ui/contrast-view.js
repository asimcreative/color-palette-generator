/**
 * WCAG contrast checker: two color fields, a live preview, the ratio, the
 * pass / fail badges and a table of every pair in the palette.
 */

import { normalizeHex } from '../lib/color.js';
import { contrastRatio, formatRatio, ratingLabel, wcagLevels } from '../lib/contrast.js';
import { colorName } from '../lib/palette.js';
import { debounce, el, icon, keepFocus } from './dom.js';

const BADGES = /** @type {const} */ ([
  ['aaNormal', 'AA', 'Body text, 4.5:1'],
  ['aaLarge', 'AA Large', 'Large text, 3:1'],
  ['aaaNormal', 'AAA', 'Body text, 7:1'],
  ['aaaLarge', 'AAA Large', 'Large text, 4.5:1'],
  ['nonText', 'UI', 'Icons and borders, 3:1'],
]);

/**
 * @typedef {object} ContrastElements
 * @property {HTMLInputElement} fgHex
 * @property {HTMLInputElement} fgPicker
 * @property {HTMLInputElement} bgHex
 * @property {HTMLInputElement} bgPicker
 * @property {HTMLElement} fgPicks
 * @property {HTMLElement} bgPicks
 * @property {HTMLButtonElement} swap
 * @property {HTMLElement} preview
 * @property {HTMLElement} ratio
 * @property {HTMLElement} badges
 * @property {HTMLElement} live
 * @property {HTMLTableElement} matrix
 */

/**
 * @param {ContrastElements} els
 * @param {(pair: { fg: string, bg: string }) => void} onChange called after the visitor changes the pair
 */
export function createContrastView(els, onChange) {
  let fg = normalizeHex(els.fgHex.value) ?? '#000000';
  let bg = normalizeHex(els.bgHex.value) ?? '#ffffff';
  /** @type {string[]} */
  let paletteColors = [];

  const announce = debounce((/** @type {string} */ message) => {
    els.live.textContent = message;
  }, 700);

  function renderResult() {
    const ratio = contrastRatio(fg, bg);
    const levels = wcagLevels(ratio);

    els.preview.style.color = fg;
    els.preview.style.backgroundColor = bg;
    els.ratio.textContent = formatRatio(ratio);

    els.badges.replaceChildren(
      ...BADGES.map(([key, label, detail]) =>
        el(
          'li',
          { class: `badge${levels[key] ? ' is-pass' : ''}` },
          icon(levels[key] ? 'check' : 'x'),
          el('span', {}, el('strong', { text: `${label}: ${levels[key] ? 'Pass' : 'Fail'}` }), el('small', { text: detail })),
        ),
      ),
    );

    announce(`Contrast ${formatRatio(ratio)}, ${ratingLabel(ratio) === 'Fail' ? 'fails WCAG for text' : `passes ${ratingLabel(ratio)}`}.`);
    renderPickState();
  }

  /**
   * @param {HTMLInputElement} hexInput
   * @param {HTMLInputElement} picker
   * @param {string} value
   */
  function syncField(hexInput, picker, value) {
    if (document.activeElement !== hexInput) hexInput.value = value;
    hexInput.removeAttribute('aria-invalid');
    picker.value = value;
  }

  /**
   * @param {{ fg: string, bg: string }} pair
   * @param {boolean} [fromUser]
   */
  function setPair(pair, fromUser = false) {
    const nextFg = normalizeHex(pair.fg);
    const nextBg = normalizeHex(pair.bg);
    if (!nextFg || !nextBg) return;
    fg = nextFg;
    bg = nextBg;
    syncField(els.fgHex, els.fgPicker, fg);
    syncField(els.bgHex, els.bgPicker, bg);
    renderResult();
    renderMatrix();
    if (fromUser) onChange({ fg, bg });
  }

  /**
   * @param {'fg' | 'bg'} which
   * @param {HTMLInputElement} hexInput
   * @param {HTMLInputElement} picker
   */
  function bindField(which, hexInput, picker) {
    hexInput.addEventListener('input', () => {
      const value = normalizeHex(hexInput.value);
      if (!value) {
        hexInput.setAttribute('aria-invalid', 'true');
        return;
      }
      setPair(which === 'fg' ? { fg: value, bg } : { fg, bg: value }, true);
    });
    hexInput.addEventListener('blur', () => {
      hexInput.value = which === 'fg' ? fg : bg;
      hexInput.removeAttribute('aria-invalid');
    });
    picker.addEventListener('input', () => setPair(which === 'fg' ? { fg: picker.value, bg } : { fg, bg: picker.value }, true));
  }

  bindField('fg', els.fgHex, els.fgPicker);
  bindField('bg', els.bgHex, els.bgPicker);
  els.swap.addEventListener('click', () => setPair({ fg: bg, bg: fg }, true));

  function quickColors() {
    const seen = new Set();
    /** @type {{ hex: string, label: string }[]} */
    const out = [];
    paletteColors.forEach((hex, i) => {
      if (!seen.has(hex)) out.push({ hex, label: colorName(i) });
      seen.add(hex);
    });
    for (const [hex, label] of [['#ffffff', 'white'], ['#000000', 'black']]) {
      if (!seen.has(hex)) out.push({ hex, label });
    }
    return out;
  }

  /**
   * @param {HTMLElement} group
   * @param {'fg' | 'bg'} which
   */
  function renderPicks(group, which) {
    const restore = keepFocus(group);
    group.replaceChildren(
      ...quickColors().map(({ hex, label }) =>
        el('button', {
          type: 'button',
          class: 'pick',
          style: `background:${hex}`,
          'data-hex': hex,
          'data-focus': `${which}-${hex}`,
          'aria-label': `${label}, ${hex.toUpperCase()}`,
          title: `${label} ${hex.toUpperCase()}`,
          onclick: () => setPair(which === 'fg' ? { fg: hex, bg } : { fg, bg: hex }, true),
        }),
      ),
    );
    restore();
  }

  function renderPickState() {
    for (const [group, value] of /** @type {const} */ ([[els.fgPicks, fg], [els.bgPicks, bg]])) {
      group.querySelectorAll('button').forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset.hex === value));
      });
    }
  }

  function renderMatrix() {
    const restore = keepFocus(els.matrix);
    const colors = quickColors();
    const head = el(
      'tr',
      {},
      el('th', { scope: 'col' }, el('span', { class: 'sr-only', text: 'Text color, then background' })),
      ...colors.map(({ hex, label }) =>
        el('th', { scope: 'col' }, el('span', { class: 'dot-color', style: `background:${hex}`, 'aria-hidden': 'true' }), `${label}`),
      ),
    );

    const rows = colors.map((row) =>
      el(
        'tr',
        {},
        el('th', { scope: 'row' }, el('span', { class: 'dot-color', style: `background:${row.hex}`, 'aria-hidden': 'true' }), row.label),
        ...colors.map((col) => {
          if (row.hex === col.hex) return el('td', {}, el('span', { 'aria-label': 'Same color', text: '–' }));
          const ratio = contrastRatio(row.hex, col.hex);
          const rating = ratingLabel(ratio);
          return el(
            'td',
            {},
            el(
              'button',
              {
                type: 'button',
                class: 'cell-btn',
                'data-focus': `cell-${row.hex}-${col.hex}`,
                onclick: () => setPair({ fg: row.hex, bg: col.hex }, true),
              },
              el('span', { class: 'cell-sample', style: `color:${row.hex};background:${col.hex}`, 'aria-hidden': 'true', text: 'Aa' }),
              el('span', { class: 'sr-only', text: `${row.label} text on ${col.label}: ` }),
              el(
                'span',
                {},
                formatRatio(ratio).replace(':1', ''),
                el('br'),
                el('span', { class: `cell-rating${rating === 'Fail' ? ' is-fail' : ''}`, text: rating }),
              ),
              el('span', { class: 'sr-only', text: ', load in checker' }),
            ),
          );
        }),
      ),
    );

    els.matrix.replaceChildren(el('caption', { class: 'sr-only', text: 'Contrast ratio of every palette pair' }), el('thead', {}, head), el('tbody', {}, ...rows));
    restore();
  }

  return {
    setPair,
    getPair: () => ({ fg, bg }),
    /** @param {string[]} colors */
    setPalette(colors) {
      paletteColors = colors;
      renderPicks(els.fgPicks, 'fg');
      renderPicks(els.bgPicks, 'bg');
      renderPickState();
      renderMatrix();
    },
  };
}
