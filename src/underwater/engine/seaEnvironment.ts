/**
 * Procedural underwater seabed environment:
 * - Sculpted two-layer reef & sand seabed
 * - Recursive branching staghorn / sea-fan corals & tube coral clusters
 * - Current-reactive swaying kelp & seagrass fronds
 * - Subtle school of sleek reef fish (darting away from disturbances)
 * - Gentle deep-water translucent jellyfish & suspended marine snow
 */

interface CoralBranch {
  angle: number;
  length: number;
  thickness: number;
  children: CoralBranch[];
}

interface CoralCluster {
  xRatio: number;
  baseOffsetY: number;
  scale: number;
  kind: 'staghorn' | 'fan' | 'tubes' | 'mound';
  color: string;
  highlight: string;
  layer: 'far' | 'near';
  phase: number;
  rootBranch?: CoralBranch;
  tubes?: { dx: number; h: number; w: number; tilt: number }[];
  moundR?: number;
}

interface KelpStrand {
  xRatio: number;
  height: number;
  segments: number;
  width: number;
  phase: number;
  speed: number;
  color: string;
  layer: 'far' | 'near';
  hasLeaves: boolean;
}

interface ReefFish {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  swimPhase: number;
  speedBase: number;
  depthBias: number;
  schoolOffset: number;
}

interface Jellyfish {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  pulsePhase: number;
  pulseSpeed: number;
  tint: string;
}

interface MarineSpeck {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  driftPhase: number;
  speed: number;
}

// Deterministic pseudo-random generator so the reef layout looks composed & stable
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildBranchTree(
  rand: () => number,
  depth: number,
  length: number,
  thickness: number,
  angle: number,
  spread: number
): CoralBranch {
  const children: CoralBranch[] = [];
  if (depth > 0) {
    const childCount = depth === 1 ? 2 : rand() < 0.35 ? 3 : 2;
    for (let i = 0; i < childCount; i++) {
      const offset =
        childCount === 2
          ? (i === 0 ? -1 : 1) * (spread * (0.65 + rand() * 0.55))
          : (i - 1) * spread * (0.75 + rand() * 0.35);
      children.push(
        buildBranchTree(
          rand,
          depth - 1,
          length * (0.66 + rand() * 0.16),
          thickness * 0.68,
          angle + offset,
          spread * 0.92
        )
      );
    }
  }
  return { angle, length, thickness, children };
}

export class SeaEnvironment {
  private width: number;
  private height: number;
  private time = 0;
  private currentFlow = 0;
  private staticReefCanvas: HTMLCanvasElement | null = null;
  private staticReefDirty = true;

  private corals: CoralCluster[] = [];
  private kelp: KelpStrand[] = [];
  private fish: ReefFish[] = [];
  private jellies: Jellyfish[] = [];
  private specks: MarineSpeck[] = [];
  private schoolAnchorX: number;
  private schoolDir = 1;

  constructor(width: number, height: number) {
    this.width = Math.max(320, width);
    this.height = Math.max(320, height);
    this.schoolAnchorX = this.width * 0.55;

    this.generateReef();
    this.seedMarineLife();
  }

  public resize(width: number, height: number): void {
    const prevW = this.width;
    const prevH = this.height;
    this.width = Math.max(320, width);
    this.height = Math.max(320, height);
    this.staticReefDirty = true;

    const scaleX = this.width / Math.max(1, prevW);
    const scaleY = this.height / Math.max(1, prevH);
    this.schoolAnchorX *= scaleX;

    for (const f of this.fish) {
      f.x *= scaleX;
      f.y *= scaleY;
    }
    for (const j of this.jellies) {
      j.x *= scaleX;
      j.y *= scaleY;
    }
    for (const s of this.specks) {
      s.x *= scaleX;
      s.y *= scaleY;
    }
  }

  /**
   * Inject horizontal water current (from waves, tank shake, or dragging the browser window).
   */
  public addCurrent(deltaFlow: number): void {
    this.currentFlow = Math.max(-2.6, Math.min(2.6, this.currentFlow + deltaFlow));
  }

  /**
   * Gently scatter nearby fish when something splashes, shakes, or moves nearby.
   */
  public disturbAt(x: number, y: number, strength = 1): void {
    for (const f of this.fish) {
      const dx = f.x - x;
      const dy = f.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist < 240 && dist > 1) {
        const push = ((240 - dist) / 240) * 3.8 * strength;
        f.vx += (dx / dist) * push;
        f.vy += (dy / dist) * push * 0.65;
      }
    }
    for (const j of this.jellies) {
      const dx = j.x - x;
      const dy = j.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist < 220 && dist > 1) {
        const push = ((220 - dist) / 220) * 1.1 * strength;
        j.vx += (dx / dist) * push;
        j.vy += (dy / dist) * push * 0.4;
      }
    }
  }

  private getFarTerrainY(x: number): number {
    const u = x / this.width;
    return (
      this.height -
      34 -
      Math.sin(u * Math.PI * 2.4 + 0.5) * 16 -
      Math.sin(u * Math.PI * 6.2 + 1.8) * 7
    );
  }

  private getNearTerrainY(x: number): number {
    const u = x / this.width;
    return (
      this.height -
      18 -
      Math.cos(u * Math.PI * 2.8 - 0.4) * 13 -
      Math.sin(u * Math.PI * 7.5 + 0.9) * 5
    );
  }

  private generateReef(): void {
    const rand = mulberry32(4219);

    // Restrained, atmospheric reef palette (muted terracotta, slate-teal, deep sage, reef ochre)
    const coralPalettes = [
      { color: 'rgba(154, 78, 66, 0.72)', highlight: 'rgba(218, 126, 102, 0.48)' },
      { color: 'rgba(34, 102, 114, 0.72)', highlight: 'rgba(98, 182, 192, 0.44)' },
      { color: 'rgba(156, 110, 74, 0.68)', highlight: 'rgba(212, 162, 116, 0.42)' },
      { color: 'rgba(96, 76, 112, 0.66)', highlight: 'rgba(152, 128, 172, 0.38)' },
      { color: 'rgba(42, 114, 102, 0.7)', highlight: 'rgba(104, 188, 168, 0.4)' },
    ];

    const coralSpecs: {
      xRatio: number;
      kind: CoralCluster['kind'];
      layer: 'far' | 'near';
      scale: number;
      paletteIdx: number;
    }[] = [
      { xRatio: 0.06, kind: 'staghorn', layer: 'near', scale: 1.05, paletteIdx: 0 },
      { xRatio: 0.13, kind: 'mound', layer: 'far', scale: 0.95, paletteIdx: 1 },
      { xRatio: 0.21, kind: 'tubes', layer: 'near', scale: 1.0, paletteIdx: 2 },
      { xRatio: 0.31, kind: 'fan', layer: 'far', scale: 1.1, paletteIdx: 3 },
      { xRatio: 0.46, kind: 'mound', layer: 'far', scale: 0.85, paletteIdx: 4 },
      { xRatio: 0.62, kind: 'staghorn', layer: 'far', scale: 0.95, paletteIdx: 1 },
      { xRatio: 0.74, kind: 'tubes', layer: 'near', scale: 0.96, paletteIdx: 0 },
      { xRatio: 0.84, kind: 'fan', layer: 'near', scale: 1.12, paletteIdx: 2 },
      { xRatio: 0.93, kind: 'staghorn', layer: 'near', scale: 1.08, paletteIdx: 0 },
    ];

    for (const spec of coralSpecs) {
      const pal = coralPalettes[spec.paletteIdx];
      const cluster: CoralCluster = {
        xRatio: spec.xRatio,
        baseOffsetY: 3,
        scale: spec.scale,
        kind: spec.kind,
        color: pal.color,
        highlight: pal.highlight,
        layer: spec.layer,
        phase: rand() * Math.PI * 2,
      };

      if (spec.kind === 'staghorn') {
        cluster.rootBranch = buildBranchTree(
          rand,
          3,
          26 * spec.scale,
          6.5 * spec.scale,
          -Math.PI / 2 + (rand() - 0.5) * 0.14,
          0.48
        );
      } else if (spec.kind === 'fan') {
        cluster.rootBranch = buildBranchTree(
          rand,
          4,
          20 * spec.scale,
          4.2 * spec.scale,
          -Math.PI / 2,
          0.42
        );
      } else if (spec.kind === 'tubes') {
        const count = 5 + Math.floor(rand() * 3);
        cluster.tubes = [];
        for (let i = 0; i < count; i++) {
          const u = i / (count - 1) - 0.5;
          cluster.tubes.push({
            dx: u * 44 * spec.scale,
            h: (26 + rand() * 34) * spec.scale,
            w: (6.5 + rand() * 3.5) * spec.scale,
            tilt: u * 0.28 + (rand() - 0.5) * 0.08,
          });
        }
      } else {
        cluster.moundR = (22 + rand() * 14) * spec.scale;
      }

      this.corals.push(cluster);
    }

    // Generate kelp & seagrass strands clustered naturally around the reef edges and hollows
    const kelpPositions = [
      0.03, 0.05, 0.09, 0.16, 0.18, 0.24, 0.28, 0.35, 0.42, 0.52, 0.58, 0.67, 0.71, 0.79, 0.86,
      0.89, 0.95, 0.97,
    ];
    for (let i = 0; i < kelpPositions.length; i++) {
      const layer: 'far' | 'near' = i % 2 === 0 ? 'far' : 'near';
      const isEdge = kelpPositions[i] < 0.22 || kelpPositions[i] > 0.78;
      this.kelp.push({
        xRatio: kelpPositions[i] + (rand() - 0.5) * 0.014,
        height: (isEdge ? 92 + rand() * 88 : 54 + rand() * 58) * (layer === 'far' ? 0.85 : 1),
        segments: isEdge ? 7 : 5,
        width: layer === 'near' ? 4.4 + rand() * 2.2 : 3.2 + rand() * 1.4,
        phase: rand() * Math.PI * 2,
        speed: 1.05 + rand() * 0.65,
        color:
          layer === 'near'
            ? i % 3 === 0
              ? 'rgba(26, 98, 92, 0.62)'
              : 'rgba(20, 84, 96, 0.58)'
            : 'rgba(15, 62, 78, 0.46)',
        layer,
        hasLeaves: isEdge || rand() < 0.5,
      });
    }
  }

  private seedMarineLife(): void {
    const rand = mulberry32(9907);

    // 7 small sleek reef fish cruising together calmly
    for (let i = 0; i < 7; i++) {
      this.fish.push({
        x: this.width * (0.25 + rand() * 0.5),
        y: this.height * (0.7 + rand() * 0.16),
        vx: 0.45 + rand() * 0.35,
        vy: 0,
        size: 6.5 + rand() * 3.8,
        swimPhase: rand() * Math.PI * 2,
        speedBase: 0.55 + rand() * 0.28,
        depthBias: 0.32 + rand() * 0.42, // fraction down from water surface to seabed
        schoolOffset: (rand() - 0.5) * 120,
      });
    }

    // 2 subtle deep-water translucent jellyfish
    this.jellies = [
      {
        x: this.width * 0.24,
        y: this.height * 0.74,
        vx: 0.14,
        vy: -0.06,
        radius: 13,
        pulsePhase: 0.4,
        pulseSpeed: 1.75,
        tint: 'rgba(142, 202, 230, 0.26)',
      },
      {
        x: this.width * 0.81,
        y: this.height * 0.78,
        vx: -0.11,
        vy: 0.04,
        radius: 10.5,
        pulsePhase: 2.8,
        pulseSpeed: 2.05,
        tint: 'rgba(165, 224, 238, 0.22)',
      },
    ];

    // 32 faint suspended marine snow motes
    for (let i = 0; i < 22; i++) {
      this.specks.push({
        x: rand() * this.width,
        y: this.height * (0.55 + rand() * 0.43),
        radius: 0.8 + rand() * 1.4,
        alpha: 0.12 + rand() * 0.22,
        driftPhase: rand() * Math.PI * 2,
        speed: 0.12 + rand() * 0.22,
      });
    }
  }

  public update(dtSeconds: number, getWaterY: (x: number) => number): void {
    const dt = Math.min(0.05, Math.max(0.001, dtSeconds));
    const step = dt * 60;
    this.time += dt;

    // Smoothly decay transient slosh current
    this.currentFlow *= Math.pow(0.94, step);

    // Move school anchor leisurely back and forth across the tank
    this.schoolAnchorX += this.schoolDir * 0.38 * step;
    if (this.schoolAnchorX > this.width * 0.84) {
      this.schoolDir = -1;
    } else if (this.schoolAnchorX < this.width * 0.18) {
      this.schoolDir = 1;
    }

    // Update reef fish school
    for (const f of this.fish) {
      f.swimPhase += dt * (5.2 + Math.hypot(f.vx, f.vy) * 1.6);

      const surfaceY = getWaterY(f.x);
      const seabedY = this.getNearTerrainY(f.x) - 24;
      const availableDepth = Math.max(40, seabedY - (surfaceY + 34));
      const targetY = surfaceY + 34 + availableDepth * f.depthBias + Math.sin(this.time * 0.9 + f.schoolOffset) * 14;
      const targetX = this.schoolAnchorX + f.schoolOffset;

      const desiredVx = Math.max(-1.4, Math.min(1.4, (targetX - f.x) * 0.008)) + this.currentFlow * 0.25;
      const desiredVy = (targetY - f.y) * 0.015;

      f.vx += (desiredVx - f.vx) * 0.032 * step;
      f.vy += (desiredVy - f.vy) * 0.045 * step;

      // Clamp max burst speed
      const speed = Math.hypot(f.vx, f.vy);
      if (speed > 4.2) {
        f.vx = (f.vx / speed) * 4.2;
        f.vy = (f.vy / speed) * 4.2;
      }

      f.x += f.vx * step;
      f.y += f.vy * step;

      // Keep fish cleanly underwater & inside walls
      if (f.x < 24) {
        f.x = 24;
        f.vx = Math.abs(f.vx) + 0.3;
      } else if (f.x > this.width - 24) {
        f.x = this.width - 24;
        f.vx = -Math.abs(f.vx) - 0.3;
      }

      const minY = getWaterY(f.x) + 28;
      const maxY = this.getNearTerrainY(f.x) - 16;
      if (f.y < minY) {
        f.y = minY;
        f.vy = Math.abs(f.vy) * 0.4 + 0.15;
      } else if (f.y > maxY) {
        f.y = maxY;
        f.vy = -Math.abs(f.vy) * 0.4 - 0.15;
      }
    }

    // Update translucent jellyfish
    for (const j of this.jellies) {
      j.pulsePhase += dt * j.pulseSpeed;
      const pulsePropulsion = Math.max(0, Math.sin(j.pulsePhase)) * 0.045;

      j.vx += (Math.sin(this.time * 0.25 + j.pulsePhase * 0.2) * 0.006 + this.currentFlow * 0.035) * step;
      j.vy += (-pulsePropulsion + 0.018) * step;

      j.vx *= Math.pow(0.985, step);
      j.vy *= Math.pow(0.975, step);

      j.x += j.vx * step;
      j.y += j.vy * step;

      if (j.x < 36) {
        j.x = 36;
        j.vx = Math.abs(j.vx) + 0.08;
      } else if (j.x > this.width - 36) {
        j.x = this.width - 36;
        j.vx = -Math.abs(j.vx) - 0.08;
      }

      const minY = getWaterY(j.x) + 46;
      const maxY = this.getFarTerrainY(j.x) - 42;
      if (j.y < minY) {
        j.y = minY;
        j.vy = Math.abs(j.vy) * 0.3 + 0.08;
      } else if (j.y > maxY) {
        j.y = maxY;
        j.vy = -0.25;
      }
    }

    // Update suspended marine snow
    for (const s of this.specks) {
      s.driftPhase += dt * 0.8;
      s.x += (Math.sin(s.driftPhase) * 0.16 + this.currentFlow * 0.55) * step;
      s.y += (Math.cos(s.driftPhase * 0.7) * 0.08 + s.speed * 0.12) * step;

      if (s.x < 0) s.x += this.width;
      if (s.x > this.width) s.x -= this.width;

      const surfaceY = getWaterY(s.x) + 14;
      if (s.y > this.height - 10) {
        s.y = surfaceY + Math.random() * 24;
      } else if (s.y < surfaceY) {
        s.y = surfaceY + Math.random() * Math.max(20, this.height - surfaceY - 30);
      }
    }
  }

  private ensureStaticReefCache(): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;
    if (!this.staticReefCanvas) {
      this.staticReefCanvas = document.createElement('canvas');
      this.staticReefDirty = true;
    }
    if (
      this.staticReefDirty ||
      this.staticReefCanvas.width !== Math.ceil(this.width) ||
      this.staticReefCanvas.height !== Math.ceil(this.height)
    ) {
      this.staticReefCanvas.width = Math.ceil(this.width);
      this.staticReefCanvas.height = Math.ceil(this.height);
      const rctx = this.staticReefCanvas.getContext('2d');
      if (rctx) {
        rctx.clearRect(0, 0, this.staticReefCanvas.width, this.staticReefCanvas.height);
        this.renderTerrainRidge(rctx, 'far');
        this.renderCoralLayer(rctx, 'far');
        this.renderCoralLayer(rctx, 'near');
        this.renderTerrainRidge(rctx, 'near');
      }
      this.staticReefDirty = false;
    }
    return this.staticReefCanvas;
  }

  /**
   * Render all seabed flora, corals, fish, jellyfish & marine snow inside the clipped water volume.
   * Static seabed terrain + corals are pre-baked to an offscreen canvas for 60fps performance.
   */
  public render(ctx: CanvasRenderingContext2D, getWaterY: (x: number) => number): void {
    // 1. Suspended marine snow specks
    ctx.fillStyle = 'rgba(186, 224, 245, 0.2)';
    for (const s of this.specks) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Deep-water translucent jellyfish
    this.renderJellyfish(ctx);

    // 3. Far swaying kelp
    this.renderKelpLayer(ctx, 'far', getWaterY);

    // 4. Sleek reef fish school
    this.renderFishSchool(ctx);

    // 5. Near swaying kelp
    this.renderKelpLayer(ctx, 'near', getWaterY);

    // 6. Single blit of pre-rendered coral reef & sculpted seabed terrain
    const reefCache = this.ensureStaticReefCache();
    if (reefCache) {
      ctx.drawImage(reefCache, 0, 0, this.width, this.height);
    }
  }

  private renderTerrainRidge(ctx: CanvasRenderingContext2D, layer: 'far' | 'near'): void {
    ctx.save();
    ctx.beginPath();
    const steps = 42;
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * this.width;
      const y = layer === 'far' ? this.getFarTerrainY(x) : this.getNearTerrainY(x);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.lineTo(this.width, this.height + 6);
    ctx.lineTo(0, this.height + 6);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, this.height - 60, 0, this.height);
    if (layer === 'far') {
      grad.addColorStop(0, 'rgba(7, 30, 52, 0.72)');
      grad.addColorStop(1, 'rgba(4, 17, 34, 0.92)');
    } else {
      grad.addColorStop(0, 'rgba(6, 22, 40, 0.88)');
      grad.addColorStop(1, 'rgba(3, 12, 24, 0.98)');
    }
    ctx.fillStyle = grad;
    ctx.fill();

    // Subtle rim highlight along top ridge of near sand/rock floor
    if (layer === 'near') {
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const x = (i / steps) * this.width;
        const y = this.getNearTerrainY(x);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(110, 186, 218, 0.14)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderKelpLayer(
    ctx: CanvasRenderingContext2D,
    layer: 'far' | 'near',
    getWaterY: (x: number) => number
  ): void {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const k of this.kelp) {
      if (k.layer !== layer) continue;

      const baseX = k.xRatio * this.width;
      const baseY = (layer === 'far' ? this.getFarTerrainY(baseX) : this.getNearTerrainY(baseX)) + 6;
      const surfaceY = getWaterY(baseX) + 12;
      const maxH = Math.max(20, Math.min(k.height, baseY - surfaceY));
      const segLen = maxH / k.segments;

      const points: { x: number; y: number }[] = [{ x: baseX, y: baseY }];
      let cx = baseX;
      let cy = baseY;

      for (let s = 1; s <= k.segments; s++) {
        const frac = s / k.segments;
        const sway =
          Math.sin(this.time * k.speed + k.phase - frac * 1.8) * (7 + frac * 14) +
          this.currentFlow * (10 + frac * 22);
        cx += sway * 0.24;
        cy -= segLen;
        points.push({ x: cx, y: cy });
      }

      // Draw smooth swaying stalk
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let s = 1; s < points.length - 1; s++) {
        const midX = (points[s].x + points[s + 1].x) * 0.5;
        const midY = (points[s].y + points[s + 1].y) * 0.5;
        ctx.quadraticCurveTo(points[s].x, points[s].y, midX, midY);
      }
      const last = points[points.length - 1];
      ctx.lineTo(last.x, last.y);

      ctx.strokeStyle = k.color;
      ctx.lineWidth = k.width;
      ctx.stroke();

      // Draw subtle alternating kelp blades
      if (k.hasLeaves) {
        ctx.fillStyle = k.color;
        for (let s = 1; s < points.length - 1; s++) {
          const p = points[s];
          const side = s % 2 === 0 ? 1 : -1;
          const bladeLen = (11 + (1 - s / points.length) * 8) * (layer === 'near' ? 1 : 0.78);
          const angle = side * 0.68 + this.currentFlow * 0.16;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(angle);
          ctx.beginPath();
          ctx.ellipse(side * bladeLen * 0.48, 0, bladeLen * 0.52, 2.6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
    ctx.restore();
  }

  private renderCoralLayer(ctx: CanvasRenderingContext2D, layer: 'far' | 'near'): void {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const c of this.corals) {
      if (c.layer !== layer) continue;

      const x = c.xRatio * this.width;
      const y = (layer === 'far' ? this.getFarTerrainY(x) : this.getNearTerrainY(x)) + c.baseOffsetY;
      const swayAngle =
        Math.sin(this.time * 0.9 + c.phase) * 0.035 + this.currentFlow * (c.kind === 'fan' ? 0.08 : 0.025);

      if ((c.kind === 'staghorn' || c.kind === 'fan') && c.rootBranch) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(swayAngle);
        this.drawCoralBranch(ctx, c.rootBranch, c.color, c.highlight, 0, 0);
        ctx.restore();
      } else if (c.kind === 'tubes' && c.tubes) {
        ctx.save();
        ctx.translate(x, y);
        for (const t of c.tubes) {
          ctx.save();
          ctx.translate(t.dx, 0);
          ctx.rotate(t.tilt + swayAngle * 0.6);

          ctx.fillStyle = c.color;
          ctx.beginPath();
          ctx.roundRect(-t.w * 0.5, -t.h, t.w, t.h + 6, t.w * 0.45);
          ctx.fill();

          // Subtle hollow rim opening at top of coral tube
          ctx.fillStyle = c.highlight;
          ctx.beginPath();
          ctx.ellipse(0, -t.h + 2, t.w * 0.44, t.w * 0.22, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      } else if (c.kind === 'mound' && c.moundR) {
        const r = c.moundR;
        ctx.save();
        ctx.translate(x, y + 3);
        ctx.fillStyle = c.color;
        ctx.beginPath();
        ctx.arc(0, 0, r, Math.PI, 0);
        ctx.closePath();
        ctx.fill();

        // Subtle organic ridge grooves on brain coral mound
        ctx.strokeStyle = c.highlight;
        ctx.lineWidth = 1.4;
        for (let k = -2; k <= 2; k++) {
          ctx.beginPath();
          ctx.arc(k * (r * 0.22), -r * 0.16, r * 0.26, Math.PI * 1.15, Math.PI * 1.85);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    ctx.restore();
  }

  private drawCoralBranch(
    ctx: CanvasRenderingContext2D,
    branch: CoralBranch,
    color: string,
    highlight: string,
    x: number,
    y: number
  ): void {
    const endX = x + Math.cos(branch.angle) * branch.length;
    const endY = y + Math.sin(branch.angle) * branch.length;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(endX, endY);
    ctx.strokeStyle = color;
    ctx.lineWidth = branch.thickness;
    ctx.stroke();

    // Subtle tip polyp accent on terminal coral tips
    if (branch.children.length === 0) {
      ctx.fillStyle = highlight;
      ctx.beginPath();
      ctx.arc(endX, endY, Math.max(1.8, branch.thickness * 0.62), 0, Math.PI * 2);
      ctx.fill();
    } else {
      for (const child of branch.children) {
        this.drawCoralBranch(ctx, child, color, highlight, endX, endY);
      }
    }
  }

  private renderFishSchool(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const f of this.fish) {
      const heading = Math.atan2(f.vy, f.vx);
      const tailWag = Math.sin(f.swimPhase) * 0.28;

      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(heading);

      // Sleek tapered body silhouette
      ctx.fillStyle = 'rgba(154, 212, 236, 0.36)';
      ctx.beginPath();
      ctx.moveTo(f.size, 0);
      ctx.quadraticCurveTo(f.size * 0.15, -f.size * 0.44, -f.size * 0.9, 0);
      ctx.quadraticCurveTo(f.size * 0.15, f.size * 0.44, f.size, 0);
      ctx.closePath();
      ctx.fill();

      // Animated forked tail
      ctx.save();
      ctx.translate(-f.size * 0.85, 0);
      ctx.rotate(tailWag);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-f.size * 0.55, -f.size * 0.36);
      ctx.lineTo(-f.size * 0.35, 0);
      ctx.lineTo(-f.size * 0.55, f.size * 0.36);
      ctx.closePath();
      ctx.fillStyle = 'rgba(142, 202, 230, 0.28)';
      ctx.fill();
      ctx.restore();

      // Delicate upper highlight glint
      ctx.fillStyle = 'rgba(224, 245, 255, 0.45)';
      ctx.beginPath();
      ctx.ellipse(f.size * 0.22, -f.size * 0.12, f.size * 0.34, f.size * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
    ctx.restore();
  }

  private renderJellyfish(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const j of this.jellies) {
      const pulse = Math.sin(j.pulsePhase);
      const bellW = j.radius * (1 + pulse * 0.12);
      const bellH = j.radius * (0.76 - pulse * 0.1);
      const tilt = Math.max(-0.32, Math.min(0.32, j.vx * 0.45 + this.currentFlow * 0.12));

      ctx.save();
      ctx.translate(j.x, j.y);
      ctx.rotate(tilt);

      // Trailing translucent tentacles
      ctx.strokeStyle = 'rgba(165, 224, 242, 0.2)';
      ctx.lineWidth = 1;
      for (let t = -2; t <= 2; t++) {
        const tx = t * (bellW * 0.28);
        const len = j.radius * (1.7 + (t % 2 === 0 ? 0.5 : 0.15));
        const wave = Math.sin(this.time * 2.2 + j.pulsePhase + t) * 4 + this.currentFlow * 5;
        ctx.beginPath();
        ctx.moveTo(tx, 1);
        ctx.quadraticCurveTo(tx + wave * 0.6, len * 0.5, tx + wave, len);
        ctx.stroke();
      }

      // Soft pulsing bell dome
      ctx.fillStyle = j.tint;
      ctx.beginPath();
      ctx.ellipse(0, 0, bellW, bellH, 0, Math.PI, 0);
      ctx.quadraticCurveTo(bellW * 0.45, 3, 0, 1.5);
      ctx.quadraticCurveTo(-bellW * 0.45, 3, -bellW, 0);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(214, 242, 255, 0.34)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.restore();
    }
    ctx.restore();
  }
}
