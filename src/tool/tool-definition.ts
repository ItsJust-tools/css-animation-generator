import type { Tool, DeserializeResult } from '@itsjust/core';
import toolConfig from './tool.config';
import type { AnimationState } from './types';
import {
  generateKeyframesCss,
  recoverState,
  sanitizeAnimationName,
  serializeState,
} from './animation-logic';
import { defaultState } from './types';

/**
 * The tool contract for the CSS Animation Generator.
 * State shape: AnimationState (see types.ts).
 */
export const animationTool: Tool<AnimationState> = {
  id: toolConfig.id,
  name: toolConfig.name,
  version: toolConfig.version,
  config: toolConfig,
  initialState: defaultState(),
  serialize: serializeState,
  deserialize: (data: unknown): DeserializeResult<AnimationState> => {
    // recoverState never throws and always returns a valid state.
    return { success: true, data: recoverState(data) };
  },
  exporters: [
    { format: 'png', loader: () => import('./exporters/png') },
    { format: 'jpeg', loader: () => import('./exporters/jpeg') },
    { format: 'webp', loader: () => import('./exporters/webp') },
    { format: 'pdf', loader: () => import('./exporters/pdf') },
  ],
};

export { generateKeyframesCss, recoverState, sanitizeAnimationName };
