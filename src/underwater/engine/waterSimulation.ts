import { SeaEnvironment } from './seaEnvironment';

export interface SplashDroplet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
  isMist: boolean;
}

export interface Bubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  wobblePhase: number;
  wobbleSpeed: number;
  wobbleAmp: number;
  alpha: number;
  layer: 'back' | 'front';
}

export interface SurfacePopRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

export interface WaterSimulationOptions {
  width: number;
  height: number;
  waterLevelPercent: number;
  bubblesEnabled: boolean;
  onBubblePop?: () => void;
}

interface SpringColumn {
  /** Vertical displacement relative to baseWaterY (positive = down, negative = up) */
  y: number;
  /** Vertical velocity */
  vy: number;
}

const COLUMN_COUNT = 156;
const SPRING_TENSION = 0.024;
const SPRING_DAMPING = 0.025;
const WAVE_SPREAD = 0.24;
const PROPAGATION_PASSES = 6;

export class WaterSimulation {
  public width: number;
  public height: number;
  public targetWaterLevelPercent: number;
  public currentWaterLevelPercent: number;
  public bubblesEnabled: boolean;

  private columns: SpringColumn[] = [];
  private leftDeltas: Float32Array = new Float32Array(COLUMN_COUNT);
  private rightDeltas: Float32Array = new Float32Array(COLUMN_COUNT);

  private droplets: SplashDroplet[] = [];
  private bubbles: Bubble[] = [];
  private popRings: SurfacePopRing[] = [];
  private sea: SeaEnvironment;

  private time = 0;
  private waveDirectionToggle: 1 | -1 = 1;
  private ambientBubbleTimer = 0;
  private onBubblePop?: () => void;

  constructor(options: WaterSimulationOptions) {
    this.width = Math.max(1, options.width);
    this.height = Math.max(1, options.height);
    this.targetWaterLevelPercent = options.waterLevelPercent;
    this.currentWaterLevelPercent = options.waterLevelPercent;
    this.bubblesEnabled = options.bubblesEnabled;
    this.onBubblePop = options.onBubblePop;

    for (let i = 0; i < COLUMN_COUNT; i++) {
      this.columns.push({ y: 0, vy: 0 });
    }

    this.sea = new SeaEnvironment(this.width, this.height);
    this.seedInitialBubbles();
  }

  public resize(width: number, height: number): void {
    const prevW = this.width;
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.sea.resize(this.width, this.height);

    // Compressing or expanding the browser window sends an edge wave from the right wall
    const deltaW = this.width - prevW;
    if (Math.abs(deltaW) > 2) {
      const impulse = Math.max(-22, Math.min(22, deltaW * 0.45));
      this.splash(this.width * 0.94, impulse, this.width * 0.14, Math.abs(deltaW) > 18, 0.5);
      this.sea.addCurrent(-deltaW * 0.025);
    }
  }

  public setWaterLevelPercent(percent: number): void {
    this.targetWaterLevelPercent = Math.max(12, Math.min(82, percent));
  }

  public setBubblesEnabled(enabled: boolean): void {
    this.bubblesEnabled = enabled;
  }

  /** Equilibrium Y pixel coordinate of the water surface from top of viewport */
  public getBaseWaterY(): number {
    return this.height * (1 - this.currentWaterLevelPercent / 100);
  }

  private getColumnSpacing(): number {
    return this.width / (COLUMN_COUNT - 1);
  }

  /** Exact interpolated Y coordinate of the animated water surface at horizontal x */
  public getWaterY(x: number): number {
    const base = this.getBaseWaterY();
    const clampedX = Math.max(0, Math.min(this.width, x));
    const exactIndex = (clampedX / this.width) * (COLUMN_COUNT - 1);
    const i0 = Math.floor(exactIndex);
    const i1 = Math.min(COLUMN_COUNT - 1, i0 + 1);
    const frac = exactIndex - i0;
    const displacement = this.columns[i0].y * (1 - frac) + this.columns[i1].y * frac;
    return base + displacement;
  }

  /** Local surface slope dy/dx at x */
  public getSurfaceSlope(x: number): number {
    const spacing = this.getColumnSpacing();
    const exactIndex = (Math.max(0, Math.min(this.width, x)) / this.width) * (COLUMN_COUNT - 1);
    const i0 = Math.max(0, Math.min(COLUMN_COUNT - 2, Math.floor(exactIndex)));
    return (this.columns[i0 + 1].y - this.columns[i0].y) / Math.max(1, spacing);
  }

  /** Local vertical surface velocity at x */
  public getSurfaceVelocity(x: number): number {
    const exactIndex = (Math.max(0, Math.min(this.width, x)) / this.width) * (COLUMN_COUNT - 1);
    const i = Math.max(0, Math.min(COLUMN_COUNT - 1, Math.round(exactIndex)));
    return this.columns[i].vy;
  }

  /**
   * Disturb the water surface at x with a smooth Gaussian profile and optional splash droplets.
   */
  public splash(
    x: number,
    velocity: number,
    impactWidth = 80,
    spawnDroplets = true,
    dropletBoost = 1
  ): void {
    const spacing = this.getColumnSpacing();
    const centerIndex = (x / this.width) * (COLUMN_COUNT - 1);
    const radiusCols = Math.max(2, Math.ceil((impactWidth * 0.65) / Math.max(1, spacing)));
    const clampedVel = Math.max(-44, Math.min(44, velocity));

    const start = Math.max(0, Math.floor(centerIndex - radiusCols));
    const end = Math.min(COLUMN_COUNT - 1, Math.ceil(centerIndex + radiusCols));

    for (let i = start; i <= end; i++) {
      const dist = (i - centerIndex) / radiusCols;
      const weight = Math.exp(-dist * dist * 2.6);
      this.columns[i].vy += clampedVel * weight;
    }

    const magnitude = Math.abs(clampedVel);
    if (magnitude > 2.4) {
      this.sea.disturbAt(x, this.getWaterY(x) + 60, Math.min(1.6, magnitude * 0.08));
    }
    if (spawnDroplets && magnitude > 2.2) {
      const surfaceY = this.getWaterY(x);
      const count = Math.min(34, Math.floor(magnitude * 1.45 * dropletBoost));
      for (let i = 0; i < count; i++) {
        const isMist = Math.random() < 0.38;
        const spreadX = (Math.random() - 0.5) * Math.min(impactWidth * 1.15, 160);
        const angleSpread = (Math.random() - 0.5) * 1.4;
        const speed = (2.8 + Math.random() * 0.58 * magnitude) * (isMist ? 1.18 : 0.92);
        this.droplets.push({
          x: x + spreadX,
          y: surfaceY - 2 - Math.random() * 6,
          vx: Math.sin(angleSpread) * speed * 0.82,
          vy: -Math.abs(Math.cos(angleSpread)) * speed * (0.9 + Math.random() * 0.55),
          radius: isMist ? 1.1 + Math.random() * 1.9 : 2.1 + Math.random() * 3.8,
          alpha: isMist ? 0.55 + Math.random() * 0.35 : 0.78 + Math.random() * 0.22,
          life: 0,
          maxLife: isMist ? 0.45 + Math.random() * 0.4 : 0.8 + Math.random() * 0.65,
          isMist,
        });
      }

      // Cap total droplets for consistent 60fps
      if (this.droplets.length > 260) {
        this.droplets.splice(0, this.droplets.length - 260);
      }
    }
  }

  /**
   * Spawn a burst of underwater bubbles (e.g., when an object plunges into water).
   */
  public spawnBubbleBurst(x: number, y: number, count: number, spread = 48): void {
    if (!this.bubblesEnabled) return;
    const waterY = this.getWaterY(x);
    const safeY = Math.max(waterY + 12, Math.min(this.height - 8, y));

    for (let i = 0; i < count; i++) {
      const radius = 1.8 + Math.random() * 5.8;
      this.bubbles.push({
        x: x + (Math.random() - 0.5) * spread,
        y: safeY + (Math.random() - 0.5) * 26,
        vx: (Math.random() - 0.5) * 2.2,
        vy: -0.5 - Math.random() * 1.5,
        radius,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleSpeed: 2.2 + Math.random() * 3.0,
        wobbleAmp: 0.35 + Math.random() * 0.85,
        alpha: 0.36 + Math.random() * 0.46,
        layer: Math.random() < 0.38 ? 'back' : 'front',
      });
    }

    if (this.bubbles.length > 150) {
      this.bubbles.splice(0, this.bubbles.length - 150);
    }
  }

  /**
   * Launch a dramatic rolling soliton wave across the tank.
   */
  public sendWave(explicitDir?: 1 | -1): 1 | -1 {
    const dir = explicitDir ?? this.waveDirectionToggle;
    this.waveDirectionToggle = dir === 1 ? -1 : 1;

    const startX = dir === 1 ? this.width * 0.06 : this.width * 0.94;
    const secondaryX = dir === 1 ? this.width * 0.14 : this.width * 0.86;

    // Sharp downward trough followed by tall upward crest creates a directional traveling swell
    this.splash(startX, -34, this.width * 0.18, true, 0.9);
    this.splash(secondaryX, 24, this.width * 0.14, false);
    this.spawnBubbleBurst(startX, this.getBaseWaterY() + 65, 16, 120);
    this.sea.addCurrent(dir * 1.65);

    return dir;
  }

  /**
   * Violent sloshing impulse across the entire tank for 'Shake Tank'.
   */
  public shakeTank(): void {
    this.splash(this.width * 0.08, -32, this.width * 0.2, true, 0.85);
    this.splash(this.width * 0.92, 32, this.width * 0.2, true, 0.85);
    this.splash(this.width * 0.5, -24, this.width * 0.22, true, 0.75);
    this.sea.addCurrent((Math.random() < 0.5 ? -1 : 1) * 1.9);
    this.sea.disturbAt(this.width * 0.5, this.getBaseWaterY() + 90, 1.5);

    for (let i = 0; i < 4; i++) {
      const bx = this.width * (0.18 + i * 0.22);
      this.spawnBubbleBurst(bx, this.height - 24, 9, 95);
    }
  }

  /**
   * Slosh the water smoothly in response to dragging/shaking the OS browser window
   * (or tilting a mobile device). Uses Newton's 1st law inertia: accelerating the
   * window right piles water UP on the left wall and pushes it DOWN on the right wall.
   */
  public applyWindowSlosh(ax: number, ay: number, winVx: number, winVy: number): void {
    const horizForce = Math.max(-42, Math.min(42, ax * 0.85 + winVx * 0.24));
    const vertForce = Math.max(-36, Math.min(36, ay * 0.65 + winVy * 0.14));

    // Apply tilting inertia profile across every spring column
    for (let i = 0; i < COLUMN_COUNT; i++) {
      const u = i / (COLUMN_COUNT - 1); // 0 = left wall, 1 = right wall
      const tilt = (u - 0.5) * 2; // -1 on left, +1 on right
      // Positive horizForce (window moves right) => left rises (negative vy), right dips (positive vy)
      const edgeAmplify = 0.55 + Math.abs(tilt) * 0.85;
      this.columns[i].vy += tilt * horizForce * 0.42 * edgeAmplify;

      if (Math.abs(vertForce) > 0.6) {
        const ripple = Math.sin(u * Math.PI * 5 + this.time * 9) * 0.45 + 0.55;
        this.columns[i].vy += vertForce * 0.26 * ripple;
      }
    }

    // Push kelp, sea fans, fish, and marine snow opposite to window movement
    this.sea.addCurrent(-horizForce * 0.055);

    const energy = Math.hypot(horizForce, vertForce);
    if (energy > 11) {
      const splashX = horizForce > 0 ? this.width * 0.08 : this.width * 0.92;
      this.splash(splashX, -Math.min(26, energy * 0.95), this.width * 0.14, true, 0.72);
      this.spawnBubbleBurst(splashX, this.getBaseWaterY() + 65, Math.min(12, Math.floor(energy * 0.45)), 95);
      this.sea.disturbAt(this.width * 0.5, this.getBaseWaterY() + 100, Math.min(1.4, energy * 0.05));
    }
  }

  private seedInitialBubbles(): void {
    if (!this.bubblesEnabled) return;
    const baseWaterY = this.getBaseWaterY();
    for (let i = 0; i < 28; i++) {
      const y = baseWaterY + 24 + Math.random() * Math.max(40, this.height - baseWaterY - 34);
      this.bubbles.push({
        x: Math.random() * this.width,
        y,
        vx: 0,
        vy: -(0.6 + Math.random() * 1.1),
        radius: 1.8 + Math.random() * 5.2,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleSpeed: 1.8 + Math.random() * 2.4,
        wobbleAmp: 0.3 + Math.random() * 0.65,
        alpha: 0.28 + Math.random() * 0.42,
        layer: Math.random() < 0.45 ? 'back' : 'front',
      });
    }
  }

  /**
   * Advance the water simulation by dt seconds (clamped for tab-switch safety).
   */
  public update(dtSeconds: number, gravityScale = 1): void {
    const dt = Math.min(0.05, Math.max(0.001, dtSeconds));
    const stepScale = dt * 60;
    this.time += dt;

    // Smoothly approach target water level
    const levelDiff = this.targetWaterLevelPercent - this.currentWaterLevelPercent;
    if (Math.abs(levelDiff) > 0.01) {
      const prevY = this.getBaseWaterY();
      this.currentWaterLevelPercent += levelDiff * Math.min(1, dt * 6.5);
      const nextY = this.getBaseWaterY();
      const deltaY = nextY - prevY;
      // Inject gentle counter-velocity so rapid level changes create natural slosh
      for (let i = 0; i < COLUMN_COUNT; i++) {
        this.columns[i].y -= deltaY * 0.35;
      }
    }

    // Subtle organic ambient ocean breathing / micro-swell
    const swellPhase = this.time * 1.45;
    for (let i = 0; i < COLUMN_COUNT; i++) {
      const col = this.columns[i];
      const u = i / (COLUMN_COUNT - 1);
      const ambientTarget =
        Math.sin(u * Math.PI * 4.0 + swellPhase) * 2.2 +
        Math.sin(u * Math.PI * 8.5 - this.time * 2.1) * 0.95;

      const force = -SPRING_TENSION * (col.y - ambientTarget) - SPRING_DAMPING * col.vy;
      col.vy += force * stepScale;
      col.y += col.vy * stepScale;
    }

    // Multi-pass neighbor wave propagation
    const spreadFactor = WAVE_SPREAD * Math.min(1.25, stepScale);
    for (let pass = 0; pass < PROPAGATION_PASSES; pass++) {
      for (let i = 0; i < COLUMN_COUNT; i++) {
        if (i > 0) {
          this.leftDeltas[i] = spreadFactor * (this.columns[i].y - this.columns[i - 1].y);
          this.columns[i - 1].vy += this.leftDeltas[i];
        }
        if (i < COLUMN_COUNT - 1) {
          this.rightDeltas[i] = spreadFactor * (this.columns[i].y - this.columns[i + 1].y);
          this.columns[i + 1].vy += this.rightDeltas[i];
        }
      }
      for (let i = 0; i < COLUMN_COUNT; i++) {
        if (i > 0) {
          this.columns[i - 1].y += this.leftDeltas[i];
        }
        if (i < COLUMN_COUNT - 1) {
          this.columns[i + 1].y += this.rightDeltas[i];
        }
      }
    }

    // Clamp extreme displacements so waves stay graceful even on rapid shakes
    const maxDisplacement = Math.min(this.height * 0.24, 175);
    for (let i = 0; i < COLUMN_COUNT; i++) {
      if (this.columns[i].y > maxDisplacement) {
        this.columns[i].y = maxDisplacement;
        this.columns[i].vy *= -0.25;
      } else if (this.columns[i].y < -maxDisplacement) {
        this.columns[i].y = -maxDisplacement;
        this.columns[i].vy *= -0.25;
      }
    }

    // Update splash droplets
    const dropGravity = Math.max(0.18, gravityScale) * 0.44;
    for (let i = this.droplets.length - 1; i >= 0; i--) {
      const d = this.droplets[i];
      d.life += dt;
      d.vy += dropGravity * stepScale;
      d.vx *= Math.pow(0.992, stepScale);
      d.x += d.vx * stepScale;
      d.y += d.vy * stepScale;

      const surfaceY = this.getWaterY(d.x);
      if (d.vy > 0 && d.y >= surfaceY) {
        // Re-entry micro-ripple for larger droplets
        if (!d.isMist && d.radius > 2.5) {
          this.splash(d.x, Math.min(5.5, d.vy * 0.26), 18, false);
        }
        this.droplets.splice(i, 1);
        continue;
      }

      if (d.life >= d.maxLife || d.x < -20 || d.x > this.width + 20) {
        this.droplets.splice(i, 1);
      }
    }

    // Spawn ambient rising bubbles from tank floor
    if (this.bubblesEnabled) {
      this.ambientBubbleTimer += dt;
      const waterDepth = this.height - this.getBaseWaterY();
      if (this.ambientBubbleTimer > 0.16 && this.bubbles.length < 75 && waterDepth > 50) {
        this.ambientBubbleTimer = 0;
        const radius = 1.6 + Math.random() * 5.4;
        this.bubbles.push({
          x: 24 + Math.random() * Math.max(10, this.width - 48),
          y: this.height - 6 - Math.random() * 14,
          vx: (Math.random() - 0.5) * 0.35,
          vy: -(0.55 + radius * 0.18 + Math.random() * 0.55),
          radius,
          wobblePhase: Math.random() * Math.PI * 2,
          wobbleSpeed: 1.7 + Math.random() * 2.5,
          wobbleAmp: 0.28 + Math.random() * 0.72,
          alpha: 0.28 + Math.random() * 0.44,
          layer: Math.random() < 0.42 ? 'back' : 'front',
        });
      }
    }

    // Update rising bubbles
    const buoyancyFactor = Math.max(0.35, Math.min(1.6, gravityScale === 0 ? 0.35 : gravityScale));
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.wobblePhase += b.wobbleSpeed * dt;
      // Gently approach terminal rising speed
      const terminalVy = -(0.65 + b.radius * 0.24) * buoyancyFactor;
      b.vy += (terminalVy - b.vy) * 0.04 * stepScale;
      b.vx *= Math.pow(0.95, stepScale);
      b.x += (b.vx + Math.sin(b.wobblePhase) * b.wobbleAmp) * stepScale;
      b.y += b.vy * stepScale;

      if (!this.bubblesEnabled) {
        b.alpha -= dt * 1.4;
        if (b.alpha <= 0.02) {
          this.bubbles.splice(i, 1);
          continue;
        }
      }

      const surfaceY = this.getWaterY(b.x);
      if (b.y - b.radius <= surfaceY + 2) {
        if (b.radius > 2.4 && b.alpha > 0.2) {
          this.popRings.push({
            x: b.x,
            y: surfaceY + 1,
            radius: b.radius * 0.8,
            maxRadius: b.radius * 3.4 + 4,
            alpha: 0.55,
          });
          if (b.radius > 4.2 && this.onBubblePop) {
            this.onBubblePop();
          }
        }
        this.bubbles.splice(i, 1);
      }
    }

    // Update surface pop rings
    for (let i = this.popRings.length - 1; i >= 0; i--) {
      const ring = this.popRings[i];
      ring.radius += (ring.maxRadius - ring.radius) * Math.min(1, dt * 8.5);
      ring.alpha -= dt * 1.65;
      if (ring.alpha <= 0.01) {
        this.popRings.splice(i, 1);
      }
    }

    // Update seabed kelp, fish school, jellyfish, and marine snow
    this.sea.update(dt, (x) => this.getWaterY(x));
  }

  /**
   * Trace the smooth spring-wave surface curve onto a CanvasRenderingContext2D.
   */
  private traceWaveCurve(
    ctx: CanvasRenderingContext2D,
    yOffset = 0,
    phaseShiftCols = 0,
    ampScale = 1
  ): void {
    const base = this.getBaseWaterY() + yOffset;
    const spacing = this.getColumnSpacing();

    const getY = (idx: number) => {
      const shifted = Math.max(0, Math.min(COLUMN_COUNT - 1, idx + phaseShiftCols));
      return base + this.columns[shifted].y * ampScale;
    };

    ctx.moveTo(0, getY(0));
    for (let i = 0; i < COLUMN_COUNT - 1; i++) {
      const x0 = i * spacing;
      const y0 = getY(i);
      const x1 = (i + 1) * spacing;
      const y1 = getY(i + 1);
      const midX = (x0 + x1) * 0.5;
      const midY = (y0 + y1) * 0.5;
      ctx.quadraticCurveTo(x0, y0, midX, midY);
    }
    ctx.lineTo(this.width, getY(COLUMN_COUNT - 1));
  }

  /**
   * BACK LAYER: Rendered BEHIND interactive DOM cards/pills/buoy.
   * Creates deep volumetric water, rear parallax wave ridge, animated god-rays/caustics, and far bubbles.
   */
  public renderBack(ctx: CanvasRenderingContext2D): void {
    ctx.clearRect(0, 0, this.width, this.height);
    const baseWaterY = this.getBaseWaterY();

    // 1. Rear parallax wave body (slightly higher/shifted for 3D depth)
    ctx.save();
    ctx.beginPath();
    this.traceWaveCurve(ctx, -9, -3, 0.72);
    ctx.lineTo(this.width, this.height);
    ctx.lineTo(0, this.height);
    ctx.closePath();

    const rearGrad = ctx.createLinearGradient(0, baseWaterY - 24, 0, this.height);
    rearGrad.addColorStop(0, 'rgba(34, 211, 238, 0.24)');
    rearGrad.addColorStop(0.28, 'rgba(14, 116, 144, 0.42)');
    rearGrad.addColorStop(0.72, 'rgba(8, 47, 73, 0.68)');
    rearGrad.addColorStop(1, 'rgba(3, 15, 32, 0.88)');
    ctx.fillStyle = rearGrad;
    ctx.fill();

    // Clip underwater volumetric god-rays inside rear wave silhouette
    ctx.clip();

    // 2. Volumetric sunlit underwater light rays (god rays) dancing with surface waves
    ctx.globalCompositeOperation = 'screen';
    const rayCount = 8;
    for (let i = 0; i < rayCount; i++) {
      const ratio = (i + 0.5) / rayCount;
      const anchorX =
        this.width * ratio + Math.sin(this.time * 0.55 + i * 1.37) * (this.width * 0.045);
      const surfaceDisp = this.getWaterY(anchorX) - baseWaterY;
      const topWidth = 34 + (i % 3) * 26 + Math.abs(surfaceDisp) * 0.45;
      const spreadBottom = topWidth * 3.1;
      const slant = 90 + Math.sin(this.time * 0.35 + i) * 32;
      const shimmer = 0.055 + 0.035 * Math.sin(this.time * 1.3 + i * 2.1);

      const rayGrad = ctx.createLinearGradient(anchorX, baseWaterY - 12, anchorX + slant, this.height);
      rayGrad.addColorStop(0, `rgba(125, 211, 252, ${shimmer * 1.45})`);
      rayGrad.addColorStop(0.45, `rgba(56, 189, 248, ${shimmer * 0.65})`);
      rayGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');

      ctx.beginPath();
      ctx.moveTo(anchorX - topWidth * 0.5, baseWaterY - 24);
      ctx.lineTo(anchorX + topWidth * 0.5, baseWaterY - 24);
      ctx.lineTo(anchorX + slant + spreadBottom * 0.5, this.height);
      ctx.lineTo(anchorX + slant - spreadBottom * 0.5, this.height);
      ctx.closePath();
      ctx.fillStyle = rayGrad;
      ctx.fill();
    }

    // 3. Soft seabed caustic glow bands along the bottom
    const seabedY = this.height - 6;
    for (let i = 0; i < 6; i++) {
      const cx =
        ((i + 0.5) / 6) * this.width + Math.sin(this.time * 0.9 + i * 1.7) * 55;
      const rx = 95 + Math.sin(this.time * 1.4 + i) * 28;
      const glow = ctx.createRadialGradient(cx, seabedY, 6, cx, seabedY, rx);
      glow.addColorStop(0, 'rgba(103, 232, 249, 0.14)');
      glow.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(cx, seabedY, rx, 24, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Underwater corals, swaying kelp, reef fish school, jellyfish & marine snow
    ctx.globalCompositeOperation = 'source-over';
    this.sea.render(ctx, (x) => this.getWaterY(x));
    ctx.restore();

    // Subtle specular crest on rear parallax wave
    ctx.save();
    ctx.beginPath();
    this.traceWaveCurve(ctx, -9, -3, 0.72);
    ctx.strokeStyle = 'rgba(165, 243, 252, 0.24)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // 4. Back-layer rising bubbles
    this.renderBubbles(ctx, 'back');
  }

  /**
   * FRONT LAYER: Rendered IN FRONT OF interactive DOM cards/pills/buoy (pointer-events: none).
   * Gives translucent aquatic refraction over submerged portions, glowing meniscus/foam, bubbles, and splashes!
   */
  public renderFront(ctx: CanvasRenderingContext2D): void {
    ctx.clearRect(0, 0, this.width, this.height);
    const baseWaterY = this.getBaseWaterY();

    // 1. Translucent foreground water body (tints & refracts submerged parts of cards!)
    ctx.save();
    ctx.beginPath();
    this.traceWaveCurve(ctx, 0, 0, 1);
    ctx.lineTo(this.width, this.height);
    ctx.lineTo(0, this.height);
    ctx.closePath();

    const frontGrad = ctx.createLinearGradient(0, baseWaterY - 20, 0, this.height);
    frontGrad.addColorStop(0, 'rgba(34, 211, 238, 0.24)');
    frontGrad.addColorStop(0.14, 'rgba(14, 165, 233, 0.28)');
    frontGrad.addColorStop(0.55, 'rgba(3, 105, 161, 0.38)');
    frontGrad.addColorStop(1, 'rgba(4, 22, 48, 0.56)');
    ctx.fillStyle = frontGrad;
    ctx.fill();

    // Clip surface caustic shimmer ribbons just below waterline
    ctx.clip();
    ctx.globalCompositeOperation = 'screen';

    for (let band = 0; band < 2; band++) {
      ctx.beginPath();
      const offset = 12 + band * 16;
      const spacing = this.getColumnSpacing();
      for (let i = 0; i < COLUMN_COUNT; i++) {
        const x = i * spacing;
        const waveY = baseWaterY + this.columns[i].y;
        const ripple =
          Math.sin(i * 0.22 + this.time * (2.2 + band * 0.7) + band * 2.1) * (3.5 + band * 2);
        const y = waveY + offset + ripple;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle =
        band === 0 ? 'rgba(165, 243, 252, 0.16)' : 'rgba(103, 232, 249, 0.09)';
      ctx.lineWidth = band === 0 ? 5 : 9;
      ctx.stroke();
    }
    ctx.restore();

    // 2. Glowing luminous meniscus & dynamic foam highlight along front wave crest
    ctx.save();
    // Outer soft cyan glow
    ctx.beginPath();
    this.traceWaveCurve(ctx, 0, 0, 1);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Crisp bright surface meniscus
    ctx.beginPath();
    this.traceWaveCurve(ctx, 0, 0, 1);
    ctx.strokeStyle = 'rgba(224, 247, 255, 0.88)';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Dynamic energetic foam highlights on active wave peaks / fast ripples
    const spacing = this.getColumnSpacing();
    for (let i = 1; i < COLUMN_COUNT - 1; i++) {
      const col = this.columns[i];
      const energy = Math.abs(col.vy) + Math.abs(col.y) * 0.08;
      if (energy > 3.2) {
        const x = i * spacing;
        const y = baseWaterY + col.y;
        const foamAlpha = Math.min(0.82, (energy - 3.2) * 0.09);
        ctx.fillStyle = `rgba(240, 253, 255, ${foamAlpha})`;
        ctx.beginPath();
        ctx.ellipse(x, y + 1, spacing * 0.75, 1.8 + Math.min(3.2, energy * 0.16), 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 3. Surface pop rings from bursting bubbles
    ctx.save();
    for (const ring of this.popRings) {
      ctx.beginPath();
      ctx.ellipse(ring.x, ring.y, ring.radius, ring.radius * 0.32, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(224, 247, 255, ${ring.alpha})`;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }
    ctx.restore();

    // 4. Front-layer rising bubbles
    this.renderBubbles(ctx, 'front');

    // 5. Ballistic splash droplets & spray mist
    ctx.save();
    for (const d of this.droplets) {
      const lifeProgress = d.life / d.maxLife;
      const fade = Math.max(0, 1 - lifeProgress * lifeProgress);
      const alpha = d.alpha * fade;

      if (d.isMist) {
        ctx.fillStyle = `rgba(224, 247, 255, ${alpha * 0.7})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Motion-stretched droplet with specular highlight
        const speed = Math.hypot(d.vx, d.vy);
        const angle = Math.atan2(d.vy, d.vx);
        const stretch = 1 + Math.min(1.6, speed * 0.085);

        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(angle);

        const grad = ctx.createRadialGradient(-d.radius * 0.25, -d.radius * 0.25, 0.3, 0, 0, d.radius * stretch);
        grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
        grad.addColorStop(0.55, `rgba(165, 243, 252, ${alpha * 0.85})`);
        grad.addColorStop(1, `rgba(14, 165, 233, ${alpha * 0.45})`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, 0, d.radius * stretch, d.radius * 0.86, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  private renderBubbles(ctx: CanvasRenderingContext2D, layer: 'back' | 'front'): void {
    ctx.save();
    for (const b of this.bubbles) {
      if (b.layer !== layer) continue;
      const a = layer === 'back' ? b.alpha * 0.65 : b.alpha;

      // Translucent bubble shell
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(186, 230, 253, ${a * 0.16})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(224, 247, 255, ${a * 0.72})`;
      ctx.lineWidth = layer === 'front' ? 1.15 : 0.85;
      ctx.stroke();

      // Specular crescent highlight
      if (b.radius > 2.2) {
        ctx.beginPath();
        ctx.arc(
          b.x - b.radius * 0.32,
          b.y - b.radius * 0.32,
          b.radius * 0.28,
          0,
          Math.PI * 2
        );
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.92, a * 1.15)})`;
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
