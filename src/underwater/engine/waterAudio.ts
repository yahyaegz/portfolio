/**
 * Procedural Web Audio API water sound effects synthesizer.
 * Muted by default; initializes lazily on first user unmute gesture.
 */
export class WaterAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private ambientSource: AudioBufferSourceNode | null = null;
  private ambientGain: GainNode | null = null;
  private enabled = false;
  private lastSplashTime = 0;
  private lastBubbleTime = 0;

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createPinkNoiseBuffer(this.ctx, 2.5);
      this.startAmbientBed();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  private createPinkNoiseBuffer(ctx: AudioContext, durationSeconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSeconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Paul Kellet's refined pink-ish noise filter for softer, organic water hiss
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;

    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      b6 = white * 0.115926;
      data[i] = pink * 0.11;
    }

    return buffer;
  }

  private startAmbientBed(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.ambientSource) return;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 220;
    lowpass.Q.value = 0.8;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.045;

    src.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(this.masterGain);
    src.start();

    this.ambientSource = src;
    this.ambientGain = gain;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (next) {
      const ctx = this.ensureContext();
      if (ctx && this.masterGain) {
        const now = ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.85, now, 0.06);
        // Subtle welcoming water chime/bloop when unmuting
        this.playSplash(0.28, false);
      }
    } else if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0, now, 0.05);
    }
  }

  /**
   * Plays a layered realistic water splash (filtered noise burst + resonant droplet bloop).
   */
  public playSplash(intensity: number, isHeavy = false): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const nowMs = performance.now();
    if (nowMs - this.lastSplashTime < 55) return;
    this.lastSplashTime = nowMs;

    const clamped = Math.max(0.08, Math.min(1, intensity));
    const now = ctx.currentTime;

    // 1. Filtered noise splash spray
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const startOffset = Math.random() * 1.4;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    const startFreq = isHeavy ? 680 + clamped * 450 : 1050 + clamped * 900;
    const midFreq = isHeavy ? 260 + clamped * 160 : 420 + clamped * 280;
    bandpass.frequency.setValueAtTime(startFreq, now);
    bandpass.frequency.exponentialRampToValueAtTime(midFreq, now + 0.08 + clamped * 0.14);
    bandpass.frequency.exponentialRampToValueAtTime(
      midFreq * 1.65,
      now + 0.22 + clamped * 0.25
    );
    bandpass.Q.value = 1.45;

    const noiseGain = ctx.createGain();
    const peakNoise = (0.14 + clamped * 0.34) * (isHeavy ? 1.12 : 0.92);
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(peakNoise, now + 0.016);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24 + clamped * 0.32);

    noise.connect(bandpass);
    bandpass.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noise.start(now, startOffset, 0.65);

    // 2. Resonant liquid "plop / bloop" bubble cavity sound
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const basePitch = isHeavy
      ? 145 + Math.random() * 55
      : 240 + Math.random() * 130;
    const endPitch = basePitch * (1.95 + clamped * 0.65);

    osc.frequency.setValueAtTime(basePitch, now);
    osc.frequency.exponentialRampToValueAtTime(endPitch, now + 0.075 + clamped * 0.05);

    const oscGain = ctx.createGain();
    const peakOsc = 0.07 + clamped * 0.16;
    oscGain.gain.setValueAtTime(0.0001, now);
    oscGain.gain.linearRampToValueAtTime(peakOsc, now + 0.012);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11 + clamped * 0.08);

    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);

    // 3. Secondary bright droplet sparkle for energetic splashes
    if (clamped > 0.42) {
      const dropDelay = 0.055 + Math.random() * 0.075;
      const dropOsc = ctx.createOscillator();
      dropOsc.type = 'sine';
      const f0 = 520 + Math.random() * 340;
      dropOsc.frequency.setValueAtTime(f0, now + dropDelay);
      dropOsc.frequency.exponentialRampToValueAtTime(f0 * 1.85, now + dropDelay + 0.05);

      const dropGain = ctx.createGain();
      dropGain.gain.setValueAtTime(0.0001, now + dropDelay);
      dropGain.gain.linearRampToValueAtTime(0.045 * clamped, now + dropDelay + 0.008);
      dropGain.gain.exponentialRampToValueAtTime(0.0001, now + dropDelay + 0.065);

      dropOsc.connect(dropGain);
      dropGain.connect(this.masterGain);
      dropOsc.start(now + dropDelay);
      dropOsc.stop(now + dropDelay + 0.08);
    }
  }

  /**
   * Plays a rolling ocean wave whoosh for 'Send Wave' and 'Shake Tank'.
   */
  public playWaveSwell(intensity = 0.7): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const clamped = Math.max(0.2, Math.min(1, intensity));
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(160, now);
    filter.frequency.exponentialRampToValueAtTime(580 + clamped * 320, now + 0.34);
    filter.frequency.exponentialRampToValueAtTime(150, now + 1.15);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22 * clamped, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 0.8, 1.35);
  }

  /**
   * Subtle delicate bubble pop when bubbles burst at the waterline.
   */
  public playBubblePop(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const nowMs = performance.now();
    if (nowMs - this.lastBubbleTime < 260) return;
    this.lastBubbleTime = nowMs;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const f0 = 620 + Math.random() * 480;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(f0 * 1.9, now + 0.036);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.026, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public dispose(): void {
    if (this.ambientSource) {
      try {
        this.ambientSource.stop();
      } catch {
        // Ignore already stopped
      }
      this.ambientSource = null;
    }
    if (this.ambientGain) {
      this.ambientGain.disconnect();
      this.ambientGain = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.masterGain = null;
    this.noiseBuffer = null;
  }
}
