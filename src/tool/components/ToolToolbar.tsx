'use client';

import React from 'react';
import type { AnimationState } from '../types';
import { PRESETS } from '../animation-logic';

interface ToolbarProps {
  state: AnimationState;
  onStateChange: (state: AnimationState) => void;
  onCopyCss: () => void;
  onReset: () => void;
  copied: boolean;
  onAddKeyframe: () => void;
}

/** Toolbar: name, presets, add keyframe, copy CSS, reset. */
export const ToolToolbar: React.FC<ToolbarProps> = ({
  state,
  onStateChange,
  onCopyCss,
  onReset,
  copied,
  onAddKeyframe,
}) => {
  return (
    <div className="anim-toolbar" role="group" aria-label="Animation generator toolbar">
      <label className="anim-field" style={{ minWidth: '10rem', flex: '0 1 14rem' }}>
        <span className="anim-field-label" id="anim-name-label">
          Keyframes name
        </span>
        <input
          className="anim-input"
          type="text"
          value={state.name}
          maxLength={48}
          aria-labelledby="anim-name-label"
          data-testid="anim-name"
          onChange={(e) => onStateChange({ ...state, name: e.target.value })}
          placeholder="my-animation"
        />
      </label>
      <div
        className="anim-field"
        role="group"
        aria-label="Sample presets"
        style={{ display: 'flex', gap: '0.375rem', alignItems: 'center', flexWrap: 'wrap' }}
      >
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className="anim-btn anim-btn-ghost"
            data-testid={`preset-${p.id}`}
            title={`Apply “${p.label}” preset`}
            onClick={() => onStateChange(p.build())}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="flex-1" />
      <button
        type="button"
        className="anim-btn"
        data-testid="add-keyframe"
        onClick={onAddKeyframe}
        aria-label="Add keyframe"
      >
        + Keyframe
      </button>
      <button
        type="button"
        className="anim-btn anim-btn-primary"
        data-testid="copy-css"
        onClick={onCopyCss}
        aria-label="Copy CSS to clipboard (Ctrl+Shift+C)"
        title="Copy CSS (Ctrl+Shift+C)"
      >
        {copied ? 'Copied!' : 'Copy CSS'}
      </button>
      <button
        type="button"
        className="anim-btn anim-btn-ghost"
        data-testid="clear-reset"
        onClick={onReset}
        aria-label="Clear and reset to defaults"
        title="Reset to defaults"
      >
        Reset
      </button>
    </div>
  );
};

export default ToolToolbar;
