import React from 'react';

const PALETTES = {
  emerald: { primary: 'rgba(16, 185, 129, 0.13)', secondary: 'rgba(6, 182, 212, 0.08)', line: 'rgba(16, 185, 129, 0.08)' },
  cyan: { primary: 'rgba(6, 182, 212, 0.13)', secondary: 'rgba(16, 185, 129, 0.08)', line: 'rgba(6, 182, 212, 0.08)' },
  purple: { primary: 'rgba(168, 85, 247, 0.13)', secondary: 'rgba(6, 182, 212, 0.08)', line: 'rgba(168, 85, 247, 0.08)' },
  slate: { primary: 'rgba(148, 163, 184, 0.1)', secondary: 'rgba(56, 189, 248, 0.07)', line: 'rgba(148, 163, 184, 0.06)' },
  amber: { primary: 'rgba(245, 158, 11, 0.12)', secondary: 'rgba(16, 185, 129, 0.07)', line: 'rgba(245, 158, 11, 0.07)' },
};

/**
 * Zero-WebGL GPU-composited atmospheric section backdrop matching all original variants
 * (geometry, network, cybergrid, vortex) without exhausting browser WebGL context limits.
 */
export function ThreeBackgroundRenderer({ type = 'geometry', colorName = 'emerald' }) {
  const pal = PALETTES[colorName] || PALETTES.emerald;

  const patternStyle =
    type === 'cybergrid'
      ? {
          backgroundImage: `linear-gradient(to right, ${pal.line} 1px, transparent 1px), linear-gradient(to bottom, ${pal.line} 1px, transparent 1px)`,
          backgroundSize: '42px 42px',
          maskImage: 'radial-gradient(ellipse 80% 70% at 50% 50%, #000 30%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 80% 70% at 50% 50%, #000 30%, transparent 100%)',
        }
      : type === 'network'
        ? {
            backgroundImage: `radial-gradient(${pal.primary} 1.5px, transparent 1.5px)`,
            backgroundSize: '28px 28px',
            maskImage: 'radial-gradient(ellipse 75% 75% at 50% 50%, #000 25%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(ellipse 75% 75% at 50% 50%, #000 25%, transparent 100%)',
          }
        : {};

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
      <div
        className="absolute -top-24 left-1/4 w-[420px] h-[420px] rounded-full blur-3xl opacity-70"
        style={{ background: `radial-gradient(circle, ${pal.primary} 0%, transparent 70%)` }}
      />
      <div
        className="absolute -bottom-24 right-1/4 w-[380px] h-[380px] rounded-full blur-3xl opacity-65"
        style={{ background: `radial-gradient(circle, ${pal.secondary} 0%, transparent 70%)` }}
      />
      {(type === 'cybergrid' || type === 'network') && (
        <div className="absolute inset-0" style={patternStyle} />
      )}
    </div>
  );
}

export default ThreeBackgroundRenderer;
