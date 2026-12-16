/**
 * Export panel: format picker, shades option, code block, copy and download.
 */

import { exportPalette, FORMAT_KEYS, FORMATS } from '../lib/export.js';
import { copyWithToast, downloadText, el } from './dom.js';

/**
 * @typedef {object} ExportElements
 * @property {HTMLElement} formats radiogroup container
 * @property {HTMLInputElement} shades
 * @property {HTMLElement} code the <pre>
 * @property {HTMLButtonElement} copy
 * @property {HTMLButtonElement} download
 * @property {HTMLElement} filename
 */

/**
 * @param {ExportElements} els
 */
export function createExportView(els) {
  let format = 'css';
  /** @type {string[]} */
  let colors = [];
  let output = '';

  els.formats.replaceChildren(
    ...FORMAT_KEYS.map((key) =>
      el(
        'label',
        {},
        el('input', { type: 'radio', name: 'export-format', value: key, checked: key === format }),
        el('span', { text: FORMATS[key].label }),
      ),
    ),
  );
  function render() {
    if (colors.length === 0) return;
    output = exportPalette(format, colors, { shades: els.shades.checked });
    const code = els.code.querySelector('code') ?? els.code;
    code.textContent = output;
    els.filename.textContent = FORMATS[format].filename;
  }

  els.formats.addEventListener('change', (event) => {
    const target = /** @type {HTMLInputElement} */ (event.target);
    if (target.name === 'export-format') {
      format = target.value;
      render();
    }
  });
  els.shades.addEventListener('change', render);
  els.copy.addEventListener('click', () => copyWithToast(output, FORMATS[format].label));
  els.download.addEventListener('click', () => downloadText(output, FORMATS[format].filename, FORMATS[format].mime));

  return {
    /** @param {string[]} next */
    setColors(next) {
      colors = next;
      render();
    },
  };
}
