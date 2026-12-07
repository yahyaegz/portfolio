import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';

interface ControlPanelProps {
  waterLevelPercent: number;
  gravity: number;
  bubblesEnabled: boolean;
  audioEnabled: boolean;
  onSendWave: () => void;
  onShakeTank: () => void;
  onResetTank: () => void;
  onWaterLevelChange: (value: number) => void;
  onGravityChange: (value: number) => void;
  onToggleBubbles: () => void;
  onToggleAudio: () => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  waterLevelPercent,
  gravity,
  bubblesEnabled,
  audioEnabled,
  onSendWave,
  onShakeTank,
  onResetTank,
  onWaterLevelChange,
  onGravityChange,
  onToggleBubbles,
  onToggleAudio,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  const stopStageEvent = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <aside
      className={`control-panel ${collapsed ? 'is-collapsed' : ''}`}
      aria-label="Water and physics controls"
      onMouseDown={stopStageEvent}
      onTouchStart={stopStageEvent}
      onPointerDown={stopStageEvent}
    >
      <div className="control-panel-header">
        <span className="control-panel-title">Controls</span>
        <div className="panel-header-actions">
          {!collapsed && (
            <button
              type="button"
              className="panel-collapse-btn"
              onClick={onResetTank}
              aria-label="Reset tank positions (Shortcut: R)"
              title="Reset positions (R)"
            >
              <RotateCcw size={13} />
            </button>
          )}
          <button
            type="button"
            className="panel-collapse-btn"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand control panel' : 'Collapse control panel'}
          >
            {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="control-panel-body">
          <div className="control-action-grid">
            <button
              type="button"
              className="ctrl-btn ctrl-btn--primary"
              onClick={onSendWave}
              title="Shortcut: Space"
            >
              Send Wave
            </button>
            <button type="button" className="ctrl-btn ctrl-btn--secondary" onClick={onShakeTank}>
              Shake Tank
            </button>
          </div>

          <div className="control-divider" />

          <div className="control-slider-group">
            <div className="control-label-row">
              <label htmlFor="water-level-slider">Water Level</label>
              <span className="control-value-badge">{Math.round(waterLevelPercent)}%</span>
            </div>
            <input
              id="water-level-slider"
              type="range"
              min={15}
              max={75}
              step={1}
              value={waterLevelPercent}
              onChange={(e) => onWaterLevelChange(Number(e.target.value))}
              className="glass-slider"
            />
          </div>

          <div className="control-slider-group">
            <div className="control-label-row">
              <label htmlFor="gravity-slider">Gravity</label>
              <span className="control-value-badge">
                {gravity === 0 ? '0G' : `${gravity.toFixed(2)}g`}
              </span>
            </div>
            <input
              id="gravity-slider"
              type="range"
              min={0}
              max={2.2}
              step={0.05}
              value={gravity}
              onChange={(e) => onGravityChange(Number(e.target.value))}
              className="glass-slider"
            />
          </div>

          <div className="control-divider" />

          <div className="control-toggle-row">
            <span className="toggle-meta">Bubbles</span>
            <button
              type="button"
              role="switch"
              aria-checked={bubblesEnabled}
              aria-label="Toggle bubbles"
              className={`glass-switch ${bubblesEnabled ? 'is-on' : ''}`}
              onClick={onToggleBubbles}
            >
              <span className="glass-switch-thumb" />
            </button>
          </div>

          <div className="control-toggle-row">
            <span className="toggle-meta">Water Sound FX</span>
            <button
              type="button"
              role="switch"
              aria-checked={audioEnabled}
              aria-label="Toggle Web Audio water sound effects"
              className={`glass-switch ${audioEnabled ? 'is-on' : ''}`}
              onClick={onToggleAudio}
            >
              <span className="glass-switch-thumb" />
            </button>
          </div>
        </div>
      )}
    </aside>
  );
};
