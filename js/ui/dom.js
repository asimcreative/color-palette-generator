/**
 * Small DOM helpers. No framework, no globals.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Creates an element. `class` and `text` are shortcuts, keys starting with
 * "on" become listeners, everything else is set as an attribute. Null,
 * undefined and false values and children are skipped.
 *
 * @param {string} tag
 * @param {Record<string, any>} [attrs]
 * @param {...(Node | string | null | undefined | false)} children
 * @returns {HTMLElement}
 */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);

  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;

    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : String(value));
  }

  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child);
  }

  return node;
}

/**
 * An icon from the inline sprite in index.html.
 *
 * @param {string} name
 * @param {string} [className]
 * @returns {SVGSVGElement}
 */
export function icon(name, className = 'icon') {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(SVG_NS, 'use');
  use.setAttribute('href', `#i-${name}`);
  svg.append(use);
  return svg;
}

/**
 * @param {(...args: any[]) => void} fn
 * @param {number} wait
 */
export function debounce(fn, wait) {
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;

  const debounced = (/** @type {any[]} */ ...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };

  return debounced;
}

let toastTimer = 0;

/**
 * Short visual confirmation. The toast is a polite live region, so screen
 * readers hear it too.
 *
 * @param {string} message
 */
export function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;

  toast.replaceChildren(icon('check'), document.createTextNode(message));
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 1800);
}

/**
 * Copies text, falling back to a hidden textarea where the async Clipboard
 * API is unavailable.
 *
 * @param {string} text
 * @returns {Promise<boolean>}
 */
export async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path.
  }

  const area = /** @type {HTMLTextAreaElement} */ (el('textarea', { readonly: true, 'aria-hidden': 'true' }));
  area.value = text;
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.append(area);
  area.select();

  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }

  area.remove();
  return copied;
}

/**
 * Copies and confirms with a toast.
 *
 * @param {string} text
 * @param {string} label what was copied, for the message
 */
export async function copyWithToast(text, label) {
  const ok = await copyText(text);
  showToast(ok ? `Copied ${label}` : 'Copy failed. Select the text and copy it manually.');
  return ok;
}

/**
 * Saves text as a file. The file is built in memory; nothing is uploaded.
 *
 * @param {string} text
 * @param {string} filename
 * @param {string} mime
 */
export function downloadText(text, filename, mime) {
  const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }));
  const link = el('a', { href: url, download: filename, hidden: true });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Remembers which element inside `root` has focus (by its data-focus key)
 * and returns a function that moves focus back to the same key after the
 * contents were rebuilt.
 *
 * @param {HTMLElement} root
 */
export function keepFocus(root) {
  const active = document.activeElement;
  const key = active instanceof HTMLElement && root.contains(active) ? active.dataset.focus : undefined;
  return () => {
    if (!key) return;
    const target = root.querySelector(`[data-focus="${CSS.escape(key)}"]`);
    if (target instanceof HTMLElement) target.focus();
  };
}
