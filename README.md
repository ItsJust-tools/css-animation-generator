# CSS Animation Generator

Build CSS animations visually — pick an easing, tune keyframes, watch a live preview, and copy ready-to-paste `@keyframes` code. No account, no server: everything runs in your browser.

**Live:** [css-animation-generator.itsjust.tools](https://css-animation-generator.itsjust.tools)

## Features

- Live preview stage that replays the animation automatically as you edit (play/pause/replay)
- 2–12 keyframes; the first is locked to `from` (0%) and the last to `to` (100%)
- Per-keyframe controls: opacity, translate X/Y, rotate, scale, blur, background color, border radius, and raw transform
- 18 easing presets (`ease-out-cubic`, `ease-in-back`, `spring`…) plus a custom `cubic-bezier()` input
- Duration (0–60 s), delay (0–30 s), iterations (1–999 or `infinite`), direction, and fill mode
- Generated CSS panel with one-click **Copy CSS**
- 8 one-click presets: fade-in, fade-slide, pulse, spin, shake, bounce-in, glow, swing
- Undo/redo, autosave, shareable state via URL, `.itsjust.json` import/export, and PNG/JPEG/WebP/PDF export
- 100% client-side — no data ever leaves your browser

## Keyboard shortcuts

| Keys                      | Action                  |
| ------------------------- | ----------------------- |
| `Ctrl+Z`                  | Undo                    |
| `Ctrl+Y` / `Ctrl+Shift+Z` | Redo                    |
| `Ctrl+Shift+C`            | Copy generated CSS      |
| `Ctrl+E`                  | Export state as JSON    |
| `Ctrl+D`                  | Toggle dark mode        |
| `Ctrl+B`                  | Toggle sidebar          |
| `?`                       | Show keyboard shortcuts |

## Development

```bash
npm ci
npm run dev        # start the dev server
npm run build      # production build
npm test           # unit tests (Vitest)
npm run test:e2e   # end-to-end tests (Playwright)
```

## License

MIT
