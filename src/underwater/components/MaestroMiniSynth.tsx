import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RefreshCw, Square } from 'lucide-react';

interface MotifPreset {
  name: string;
  bpm: number;
  /** MIDI note arrays per 16th-note step (empty = sustain/rest) */
  steps: number[][];
}

const MOTIFS: MotifPreset[] = [
  {
    name: 'Nocturne in D Minor',
    bpm: 94,
    steps: [
      [50, 57, 62, 65],
      [69],
      [72],
      [69],
      [48, 55, 60, 64],
      [67],
      [72],
      [67],
      [46, 53, 58, 62],
      [65],
      [69],
      [65],
      [45, 52, 57, 61],
      [64],
      [69],
      [73],
    ],
  },
  {
    name: 'Clair Polyphony (Cmaj9)',
    bpm: 88,
    steps: [
      [48, 55, 59, 62],
      [64],
      [67],
      [71],
      [45, 52, 55, 60],
      [64],
      [67],
      [72],
      [41, 48, 53, 57],
      [60],
      [64],
      [69],
      [43, 50, 55, 59],
      [62],
      [67],
      [71],
    ],
  },
  {
    name: 'Étude Arpeggio (F#m9)',
    bpm: 104,
    steps: [
      [42, 49, 54, 57],
      [61],
      [64],
      [68],
      [61],
      [57],
      [54],
      [61],
      [47, 54, 59, 62],
      [66],
      [69],
      [73],
      [49, 56, 61, 64],
      [68],
      [71],
      [68],
    ],
  },
];

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Interactive WebAudio polyphonic mini-synth & 60 FPS Canvas FFT/MIDI visualizer
 * embedded directly inside the AI Maestro project modal.
 */
export const MaestroMiniSynth: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);

  const [playing, setPlaying] = useState(false);
  const [motifIndex, setMotifIndex] = useState(0);
  const activeStepRef = useRef<number>(-1);
  const activeNotesRef = useRef<number[]>([]);
  const motifIndexRef = useRef<number>(0);

  useEffect(() => {
    motifIndexRef.current = motifIndex;
  }, [motifIndex]);

  const triggerPianoVoice = useCallback((midi: number, velocity = 0.22) => {
    const ctx = audioCtxRef.current;
    const master = masterRef.current;
    if (!ctx || !master) return;

    const now = ctx.currentTime;
    const freq = midiToFreq(midi);

    // Warm piano-like harmonic pair (fundamental triangle + 2nd harmonic sine)
    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(4800, freq * 6.5), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.6), now + 0.85);

    const gain1 = ctx.createGain();
    gain1.gain.setValueAtTime(0.0001, now);
    gain1.gain.linearRampToValueAtTime(velocity, now + 0.012);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

    const gain2 = ctx.createGain();
    gain2.gain.setValueAtTime(0.0001, now);
    gain2.gain.linearRampToValueAtTime(velocity * 0.28, now + 0.008);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

    osc1.connect(gain1);
    osc2.connect(gain2);
    gain1.connect(filter);
    gain2.connect(filter);
    filter.connect(master);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.2);
    osc2.stop(now + 0.6);
  }, []);

  const stopPlayback = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    activeStepRef.current = -1;
    activeNotesRef.current = [];
    setPlaying(false);
  }, []);

  const startPlayback = useCallback(() => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!audioCtxRef.current) {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = 0.55;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.82;

      master.connect(analyser);
      analyser.connect(ctx.destination);

      audioCtxRef.current = ctx;
      masterRef.current = master;
      analyserRef.current = analyser;
    }

    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume();
    }

    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
    }

    const playStep = () => {
      const motif = MOTIFS[motifIndexRef.current];
      const nextStep = (activeStepRef.current + 1) % motif.steps.length;
      activeStepRef.current = nextStep;
      const notes = motif.steps[nextStep];
      activeNotesRef.current = notes;
      notes.forEach((m, idx) => {
        triggerPianoVoice(m, idx === 0 && notes.length > 1 ? 0.16 : 0.21);
      });
    };

    const currentMotif = MOTIFS[motifIndexRef.current];
    const stepMs = Math.round((60 / currentMotif.bpm / 2) * 1000);
    playStep();
    timerRef.current = window.setInterval(playStep, stepMs);
    setPlaying(true);
  }, [triggerPianoVoice]);

  const handleTogglePlay = () => {
    if (playing) {
      stopPlayback();
    } else {
      startPlayback();
    }
  };

  const handleNextMotif = () => {
    const next = (motifIndex + 1) % MOTIFS.length;
    setMotifIndex(next);
    motifIndexRef.current = next;
    activeStepRef.current = -1;
    if (playing) {
      startPlayback();
    }
  };

  // 60 FPS live Canvas piano-roll + WebAudio FFT spectrum
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 540;
    const h = canvas.clientHeight || 88;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const freqBins = new Uint8Array(64);

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#07111d';
      ctx.fillRect(0, 0, w, h);

      // Draw subtle horizontal pitch lanes
      ctx.strokeStyle = 'rgba(168, 198, 224, 0.06)';
      ctx.lineWidth = 1;
      for (let y = 16; y < h; y += 16) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Draw live WebAudio FFT spectrum bars behind piano roll
      if (analyserRef.current) {
        analyserRef.current.getByteFrequencyData(freqBins);
        const barCount = 32;
        const barW = w / barCount;
        for (let i = 0; i < barCount; i++) {
          const val = freqBins[i] / 255;
          const barH = val * (h * 0.72);
          ctx.fillStyle = `rgba(142, 202, 230, ${0.12 + val * 0.34})`;
          ctx.fillRect(i * barW + 2, h - barH, Math.max(2, barW - 4), barH);
        }
      }

      // Draw motif MIDI piano roll steps
      const motif = MOTIFS[motifIndexRef.current];
      const stepW = w / motif.steps.length;
      const activeStep = activeStepRef.current;

      motif.steps.forEach((notes, sIdx) => {
        const isCurrent = sIdx === activeStep;
        if (isCurrent) {
          ctx.fillStyle = 'rgba(142, 202, 230, 0.08)';
          ctx.fillRect(sIdx * stepW, 0, stepW, h);
        }

        for (const midi of notes) {
          const norm = Math.max(0, Math.min(1, (midi - 40) / 36));
          const ny = h - 12 - norm * (h - 22);
          ctx.fillStyle = isCurrent ? '#eef7fc' : 'rgba(142, 202, 230, 0.52)';
          ctx.beginPath();
          ctx.roundRect(sIdx * stepW + 3, ny, Math.max(8, stepW - 6), 5, 2);
          ctx.fill();
        }
      });

      rafRef.current = window.requestAnimationFrame(draw);
    };

    rafRef.current = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafRef.current);
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
        audioCtxRef.current = null;
      }
    };
  }, []);

  const currentMotif = MOTIFS[motifIndex];

  return (
    <div className="maestro-synth-box">
      <div className="maestro-synth-bar">
        <div className="maestro-synth-meta">
          <span className="maestro-synth-label">WebAudio Demo</span>
          <span className="maestro-synth-motif">
            {currentMotif.name} · {currentMotif.bpm} BPM
          </span>
        </div>
        <div className="maestro-synth-actions">
          <button
            type="button"
            className="synth-btn"
            onClick={handleNextMotif}
            title="Switch polyphonic motif"
          >
            <RefreshCw size={12} />
            <span>Motif</span>
          </button>
          <button
            type="button"
            className={`synth-btn ${playing ? 'is-active' : 'is-primary'}`}
            onClick={handleTogglePlay}
          >
            {playing ? <Square size={12} /> : <Play size={12} />}
            <span>{playing ? 'Stop' : 'Play MIDI'}</span>
          </button>
        </div>
      </div>
      <canvas ref={canvasRef} className="maestro-synth-canvas" />
    </div>
  );
};
