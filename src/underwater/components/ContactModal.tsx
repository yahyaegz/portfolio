import React, { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, Mail, MapPin, Phone, X } from 'lucide-react';
import { PROFILE } from '../data/profile';

interface ContactModalProps {
  open: boolean;
  onClose: () => void;
}

export const ContactModal: React.FC<ContactModalProps> = ({ open, onClose }) => {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [copiedField, setCopiedField] = useState<'email' | 'phone' | null>(null);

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

  const handleCopy = (field: 'email' | 'phone', value: string) => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(value);
    }
    setCopiedField(field);
    window.setTimeout(() => setCopiedField(null), 1800);
  };

  const handleMailtoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const encodedSubject = encodeURIComponent(subject || 'PFE Internship / Opportunity');
    const encodedBody = encodeURIComponent(message);
    window.location.href = `mailto:${PROFILE.email}?subject=${encodedSubject}&body=${encodedBody}`;
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
      onClick={onClose}
      onMouseDown={stopStageEvent}
      onTouchStart={stopStageEvent}
      onPointerDown={stopStageEvent}
    >
      <div className="modal-sheet contact-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          aria-label="Close contact dialog"
        >
          <X size={17} />
        </button>

        <div className="contact-modal-header">
          <span className="modal-kicker">{PROFILE.availability}</span>
          <h2 id="contact-modal-title">{PROFILE.name}</h2>
          <p>{PROFILE.headline}</p>
        </div>

        <div className="contact-direct-list">
          <div className="contact-direct-item">
            <a href={`mailto:${PROFILE.email}`} className="contact-direct-link">
              <Mail size={14} />
              <span>{PROFILE.email}</span>
            </a>
            <button
              type="button"
              className="inline-copy-btn"
              onClick={() => handleCopy('email', PROFILE.email)}
              aria-label="Copy email address"
            >
              {copiedField === 'email' ? <Check size={13} /> : <Copy size={13} />}
              <span>{copiedField === 'email' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <div className="contact-direct-item">
            <a href={`tel:${PROFILE.phone.replace(/\s+/g, '')}`} className="contact-direct-link">
              <Phone size={14} />
              <span>{PROFILE.phone}</span>
            </a>
            <button
              type="button"
              className="inline-copy-btn"
              onClick={() => handleCopy('phone', PROFILE.phone)}
              aria-label="Copy phone number"
            >
              {copiedField === 'phone' ? <Check size={13} /> : <Copy size={13} />}
              <span>{copiedField === 'phone' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <div className="contact-direct-item is-static">
            <span className="contact-direct-link">
              <MapPin size={14} />
              <span>{PROFILE.location}</span>
            </span>
          </div>
        </div>

        <div className="contact-social-row">
          <a
            href={PROFILE.linkedinUrl}
            target="_blank"
            rel="noreferrer"
            className="modal-link-chip"
          >
            <span>LinkedIn</span>
            <ExternalLink size={12} />
          </a>
          <a
            href={PROFILE.githubUrl}
            target="_blank"
            rel="noreferrer"
            className="modal-link-chip"
          >
            <span>GitHub</span>
            <ExternalLink size={12} />
          </a>
          <a
            href={PROFILE.resumePdfUrl}
            target="_blank"
            rel="noreferrer"
            className="modal-link-chip"
          >
            <span>CV (PDF)</span>
            <ExternalLink size={12} />
          </a>
        </div>

        <form className="contact-form" onSubmit={handleMailtoSubmit}>
          <label>
            <span>Subject</span>
            <input
              type="text"
              placeholder="PFE Internship / Engineering Role"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </label>
          <label>
            <span>Message</span>
            <textarea
              rows={3}
              required
              placeholder="Write a quick note..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </label>
          <div className="contact-form-footer">
            <button type="button" className="modal-btn modal-btn--ghost" onClick={onClose}>
              Close
            </button>
            <button type="submit" className="modal-btn modal-btn--solid">
              Open in Mail Client
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
