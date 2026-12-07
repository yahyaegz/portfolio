import React, { useEffect } from 'react';
import { ExternalLink, Star, X } from 'lucide-react';
import type { StudioItemConfig } from '../data/studioItems';
import type { RepoTelemetry } from '../hooks/useGitHubTelemetry';
import { ProjectCardVisual } from './ProjectCardVisual';
import { MaestroMiniSynth } from './MaestroMiniSynth';

interface ProjectModalProps {
  item: StudioItemConfig | null;
  telemetry?: RepoTelemetry;
  onClose: () => void;
  onOpenContact: () => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({
  item,
  telemetry,
  onClose,
  onOpenContact,
}) => {
  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, onClose]);

  if (!item || !item.project) return null;
  const { project } = item;

  const stopStageEvent = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const formattedUpdated = telemetry?.updatedAt
    ? new Date(telemetry.updatedAt).toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric',
      })
    : null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={onClose}
      onMouseDown={stopStageEvent}
      onTouchStart={stopStageEvent}
      onPointerDown={stopStageEvent}
    >
      <div className="modal-sheet project-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          aria-label="Close project details"
        >
          <X size={17} />
        </button>

        <div className="project-modal-hero">
          <ProjectCardVisual theme={project.visualTheme} large />
          <div className="project-modal-hero-meta">
            <div className="modal-hero-top-row">
              <span className="modal-kicker">{project.domain}</span>
              {telemetry && (
                <span className="gh-telemetry-badge">
                  <Star size={11} />
                  <span>{telemetry.stars}</span>
                  {telemetry.language && <span>· {telemetry.language}</span>}
                  {formattedUpdated && <span>· {formattedUpdated}</span>}
                </span>
              )}
            </div>
            <h2 id="project-modal-title">{item.title}</h2>
            <p className="modal-tagline">{project.subtitle}</p>
          </div>
        </div>

        <div className="project-modal-content">
          {project.visualTheme === 'ai-maestro' && <MaestroMiniSynth />}

          <div className="project-specs-strip">
            {project.specs.map((s) => (
              <div key={s.label} className="spec-box">
                <span className="spec-label">{s.label}</span>
                <span className="spec-value">{s.value}</span>
              </div>
            ))}
          </div>

          <div className="project-modal-section">
            <h4>Overview</h4>
            <p className="project-summary-text">{project.summary}</p>
          </div>

          <div className="project-modal-section">
            <h4>Implementation Details</h4>
            <ul className="architecture-list">
              {project.architectureNotes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>

          <div className="project-modal-section">
            <h4>Stack</h4>
            <div className="project-stack-row">
              {project.techStack.map((tech) => (
                <span key={tech} className="stack-chip">
                  {tech}
                </span>
              ))}
            </div>
          </div>

          <div className="project-modal-footer">
            <div className="modal-links-left">
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="modal-link-chip"
                >
                  <span>Live Site</span>
                  <ExternalLink size={12} />
                </a>
              )}
              {project.repoUrl && (
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="modal-link-chip"
                >
                  <span>Repository</span>
                  <ExternalLink size={12} />
                </a>
              )}
            </div>
            <div className="modal-footer-actions">
              <button type="button" className="modal-btn modal-btn--ghost" onClick={onClose}>
                Close
              </button>
              <button
                type="button"
                className="modal-btn modal-btn--solid"
                onClick={() => {
                  onClose();
                  onOpenContact();
                }}
              >
                Get in touch
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
