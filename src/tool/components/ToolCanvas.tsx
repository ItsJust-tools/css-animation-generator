'use client';

import React from 'react';
import type { AnimationState } from '../types';
import {
  clampDelay,
  clampDuration,
  generateFullCss,
  generatePreviewCss,
  keyframeLabel,
  normalizeKeyframes,
  previewAnimationName,
  sanitizeAnimationName,
  sanitizeEasing,
  sanitizeIterations,
  secondsToMs,
} from '../animation-logic';

interface CanvasProps {
  state: AnimationState;
  canvasRef?: React.RefObject<HTMLDivElement | null>;
}

/** Canvas: live preview stage (real animated element) + generated CSS output. */
export const ToolCanvas: React.FC<CanvasProps> = ({ state, canvasRef }) => {
  const localRef = React.useRef<HTMLDivElement | null>(null);
  const ref = canvasRef ?? localRef;

  const previewName = previewAnimationName(state);
  const safeName = sanitizeAnimationName(state.name);
  const previewCss = generatePreviewCss(state);
  const fullCss = generateFullCss(state);

  const keyframes = normalizeKeyframes(state.keyframes);
  const durationMs = secondsToMs(clampDuration(state.duration));
  const delayMs = secondsToMs(clampDelay(state.delay));
  const iterations = sanitizeIterations(state.iterations);
  const timing = sanitizeEasing(state.easing);

  const animationStyle: React.CSSProperties = {
    animationName: previewName,
    animationDuration: `${durationMs}ms`,
    animationDelay: `${delayMs}ms`,
    animationTimingFunction: timing,
    animationIterationCount: iterations === 'infinite' ? 'infinite' : iterations,
    animationDirection: state.direction,
    animationFillMode: state.fillMode,
  };

  // Replay the animation whenever the generated CSS changes.
  const [replayKey, setReplayKey] = React.useState(0);
  const [isPlaying, setIsPlaying] = React.useState(true);
  const prevCss = React.useRef(previewCss);
  React.useEffect(() => {
    if (prevCss.current !== previewCss) {
      prevCss.current = previewCss;
      setReplayKey((k) => k + 1);
      setIsPlaying(true);
    }
  }, [previewCss]);

  return (
    <div ref={ref} className="anim-canvas" data-testid="anim-canvas">
      <style>{previewCss}</style>
      <div className="anim-canvas-grid">
        <section className="anim-panel" aria-label="Live preview">
          <h3 className="anim-panel-title">Live preview</h3>
          <div className="anim-stage" data-testid="anim-stage">
            <div
              key={replayKey}
              className="anim-preview-block"
              data-testid="anim-preview"
              style={
                isPlaying ? animationStyle : { ...animationStyle, animationPlayState: 'paused' }
              }
              role="img"
              aria-label={`Preview of the ${safeName} animation`}
            >
              {safeName.slice(0, 12)}
            </div>
          </div>
          <div
            style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}
            role="group"
            aria-label="Preview playback controls"
          >
            <button
              type="button"
              className="anim-btn"
              data-testid="anim-play"
              onClick={() => setReplayKey((k) => k + 1)}
              aria-label="Replay animation"
            >
              {isPlaying ? 'Replay' : 'Play'}
            </button>
            <button
              type="button"
              className="anim-btn"
              data-testid="anim-pause"
              onClick={() => setIsPlaying((p) => !p)}
              aria-pressed={!isPlaying}
              aria-label={isPlaying ? 'Pause animation' : 'Resume animation'}
            >
              {isPlaying ? 'Pause' : 'Resume'}
            </button>
            <span
              className="anim-field-label"
              style={{ alignSelf: 'center' }}
              data-testid="anim-summary"
            >
              {keyframes.length} keyframes · {clampDuration(state.duration)}s ·{' '}
              {iterations === 'infinite' ? '∞' : iterations} iterations
            </span>
          </div>
        </section>

        <section className="anim-panel" aria-label="Generated CSS">
          <h3 className="anim-panel-title">Generated CSS</h3>
          <pre className="anim-code" data-testid="anim-css">
            <code>{fullCss}</code>
          </pre>
          <p className="anim-field-label" style={{ margin: 0 }}>
            Apply with <code>.{safeName}</code> — keyframes:{' '}
            {keyframes.map((kf) => keyframeLabel(kf.percent)).join(' → ')}
          </p>
        </section>
      </div>
    </div>
  );
};

export default ToolCanvas;
