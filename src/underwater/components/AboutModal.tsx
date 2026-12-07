import React, { useEffect } from 'react';
import { ExternalLink, FileText, X } from 'lucide-react';
import { PROFILE } from '../data/profile';

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
  onOpenContact: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ open, onClose, onOpenContact }) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const stopStageEvent = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onClick={onClose}
      onMouseDown={stopStageEvent}
      onTouchStart={stopStageEvent}
      onPointerDown={stopStageEvent}
    >
      <div className="modal-sheet about-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          aria-label="Close background dialog"
        >
          <X size={17} />
        </button>

        <div className="about-header">
          <span className="modal-kicker">{PROFILE.availability}</span>
          <h2 id="about-modal-title">{PROFILE.name}</h2>
          <p className="about-summary">{PROFILE.summary}</p>
        </div>

        <div className="about-section">
          <h4>Technical Skills</h4>
          <div className="skills-groups-grid">
            {PROFILE.skillGroups.map((group) => (
              <div key={group.category} className="skill-group-box">
                <h5>{group.category}</h5>
                <div className="project-stack-row">
                  {group.items.map((skill) => (
                    <span key={skill} className="stack-chip">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="about-section">
          <h4>Experience</h4>
          <div className="cv-list">
            {PROFILE.experience.map((exp) => (
              <div key={`${exp.company}-${exp.period}`} className="cv-item">
                <div className="cv-item-top">
                  <strong>{exp.role}</strong>
                  <span className="cv-period">{exp.period}</span>
                </div>
                <div className="cv-item-sub">
                  <span>{exp.company}</span>
                  <span>·</span>
                  <span>{exp.location}</span>
                </div>
                <ul className="cv-bullets">
                  {exp.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="about-section">
          <h4>Additional Shipped Projects</h4>
          <div className="other-projects-grid">
            {PROFILE.otherProjects.map((proj) => (
              <a
                key={proj.title}
                href={proj.url}
                target="_blank"
                rel="noreferrer"
                className="other-project-card"
              >
                <div className="other-project-head">
                  <strong>{proj.title}</strong>
                  <ExternalLink size={12} />
                </div>
                <p>{proj.description}</p>
              </a>
            ))}
          </div>
        </div>

        <div className="about-section">
          <h4>Education</h4>
          <div className="cv-list">
            {PROFILE.education.map((edu) => (
              <div key={edu.school} className="cv-item is-compact">
                <div className="cv-item-top">
                  <strong>{edu.degree}</strong>
                  <span className="cv-period">{edu.period}</span>
                </div>
                <div className="cv-item-sub">
                  <span>{edu.school}</span>
                  <span>·</span>
                  <span>{edu.location}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="project-modal-footer">
          <div className="modal-links-left">
            <a
              href={PROFILE.resumePdfUrl}
              target="_blank"
              rel="noreferrer"
              className="modal-link-chip"
            >
              <FileText size={13} />
              <span>Resume PDF</span>
            </a>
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
              Contact
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
