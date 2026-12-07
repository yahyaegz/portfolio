/**
 * Lightweight WebGL2 underwater caustic & surface-refraction shimmer overlay.
 * Syncs directly with the 2D spring-wave simulation via a 64-sample height uniform array.
 * Falls back gracefully (no-op) on browsers without WebGL2.
 */

const WAVE_SAMPLES = 64;

const VERT_SRC = `#version 300 es
precision highp float;
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 outColor;

uniform float u_time;
uniform vec2 u_resolution;
uniform float u_waveY[${WAVE_SAMPLES}];

// Smooth layered harmonic caustic network (fast, zero-texture, deterministic)
float causticPattern(vec2 p, float t) {
  vec2 i = p;
  float c = 0.0;
  float inten = 0.045;
  for (int n = 0; n < 4; n++) {
    float fn = float(n) + 1.0;
    float time = t * (0.45 - 0.06 * fn);
    i = p + vec2(
      cos(time - i.x * 1.45) + sin(time + i.y * 1.35),
      sin(time - i.y * 1.4) + cos(time + i.x * 1.3)
    );
    c += 1.0 / max(0.06, length(vec2(
      p.x / (sin(i.x + time) / inten),
      p.y / (cos(i.y + time) / inten)
    )));
  }
  c /= 4.0;
  c = 1.16 - pow(clamp(c, 0.0, 2.0), 1.35);
  return pow(clamp(abs(c), 0.0, 1.0), 5.5);
}

float sampleWaveY(float u) {
  float idx = clamp(u, 0.0, 1.0) * float(${WAVE_SAMPLES - 1});
  int i0 = int(floor(idx));
  int i1 = min(${WAVE_SAMPLES - 1}, i0 + 1);
  float f = fract(idx);
  return mix(u_waveY[i0], u_waveY[i1], f);
}

void main() {
  // Convert gl UV (0 at bottom) to screen pixel Y (0 at top)
  float px = v_uv.x * u_resolution.x;
  float py = (1.0 - v_uv.y) * u_resolution.y;
  float waveY = sampleWaveY(v_uv.x);

  // Soft mask: only render underwater (below the live spring wave curve)
  float depthPx = py - waveY;
  if (depthPx < -4.0) {
    discard;
  }

  float entryFade = smoothstep(-2.0, 14.0, depthPx);
  float waterHeight = max(120.0, u_resolution.y - waveY);
  float depthNorm = clamp(depthPx / waterHeight, 0.0, 1.0);

  // Subtle surface-coupled refraction coordinates
  vec2 uvScaled = vec2(px / 220.0, py / 220.0);
  float slope = (sampleWaveY(v_uv.x + 0.015) - sampleWaveY(v_uv.x - 0.015)) * 0.02;
  uvScaled.x += slope * (1.0 - depthNorm) * 0.65;

  // Dual-offset chromatic caustic shimmer
  float cR = causticPattern(uvScaled + vec2(0.008, 0.0), u_time);
  float cG = causticPattern(uvScaled, u_time * 1.02);
  float cB = causticPattern(uvScaled - vec2(0.008, 0.005), u_time * 0.98);

  // Fade caustics cleanly with depth so seabed stays atmospheric and readable
  float depthAtten = (1.0 - depthNorm * 0.72) * entryFade;

  // Subtle surface subsurface-scattering band right under the meniscus
  float surfaceBand = exp(-max(0.0, depthPx) * 0.032) * entryFade;

  vec3 causticCol = vec3(cR * 0.42, cG * 0.78, cB * 0.96) * 0.24 * depthAtten;
  vec3 sheenCol = vec3(0.42, 0.82, 0.96) * surfaceBand * 0.12;

  vec3 finalRgb = causticCol + sheenCol;
  float alpha = clamp((cG * 0.22 * depthAtten) + surfaceBand * 0.14, 0.0, 0.34);

  outColor = vec4(finalRgb, alpha);
}
`;

export class WebGLWaterOverlay {
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private uTimeLoc: WebGLUniformLocation | null = null;
  private uResLoc: WebGLUniformLocation | null = null;
  private uWaveYLoc: WebGLUniformLocation | null = null;
  private waveArray = new Float32Array(WAVE_SAMPLES);
  private time = 0;

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: false,
      antialias: false,
      powerPreference: 'default',
    });
    if (!gl) return;

    const vert = this.compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const frag = this.compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vert || !frag) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }

    gl.deleteShader(vert);
    gl.deleteShader(frag);

    const vao = gl.createVertexArray();
    const vbo = gl.createBuffer();
    if (!vao || !vbo) return;

    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    this.gl = gl;
    this.program = program;
    this.vao = vao;
    this.uTimeLoc = gl.getUniformLocation(program, 'u_time');
    this.uResLoc = gl.getUniformLocation(program, 'u_resolution');
    this.uWaveYLoc = gl.getUniformLocation(program, 'u_waveY');
  }

  private compileShader(
    gl: WebGL2RenderingContext,
    type: number,
    source: string
  ): WebGLShader | null {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  public isAvailable(): boolean {
    return this.gl !== null && this.program !== null;
  }

  public render(
    dtSeconds: number,
    cssWidth: number,
    cssHeight: number,
    getWaterY: (x: number) => number
  ): void {
    if (!this.gl || !this.program || !this.vao) return;
    const gl = this.gl;
    this.time += dtSeconds;

    for (let i = 0; i < WAVE_SAMPLES; i++) {
      const x = (i / (WAVE_SAMPLES - 1)) * cssWidth;
      this.waveArray[i] = getWaterY(x);
    }

    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);

    if (this.uTimeLoc) gl.uniform1f(this.uTimeLoc, this.time);
    if (this.uResLoc) gl.uniform2f(this.uResLoc, cssWidth, cssHeight);
    if (this.uWaveYLoc) gl.uniform1fv(this.uWaveYLoc, this.waveArray);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.bindVertexArray(null);
  }

  public dispose(): void {
    if (!this.gl) return;
    if (this.program) this.gl.deleteProgram(this.program);
    if (this.vao) this.gl.deleteVertexArray(this.vao);
    this.gl = null;
    this.program = null;
    this.vao = null;
  }
}
