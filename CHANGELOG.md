# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## Unreleased

### Fixed

- A neutral base color (white, black or a gray, such as `#ffffff` or `#808080`) gave palettes full of identical swatches with every rule except monochrome, because rotating the hue of a gray changes nothing. Neutral bases now spread over lightness like monochrome, so every swatch is distinct.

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
