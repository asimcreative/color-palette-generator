# Color Palette Generator

Build harmonious color palettes, get a 50-950 shade scale for every color, check WCAG contrast and export the result as CSS variables, a Tailwind config, SCSS or JSON. A single static page that runs entirely in your browser.

**Live demo:** https://asimcreative.github.io/color-palette-generator/

[![CI](https://github.com/asimcreative/color-palette-generator/actions/workflows/ci.yml/badge.svg)](https://github.com/asimcreative/color-palette-generator/actions/workflows/ci.yml) ![License: MIT](https://img.shields.io/badge/license-MIT-00a67d) ![No build step](https://img.shields.io/badge/build-none-00a67d) ![Dependencies: 0](https://img.shields.io/badge/dependencies-0-00a67d)

## Features

- **Harmonies:** complementary, analogous, triadic, split complementary, square (tetradic) and monochrome, with 3 to 8 colors. The base color is always the first swatch.
- **Start anywhere:** type a hex value, use the color picker or press <kbd>Space</kbd> for a random base.
- **Lock colors:** locked swatches stay put when you shuffle. Editing a swatch locks it. Shuffling with the base locked keeps it and varies the others.
- **Shades and tints:** an 11-step scale from 50 to 950 for the selected color, built in OKLCH so the hue holds steady and lightness steps look even. The step closest to the original is marked.
- **WCAG contrast checker:** any text and background pair, with the ratio and pass / fail for AA and AAA (body and large text) and for UI components. A table shows every pair in the palette.
- **Export:** CSS custom properties, Tailwind CSS config (`tailwind.config.js`), Tailwind v4 `@theme` block, SCSS variables with a map, or JSON. Optionally include the 50-950 shades. Copy or download.
- **Shareable link:** the palette, locks and contrast pair live in the URL hash.
- **Undo and redo** for every change.
- **Private and offline:** no server, no tracking, no external requests. The hash part of a URL is never sent to a server. Only your theme choice is kept, in `localStorage` on your device.
- Dark and light themes (follows your system until you choose), responsive down to 360px, keyboard accessible, screen reader announcements and reduced motion support.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| <kbd>Space</kbd> | Shuffle the unlocked colors |
| <kbd>1</kbd> to <kbd>8</kbd> | Select a swatch (its shades show below) |
| <kbd>L</kbd> | Lock or unlock the selected swatch |
| <kbd>C</kbd> | Copy the selected color |
| <kbd>Z</kbd> or <kbd>Ctrl</kbd>/<kbd>Cmd</kbd> + <kbd>Z</kbd> | Undo |
| <kbd>Shift</kbd> + <kbd>Z</kbd> or <kbd>Ctrl</kbd> + <kbd>Y</kbd> | Redo |
| <kbd>H</kbd> / <kbd>Shift</kbd> + <kbd>H</kbd> | Next / previous harmony |
| <kbd>S</kbd> | Copy the share link |

Shortcuts pause while you type in a field. When a button has focus, <kbd>Space</kbd> presses that button as usual.

## How the color math works

- **Contrast** follows WCAG 2.2: each sRGB channel is linearised with `c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ^ 2.4`, relative luminance is `0.2126 R + 0.7152 G + 0.0722 B`, and the ratio is `(L1 + 0.05) / (L2 + 0.05)`. Thresholds are compared on the unrounded ratio and the display truncates to two decimals, so `#777777` on white shows `4.47:1` and fails AA.
- **Harmonies** rotate the hue on the HSL color wheel. When a rule has fewer hues than swatches, the hues repeat as lighter and darker tiers.
- **Scales** keep the OKLCH hue of the source, use a fixed lightness curve from 50 to 950 and taper chroma at both ends. Colors outside sRGB lose chroma until they fit instead of being clipped per channel.

## Run locally

ES modules do not load from `file://`, so serve the folder over HTTP:

```bash
git clone https://github.com/asimcreative/color-palette-generator.git
cd color-palette-generator
npm start            # runs: npx serve .
```

Any static server works, for example `python -m http.server`. There is nothing to install or build.

Run the tests (Node.js 20 or newer, no dependencies):

```bash
npm test
```

## Project structure

```
index.html            page markup, SEO tags and help text
css/style.css         all styles, dark and light themes
assets/favicon.svg
js/main.js            app state and event wiring
js/lib/               pure modules, no DOM, covered by tests
  color.js            hex, RGB, HSL, OKLab and OKLCH conversions
  contrast.js         WCAG relative luminance, ratios and levels
  harmony.js          harmony rules
  scale.js            50-950 shade scales
  palette.js          palette state, locking and shuffling
  export.js           CSS, Tailwind, SCSS and JSON output
  hash.js             shareable URL hash
  history.js          undo and redo
  shortcuts.js        keyboard shortcut mapping
js/ui/                DOM views: swatches, scale, contrast, export, theme
tests/                node:test unit tests for every module in js/lib
```

## Contributing

Issues and pull requests are welcome.

1. Fork the repo and create a branch.
2. Keep it dependency free: plain HTML, CSS and ES modules, no build step and no external requests.
3. Put logic in `js/lib/` as pure functions and add tests in `tests/`.
4. Run `npm test` and check the page in a browser in both themes and at 360px wide.
5. Open a pull request describing the change.

## License

[MIT](LICENSE) © 2026 Muhammad Asim Saleem

Built by [Muhammad Asim Saleem](https://www.asimsaleem.dev).
