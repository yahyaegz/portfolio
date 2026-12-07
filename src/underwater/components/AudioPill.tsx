import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface AudioPillProps {
  audioEnabled: boolean;
  onToggle: () => void;
}

export const AudioPill: React.FC<AudioPillProps> = ({ audioEnabled, onToggle }) => {
  const stopStageEvent = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <button
      type="button"
      className={`audio-pill ${audioEnabled ? 'is-active' : ''}`}
      onClick={onToggle}
      onMouseDown={stopStageEvent}
      onTouchStart={stopStageEvent}
      onPointerDown={stopStageEvent}
      aria-pressed={audioEnabled}
      aria-label={audioEnabled ? 'Mute water sound effects' : 'Unmute water sound effects'}
    >
      <span className="audio-pill-icon">
        {audioEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
      </span>
      <span className="audio-pill-text">
        {audioEnabled ? 'Mute water' : 'Unmute water'}
      </span>
      <span className={`audio-eq ${audioEnabled ? 'is-playing' : ''}`} aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </button>
  );
};
