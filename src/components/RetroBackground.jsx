import React from 'react';

/**
 * Lightweight CSS retro synthwave horizon backdrop for DevArcade (replaces heavy Three.js Canvas).
 */
export default function RetroBackground() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-0 opacity-45" aria-hidden="true">
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 25%, rgba(236, 72, 153, 0.16), rgba(16, 185, 129, 0.08) 45%, transparent 75%)',
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-1/2"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(6, 182, 212, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(236, 72, 153, 0.12) 1px, transparent 1px)',
          backgroundSize: '36px 24px',
          transform: 'perspective(280px) rotateX(55deg)',
          transformOrigin: 'bottom center',
        }}
      />
    </div>
  );
}
