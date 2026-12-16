/**
 * The 50-950 scale of the selected swatch.
 */

import { bestTextColor } from '../lib/contrast.js';
import { colorName } from '../lib/palette.js';
import { buildScale, nearestStep } from '../lib/scale.js';
import { el, keepFocus } from './dom.js';

/**
 * @param {HTMLElement} list the <ol>
 * @param {HTMLElement} caption paragraph describing which color is shown
 * @param {(hex: string, label: string) => void} onCopy
 */
export function createScaleView(list, caption, onCopy) {
  /**
   * @param {string} hex
   * @param {number} index swatch index
   */
  return function render(hex, index) {
    const restore = keepFocus(list);
    const name = colorName(index);
    const nearest = nearestStep(hex);

    caption.textContent = `Eleven steps from 50 to 950 for ${name} (${hex.toUpperCase()}). The outlined step is closest to the original. Click a step to copy it.`;

    list.replaceChildren(
      ...buildScale(hex).map(({ step, hex: value }) => {
        const upper = value.toUpperCase();
        const isNearest = step === nearest;
        return el(
          'li',
          {},
          el(
            'button',
            {
              type: 'button',
              class: `scale-step${isNearest ? ' is-nearest' : ''}`,
              'data-focus': `step-${step}`,
              'aria-label': `Copy ${name}-${step}, ${upper}${isNearest ? ', closest to the original' : ''}`,
              onclick: () => onCopy(value, `${name}-${step} ${upper}`),
            },
            el('span', { class: 'scale-chip', style: `background:${value};color:${bestTextColor(value)}`, 'aria-hidden': 'true', text: isNearest ? '●' : '' }),
            el(
              'span',
              { class: 'scale-info', 'aria-hidden': 'true' },
              el('span', { class: 'scale-label', text: String(step) }),
              el('span', { class: 'scale-hex', text: upper }),
            ),
          ),
        );
      }),
    );

    restore();
  };
}
