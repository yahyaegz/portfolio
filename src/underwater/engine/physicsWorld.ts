import Matter from 'matter-js';
import type { StudioItemConfig } from '../data/studioItems';
import type { WaterSimulation } from './waterSimulation';
import type { WaterAudioEngine } from './waterAudio';

export interface BodySnapshot {
  id: string;
  x: number;
  y: number;
  angle: number;
  width: number;
  height: number;
  submergedRatio: number;
  isDragging: boolean;
}

interface TrackedBody {
  config: StudioItemConfig;
  body: Matter.Body;
  width: number;
  height: number;
  prevSubmergedRatio: number;
  submergedRatio: number;
  lastSplashMs: number;
  wakeBubbleCooldown: number;
}

export interface PhysicsWorldOptions {
  stageElement: HTMLElement;
  items: StudioItemConfig[];
  water: WaterSimulation;
  audio: WaterAudioEngine;
  gravity: number;
  onDragStateChange?: (draggingId: string | null) => void;
}

const WATER_DENSITY = 1.0;
const WALL_THICKNESS = 120;
const SAMPLE_OFFSETS = [-0.36, 0, 0.36];

export class StudioPhysicsWorld {
  public engine: Matter.Engine;
  public mouse: Matter.Mouse;
  public mouseConstraint: Matter.MouseConstraint;

  private width: number;
  private height: number;
  private water: WaterSimulation;
  private audio: WaterAudioEngine;
  private trackedBodies: Map<string, TrackedBody> = new Map();
  private walls: Matter.Body[] = [];
  private gravityValue: number;
  private draggingBodyId: string | null = null;
  private interactionLocked = false;
  private onDragStateChange?: (draggingId: string | null) => void;

  // Cleanup handlers for window mouseup / pointer safety
  private handleWindowBlur: () => void;
  private handleWindowMouseUp: () => void;

  constructor(options: PhysicsWorldOptions) {
    this.water = options.water;
    this.audio = options.audio;
    this.gravityValue = options.gravity;
    this.onDragStateChange = options.onDragStateChange;

    this.width = Math.max(320, options.stageElement.clientWidth || window.innerWidth);
    this.height = Math.max(320, options.stageElement.clientHeight || window.innerHeight);

    this.engine = Matter.Engine.create({
      gravity: { x: 0, y: this.gravityValue, scale: 0.001 },
      positionIterations: 8,
      velocityIterations: 6,
    });

    this.createWalls();
    this.createItemBodies(options.items);

    // Matter.js Mouse + MouseConstraint on the interactive stage
    this.mouse = Matter.Mouse.create(options.stageElement);
    // Do not block wheel scrolling inside modals or browser
    const mouseEl = this.mouse.element as HTMLElement & {
      removeEventListener: HTMLElement['removeEventListener'];
    };
    const mouseAny = this.mouse as unknown as {
      mousewheel?: EventListener;
    };
    if (mouseAny.mousewheel) {
      mouseEl.removeEventListener('mousewheel', mouseAny.mousewheel);
      mouseEl.removeEventListener('DOMMouseScroll', mouseAny.mousewheel);
      mouseEl.removeEventListener('wheel', mouseAny.mousewheel);
    }

    this.mouseConstraint = Matter.MouseConstraint.create(this.engine, {
      mouse: this.mouse,
      constraint: {
        stiffness: 0.24,
        damping: 0.14,
        render: { visible: false },
      },
    });

    Matter.Composite.add(this.engine.world, this.mouseConstraint);

    Matter.Events.on(this.mouseConstraint, 'startdrag', (evt) => {
      if (this.interactionLocked) {
        this.releaseDrag();
        return;
      }
      const dragged = (evt as unknown as { body?: Matter.Body }).body;
      if (dragged?.label) {
        this.draggingBodyId = dragged.label;
        this.onDragStateChange?.(this.draggingBodyId);
      }
    });

    Matter.Events.on(this.mouseConstraint, 'enddrag', () => {
      if (this.draggingBodyId) {
        // Clamp extreme fling speeds so items stay fun and responsive without tunneling
        const tracked = this.trackedBodies.get(this.draggingBodyId);
        if (tracked) {
          const vx = Math.max(-28, Math.min(28, tracked.body.velocity.x));
          const vy = Math.max(-28, Math.min(28, tracked.body.velocity.y));
          Matter.Body.setVelocity(tracked.body, { x: vx, y: vy });
        }
        this.draggingBodyId = null;
        this.onDragStateChange?.(null);
      }
    });

    this.handleWindowBlur = () => this.releaseDrag();
    this.handleWindowMouseUp = () => {
      if (this.draggingBodyId) {
        this.releaseDrag();
      }
    };
    window.addEventListener('blur', this.handleWindowBlur);
    window.addEventListener('mouseup', this.handleWindowMouseUp);
  }

  private getResponsiveScale(): number {
    if (this.width < 640) return 0.72;
    if (this.width < 980) return 0.86;
    return 1;
  }

  private createWalls(): void {
    const w = this.width;
    const h = this.height;
    const t = WALL_THICKNESS;
    const ceilingY = -280;

    const wallOpts: Matter.IChamferableBodyDefinition = {
      isStatic: true,
      restitution: 0.35,
      friction: 0.25,
      label: 'tank-wall',
    };

    const floor = Matter.Bodies.rectangle(w / 2, h + t / 2, w + t * 2, t, wallOpts);
    const leftWall = Matter.Bodies.rectangle(-t / 2, h / 2 - 120, t, h + 700, wallOpts);
    const rightWall = Matter.Bodies.rectangle(w + t / 2, h / 2 - 120, t, h + 700, wallOpts);
    const ceiling = Matter.Bodies.rectangle(w / 2, ceilingY - t / 2, w + t * 2, t, wallOpts);

    this.walls = [floor, leftWall, rightWall, ceiling];
    Matter.Composite.add(this.engine.world, this.walls);
  }

  private createItemBodies(items: StudioItemConfig[]): void {
    const scale = this.getResponsiveScale();
    const baseWaterY = this.water.getBaseWaterY();

    for (const item of items) {
      const w = Math.round(item.width * scale);
      const h = Math.round(item.height * scale);

      const safeLeft = Math.max(w * 0.55 + 24, this.width > 1080 ? 278 : 24);
      const safeRight = Math.max(safeLeft + 40, this.width - w * 0.55 - 24);
      const rawX = this.width * item.initialXRatio;
      const x = Math.max(safeLeft, Math.min(safeRight, rawX));
      const y = Math.max(96, Math.min(this.height - h * 0.6 - 20, baseWaterY + item.initialYOffset));

      // Matter density scales realistic mass differences between cards, light pills, heavy pills, and buoy
      const matterDensity =
        item.kind === 'project'
          ? 0.0012
          : item.kind === 'buoy'
            ? 0.001
            : item.isHeavy
              ? 0.0044
              : 0.0014;

      let body: Matter.Body;
      if (item.kind === 'buoy') {
        body = Matter.Bodies.circle(x, y, w * 0.5, {
          density: matterDensity,
          restitution: 0.42,
          friction: 0.12,
          frictionAir: 0.012,
          angle: item.initialAngle ?? 0,
          label: item.id,
        });
      } else {
        const radius = item.kind === 'project' ? Math.round(20 * scale) : Math.round(h * 0.48);
        body = Matter.Bodies.rectangle(x, y, w, h, {
          chamfer: { radius },
          density: matterDensity,
          restitution: item.isHeavy ? 0.25 : 0.34,
          friction: 0.14,
          frictionAir: 0.01,
          angle: item.initialAngle ?? 0,
          label: item.id,
        });
      }

      Matter.Composite.add(this.engine.world, body);
      this.trackedBodies.set(item.id, {
        config: item,
        body,
        width: w,
        height: h,
        prevSubmergedRatio: 0,
        submergedRatio: 0,
        lastSplashMs: 0,
        wakeBubbleCooldown: 0,
      });
    }
  }

  public setGravity(value: number): void {
    this.gravityValue = Math.max(0, Math.min(2.4, value));
    this.engine.gravity.y = this.gravityValue;
  }

  public setInteractionLocked(locked: boolean): void {
    this.interactionLocked = locked;
    if (locked) {
      this.releaseDrag();
    }
  }

  public releaseDrag(): void {
    const mc = this.mouseConstraint as unknown as {
      body: Matter.Body | null;
      constraint: Matter.Constraint;
    };
    mc.body = null;
    mc.constraint.bodyB = null;
    mc.constraint.pointB = { x: 0, y: 0 };
    if (this.draggingBodyId) {
      this.draggingBodyId = null;
      this.onDragStateChange?.(null);
    }
  }

  public getDraggingBodyId(): string | null {
    return this.draggingBodyId;
  }

  public getItemIdAtPoint(x: number, y: number): string | null {
    const bodies = Array.from(this.trackedBodies.values()).map((t) => t.body);
    const hits = Matter.Query.point(bodies, { x, y });
    if (hits.length > 0 && hits[0].label) {
      return hits[0].label;
    }
    return null;
  }

  /**
   * Apply a rolling directional wave push to bodies near/in the water.
   */
  public applyWaveImpulse(direction: 1 | -1): void {
    for (const tracked of this.trackedBodies.values()) {
      const { body, submergedRatio, config } = tracked;
      const influence = Math.max(0.18, submergedRatio);
      const lift = config.isHeavy ? -0.004 : -0.011;
      const surge = direction * (config.isHeavy ? 0.007 : 0.018);

      Matter.Body.applyForce(body, body.position, {
        x: body.mass * surge * influence,
        y: body.mass * lift * influence,
      });
      Matter.Body.setAngularVelocity(
        body,
        body.angularVelocity + direction * (0.018 + Math.random() * 0.025)
      );
    }
  }

  /**
   * Shake the entire tank: toss bodies upward/sideways with energetic slosh.
   */
  public applyShakeImpulse(): void {
    for (const tracked of this.trackedBodies.values()) {
      const { body, config } = tracked;
      const dirX = Math.random() < 0.5 ? -1 : 1;
      const vx = dirX * (5.5 + Math.random() * 7.5);
      const vy = -(config.isHeavy ? 5.2 + Math.random() * 4.5 : 8.2 + Math.random() * 6.5);
      Matter.Body.setVelocity(body, {
        x: body.velocity.x * 0.35 + vx,
        y: body.velocity.y * 0.25 + vy,
      });
      Matter.Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.16);
    }
  }

  /**
   * Reset all cards, pills, and the Contact buoy back to a clean, balanced resting layout.
   */
  public resetPositions(): void {
    this.releaseDrag();
    const baseWaterY = this.water.getBaseWaterY();

    for (const tracked of this.trackedBodies.values()) {
      const { body, config, width: bw, height: bh } = tracked;
      const safeLeft = Math.max(bw * 0.55 + 24, this.width > 1080 ? 278 : 24);
      const safeRight = Math.max(safeLeft + 40, this.width - bw * 0.55 - 24);
      const rawX = this.width * config.initialXRatio;
      const x = Math.max(safeLeft, Math.min(safeRight, rawX));
      const y = Math.max(
        96,
        Math.min(this.height - bh * 0.6 - 20, baseWaterY + config.initialYOffset * 0.65)
      );

      Matter.Body.setPosition(body, { x, y });
      Matter.Body.setVelocity(body, { x: 0, y: 0 });
      Matter.Body.setAngle(body, config.initialAngle ?? 0);
      Matter.Body.setAngularVelocity(body, 0);
    }
  }

  /**
   * Apply inertial reaction force when the user moves or shakes the browser window on their screen.
   */
  public applyWindowAcceleration(ax: number, ay: number, winVx: number, winVy: number): void {
    const fx = Math.max(-0.024, Math.min(0.024, -(ax * 0.00055 + winVx * 0.00014)));
    const fy = Math.max(-0.022, Math.min(0.022, -(ay * 0.00048 + winVy * 0.0001)));

    for (const tracked of this.trackedBodies.values()) {
      const { body, config } = tracked;
      if (this.draggingBodyId === config.id) continue;

      const weightFactor = config.isHeavy ? 1.15 : 0.92;
      Matter.Body.applyForce(body, body.position, {
        x: body.mass * fx * weightFactor,
        y: body.mass * fy * weightFactor,
      });

      if (Math.abs(ax) > 4) {
        Matter.Body.setAngularVelocity(
          body,
          body.angularVelocity - Math.max(-0.03, Math.min(0.03, ax * 0.0012))
        );
      }
    }
  }

  public resize(width: number, height: number): void {
    const nextW = Math.max(320, width);
    const nextH = Math.max(320, height);
    if (nextW === this.width && nextH === this.height) return;

    this.width = nextW;
    this.height = nextH;

    // Rebuild tank walls
    for (const wall of this.walls) {
      Matter.Composite.remove(this.engine.world, wall);
    }
    this.createWalls();

    // Keep all items safely inside the resized tank bounds
    for (const tracked of this.trackedBodies.values()) {
      const { body, width: bw, height: bh } = tracked;
      const clampedX = Math.max(bw * 0.5 + 8, Math.min(nextW - bw * 0.5 - 8, body.position.x));
      const clampedY = Math.max(40, Math.min(nextH - bh * 0.5 - 8, body.position.y));
      if (clampedX !== body.position.x || clampedY !== body.position.y) {
        Matter.Body.setPosition(body, { x: clampedX, y: clampedY });
      }
    }
  }

  /**
   * Advance Matter.js and hydrodynamic buoyancy coupling by one frame.
   */
  public step(dtSeconds: number): void {
    const fixedMs = Math.min(22, Math.max(8, dtSeconds * 1000));
    const nowMs = performance.now();

    this.applyBuoyancyAndHydrodynamics(dtSeconds, nowMs);
    Matter.Engine.update(this.engine, fixedMs);

    // Safety clamp in case an item somehow gets flung out of bounds
    for (const tracked of this.trackedBodies.values()) {
      const { body } = tracked;
      if (
        !Number.isFinite(body.position.x) ||
        !Number.isFinite(body.position.y) ||
        body.position.y > this.height + 160 ||
        body.position.x < -160 ||
        body.position.x > this.width + 160
      ) {
        Matter.Body.setPosition(body, {
          x: this.width * 0.55,
          y: Math.max(100, this.water.getBaseWaterY() - 80),
        });
        Matter.Body.setVelocity(body, { x: 0, y: 0 });
      }
    }
  }

  private applyBuoyancyAndHydrodynamics(dtSeconds: number, nowMs: number): void {
    const gScale = this.engine.gravity.scale;
    const gY = this.engine.gravity.y;
    const effectiveGravity = gY * gScale;
    const numSamples = SAMPLE_OFFSETS.length * SAMPLE_OFFSETS.length;

    for (const tracked of this.trackedBodies.values()) {
      const { body, config, width: bw, height: bh } = tracked;
      const cosA = Math.cos(body.angle);
      const sinA = Math.sin(body.angle);
      const cellHeight = Math.max(16, bh / SAMPLE_OFFSETS.length);

      let submergedSum = 0;
      let surfaceCrossSampleCount = 0;

      for (let ix = 0; ix < SAMPLE_OFFSETS.length; ix++) {
        for (let iy = 0; iy < SAMPLE_OFFSETS.length; iy++) {
          const lx = SAMPLE_OFFSETS[ix] * bw;
          const ly = SAMPLE_OFFSETS[iy] * bh;

          // Transform local sample point to world space
          const px = body.position.x + lx * cosA - ly * sinA;
          const py = body.position.y + lx * sinA + ly * cosA;

          const waterY = this.water.getWaterY(px);
          const depth = (py - waterY) / cellHeight + 0.5;

          if (depth > 0) {
            const clampedDepth = Math.min(1, depth);
            submergedSum += clampedDepth;
            if (clampedDepth < 0.92) {
              surfaceCrossSampleCount++;
            }

            if (effectiveGravity > 0.00001) {
              // Exact Archimedes upward buoyancy per sample cell -> naturally induces wave rocking torque!
              const buoyancyRatio = WATER_DENSITY / config.buoyancyDensity;
              const upwardForce =
                -(body.mass / numSamples) * effectiveGravity * buoyancyRatio * clampedDepth;

              // Wave slope & local surface motion gently carry floating objects horizontally
              const slope = this.water.getSurfaceSlope(px);
              const waveSurfVel = this.water.getSurfaceVelocity(px);
              const horizontalPush =
                (body.mass / numSamples) *
                (slope * 0.00155 + waveSurfVel * 0.00004) *
                clampedDepth;

              Matter.Body.applyForce(body, { x: px, y: py }, {
                x: horizontalPush,
                y: upwardForce,
              });
            }
          }
        }
      }

      const submergedRatio = submergedSum / numSamples;
      const prevSubmerged = tracked.submergedRatio;
      tracked.prevSubmergedRatio = prevSubmerged;
      tracked.submergedRatio = submergedRatio;

      // Hydrodynamic drag & natural self-righting torque when in water
      if (submergedRatio > 0.01) {
        const vx = body.velocity.x;
        const vy = body.velocity.y;
        const speed = Math.hypot(vx, vy);

        // Heavy items get extra vertical water drag so they sink gracefully and slowly!
        const verticalViscous = config.isHeavy ? 0.085 : 0.052;
        const horizontalViscous = config.isHeavy ? 0.048 : 0.036;
        const quadDrag = 0.0038 * speed;

        const nextVx = vx * Math.max(0.75, 1 - (horizontalViscous + quadDrag) * submergedRatio);
        const nextVy = vy * Math.max(0.72, 1 - (verticalViscous + quadDrag * 1.15) * submergedRatio);

        Matter.Body.setVelocity(body, { x: nextVx, y: nextVy });

        // Angular hydrodynamic damping
        const angDamping = Math.max(0.78, 1 - 0.11 * submergedRatio);
        Matter.Body.setAngularVelocity(body, body.angularVelocity * angDamping);

        // Gentle self-righting keel torque when floating (strongest on the Contact Us buoy, subtle on cards)
        if (this.draggingBodyId !== config.id) {
          const normalizedAngle = Math.atan2(Math.sin(body.angle), Math.cos(body.angle));
          const rightingStrength =
            config.kind === 'buoy'
              ? 0.014
              : config.kind === 'project'
                ? 0.0042
                : 0.0018;
          if (Math.abs(normalizedAngle) > 0.015) {
            Matter.Body.setAngularVelocity(
              body,
              body.angularVelocity - normalizedAngle * rightingStrength * submergedRatio
            );
          }
        }
      }

      // Soft deflector keeps floating cards from getting trapped behind the left frosted control panel
      if (this.width >= 960 && this.draggingBodyId !== config.id) {
        const panelSafeX = 286 + bw * 0.46;
        const panelTop = this.height * 0.5 - 230;
        const panelBottom = this.height * 0.5 + 230;
        if (
          body.position.x < panelSafeX &&
          body.position.y > panelTop - bh * 0.35 &&
          body.position.y < panelBottom + bh * 0.35
        ) {
          const penetration = (panelSafeX - body.position.x) / Math.max(120, panelSafeX);
          Matter.Body.applyForce(body, body.position, {
            x: body.mass * (0.00055 + penetration * 0.0018),
            y: 0,
          });
        }
      }

      // Keep heavy sunken pills gently clear of the bottom-right audio pill
      if (this.draggingBodyId !== config.id && body.position.y > this.height - 78) {
        const audioSafeLeft = this.width - 186 - bw * 0.48;
        if (body.position.x > audioSafeLeft) {
          Matter.Body.applyForce(body, body.position, {
            x: -body.mass * 0.0008,
            y: 0,
          });
        }
      }

      // Waterline crossing & splash detection
      const enteredWater = prevSubmerged < 0.08 && submergedRatio >= 0.08;
      const exitedWater = prevSubmerged >= 0.28 && submergedRatio < 0.08;
      const speed = Math.hypot(body.velocity.x, body.velocity.y);

      if ((enteredWater || exitedWater) && speed > 1.35 && nowMs - tracked.lastSplashMs > 120) {
        tracked.lastSplashMs = nowMs;
        const directionSign = enteredWater ? 1 : -0.65;
        const massFactor = Math.min(1.6, Math.sqrt(Math.max(0.6, body.mass * 0.08)));
        const impactVel = Math.min(34, speed * 1.65 * massFactor) * directionSign;

        this.water.splash(body.position.x, impactVel, bw * 0.95, true, enteredWater ? 1.15 : 0.7);

        if (enteredWater) {
          const bubbleCount = Math.min(18, Math.floor(4 + speed * 0.9 * (config.isHeavy ? 1.4 : 1)));
          this.water.spawnBubbleBurst(body.position.x, body.position.y + bh * 0.25, bubbleCount, bw * 0.75);
        }

        const audioIntensity = Math.min(1, (speed / 15) * massFactor * (enteredWater ? 1 : 0.55));
        if (audioIntensity > 0.1) {
          this.audio.playSplash(audioIntensity, Boolean(config.isHeavy));
        }
      } else if (
        submergedRatio > 0.06 &&
        submergedRatio < 0.95 &&
        surfaceCrossSampleCount > 0 &&
        speed > 2.3
      ) {
        // Continuous lively surface wake when dragging/skimming items across the waterline
        const wakeVel = Math.max(-10, Math.min(10, body.velocity.y * 0.42 + (Math.random() - 0.5) * 1.8));
        this.water.splash(body.position.x, wakeVel, bw * 0.7, speed > 5.5, 0.35);

        tracked.wakeBubbleCooldown -= dtSeconds;
        if (tracked.wakeBubbleCooldown <= 0 && speed > 3.2) {
          tracked.wakeBubbleCooldown = 0.09;
          this.water.spawnBubbleBurst(body.position.x, body.position.y + bh * 0.2, 2, bw * 0.5);
        }
      } else if (config.isHeavy && submergedRatio > 0.7 && body.velocity.y > 0.65) {
        // Slowly sinking heavy items emit a delicate trail of bubbles on their descent!
        tracked.wakeBubbleCooldown -= dtSeconds;
        if (tracked.wakeBubbleCooldown <= 0) {
          tracked.wakeBubbleCooldown = 0.14;
          this.water.spawnBubbleBurst(body.position.x, body.position.y - bh * 0.2, 1, bw * 0.55);
        }
      }
    }
  }

  public getSnapshots(): BodySnapshot[] {
    const out: BodySnapshot[] = [];
    for (const tracked of this.trackedBodies.values()) {
      out.push({
        id: tracked.config.id,
        x: tracked.body.position.x,
        y: tracked.body.position.y,
        angle: tracked.body.angle,
        width: tracked.width,
        height: tracked.height,
        submergedRatio: tracked.submergedRatio,
        isDragging: this.draggingBodyId === tracked.config.id,
      });
    }
    return out;
  }

  public dispose(): void {
    window.removeEventListener('blur', this.handleWindowBlur);
    window.removeEventListener('mouseup', this.handleWindowMouseUp);
    Matter.Events.off(this.mouseConstraint, 'startdrag');
    Matter.Events.off(this.mouseConstraint, 'enddrag');
    Matter.World.clear(this.engine.world, false);
    Matter.Engine.clear(this.engine);
  }
}
