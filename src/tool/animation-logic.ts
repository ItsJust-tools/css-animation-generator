// Pure client-side logic for the CSS Animation Generator.
// Every function here is deterministic and unit-testable without a DOM.

import type {
  AnimationDirection,
  AnimationState,
  CustomEasing,
  EasingPreset,
  FillMode,
  Keyframe,
  KeyframeProps,
} from './types';
import {
  ANIMATION_DIRECTIONS,
  EASING_PRESETS,
  FILL_MODES,
  EMPTY_KEYFRAME_PROPS,
  MAX_DELAY,
  MAX_DURATION,
  MAX_ITERATIONS,
  MIN_DELAY,
  MIN_DURATION,
  MIN_ITERATIONS,
  createKeyframe,
  defaultState,
} from './types';

// ---------------------------------------------------------------------------
// Numeric parsing & formatting (lenient, client-side only)
// ---------------------------------------------------------------------------

/**
 * Parse a decimal number from a raw input string.
 * Accepts trailing units like "1.2s", "500ms", "48px" by stripping them.
 * Returns null for empty or non-numeric input.
 */
export function parseNumber(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const cleaned = trimmed.replace(/(s|ms|px|deg|%|vw|vh|vmin|vmax|rem|em|fr|ch)\s*$/i, '').trim();
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

/** Format a number compactly, trimming float noise (e.g. 1.2000000004 -> 1.2). */
export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  if (Number.isInteger(value)) return String(value);
  return String(Number(value.toFixed(6)));
}

/** Duration in seconds -> CSS token; 0 -> '0s'. */
export function secondsToCss(value: number): string {
  return `${formatNumber(value)}s`;
}

/** Seconds -> milliseconds for the live preview (0 -> 0). */
export function secondsToMs(value: number): number {
  return Math.max(0, Math.round(value * 1000));
}

// ---------------------------------------------------------------------------
// Value sanitizers (error prevention: constrained inputs)
// ---------------------------------------------------------------------------

const CSS_ID_RE = /^[a-zA-Z_-][a-zA-Z0-9_-]*$/;

/** Sanitize a CSS identifier for the @keyframes name (fallback 'animate'). */
export function sanitizeAnimationName(name: string): string {
  const cleaned = (name || '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 48);
  if (!cleaned) return 'animate';
  if (!CSS_ID_RE.test(cleaned)) {
    return `animate-${cleaned}`;
  }
  return cleaned;
}

const CUBIC_BEZIER_RE =
  /^cubic-bezier\(\s*(-?\d*\.?\d+)\s*,\s*(-?\d*\.?\d+)\s*,\s*(-?\d*\.?\d+)\s*,\s*(-?\d*\.?\d+)\s*\)$/;

/**
 * Normalize an easing value.
 * - A known preset is kept as-is.
 * - A valid cubic-bezier(...) string is kept as a CustomEasing.
 * - Anything else falls back to 'ease'.
 */
export function sanitizeEasing(value: unknown): EasingPreset | CustomEasing {
  if (typeof value !== 'string') return 'ease';
  const trimmed = value.trim();
  if ((EASING_PRESETS as string[]).includes(trimmed)) return trimmed as EasingPreset;
  const match = CUBIC_BEZIER_RE.exec(trimmed);
  if (match) {
    const coords = match.slice(1, 5).map(Number).join(', ');
    if (match.slice(1, 5).every((c) => Number.isFinite(Number(c)))) {
      return `cubic-bezier(${coords})` as CustomEasing;
    }
  }
  return 'ease';
}

export function sanitizeDirection(value: unknown): AnimationDirection {
  return (ANIMATION_DIRECTIONS as string[]).includes(String(value))
    ? (value as AnimationDirection)
    : 'normal';
}

export function sanitizeFillMode(value: unknown): FillMode {
  return (FILL_MODES as string[]).includes(String(value)) ? (value as FillMode) : 'none';
}

/** Clamp a number into [min, max]; NaN-safe. */
export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/** Clamp duration/delay to their allowed ranges. */
export function clampDuration(value: number): number {
  return clamp(Math.round(value * 100) / 100, MIN_DURATION, MAX_DURATION);
}

export function clampDelay(value: number): number {
  return clamp(Math.round(value * 100) / 100, MIN_DELAY, MAX_DELAY);
}

/** Iterations: 'infinite' or an integer in [1, 999]. */
export function sanitizeIterations(value: unknown): number | 'infinite' {
  if (value === 'infinite') return 'infinite';
  const n = parseNumber(typeof value === 'string' ? value : String(value));
  if (n === null) return 1;
  return Math.round(clamp(n, MIN_ITERATIONS, MAX_ITERATIONS));
}

// ---------------------------------------------------------------------------
// Keyframe handling
// ---------------------------------------------------------------------------

/** Max keyframes supported (kept modest for readability and URL size). */
export const MIN_KEYFRAMES = 2;
export const MAX_KEYFRAMES = 12;

/** Sort keyframes by percent; first is forced to 0, last forced to 100. */
export function normalizeKeyframes(keyframes: Keyframe[]): Keyframe[] {
  const list = [...keyframes]
    .sort((a, b) => a.percent - b.percent)
    .map((kf, idx, arr) => {
      const percent =
        idx === 0
          ? 0
          : idx === arr.length - 1
            ? 100
            : Math.max(1, Math.min(99, Math.round(kf.percent)));
      return { ...kf, percent };
    });
  if (list.length === 0) {
    return [createKeyframe(0), createKeyframe(100)];
  }
  return list;
}

/** Add an empty keyframe at a given percent, capped at MAX_KEYFRAMES. */
export function addKeyframe(state: AnimationState, percent: number): AnimationState {
  if (state.keyframes.length >= MAX_KEYFRAMES) return state;
  const keyframes = normalizeKeyframes([
    ...state.keyframes,
    createKeyframe(clamp(Math.round(percent), 1, 99)),
  ]);
  return { ...state, keyframes };
}

/** Remove a keyframe; the first (0%) and last (100%) can never be removed. */
export function removeKeyframe(state: AnimationState, index: number): AnimationState {
  if (state.keyframes.length <= MIN_KEYFRAMES) return state;
  const keyframes = state.keyframes.filter((_, i) => i !== index);
  return { ...state, keyframes: normalizeKeyframes(keyframes) };
}

/** Update the props of one keyframe. */
export function updateKeyframeProps(
  state: AnimationState,
  index: number,
  patch: Partial<KeyframeProps>
): AnimationState {
  const keyframes = state.keyframes.map((kf, i) =>
    i === index ? { ...kf, props: { ...kf.props, ...patch } } : kf
  );
  return { ...state, keyframes };
}

/** Update a keyframe's percent position (0 and 100 are locked). */
export function updateKeyframePercent(
  state: AnimationState,
  index: number,
  percent: number
): AnimationState {
  const list = state.keyframes;
  if (index === 0 || index === list.length - 1) return state;
  const keyframes = list.map((kf, i) => (i === index ? { ...kf, percent } : kf));
  return { ...state, keyframes: normalizeKeyframes(keyframes) };
}

// ---------------------------------------------------------------------------
// CSS generation
// ---------------------------------------------------------------------------

function propStr(props: KeyframeProps, key: keyof KeyframeProps): string {
  const v = props[key];
  return typeof v === 'string' ? v : '';
}

/**
 * Build the transform value from the individual transform inputs.
 * Empty inputs are skipped so the result stays minimal.
 */
export function buildTransform(props: KeyframeProps): string {
  const parts: string[] = [];
  const tx = parseNumber(propStr(props, 'translateX'));
  const ty = parseNumber(propStr(props, 'translateY'));
  if (tx !== null) parts.push(`translateX(${formatNumber(tx)}px)`);
  if (ty !== null) parts.push(`translateY(${formatNumber(ty)}px)`);
  const rot = parseNumber(propStr(props, 'rotate'));
  if (rot !== null) parts.push(`rotate(${formatNumber(rot)}deg)`);
  const scale = parseNumber(propStr(props, 'scale'));
  if (scale !== null) parts.push(`scale(${formatNumber(scale)})`);
  const custom = propStr(props, 'transform').trim();
  if (custom) parts.push(custom);
  return parts.join(' ');
}

/** Build a filter string from the blur input (empty -> ''). */
export function buildFilter(props: KeyframeProps): string {
  const blur = parseNumber(propStr(props, 'filterBlur'));
  if (blur === null) return '';
  return `blur(${formatNumber(blur)}px)`;
}

/**
 * Build the CSS declaration block for one keyframe.
 * Only non-empty values are emitted.
 */
export function keyframeDeclarations(kf: Keyframe): string[] {
  const lines: string[] = [];
  const transform = buildTransform(kf.props);
  if (transform) lines.push(`transform: ${transform};`);
  const opacity = parseNumber(propStr(kf.props, 'opacity'));
  if (opacity !== null) lines.push(`opacity: ${formatNumber(clamp(opacity, 0, 1))};`);
  const filter = buildFilter(kf.props);
  if (filter) lines.push(`filter: ${filter};`);
  const bg = propStr(kf.props, 'backgroundColor').trim();
  if (bg) lines.push(`background-color: ${bg};`);
  const radius = propStr(kf.props, 'borderRadius').trim();
  if (radius) lines.push(`border-radius: ${radius};`);
  return lines;
}

const KEYFRAME_LABELS: Record<string, string> = {
  from: 'from',
  '0': 'from',
  '100': 'to',
  to: 'to',
};

/** Render the label for a keyframe percent (0 -> from, 100 -> to). */
export function keyframeLabel(percent: number): string {
  const rounded = Math.round(percent);
  return KEYFRAME_LABELS[String(rounded)] ?? `${rounded}%`;
}

/**
 * Generate the full @keyframes CSS for the state.
 * Deterministic output — stable for copy, tests, and share URLs.
 */
export function generateKeyframesCss(state: AnimationState): string {
  const name = sanitizeAnimationName(state.name);
  const keyframes = normalizeKeyframes(state.keyframes);
  const blocks = keyframes.map((kf) => {
    const lines = keyframeDeclarations(kf);
    const label = keyframeLabel(kf.percent);
    if (lines.length === 0) {
      return `  ${label} {\n    /* no properties */\n  }`;
    }
    return `  ${label} {\n${lines.map((l) => `    ${l}`).join('\n')}\n  }`;
  });
  return [`@keyframes ${name} {`, ...blocks, '}'].join('\n');
}

/**
 * Generate the `animation` shorthand for applying the keyframes.
 * Zero duration is still emitted (0s) so the rule stays valid.
 */
export function generateAnimationShortHand(state: AnimationState): string {
  const name = sanitizeAnimationName(state.name);
  const parts = [name, secondsToCss(clampDuration(state.duration)), sanitizeEasing(state.easing)];
  const delay = clampDelay(state.delay);
  if (delay > 0) parts.push(secondsToCss(delay));
  const direction = sanitizeDirection(state.direction);
  if (direction !== 'normal') parts.push(direction);
  const iterations = sanitizeIterations(state.iterations);
  if (iterations !== 1) parts.push(String(iterations));
  const fill = sanitizeFillMode(state.fillMode);
  if (fill !== 'none') parts.push(fill);
  return parts.join(' ');
}

/**
 * Generate the complete ready-to-paste CSS block:
 * the element rule (with the animation shorthand) plus the @keyframes.
 */
export function generateFullCss(state: AnimationState): string {
  const name = sanitizeAnimationName(state.name);
  return [
    `.${name} {`,
    `  animation: ${generateAnimationShortHand(state)};`,
    `}`,
    ``,
    generateKeyframesCss(state),
  ].join('\n');
}

/**
 * Generate an inline-style preview rule (React style props) for the live
 * canvas element, including the full keyframes CSS text for a <style> tag.
 */
export function previewAnimationName(state: AnimationState): string {
  return `ij-pv-${sanitizeAnimationName(state.name)}`;
}

/**
 * Generate the keyframes CSS with the preview name substituted so the live
 * preview never collides with user CSS.
 */
export function generatePreviewCss(state: AnimationState): string {
  const css = generateKeyframesCss(state);
  return css.replace(
    new RegExp(
      `@keyframes ${sanitizeAnimationName(state.name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`,
      'g'
    ),
    `@keyframes ${previewAnimationName(state)}`
  );
}

// ---------------------------------------------------------------------------
// State validation & recovery
// ---------------------------------------------------------------------------

/** True when the value structurally looks like an AnimationState payload. */
export function isAnimationState(value: unknown): value is AnimationState {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  return typeof v.name === 'string' && Array.isArray(v.keyframes);
}

function coerceKeyframes(raw: unknown): Keyframe[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const out: Keyframe[] = [];
  for (const entry of raw) {
    if (typeof entry !== 'object' || entry === null) return null;
    const kf = entry as Record<string, unknown>;
    const percent = parseNumber(
      typeof kf.percent === 'string' ? kf.percent : String(kf.percent ?? 0)
    );
    if (percent === null) return null;
    const propsRaw = (typeof kf.props === 'object' && kf.props !== null ? kf.props : {}) as Record<
      string,
      unknown
    >;
    const props: KeyframeProps = { ...EMPTY_KEYFRAME_PROPS };
    for (const key of Object.keys(EMPTY_KEYFRAME_PROPS) as (keyof KeyframeProps)[]) {
      const v = propsRaw[key];
      props[key] = typeof v === 'string' ? v.slice(0, 120) : '';
    }
    out.push(createKeyframe(percent, props));
  }
  return normalizeKeyframes(out);
}

/**
 * Recover a valid AnimationState from an arbitrary (deserialized) payload.
 * Never throws. Returns the fallback state when nothing usable is found.
 */
export function recoverState(data: unknown): AnimationState {
  const fallback = defaultState();
  if (!isAnimationState(data)) return fallback;
  const v = data as unknown as Record<string, unknown>;
  const keyframes = coerceKeyframes(v.keyframes);
  return {
    schema: 1,
    name: sanitizeAnimationName(typeof v.name === 'string' ? v.name : fallback.name),
    duration: clampDuration(
      parseNumber(
        typeof v.duration === 'string' ? v.duration : String(v.duration ?? fallback.duration)
      ) ?? fallback.duration
    ),
    delay: clampDelay(
      parseNumber(typeof v.delay === 'string' ? v.delay : String(v.delay ?? fallback.delay)) ??
        fallback.delay
    ),
    easing: sanitizeEasing(v.easing),
    direction: sanitizeDirection(v.direction),
    iterations: sanitizeIterations(v.iterations),
    fillMode: sanitizeFillMode(v.fillMode),
    keyframes: normalizeKeyframes(keyframes ?? fallback.keyframes),
  };
}

/** Serialize state for URL/import (compact JSON). */
export function serializeState(state: AnimationState): string {
  const s = recoverState(state);
  return JSON.stringify({
    schema: s.schema,
    name: s.name,
    duration: s.duration,
    delay: s.delay,
    easing: s.easing,
    direction: s.direction,
    iterations: s.iterations,
    fillMode: s.fillMode,
    keyframes: s.keyframes,
  });
}

/** True when serialize -> recover round-trips to an equal state. */
export function roundTrips(state: AnimationState): boolean {
  const restored = recoverState(JSON.parse(serializeState(state)));
  return serializeState(restored) === serializeState(state);
}

// ---------------------------------------------------------------------------
// Sample presets
// ---------------------------------------------------------------------------

export interface AnimationPreset {
  id: string;
  label: string;
  build: () => AnimationState;
}

function preset(
  id: string,
  label: string,
  patch: Partial<Omit<AnimationState, 'schema' | 'keyframes'>> & {
    keyframes?: Array<{ percent: number; props: Partial<KeyframeProps> }>;
  }
): AnimationPreset {
  return {
    id,
    label,
    build: () => {
      const base = defaultState();
      const s: AnimationState = { ...base, ...patch, keyframes: base.keyframes };
      if (patch.keyframes) {
        s.keyframes = patch.keyframes.map((k) =>
          createKeyframe(k.percent, {
            ...EMPTY_KEYFRAME_PROPS,
            ...k.props,
          })
        );
      }
      return s;
    },
  };
}

export const PRESETS: AnimationPreset[] = [
  preset('fade-in', 'Fade in', {
    name: 'fade-in',
    duration: 1,
    easing: 'ease-out',
    iterations: 1,
    fillMode: 'forwards',
    keyframes: [
      { percent: 0, props: { opacity: '0' } },
      { percent: 100, props: { opacity: '1' } },
    ],
  }),
  preset('fade-slide', 'Fade + slide up', {
    name: 'fade-slide-in',
    duration: 1.2,
    easing: 'ease-out-cubic',
    iterations: 1,
    fillMode: 'forwards',
    keyframes: [
      { percent: 0, props: { opacity: '0', translateY: '24' } },
      { percent: 100, props: { opacity: '1', translateY: '0' } },
    ],
  }),
  preset('pulse', 'Pulse', {
    name: 'pulse',
    duration: 1.5,
    easing: 'ease-in-out',
    iterations: 'infinite',
    keyframes: [
      { percent: 0, props: { scale: '1' } },
      { percent: 50, props: { scale: '1.08' } },
      { percent: 100, props: { scale: '1' } },
    ],
  }),
  preset('spin', 'Spin', {
    name: 'spin',
    duration: 2,
    easing: 'linear',
    iterations: 'infinite',
    keyframes: [
      { percent: 0, props: { rotate: '0' } },
      { percent: 100, props: { rotate: '360' } },
    ],
  }),
  preset('shake', 'Shake', {
    name: 'shake',
    duration: 0.6,
    easing: 'ease-in-out',
    iterations: 1,
    keyframes: [
      { percent: 0, props: { translateX: '0' } },
      { percent: 20, props: { translateX: '-10' } },
      { percent: 40, props: { translateX: '10' } },
      { percent: 60, props: { translateX: '-6' } },
      { percent: 80, props: { translateX: '6' } },
      { percent: 100, props: { translateX: '0' } },
    ],
  }),
  preset('bounce-in', 'Bounce in', {
    name: 'bounce-in',
    duration: 1,
    easing: 'ease-out-back',
    iterations: 1,
    fillMode: 'forwards',
    keyframes: [
      { percent: 0, props: { opacity: '0', scale: '0.4' } },
      { percent: 60, props: { opacity: '1', scale: '1.12' } },
      { percent: 100, props: { opacity: '1', scale: '1' } },
    ],
  }),
  preset('glow', 'Glow', {
    name: 'glow',
    duration: 2,
    easing: 'ease-in-out',
    iterations: 'infinite',
    fillMode: 'both',
    keyframes: [
      { percent: 0, props: { filterBlur: '0', borderRadius: '12px' } },
      { percent: 50, props: { filterBlur: '2', borderRadius: '12px' } },
      { percent: 100, props: { filterBlur: '0', borderRadius: '12px' } },
    ],
  }),
  preset('swing', 'Swing', {
    name: 'swing',
    duration: 0.9,
    easing: 'ease-in-out',
    iterations: 1,
    fillMode: 'both',
    keyframes: [
      { percent: 0, props: { rotate: '0' } },
      { percent: 30, props: { rotate: '18' } },
      { percent: 60, props: { rotate: '-10' } },
      { percent: 80, props: { rotate: '5' } },
      { percent: 100, props: { rotate: '0' } },
    ],
  }),
];

/** Look up a preset by id (undefined when unknown). */
export function getPreset(id: string): AnimationPreset | undefined {
  return PRESETS.find((p) => p.id === id);
}
