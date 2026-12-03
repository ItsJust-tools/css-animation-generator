# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-03

### Added

- **CSS Animation Generator (v1.0.0)**: First release — build `@keyframes` animations entirely in the browser.
  - Live animated preview stage that replays automatically on every change, with play/pause/replay controls.
  - Up to 12 keyframes (minimum 2) with per-keyframe controls for opacity, translate X/Y, rotate, scale, blur, background color, border radius, and raw transform.
  - 18 easing presets plus a custom `cubic-bezier()` input.
  - Duration, delay, iterations (numeric or `infinite`), direction, and fill-mode controls.
  - Ready-to-paste CSS output (element rule + `@keyframes`) with one-click copy (`Ctrl+Shift+C`).
  - 8 one-click presets: fade-in, fade-slide, pulse, spin, shake, bounce-in, glow, swing.
  - Undo/redo, autosave, shareable URL state, and JSON/image/PDF export.
  - 100% client-side — no data ever leaves your browser.
