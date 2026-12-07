import React, { useEffect, useRef } from 'react';

function seededRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

/**
 * Lightweight 3D-projected Canvas2D Fibonacci Particle Globe for the Hero section.
 * Visually matches the emerald/cyan rotating 3D particle sphere without Three.js WebGL overhead,
 * and pauses automatically when scrolled out of the viewport.
 */
export default function ParticleGlobe() {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || window.innerHeight;
    let visible = true;
    let pointerX = 0;
    let pointerY = 0;
    let rafId = 0;

    const resize = () => {
      width = container.clientWidth || window.innerWidth;
      height = container.clientHeight || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const rand = seededRandom(42);
    const count = width < 768 ? 240 : 480;
    const points = Array.from({ length: count }, (_, i) => {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      const theta = Math.PI * (1 + Math.sqrt(5)) * (i + 0.5);
      const r = 1 + Math.sin(i * 0.27) * 0.04 + rand() * 0.1;
      return {
        x: r * Math.sin(phi) * Math.cos(theta),
        y: r * Math.sin(phi) * Math.sin(theta),
        z: r * Math.cos(phi),
        phase: rand() * Math.PI * 2,
        color: i % 3 === 0 ? '209, 250, 229' : i % 2 === 0 ? '16, 185, 129' : '6, 182, 212',
      };
    });

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    io.observe(container);

    const onPointerMove = (e) => {
      pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let t = 0;
    let last = performance.now();

    const draw = (now) => {
      rafId = window.requestAnimationFrame(draw);
      if (!visible || document.hidden) {
        last = now;
        return;
      }

      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt * (reducedMotion ? 0.25 : 1);

      ctx.clearRect(0, 0, width, height);

      const cx = width * (width >= 768 ? 0.68 : 0.5);
      const cy = height * 0.5;
      const radius = Math.min(width, height) * (width < 768 ? 0.32 : 0.34);

      const rotY = t * 0.24 + pointerX * 0.25;
      const rotX = Math.sin(t * 0.2) * 0.18 + pointerY * 0.2;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      // Subtle orbital ring glow
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotY * 0.3);
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.18, radius * 0.42, 0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.12)';
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.12, radius * 0.38, -0.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      for (const p of points) {
        const pulse = 1 + Math.sin(t * 1.2 + p.phase) * 0.03;
        const x0 = p.x * pulse;
        const y0 = p.y * pulse;
        const z0 = p.z * pulse;

        // Rotate Y then X
        const x1 = x0 * cosY + z0 * sinY;
        const z1 = -x0 * sinY + z0 * cosY;
        const y2 = y0 * cosX - z1 * sinX;
        const z2 = y0 * sinX + z1 * cosX;

        const perspective = 2.6 / (2.6 - z2);
        const sx = cx + x1 * radius * perspective;
        const sy = cy + y2 * radius * perspective;
        const depthAlpha = Math.max(0.12, Math.min(0.82, (z2 + 1.2) * 0.36));
        const dotSize = Math.max(0.8, 1.85 * perspective);

        ctx.fillStyle = `rgba(${p.color}, ${depthAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, dotSize, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 z-0 pointer-events-none opacity-80"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
