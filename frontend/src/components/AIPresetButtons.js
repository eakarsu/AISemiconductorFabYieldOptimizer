import React from 'react';

export default function AIPresetButtons({ presets = [], onApply }) {
  if (!presets.length) return null;

  return (
    <div className="ai-preset-buttons">
      {presets.map((preset) => (
        <button
          key={preset.label}
          type="button"
          className="ai-preset-button"
          onClick={() => onApply(preset.values)}
        >
          {preset.label}
        </button>
      ))}
    </div>
  );
}
