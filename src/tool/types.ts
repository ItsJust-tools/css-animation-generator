// CSS Animation Generator state types.

export type EasingPreset =
  | 'ease'
  | 'linear'
  | 'ease-in'
  | 'ease-out'
  | 'ease-in-out'
  | 'ease-in-back'
  | 'ease-out-back'
  | 'ease-in-cubic'
  | 'ease-out-cubic'
  | 'ease-in-out-cubic'
  | 'ease-in-quart'
  | 'ease-out-quart'
  | 'ease-in-out-quart'
  | 'circular'
  | 'sin'
  | 'expo'
  | 'spring'
  | 'anticipate';

export const EASING_PRESETS: EasingPreset[] = [
  'ease',
  'linear',
  'ease-in',
  'ease-out',
  'ease-in-out',
  'ease-in-back',
  'ease-out-back',
  'ease-in-cubic',
  'ease-out-cubic',
  'ease-in-out-cubic',
  'ease-in-quart',
  'ease-out-quart',
  'ease-in-out-quart',
  'circular',
  'sin',
  'expo',
  'spring',
  'anticipate',
];

/** CSS easing value that is not one of the named presets. */
export type CustomEasing =
  `cubic-bezier(${string}, ${string}, ${string}, ${string})` | 'steps' | 'linear()';

export type AnimationDirection = 'normal' | 'reverse' | 'alternate' | 'alternate-reverse';

export const ANIMATION_DIRECTIONS: AnimationDirection[] = [
  'normal',
  'reverse',
  'alternate',
  'alternate-reverse',
];

export type FillMode = 'none' | 'forwards' | 'backwards' | 'both';

export const FILL_MODES: FillMode[] = ['none', 'forwards', 'backwards', 'both'];

/** CSS properties editable per keyframe (all client-side, no validation server). */
export interface KeyframeProps {
  transform: string;
  opacity: string;
  translateX: string;
  translateY: string;
  rotate: string;
  scale: string;
  filterBlur: string;
  backgroundColor: string;
  borderRadius: string;
}

export interface Keyframe {
  /** Position within the animation, 0-100. First is 0, last is 100. */
  percent: number;
  props: KeyframeProps;
}

export interface AnimationState {
  schema: 1;
  /** CSS identifier for the @keyframes block. */
  name: string;
  /** Duration in seconds (0 disables the duration token). */
  duration: number;
  /** Start delay in seconds. */
  delay: number;
  easing: EasingPreset | CustomEasing;
  direction: AnimationDirection;
  /** Positive integer, or 'infinite'. */
  iterations: number | 'infinite';
  fillMode: FillMode;
  /** Ordered keyframes; [0] has percent 0 and [last] has percent 100. */
  keyframes: Keyframe[];
}

export const EMPTY_KEYFRAME_PROPS: KeyframeProps = {
  transform: '',
  opacity: '',
  translateX: '',
  translateY: '',
  rotate: '',
  scale: '',
  filterBlur: '',
  backgroundColor: '',
  borderRadius: '',
};

export function createKeyframe(
  percent: number,
  props: KeyframeProps = EMPTY_KEYFRAME_PROPS
): Keyframe {
  return {
    percent: Math.max(0, Math.min(100, Math.round(percent))),
    props: { ...props },
  };
}

export function defaultKeyframes(): Keyframe[] {
  return [
    createKeyframe(0, { ...EMPTY_KEYFRAME_PROPS }),
    createKeyframe(100, { ...EMPTY_KEYFRAME_PROPS, opacity: '0', transform: 'translateY(16px)' }),
  ];
}

export function defaultState(): AnimationState {
  return {
    schema: 1,
    name: 'fade-slide-in',
    duration: 1.2,
    delay: 0,
    easing: 'ease-out-cubic',
    direction: 'normal',
    iterations: 'infinite',
    fillMode: 'none',
    keyframes: defaultKeyframes(),
  };
}

export const MIN_DURATION = 0;
export const MAX_DURATION = 60;
export const MIN_DELAY = 0;
export const MAX_DELAY = 30;
export const MIN_ITERATIONS = 1;
export const MAX_ITERATIONS = 999;
