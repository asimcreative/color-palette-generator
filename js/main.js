import { normalizeHex } from './lib/color.js';
import { bestTextColor } from './lib/contrast.js';
import { HARMONIES, HARMONY_KEYS } from './lib/harmony.js';
import { decodeHash, encodeHash } from './lib/hash.js';
import { canRedo, canUndo, createHistory, pushHistory, redo, undo } from './lib/history.js';
import {
  colorName,
  createPalette,
  randomBaseColor,
  regenerate,
  setBase,
  setColor,
  setCount,
  setHarmony,
  toggleLock,
} from './lib/palette.js';
import { shortcutAction } from './lib/shortcuts.js';
import { createContrastView } from './ui/contrast-view.js';
import { copyWithToast, debounce } from './ui/dom.js';
import { createExportView } from './ui/export-view.js';
import { createScaleView } from './ui/scale-view.js';
import { createSwatchView } from './ui/swatches.js';
import { initTheme } from './ui/theme.js';

initTheme(/** @type {HTMLButtonElement | null} */ (document.getElementById('theme-toggle')));

const $ = (/** @type {string} */ id) => /** @type {any} */ (document.getElementById(id));

const baseHex = /** @type {HTMLInputElement} */ ($('base-hex'));
const basePicker = /** @type {HTMLInputElement} */ ($('base-picker'));
const harmonySelect = /** @type {HTMLSelectElement} */ ($('harmony'));
const countSelect = /** @type {HTMLSelectElement} */ ($('count'));
const harmonyDescription = /** @type {HTMLElement} */ ($('harmony-description'));
const undoButton = /** @type {HTMLButtonElement} */ ($('undo'));
const redoButton = /** @type {HTMLButtonElement} */ ($('redo'));
const announcer = /** @type {HTMLElement} */ ($('announcer'));

for (const key of HARMONY_KEYS) {
  harmonySelect.append(new Option(HARMONIES[key].label, key));
}

/* ---------- State ---------- */

const shared = decodeHash(location.hash);
let timeline = createHistory(shared?.palette ?? createPalette(randomBaseColor()));
let selected = 0;
/** True once the visitor picks a contrast pair; until then it follows the base color. */
let contrastTouched = Boolean(shared?.contrast);
/** Set while a color picker is being dragged, so one drag is one undo step. */
let editing = false;

const palette = () => timeline.present;

/* ---------- Views ---------- */

const renderSwatches = createSwatchView($('swatches'), {
  onSelect: (index) => select(index),
  onCopy: (index) => copyColor(index),
  onLock: (index) => lock(index),
  onEdit: (index, hex, done) => {
    selected = index;
    commit(setColor(palette(), index, hex), { transient: !done });
  },
});

const renderScale = createScaleView($('scale'), $('scale-sub'), (hex, label) => copyWithToast(hex, label));

const contrast = createContrastView(
  {
    fgHex: $('fg-hex'),
    fgPicker: $('fg-picker'),
    bgHex: $('bg-hex'),
    bgPicker: $('bg-picker'),
    fgPicks: $('fg-picks'),
    bgPicks: $('bg-picks'),
    swap: $('swap-colors'),
    preview: $('contrast-preview'),
    ratio: $('ratio-value'),
    badges: $('badges'),
    live: $('contrast-live'),
    matrix: $('matrix'),
  },
  () => {
    contrastTouched = true;
    writeHash();
  },
);

const exporter = createExportView({
  formats: $('formats'),
  shades: $('include-shades'),
  code: $('export-code'),
  copy: $('copy-export'),
  download: $('download-export'),
  filename: $('export-filename'),
});

/* ---------- Rendering ---------- */

const writeHash = debounce(() => {
  const hash = encodeHash({ palette: palette(), contrast: contrastTouched ? contrast.getPair() : null });
  replaceHash(`#${hash}`);
}, 150);

/** @param {string} hash */
function replaceHash(hash) {
  try {
    window.history.replaceState(null, '', hash);
  } catch {
    // Some sandboxed frames block history updates; the tool still works.
  }
}

function render() {
  const p = palette();
  if (selected >= p.colors.length) selected = 0;

  if (document.activeElement !== baseHex) baseHex.value = p.colors[0];
  baseHex.removeAttribute('aria-invalid');
  if (document.activeElement !== basePicker) basePicker.value = p.colors[0];
  harmonySelect.value = p.harmony;
  countSelect.value = String(p.colors.length);
  harmonyDescription.textContent = HARMONIES[p.harmony].description;
  undoButton.disabled = !canUndo(timeline);
  redoButton.disabled = !canRedo(timeline);

  renderSwatches(p, selected);
  renderScale(p.colors[selected], selected);
  contrast.setPalette(p.colors);
  if (!contrastTouched) contrast.setPair({ fg: bestTextColor(p.colors[0]), bg: p.colors[0] });
  exporter.setColors(p.colors);
  writeHash();
}

/**
 * @param {import('./lib/palette.js').PaletteState} next
 * @param {{ transient?: boolean, message?: string }} [options]
 *   transient: part of a drag; only the first change of a drag adds an undo step
 */
function commit(next, options = {}) {
  if (next === palette()) return;
  if (options.transient && editing) {
    timeline = { ...timeline, present: next };
  } else {
    timeline = pushHistory(timeline, next);
  }
  editing = Boolean(options.transient);
  render();
  if (options.message) announce(options.message);
}

/** @param {string} message */
function announce(message) {
  announcer.textContent = '';
  // A fresh text node makes screen readers repeat identical messages.
  requestAnimationFrame(() => {
    announcer.textContent = message;
  });
}

const describe = () => palette().colors.map((c) => c.toUpperCase()).join(', ');

/* ---------- Actions ---------- */

function shuffle() {
  commit(regenerate(palette()), { message: `New palette: ${describe()}` });
}

/** @param {number} index */
function select(index) {
  if (index < 0 || index >= palette().colors.length) return;
  selected = index;
  render();
  announce(`Selected ${colorName(index)}, ${palette().colors[index].toUpperCase()}`);
}

/** @param {number} index */
function lock(index) {
  const next = toggleLock(palette(), index);
  commit(next, { message: `${colorName(index)} ${next.locked[index] ? 'locked' : 'unlocked'}` });
}

/** @param {number} index */
function copyColor(index) {
  const hex = palette().colors[index];
  copyWithToast(hex, `${colorName(index)} ${hex.toUpperCase()}`);
}

function copyShareLink() {
  writeHash();
  const hash = encodeHash({ palette: palette(), contrast: contrastTouched ? contrast.getPair() : null });
  copyWithToast(`${location.origin}${location.pathname}#${hash}`, 'share link');
}

function step(/** @type {'undo' | 'redo'} */ direction) {
  const next = direction === 'undo' ? undo(timeline) : redo(timeline);
  if (next === timeline) return;
  timeline = next;
  editing = false;
  render();
  announce(`${direction === 'undo' ? 'Undone' : 'Redone'}. Palette: ${describe()}`);
}

/* ---------- Controls ---------- */

baseHex.addEventListener('input', () => {
  const value = normalizeHex(baseHex.value);
  if (!value) {
    baseHex.setAttribute('aria-invalid', 'true');
    return;
  }
  commit(setBase(palette(), value), { transient: true });
});
baseHex.addEventListener('change', () => {
  editing = false;
});
baseHex.addEventListener('blur', () => {
  baseHex.value = palette().colors[0];
  baseHex.removeAttribute('aria-invalid');
});

basePicker.addEventListener('input', () => commit(setBase(palette(), basePicker.value), { transient: true }));
basePicker.addEventListener('change', () => {
  editing = false;
});

harmonySelect.addEventListener('change', () => {
  commit(setHarmony(palette(), harmonySelect.value), { message: `${HARMONIES[harmonySelect.value].label}: ${describe()}` });
});

countSelect.addEventListener('change', () => {
  commit(setCount(palette(), Number(countSelect.value)), { message: `${countSelect.value} colors` });
});

$('controls').addEventListener('submit', (/** @type {Event} */ e) => e.preventDefault());
$('regenerate').addEventListener('click', shuffle);
undoButton.addEventListener('click', () => step('undo'));
redoButton.addEventListener('click', () => step('redo'));
$('copy-share').addEventListener('click', copyShareLink);

document.addEventListener('keydown', (event) => {
  if (event.defaultPrevented || event.repeat) return;
  const target = /** @type {HTMLElement} */ (event.target);
  const action = shortcutAction(
    event,
    { tagName: target.tagName, type: /** @type {any} */ (target).type, isContentEditable: target.isContentEditable, role: target.getAttribute?.('role') },
    palette().colors.length,
  );
  if (!action) return;
  event.preventDefault();

  switch (action.type) {
    case 'regenerate':
      shuffle();
      break;
    case 'select':
      select(action.index);
      break;
    case 'lock':
      lock(selected);
      break;
    case 'copy':
      copyColor(selected);
      break;
    case 'undo':
    case 'redo':
      step(action.type);
      break;
    case 'harmony': {
      const i = HARMONY_KEYS.indexOf(palette().harmony);
      const key = HARMONY_KEYS[(i + action.step + HARMONY_KEYS.length) % HARMONY_KEYS.length];
      commit(setHarmony(palette(), key), { message: `${HARMONIES[key].label}: ${describe()}` });
      break;
    }
    case 'share':
      copyShareLink();
      break;
  }
});

// A pasted share link replaces the palette (and can be undone).
window.addEventListener('hashchange', () => {
  const incoming = decodeHash(location.hash);
  if (!incoming) return;
  if (incoming.contrast) {
    contrastTouched = true;
    contrast.setPair(incoming.contrast);
  }
  commit(incoming.palette, { message: `Palette loaded from link: ${describe()}` });
});

if (shared?.contrast) contrast.setPair(shared.contrast);
render();
