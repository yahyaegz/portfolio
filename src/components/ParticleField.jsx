import React, { useEffect, useRef } from 'react';

function seededRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

/**
 * Lightweight Canvas2D replacement for the Three.js ParticleField.
 * Preserves the exact emerald/cyan depth-particle & signal-grid look with zero WebGL overhead.
 */
export default function ParticleField() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let compact = width < 768;
    let pointerX = 0;
    let pointerY = 0;
    let rafId = 0;
    let paused = document.hidden;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      compact = width < 768;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const rand = seededRandom(773);
    const count = compact ? 55 : 115;
    const particles = Array.from({ length: count }, () => ({
      x: rand() * width,
      y: rand() * height,
      z: 0.35 + rand() * 0.85,
      r: 0.9 + rand() * 1.9,
      phase: rand() * Math.PI * 2,
      speed: 0.15 + rand() * 0.35,
      color: rand() > 0.45 ? '16, 185, 129' : '6, 182, 212',
    }));

    const onPointerMove = (e) => {
      pointerX = (e.clientX / Math.max(1, width) - 0.5) * 2;
      pointerY = (e.clientY / Math.max(1, height) - 0.5) * 2;
    };
    const onVisibility = () => {
      paused = document.hidden;
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    let t = 0;
    let last = performance.now();

    const render = (now) => {
      rafId = window.requestAnimationFrame(render);
      if (paused) {
        last = now;
        return;
      }

      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt * (reducedMotion ? 0.25 : 1);

      ctx.clearRect(0, 0, width, height);

      // Subtle diagonal emerald/cyan signal lines
      const laneCount = compact ? 6 : 10;
      ctx.lineWidth = 1;
      for (let i = 0; i < laneCount; i++) {
        const y = ((i + 0.5) / laneCount) * height + Math.sin(t * 0.5 + i) * 14;
        const alpha = 0.045 + Math.sin(t * 1.1 + i) * 0.015;
        ctx.strokeStyle = i % 2 === 0 ? `rgba(16, 185, 129, ${alpha})` : `rgba(6, 182, 212, ${alpha})`;
        ctx.beginPath();
        ctx.moveTo(-40, y - 35 + pointerY * 14);
        ctx.lineTo(width + 40, y + 35 - pointerY * 14);
        ctx.stroke();
      }

      // Floating depth particles
      for (const p of particles) {
        const px = ((p.x + Math.sin(t * p.speed + p.phase) * 24 + pointerX * 22 * p.z) % width + width) % width;
        const py = ((p.y + Math.cos(t * p.speed * 0.8 + p.phase) * 18 + pointerY * 16 * p.z) % height + height) % height;
        const alpha = (0.28 + 0.34 * p.z) * (0.8 + Math.sin(t * 1.4 + p.phase) * 0.2);

        ctx.fillStyle = `rgba(${p.color}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, p.r * p.z, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none opacity-70" aria-hidden="true">
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
