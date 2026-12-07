import React from 'react';
import type { ProjectDetails } from '../data/studioItems';

interface ProjectCardVisualProps {
  theme: ProjectDetails['visualTheme'];
  large?: boolean;
}

export const ProjectCardVisual: React.FC<ProjectCardVisualProps> = ({ theme, large = false }) => {
  if (theme === 'ai-maestro') {
    const notes = [
      { left: '8%', top: '62%', width: '16%' },
      { left: '16%', top: '44%', width: '12%' },
      { left: '29%', top: '34%', width: '18%' },
      { left: '40%', top: '54%', width: '14%' },
      { left: '53%', top: '26%', width: '20%' },
      { left: '66%', top: '46%', width: '13%' },
      { left: '78%', top: '36%', width: '14%' },
    ];
    return (
      <div className={`diagram-visual diagram-visual--maestro ${large ? 'is-large' : ''}`}>
        <div className="maestro-roll">
          {notes.map((n, idx) => (
            <span
              key={idx}
              className="maestro-note"
              style={{ left: n.left, top: n.top, width: n.width }}
            />
          ))}
        </div>
        <div className="maestro-spectrum" aria-hidden="true">
          {[28, 46, 78, 62, 90, 52, 70, 40, 82, 58, 34, 64, 48, 30].map((h, i) => (
            <i key={i} style={{ height: `${h}%` }} />
          ))}
        </div>
        <span className="diagram-tag">PYTORCH · MIDI</span>
      </div>
    );
  }

  if (theme === 'spotfinder') {
    // 1 = occupied, 2 = atomic locked, 0 = available
    const bays = [1, 1, 0, 2, 0, 1, 0, 1, 1, 0, 2, 0];
    return (
      <div className={`diagram-visual diagram-visual--spotfinder ${large ? 'is-large' : ''}`}>
        <div className="bay-grid" aria-hidden="true">
          {bays.map((state, idx) => (
            <span
              key={idx}
              className={`bay-cell ${
                state === 2 ? 'is-locked' : state === 1 ? 'is-taken' : 'is-open'
              }`}
            />
          ))}
        </div>
        <span className="diagram-tag">NGINX · PG LOCKS</span>
      </div>
    );
  }

  if (theme === 'cliniko') {
    return (
      <div className={`diagram-visual diagram-visual--cliniko ${large ? 'is-large' : ''}`}>
        <div className="cliniko-board" aria-hidden="true">
          <div className="cliniko-row">
            <span className="cliniko-time">09:00</span>
            <span className="cliniko-slot" style={{ width: '56%' }} />
          </div>
          <div className="cliniko-row">
            <span className="cliniko-time">10:30</span>
            <span className="cliniko-slot is-accent" style={{ width: '72%', marginLeft: '14%' }} />
          </div>
          <div className="cliniko-row">
            <span className="cliniko-time">13:15</span>
            <span className="cliniko-slot" style={{ width: '48%', marginLeft: '6%' }} />
          </div>
        </div>
        <span className="diagram-tag">.NET 8 · DDD</span>
      </div>
    );
  }

  if (theme === 'airbabouche') {
    return (
      <div className={`diagram-visual diagram-visual--commerce ${large ? 'is-large' : ''}`}>
        <div className="commerce-layout" aria-hidden="true">
          <div className="commerce-card-tile is-featured" />
          <div className="commerce-stack">
            <span className="commerce-line is-wide" />
            <span className="commerce-line is-mid" />
            <span className="commerce-badge-row">
              <i />
              <i />
            </span>
          </div>
        </div>
        <span className="diagram-tag">REACT · MYSQL · LIVE</span>
      </div>
    );
  }

  return (
    <div className={`diagram-visual diagram-visual--devops ${large ? 'is-large' : ''}`}>
      <div className="pipeline-nodes" aria-hidden="true">
        {Array.from({ length: 8 }).map((_, idx) => (
          <React.Fragment key={idx}>
            <span className={`pipe-node ${idx === 7 ? 'is-live' : ''}`} />
            {idx < 7 && <span className="pipe-edge" />}
          </React.Fragment>
        ))}
      </div>
      <svg
        className="devops-sparkline"
        viewBox="0 0 220 42"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <polyline
          fill="none"
          stroke="rgba(148, 197, 232, 0.72)"
          strokeWidth="1.6"
          points="0,34 22,30 44,32 68,22 92,26 118,16 144,20 172,12 196,15 220,9"
        />
      </svg>
      <span className="diagram-tag">JENKINS · GRAFANA</span>
    </div>
  );
};
