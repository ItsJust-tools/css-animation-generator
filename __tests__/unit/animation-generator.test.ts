import { describe, it, expect } from 'vitest';
import {
  parseNumber,
  formatNumber,
  secondsToCss,
  secondsToMs,
  sanitizeAnimationName,
  sanitizeEasing,
  sanitizeDirection,
  sanitizeFillMode,
  sanitizeIterations,
  clamp,
  clampDuration,
  clampDelay,
  normalizeKeyframes,
  addKeyframe,
  removeKeyframe,
  updateKeyframeProps,
  updateKeyframePercent,
  buildTransform,
  buildFilter,
  keyframeDeclarations,
  keyframeLabel,
  generateKeyframesCss,
  generateAnimationShortHand,
  generateFullCss,
  previewAnimationName,
  generatePreviewCss,
  isAnimationState,
  recoverState,
  serializeState,
  roundTrips,
  PRESETS,
  getPreset,
  MIN_KEYFRAMES,
  MAX_KEYFRAMES,
} from '@/tool/animation-logic';
import { defaultState, createKeyframe, EMPTY_KEYFRAME_PROPS } from '@/tool/types';

describe('parseNumber', () => {
  it('parses plain numbers and numbers with units', () => {
    expect(parseNumber('1.5')).toBe(1.5);
    expect(parseNumber('1.5s')).toBe(1.5);
    expect(parseNumber('  42ms ')).toBe(42);
    expect(parseNumber('0.5')).toBe(0.5);
    expect(parseNumber('-3')).toBe(-3);
  });

  it('returns null for empty or invalid input', () => {
    expect(parseNumber('')).toBeNull();
    expect(parseNumber('   ')).toBeNull();
    expect(parseNumber('abc')).toBeNull();
    expect(parseNumber('1.2.3')).toBeNull();
    expect(parseNumber('--5')).toBeNull();
  });
});

describe('formatNumber', () => {
  it('trims float noise', () => {
    expect(formatNumber(1.2000000004)).toBe('1.2');
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(-2)).toBe('-2');
  });

  it('returns 0 for non-finite values', () => {
    expect(formatNumber(Number.NaN)).toBe('0');
    expect(formatNumber(Number.POSITIVE_INFINITY)).toBe('0');
  });
});

describe('secondsToCss / secondsToMs', () => {
  it('converts correctly', () => {
    expect(secondsToCss(1.2)).toBe('1.2s');
    expect(secondsToCss(0)).toBe('0s');
    expect(secondsToMs(1.2)).toBe(1200);
    expect(secondsToMs(0)).toBe(0);
    expect(secondsToMs(-5)).toBe(0);
  });
});

describe('sanitizeAnimationName', () => {
  it('keeps valid identifiers', () => {
    expect(sanitizeAnimationName('fade-in')).toBe('fade-in');
    expect(sanitizeAnimationName('_x2')).toBe('_x2');
  });

  it('fixes names that start with a digit or contain spaces', () => {
    expect(sanitizeAnimationName('1spin')).toBe('animate-1spin');
    expect(sanitizeAnimationName('my anim')).toBe('my-anim');
  });

  it('falls back to animate for empty input', () => {
    expect(sanitizeAnimationName('')).toBe('animate');
    expect(sanitizeAnimationName('!!!')).toBe('animate');
  });

  it('truncates to 48 chars', () => {
    expect(sanitizeAnimationName('a'.repeat(100)).length).toBeLessThanOrEqual(48);
  });
});

describe('sanitizeEasing', () => {
  it('keeps known presets', () => {
    expect(sanitizeEasing('ease-in-out')).toBe('ease-in-out');
    expect(sanitizeEasing('  linear ')).toBe('linear');
  });

  it('keeps valid cubic-bezier strings and normalizes them', () => {
    expect(sanitizeEasing('cubic-bezier(0.34, 1.56, 0.64, 1)')).toBe(
      'cubic-bezier(0.34, 1.56, 0.64, 1)'
    );
    expect(sanitizeEasing('cubic-bezier( 0 , 1 , 0 , 1 )')).toBe('cubic-bezier(0, 1, 0, 1)');
  });

  it('falls back to ease for invalid values', () => {
    expect(sanitizeEasing('bogus')).toBe('ease');
    expect(sanitizeEasing('cubic-bezier(1, 2, 3)')).toBe('ease');
    expect(sanitizeEasing(null)).toBe('ease');
    expect(sanitizeEasing(42)).toBe('ease');
  });
});

describe('sanitizeDirection / sanitizeFillMode / sanitizeIterations', () => {
  it('keeps valid values', () => {
    expect(sanitizeDirection('alternate-reverse')).toBe('alternate-reverse');
    expect(sanitizeFillMode('backwards')).toBe('backwards');
    expect(sanitizeIterations('infinite')).toBe('infinite');
    expect(sanitizeIterations(3)).toBe(3);
    expect(sanitizeIterations('7')).toBe(7);
  });

  it('falls back for invalid values', () => {
    expect(sanitizeDirection('sideways')).toBe('normal');
    expect(sanitizeFillMode('both-ish')).toBe('none');
    expect(sanitizeIterations('abc')).toBe(1);
    expect(sanitizeIterations(0)).toBe(1);
    expect(sanitizeIterations(5000)).toBe(999);
  });
});

describe('clamp helpers', () => {
  it('clamps and is NaN-safe', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(Number.NaN, 0, 10)).toBe(0);
    expect(clampDuration(1.234)).toBe(1.23);
    expect(clampDuration(999)).toBe(60);
    expect(clampDelay(0.005)).toBe(0.01);
    expect(clampDelay(-1)).toBe(0);
  });
});

describe('keyframe operations', () => {
  it('normalizeKeyframes forces first=0 and last=100 and sorts', () => {
    const kfs = normalizeKeyframes([
      createKeyframe(80, { ...EMPTY_KEYFRAME_PROPS }),
      createKeyframe(10, { ...EMPTY_KEYFRAME_PROPS }),
      createKeyframe(20, { ...EMPTY_KEYFRAME_PROPS }),
    ]);
    expect(kfs.map((k) => k.percent)).toEqual([0, 20, 100]);
  });

  it('normalizeKeyframes returns a fresh default pair for empty input', () => {
    const kfs = normalizeKeyframes([]);
    expect(kfs.map((k) => k.percent)).toEqual([0, 100]);
  });

  it('addKeyframe inserts and caps at MAX_KEYFRAMES', () => {
    let state = defaultState();
    state = addKeyframe(state, 25);
    expect(state.keyframes).toHaveLength(3);
    for (let i = 0; i < MAX_KEYFRAMES; i++) state = addKeyframe(state, 50);
    expect(state.keyframes).toHaveLength(MAX_KEYFRAMES);
    const before = state.keyframes.length;
    state = addKeyframe(state, 50);
    expect(state.keyframes).toHaveLength(before);
  });

  it('removeKeyframe never removes the first or last keyframe', () => {
    const state = { ...defaultState(), keyframes: [createKeyframe(0), createKeyframe(100)] };
    expect(removeKeyframe(state, 0)).toEqual(state);
    expect(removeKeyframe(state, 1)).toEqual(state);
  });

  it('updateKeyframeProps patches only the targeted keyframe', () => {
    const state = updateKeyframeProps(defaultState(), 0, { opacity: '0' });
    expect(state.keyframes[0]?.props.opacity).toBe('0');
    expect(state.keyframes[1]?.props.opacity).toBe('0'); // default has opacity 0 on last kf
    expect(state.keyframes[1]?.props.transform).toBe('translateY(16px)');
  });

  it('updateKeyframePercent locks the edge keyframes', () => {
    const state = defaultState();
    expect(updateKeyframePercent(state, 0, 50)).toEqual(state);
    expect(updateKeyframePercent(state, state.keyframes.length - 1, 50)).toEqual(state);
  });
});

describe('CSS generation', () => {
  const base = defaultState();

  it('buildTransform composes individual transforms and custom input', () => {
    expect(buildTransform({ ...EMPTY_KEYFRAME_PROPS, translateX: '10', translateY: '-4' })).toBe(
      'translateX(10px) translateY(-4px)'
    );
    expect(
      buildTransform({
        ...EMPTY_KEYFRAME_PROPS,
        rotate: '90',
        scale: '2',
        transform: 'skewX(5deg)',
      })
    ).toBe('rotate(90deg) scale(2) skewX(5deg)');
    expect(buildTransform(EMPTY_KEYFRAME_PROPS)).toBe('');
  });

  it('buildFilter emits blur only for valid numbers', () => {
    expect(buildFilter({ ...EMPTY_KEYFRAME_PROPS, filterBlur: '3' })).toBe('blur(3px)');
    expect(buildFilter({ ...EMPTY_KEYFRAME_PROPS, filterBlur: '' })).toBe('');
    expect(buildFilter({ ...EMPTY_KEYFRAME_PROPS, filterBlur: 'x' })).toBe('');
  });

  it('keyframeDeclarations emits only set properties and clamps opacity', () => {
    const lines = keyframeDeclarations(
      createKeyframe(0, { ...EMPTY_KEYFRAME_PROPS, opacity: '2', translateX: '5' })
    );
    expect(lines).toContain('transform: translateX(5px);');
    expect(lines).toContain('opacity: 1;');
  });

  it('keyframeLabel maps 0 -> from, 100 -> to, others to %', () => {
    expect(keyframeLabel(0)).toBe('from');
    expect(keyframeLabel(100)).toBe('to');
    expect(keyframeLabel(37)).toBe('37%');
  });

  it('generates a deterministic @keyframes block', () => {
    const css = generateKeyframesCss(base);
    expect(css).toContain('@keyframes fade-slide-in {');
    expect(css).toContain('from {');
    expect(css).toContain('to {');
    expect(css).toContain('opacity: 0;');
    expect(css.trimEnd().endsWith('}')).toBe(true);
    expect(generateKeyframesCss(base)).toBe(css);
  });

  it('generates the animation shorthand with defaults and overrides', () => {
    expect(generateAnimationShortHand(base)).toBe('fade-slide-in 1.2s ease-out-cubic infinite');
    const custom: typeof base = {
      ...base,
      name: 'spin',
      duration: 2,
      delay: 0.5,
      easing: 'linear',
      direction: 'reverse',
      iterations: 3,
      fillMode: 'forwards',
    };
    expect(generateAnimationShortHand(custom)).toBe('spin 2s linear 0.5s reverse 3 forwards');
    // single iteration is omitted, no delay omitted
    const minimal: typeof base = { ...base, iterations: 1, fillMode: 'none', duration: 0 };
    expect(generateAnimationShortHand(minimal)).toBe('fade-slide-in 0s ease-out-cubic');
  });

  it('generateFullCss combines the element rule and the keyframes', () => {
    const css = generateFullCss(base);
    expect(css).toContain('.fade-slide-in {');
    expect(css).toContain('animation: fade-slide-in 1.2s ease-out-cubic infinite;');
    expect(css).toContain('@keyframes fade-slide-in {');
  });

  it('preview CSS uses a prefixed name to avoid collisions', () => {
    const name = previewAnimationName(base);
    expect(name).toMatch(/^ij-pv-/);
    const css = generatePreviewCss(base);
    expect(css).toContain(`@keyframes ${name}`);
    expect(css).not.toContain('@keyframes fade-slide-in');
  });
});

describe('state validation & serialization', () => {
  it('isAnimationState validates the payload shape', () => {
    expect(isAnimationState(defaultState())).toBe(true);
    expect(isAnimationState({ name: 'x' })).toBe(false);
    expect(isAnimationState(null)).toBe(false);
    expect(isAnimationState('nope')).toBe(false);
    expect(isAnimationState([])).toBe(false);
  });

  it('recoverState repairs a partial payload with sane defaults', () => {
    const repaired = recoverState({ name: '  my anim ', keyframes: [] });
    expect(repaired.name).toBe('my-anim');
    expect(repaired.keyframes.map((k) => k.percent)).toEqual([0, 100]);
    expect(repaired.duration).toBeGreaterThan(0);
  });

  it('recoverState clamps and sanitizes every field', () => {
    const repaired = recoverState({
      name: 'ok',
      duration: 9999,
      delay: -5,
      easing: 'nonsense',
      direction: 'sideways',
      iterations: 0,
      fillMode: 'nope',
      keyframes: [
        { percent: 3, props: { opacity: '0' } },
        { percent: 97, props: { opacity: '1' } },
      ],
    });
    expect(repaired.duration).toBe(60);
    expect(repaired.delay).toBe(0);
    expect(repaired.easing).toBe('ease');
    expect(repaired.direction).toBe('normal');
    expect(repaired.iterations).toBe(1);
    expect(repaired.fillMode).toBe('none');
    expect(repaired.keyframes.map((k) => k.percent)).toEqual([0, 100]);
    expect(repaired.keyframes[0]?.props.opacity).toBe('0');
  });

  it('recoverState ignores malformed keyframe entries and falls back', () => {
    const repaired = recoverState({ name: 'x', keyframes: [{ percent: 'abc' }] });
    expect(repaired.keyframes).toHaveLength(2);
  });

  it('serializeState is compact JSON and round-trips', () => {
    const state = { ...defaultState(), iterations: 4 };
    const json = serializeState(state);
    expect(json).toContain('"schema":1');
    expect(roundTrips(state)).toBe(true);
    const restored = recoverState(JSON.parse(json));
    expect(serializeState(restored)).toBe(json);
  });
});

describe('presets', () => {
  it('every preset builds a valid, serializable state', () => {
    expect(PRESETS.length).toBeGreaterThanOrEqual(6);
    for (const preset of PRESETS) {
      const state = preset.build();
      expect(state.name).toBeTruthy();
      expect(state.keyframes.length).toBeGreaterThanOrEqual(MIN_KEYFRAMES);
      expect(roundTrips(state)).toBe(true);
      expect(generateFullCss(state)).toContain('@keyframes');
    }
  });

  it('getPreset finds presets by id and returns undefined for unknown ids', () => {
    expect(getPreset('spin')?.id).toBe('spin');
    expect(getPreset('nope')).toBeUndefined();
  });
});
