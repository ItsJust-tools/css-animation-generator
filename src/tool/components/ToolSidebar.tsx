'use client';

import React from 'react';
import type { AnimationState, KeyframeProps } from '../types';
import { ANIMATION_DIRECTIONS, EASING_PRESETS, FILL_MODES, MAX_ITERATIONS } from '../types';
import {
  addKeyframe,
  keyframeLabel,
  removeKeyframe,
  updateKeyframePercent,
  updateKeyframeProps,
} from '../animation-logic';
import type { EasingPreset } from '../types';

interface SidebarProps {
  state: AnimationState;
  onStateChange: (state: AnimationState) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

const PROP_FIELDS: Array<{
  key: keyof KeyframeProps;
  label: string;
  inputMode?: 'numeric';
  placeholder: string;
}> = [
  { key: 'opacity', label: 'Opacity', inputMode: 'numeric', placeholder: '0–1' },
  { key: 'translateX', label: 'Move X (px)', inputMode: 'numeric', placeholder: '0' },
  { key: 'translateY', label: 'Move Y (px)', inputMode: 'numeric', placeholder: '0' },
  { key: 'rotate', label: 'Rotate (deg)', inputMode: 'numeric', placeholder: '0' },
  { key: 'scale', label: 'Scale', inputMode: 'numeric', placeholder: '1' },
  { key: 'filterBlur', label: 'Blur (px)', inputMode: 'numeric', placeholder: '0' },
  { key: 'backgroundColor', label: 'Background', placeholder: '#0000ff' },
  { key: 'borderRadius', label: 'Radius', placeholder: '8px' },
  { key: 'transform', label: 'Transform (raw)', placeholder: 'skewX(8deg)' },
];

/** Sidebar: timing controls, easing, keyframe list. */
export const ToolSidebar: React.FC<SidebarProps> = ({
  state,
  onStateChange,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
}) => {
  const isCustomEasing = !EASING_PRESETS.includes(state.easing as EasingPreset);
  const easingSelectValue = isCustomEasing ? '__custom__' : (state.easing as EasingPreset);

  return (
    <div className="anim-sidebar" data-testid="anim-sidebar">
      <div className="flex gap-2" style={{ display: 'flex', gap: '0.5rem' }}>
        <button
          type="button"
          className="anim-btn"
          onClick={onUndo}
          disabled={!canUndo}
          data-testid="undo-btn"
          aria-label="Undo (Ctrl+Z)"
          title="Undo (Ctrl+Z)"
        >
          Undo
        </button>
        <button
          type="button"
          className="anim-btn"
          onClick={onRedo}
          disabled={!canRedo}
          data-testid="redo-btn"
          aria-label="Redo (Ctrl+Y)"
          title="Redo (Ctrl+Y / Ctrl+Shift+Z)"
        >
          Redo
        </button>
      </div>

      <section className="anim-panel" aria-label="Animation timing">
        <h3 className="anim-panel-title">Animation</h3>
        <div className="anim-field-grid">
          <label className="anim-field">
            <span className="anim-field-label">Duration (s)</span>
            <input
              className="anim-input"
              type="number"
              inputMode="decimal"
              min={0}
              max={60}
              step={0.1}
              data-testid="anim-duration"
              value={state.duration}
              onChange={(e) => onStateChange({ ...state, duration: Number(e.target.value) || 0 })}
              aria-label="Duration in seconds"
            />
          </label>
          <label className="anim-field">
            <span className="anim-field-label">Delay (s)</span>
            <input
              className="anim-input"
              type="number"
              inputMode="decimal"
              min={0}
              max={30}
              step={0.1}
              data-testid="anim-delay"
              value={state.delay}
              onChange={(e) => onStateChange({ ...state, delay: Number(e.target.value) || 0 })}
              aria-label="Delay in seconds"
            />
          </label>
          <label className="anim-field">
            <span className="anim-field-label">Iterations</span>
            <input
              className="anim-input"
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_ITERATIONS}
              step={1}
              data-testid="anim-iterations"
              value={state.iterations}
              onChange={(e) => {
                const raw = e.target.value.trim();
                const iterations =
                  raw === '' || raw.toLowerCase() === 'infinite' ? 'infinite' : Number(raw);
                onStateChange({ ...state, iterations });
              }}
              onBlur={(e) => {
                const raw = e.target.value.trim();
                if (raw !== '' && !/^\d+$/.test(raw) && raw.toLowerCase() !== 'infinite') {
                  onStateChange({ ...state, iterations: 1 });
                }
              }}
              placeholder="infinite"
              aria-label="Iteration count or infinite"
            />
          </label>
          <label className="anim-field">
            <span className="anim-field-label">Direction</span>
            <select
              className="anim-select"
              data-testid="anim-direction"
              value={state.direction}
              onChange={(e) =>
                onStateChange({
                  ...state,
                  direction: e.target.value as AnimationState['direction'],
                })
              }
              aria-label="Animation direction"
            >
              {ANIMATION_DIRECTIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <label className="anim-field">
            <span className="anim-field-label">Fill mode</span>
            <select
              className="anim-select"
              data-testid="anim-fill-mode"
              value={state.fillMode}
              onChange={(e) =>
                onStateChange({ ...state, fillMode: e.target.value as AnimationState['fillMode'] })
              }
              aria-label="Animation fill mode"
            >
              {FILL_MODES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="anim-panel" aria-label="Easing">
        <h3 className="anim-panel-title">Easing</h3>
        <div
          className="anim-field-grid"
          style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))' }}
        >
          <label className="anim-field" style={{ gridColumn: '1 / -1' }}>
            <span className="anim-field-label">Preset</span>
            <select
              className="anim-select"
              data-testid="anim-easing"
              value={easingSelectValue}
              onChange={(e) =>
                onStateChange({ ...state, easing: e.target.value as AnimationState['easing'] })
              }
              aria-label="Easing preset"
            >
              {EASING_PRESETS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
              <option value="__custom__">custom…</option>
            </select>
          </label>
          {isCustomEasing && (
            <label className="anim-field" style={{ gridColumn: '1 / -1' }}>
              <span className="anim-field-label">cubic-bezier (x1, y1, x2, y2)</span>
              <input
                className="anim-input"
                type="text"
                value={state.easing}
                data-testid="anim-easing-custom"
                onChange={(e) =>
                  onStateChange({ ...state, easing: e.target.value as AnimationState['easing'] })
                }
                placeholder="cubic-bezier(0.34, 1.56, 0.64, 1)"
                aria-label="Custom cubic-bezier easing"
              />
            </label>
          )}
        </div>
        {isCustomEasing && !/^cubic-bezier\(/.test(state.easing.trim()) && (
          <p className="anim-field-label" role="status" style={{ margin: 0 }}>
            Invalid cubic-bezier — output will use “ease”.
          </p>
        )}
      </section>

      <section className="anim-panel" aria-label="Keyframes">
        <h3 className="anim-panel-title">Keyframes</h3>
        <div className="anim-keyframes">
          {state.keyframes.map((kf, i) => {
            const isEdge = i === 0 || i === state.keyframes.length - 1;
            return (
              <div className="anim-keyframe" key={i} data-testid={`keyframe-${i}`}>
                <div className="anim-keyframe-head">
                  <span className="anim-label">{keyframeLabel(kf.percent)}</span>
                  <input
                    className="anim-input"
                    type="number"
                    inputMode="numeric"
                    min={isEdge ? (i === 0 ? 0 : 100) : 1}
                    max={isEdge ? (i === 0 ? 0 : 100) : 99}
                    step={1}
                    value={kf.percent}
                    disabled={isEdge}
                    onChange={(e) =>
                      onStateChange(updateKeyframePercent(state, i, Number(e.target.value) || 0))
                    }
                    aria-label={`Keyframe ${i + 1} position percent`}
                  />
                  <button
                    type="button"
                    className="anim-btn anim-btn-ghost anim-btn-icon"
                    disabled={isEdge}
                    onClick={() => onStateChange(removeKeyframe(state, i))}
                    data-testid={`remove-keyframe-${i}`}
                    aria-label={`Remove keyframe at ${keyframeLabel(kf.percent)}`}
                    title="Remove keyframe"
                  >
                    ×
                  </button>
                </div>
                <div className="anim-field-grid">
                  {PROP_FIELDS.map((f) => (
                    <label className="anim-field" key={f.key}>
                      <span className="anim-field-label">{f.label}</span>
                      <input
                        className="anim-input"
                        type="text"
                        inputMode={f.inputMode}
                        value={kf.props[f.key]}
                        placeholder={f.placeholder}
                        data-testid={`keyframe-${i}-${f.key}`}
                        onChange={(e) =>
                          onStateChange(updateKeyframeProps(state, i, { [f.key]: e.target.value }))
                        }
                        aria-label={`Keyframe ${i + 1} ${f.label}`}
                      />
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <button
          type="button"
          className="anim-btn"
          data-testid="add-keyframe-sidebar"
          onClick={() => onStateChange(addKeyframe(state, 50))}
          aria-label="Add keyframe at 50 percent"
        >
          + Add keyframe
        </button>
      </section>
    </div>
  );
};

export default ToolSidebar;
