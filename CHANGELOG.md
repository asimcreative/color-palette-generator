# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## Unreleased

### Fixed

- Undo could lose a palette: when an edit of a color started with the value it already had (for example retyping `#ff0000` as `#f00` and typing on), the next change replaced that palette without adding an undo step.

## 1.0.1 - 2026-12-21

### Fixed

- A neutral base color (white, black or a gray, such as `#ffffff` or `#808080`) gave palettes full of identical swatches with every rule except monochrome, because rotating the hue of a gray changes nothing. Neutral bases now spread over lightness like monochrome, so every swatch is distinct.
- A share link whose harmony was the name of a built-in object property (such as `#h=constructor`) was accepted as valid, which left the harmony menu blank and made shuffling fail. It now falls back to the default harmony like any other unknown name.
- Shuffling with a locked gray, white or black base tinted the other swatches brown and red. They now stay neutral and only their lightness varies.

## 1.0.0 - 2026-12-16

### Added

- Palettes from a base color or a random one, with complementary, analogous, triadic, split complementary, square and monochrome harmonies and 3 to 8 colors.
- Locking, per-swatch editing, copy to clipboard, undo and redo.
- 50-950 shade and tint scales built in OKLCH with gamut mapping.
- WCAG 2.2 contrast checker with AA / AAA results for body text, large text and UI components, plus a contrast table for every palette pair.
- Export as CSS variables, Tailwind config, Tailwind v4 `@theme`, SCSS and JSON, with optional shades; copy or download.
- Shareable URL hash holding the palette, locks and contrast pair.
- Keyboard shortcuts, including Space to shuffle.
- Dark and light themes, responsive layout down to 360px, screen reader announcements and reduced motion support.
- Unit tests for every pure module with `node:test`.
