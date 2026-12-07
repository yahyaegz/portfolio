import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { PROFILE } from './data/profile';
import { STUDIO_ITEMS, type StudioItemConfig } from './data/studioItems';
import { WaterAudioEngine } from './engine/waterAudio';
import { WaterSimulation } from './engine/waterSimulation';
import { StudioPhysicsWorld } from './engine/physicsWorld';
import { WebGLWaterOverlay } from './engine/webglWaterOverlay';
import { useGitHubTelemetry } from './hooks/useGitHubTelemetry';
import { PhysicsItemsLayer } from './components/PhysicsItemsLayer';
import { ControlPanel } from './components/ControlPanel';
import { AudioPill } from './components/AudioPill';
import { ProjectModal } from './components/ProjectModal';
import { ContactModal } from './components/ContactModal';
import { AboutModal } from './components/AboutModal';

const DEFAULT_WATER_LEVEL = 45;
const DEFAULT_GRAVITY = 1.0;

export function App() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const backCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const webglCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const frontCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const itemElementsRef = useRef<Map<string, HTMLDivElement>>(new Map());

  const waterRef = useRef<WaterSimulation | null>(null);
  const physicsRef = useRef<StudioPhysicsWorld | null>(null);
  const audioRef = useRef<WaterAudioEngine | null>(null);

  const [waterLevelPercent, setWaterLevelPercent] = useState<number>(DEFAULT_WATER_LEVEL);
  const [gravity, setGravity] = useState<number>(DEFAULT_GRAVITY);
  const [bubblesEnabled, setBubblesEnabled] = useState<boolean>(true);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<StudioItemConfig | null>(null);
  const [contactOpen, setContactOpen] = useState<boolean>(false);
  const [aboutOpen, setAboutOpen] = useState<boolean>(false);
  const [isShaking, setIsShaking] = useState<boolean>(false);

  const repoTelemetry = useGitHubTelemetry();

  const gravityRef = useRef<number>(DEFAULT_GRAVITY);
  const lastWaterPointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const registerElement = useCallback((id: string, el: HTMLDivElement | null) => {
    if (el) {
      itemElementsRef.current.set(id, el);
    } else {
      itemElementsRef.current.delete(id);
    }
  }, []);

  useEffect(() => {
    const stageEl = stageRef.current;
    const backCanvas = backCanvasRef.current;
    const webglCanvas = webglCanvasRef.current;
    const frontCanvas = frontCanvasRef.current;
    if (!stageEl || !backCanvas || !frontCanvas) return;

    const backCtx = backCanvas.getContext('2d');
    const frontCtx = frontCanvas.getContext('2d');
    if (!backCtx || !frontCtx) return;

    const audio = new WaterAudioEngine();
    audioRef.current = audio;

    const webglOverlay = webglCanvas ? new WebGLWaterOverlay(webglCanvas) : null;

    let width = stageEl.clientWidth || window.innerWidth;
    let height = stageEl.clientHeight || window.innerHeight;

    const setupCanvasSize = (w: number, h: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      for (const canvas of [backCanvas, frontCanvas]) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
      }
      if (webglCanvas) {
        webglCanvas.width = Math.max(1, Math.floor(w * 0.5));
        webglCanvas.height = Math.max(1, Math.floor(h * 0.5));
        webglCanvas.style.width = `${w}px`;
        webglCanvas.style.height = `${h}px`;
      }
      backCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      frontCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    setupCanvasSize(width, height);

    const water = new WaterSimulation({
      width,
      height,
      waterLevelPercent: DEFAULT_WATER_LEVEL,
      bubblesEnabled: true,
      onBubblePop: () => audio.playBubblePop(),
    });
    waterRef.current = water;

    const physics = new StudioPhysicsWorld({
      stageElement: stageEl,
      items: STUDIO_ITEMS,
      water,
      audio,
      gravity: DEFAULT_GRAVITY,
      onDragStateChange: (id) => setDraggingId(id),
    });
    physicsRef.current = physics;

    const introTimer = window.setTimeout(() => {
      water.splash(width * 0.56, 10, width * 0.24, false);
    }, 280);

    const applyInitialSizes = () => {
      const snaps = physics.getSnapshots();
      for (const snap of snaps) {
        const el = itemElementsRef.current.get(snap.id);
        if (!el) continue;
        el.style.width = `${snap.width}px`;
        el.style.height = `${snap.height}px`;
      }
    };
    applyInitialSizes();

    const handleResize = () => {
      width = stageEl.clientWidth || window.innerWidth;
      height = stageEl.clientHeight || window.innerHeight;
      setupCanvasSize(width, height);
      water.resize(width, height);
      physics.resize(width, height);
      applyInitialSizes();
    };
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    let lastTime = performance.now();
    let prevScreenX = window.screenX ?? window.screenLeft ?? 0;
    let prevScreenY = window.screenY ?? window.screenTop ?? 0;
    let prevWinVx = 0;
    let prevWinVy = 0;
    let lastWindowAudioMs = 0;

    const handleDeviceMotion = (evt: DeviceMotionEvent) => {
      const acc = evt.acceleration;
      if (!acc) return;
      const ax = (acc.x ?? 0) * 3.2;
      const ay = (acc.y ?? 0) * 3.2;
      if (Math.hypot(ax, ay) > 2.2) {
        water.applyWindowSlosh(ax, ay, ax * 0.5, ay * 0.5);
        physics.applyWindowAcceleration(ax, ay, ax * 0.5, ay * 0.5);
      }
    };
    window.addEventListener('devicemotion', handleDeviceMotion);

    const frame = (now: number) => {
      rafId = window.requestAnimationFrame(frame);
      if (document.hidden) {
        lastTime = now;
        return;
      }

      const rawDt = (now - lastTime) / 1000;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      lastTime = now;

      const curScreenX = window.screenX ?? window.screenLeft ?? 0;
      const curScreenY = window.screenY ?? window.screenTop ?? 0;
      if (rawDt > 0.16) {
        prevScreenX = curScreenX;
        prevScreenY = curScreenY;
        prevWinVx = 0;
        prevWinVy = 0;
      } else {
        const norm = Math.max(0.5, dt * 60);
        const winVx = Math.max(-75, Math.min(75, (curScreenX - prevScreenX) / norm));
        const winVy = Math.max(-75, Math.min(75, (curScreenY - prevScreenY) / norm));
        const ax = Math.max(-65, Math.min(65, winVx - prevWinVx));
        const ay = Math.max(-65, Math.min(65, winVy - prevWinVy));

        if (Math.hypot(winVx, winVy) > 0.5 || Math.hypot(ax, ay) > 0.7) {
          water.applyWindowSlosh(ax, ay, winVx, winVy);
          physics.applyWindowAcceleration(ax, ay, winVx, winVy);

          const sloshEnergy = Math.hypot(ax, ay) + Math.hypot(winVx, winVy) * 0.35;
          if (sloshEnergy > 14 && now - lastWindowAudioMs > 420) {
            lastWindowAudioMs = now;
            audio.playWaveSwell(Math.min(0.85, sloshEnergy / 38));
          }
        }

        prevScreenX = curScreenX;
        prevScreenY = curScreenY;
        prevWinVx = winVx;
        prevWinVy = winVy;
      }

      water.update(dt, gravityRef.current);
      physics.step(dt);

      const snapshots = physics.getSnapshots();
      for (const snap of snapshots) {
        const el = itemElementsRef.current.get(snap.id);
        if (!el) continue;

        const tx = snap.x - snap.width * 0.5;
        const ty = snap.y - snap.height * 0.5;
        el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${snap.angle.toFixed(3)}rad)`;
      }

      water.renderBack(backCtx);
      webglOverlay?.render(dt, width, height, (x) => water.getWaterY(x));
      water.renderFront(frontCtx);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.clearTimeout(introTimer);
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('devicemotion', handleDeviceMotion);
      webglOverlay?.dispose();
      physics.dispose();
      audio.dispose();
      physicsRef.current = null;
      waterRef.current = null;
      audioRef.current = null;
    };
  }, []);

  const anyModalOpen = Boolean(selectedProject || contactOpen || aboutOpen);

  useEffect(() => {
    physicsRef.current?.setInteractionLocked(anyModalOpen);
  }, [anyModalOpen]);

  const handleSendWave = useCallback(() => {
    const water = waterRef.current;
    const physics = physicsRef.current;
    if (!water || !physics) return;

    const dir = water.sendWave();
    physics.applyWaveImpulse(dir);
    audioRef.current?.playWaveSwell(0.75);
  }, []);

  const handleShakeTank = useCallback(() => {
    const water = waterRef.current;
    const physics = physicsRef.current;
    if (!water || !physics) return;

    water.shakeTank();
    physics.applyShakeImpulse();
    audioRef.current?.playWaveSwell(0.95);
    audioRef.current?.playSplash(0.75, true);

    setIsShaking(true);
    window.setTimeout(() => setIsShaking(false), 420);
  }, []);

  const handleResetTank = useCallback(() => {
    setWaterLevelPercent(DEFAULT_WATER_LEVEL);
    setGravity(DEFAULT_GRAVITY);
    gravityRef.current = DEFAULT_GRAVITY;
    waterRef.current?.setWaterLevelPercent(DEFAULT_WATER_LEVEL);
    physicsRef.current?.setGravity(DEFAULT_GRAVITY);
    physicsRef.current?.resetPositions();
    if (waterRef.current) {
      waterRef.current.splash(waterRef.current.width * 0.55, 8, waterRef.current.width * 0.3, false);
    }
  }, []);

  const handleWaterLevelChange = useCallback((value: number) => {
    setWaterLevelPercent(value);
    waterRef.current?.setWaterLevelPercent(value);
  }, []);

  const handleGravityChange = useCallback((value: number) => {
    gravityRef.current = value;
    setGravity(value);
    physicsRef.current?.setGravity(value);
  }, []);

  const handleToggleBubbles = useCallback(() => {
    setBubblesEnabled((prev) => {
      const next = !prev;
      waterRef.current?.setBubblesEnabled(next);
      return next;
    });
  }, []);

  const handleToggleAudio = useCallback(() => {
    setAudioEnabled((prev) => {
      const next = !prev;
      audioRef.current?.setEnabled(next);
      return next;
    });
  }, []);

  // Keyboard ergonomics: Space = Send Wave, R = Reset, M = Mute/Unmute
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (anyModalOpen) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        handleSendWave();
      } else if (e.key === 'r' || e.key === 'R') {
        handleResetTank();
      } else if (e.key === 'm' || e.key === 'M') {
        handleToggleAudio();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [anyModalOpen, handleSendWave, handleResetTank, handleToggleAudio]);

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (anyModalOpen) return;
    const water = waterRef.current;
    const physics = physicsRef.current;
    if (!water || !physics) return;

    const hitId = physics.getItemIdAtPoint(e.clientX, e.clientY);
    if (hitId) return;

    const waterY = water.getWaterY(e.clientX);
    if (Math.abs(e.clientY - waterY) < 90 || e.clientY > waterY) {
      water.splash(e.clientX, 14, 65, true, 0.75);
      water.spawnBubbleBurst(e.clientX, Math.max(waterY + 18, e.clientY), 6, 36);
      audioRef.current?.playSplash(0.35, false);
    }
    lastWaterPointerRef.current = { x: e.clientX, y: e.clientY, active: true };
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const water = waterRef.current;
    const physics = physicsRef.current;
    if (!water || !physics || physics.getDraggingBodyId()) return;

    const prev = lastWaterPointerRef.current;
    if (!prev.active) return;

    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    const speed = Math.hypot(dx, dy);
    const waterY = water.getWaterY(e.clientX);

    if (speed > 3 && e.clientY > waterY - 45) {
      const impulse = Math.max(
        -14,
        Math.min(14, dy * 0.5 + Math.sign(dx || 1) * Math.min(6, speed * 0.2))
      );
      water.splash(e.clientX, impulse, 46, speed > 14, 0.4);
    }
    lastWaterPointerRef.current = { x: e.clientX, y: e.clientY, active: true };
  };

  const handleStagePointerUp = () => {
    lastWaterPointerRef.current.active = false;
  };

  const activeTelemetry = selectedProject?.project?.githubRepoName
    ? repoTelemetry[selectedProject.project.githubRepoName.toLowerCase()]
    : undefined;

  return (
    <main
      className={`studio-shell ${isShaking ? 'is-shaking' : ''} ${
        draggingId ? 'is-dragging-any' : ''
      }`}
    >
      {/* Top Personal Navigation */}
      <header className="studio-navbar">
        <div className="studio-brand">
          <span className="brand-name">{PROFILE.name}</span>
          <span className="brand-sep">/</span>
          <span className="brand-tag">AI · Full-Stack · DevOps</span>
        </div>

        <nav className="studio-nav-right" aria-label="Primary navigation">
          <a href="/" className="nav-link-btn">
            Main Site
          </a>
          <button
            type="button"
            className="nav-link-btn"
            onClick={() => setAboutOpen(true)}
          >
            Experience &amp; CV
          </button>
          <button
            type="button"
            className="nav-contact-btn"
            onClick={() => setContactOpen(true)}
          >
            Contact
          </button>
        </nav>
      </header>

      {/* Clean Minimal Hero Heading */}
      <section className="hero-header" aria-label="Portfolio Introduction">
        <h1 className="hero-title">Dive Into My Work</h1>
        <p className="hero-subtitle">
          {PROFILE.headline} · {PROFILE.location}
        </p>
      </section>

      {/* Full-Screen Interactive Physics & Multi-Layer Water Stage */}
      <div
        ref={stageRef}
        className="physics-stage"
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={handleStagePointerUp}
        onPointerCancel={handleStagePointerUp}
      >
        <canvas ref={backCanvasRef} className="water-canvas water-canvas--back" aria-hidden="true" />

        <PhysicsItemsLayer
          items={STUDIO_ITEMS}
          draggingId={draggingId}
          registerElement={registerElement}
          onSelectProject={(item) => setSelectedProject(item)}
          onSelectBuoy={() => setContactOpen(true)}
        />

        {/* GPU WebGL2 underwater caustic & refraction shimmer overlay */}
        <canvas
          ref={webglCanvasRef}
          className="water-canvas water-canvas--webgl"
          aria-hidden="true"
        />

        <canvas
          ref={frontCanvasRef}
          className="water-canvas water-canvas--front"
          aria-hidden="true"
        />
      </div>

      {/* Floating Frosted-Glass Control Panel (Left) */}
      <ControlPanel
        waterLevelPercent={waterLevelPercent}
        gravity={gravity}
        bubblesEnabled={bubblesEnabled}
        audioEnabled={audioEnabled}
        onSendWave={handleSendWave}
        onShakeTank={handleShakeTank}
        onResetTank={handleResetTank}
        onWaterLevelChange={handleWaterLevelChange}
        onGravityChange={handleGravityChange}
        onToggleBubbles={handleToggleBubbles}
        onToggleAudio={handleToggleAudio}
      />

      {/* Bottom-Right Web Audio Mute/Unmute Pill */}
      <AudioPill audioEnabled={audioEnabled} onToggle={handleToggleAudio} />

      {/* Project Details Modal */}
      <ProjectModal
        item={selectedProject}
        telemetry={activeTelemetry}
        onClose={() => setSelectedProject(null)}
        onOpenContact={() => setContactOpen(true)}
      />

      {/* Experience & Education Modal */}
      <AboutModal
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
        onOpenContact={() => setContactOpen(true)}
      />

      {/* Direct Contact Modal */}
      <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} />
      <SpeedInsights />
    </main>
  );
}

export default App;
