import type { SynthPreset } from '../types/music';

// Generates warm, musical Web Audio synth loops for built-in starter tracks
// so visitors can hear real music immediately, while user uploads play via HTML5 <audio>.

const PRESET_CHORDS: Record<SynthPreset, { tempo: number; wave: OscillatorType; prog: number[][] }> = {
  lofi: {
    tempo: 78,
    wave: 'triangle',
    prog: [
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
      [164.81, 196.0, 246.94, 329.63], // Em7
    ],
  },
  indie: {
    tempo: 108,
    wave: 'sawtooth',
    prog: [
      [261.63, 329.63, 392.0], // C
      [196.0, 246.94, 293.66], // G
      [220.0, 261.63, 329.63], // Am
      [174.61, 220.0, 261.63], // F
    ],
  },
  anatolian: {
    tempo: 96,
    wave: 'triangle',
    prog: [
      [293.66, 349.23, 440.0], // Dm
      [261.63, 329.63, 392.0], // C
      [233.08, 293.66, 349.23], // Bb
      [220.0, 277.18, 329.63], // A
    ],
  },
  trap: {
    tempo: 126,
    wave: 'sine',
    prog: [
      [146.83, 220.0, 293.66],
      [130.81, 196.0, 261.63],
      [116.54, 174.61, 233.08],
      [110.0, 164.81, 220.0],
    ],
  },
  acoustic: {
    tempo: 92,
    wave: 'sine',
    prog: [
      [196.0, 246.94, 293.66, 392.0],
      [164.81, 196.0, 246.94, 329.63],
      [261.63, 329.63, 392.0, 493.88],
      [293.66, 369.99, 440.0, 587.33],
    ],
  },
  synthpop: {
    tempo: 118,
    wave: 'triangle',
    prog: [
      [246.94, 293.66, 369.99],
      [196.0, 246.94, 293.66],
      [293.66, 369.99, 440.0],
      [220.0, 277.18, 329.63],
    ],
  },
};

export class SynthTrackPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timer: number | null = null;
  private step = 0;
  private volume = 0.65;
  private playbackRate = 1;
  private activePreset: SynthPreset | null = null;

  setPlaybackRate(rate: number) {
    this.playbackRate = rate;
    if (this.timer !== null && this.activePreset) {
      this.start(this.activePreset);
    }
  }

  setVolume(v: number) {
    this.volume = Math.min(Math.max(v, 0), 1);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.25, this.ctx.currentTime, 0.05);
    }
  }

  start(preset: SynthPreset) {
    this.stop();
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume * 0.25;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    this.activePreset = preset;
    const cfg = PRESET_CHORDS[preset] || PRESET_CHORDS.lofi;
    const stepMs = Math.max(120, Math.round(((60 / cfg.tempo) * 500) / this.playbackRate)); // 8th notes
    this.step = 0;

    const tick = () => {
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const chordIdx = Math.floor(this.step / 4) % cfg.prog.length;
      const chord = cfg.prog[chordIdx];

      // Pad chord on beat 0 of every bar
      if (this.step % 4 === 0) {
        chord.forEach((freq) => {
          if (!this.ctx || !this.masterGain) return;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          const filter = this.ctx.createBiquadFilter();
          osc.type = cfg.wave;
          osc.frequency.setValueAtTime(freq, now);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(1100, now);

          gain.gain.setValueAtTime(0.001, now);
          gain.gain.exponentialRampToValueAtTime(0.18 / chord.length, now + 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, now + (stepMs * 4) / 1000);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + (stepMs * 4) / 1000 + 0.05);
        });
      }

      // Soft arpeggio note
      const arpFreq = chord[this.step % chord.length] * 2;
      const arpOsc = this.ctx.createOscillator();
      const arpGain = this.ctx.createGain();
      arpOsc.type = 'sine';
      arpOsc.frequency.setValueAtTime(arpFreq, now);
      arpGain.gain.setValueAtTime(0.001, now);
      arpGain.gain.exponentialRampToValueAtTime(0.09, now + 0.02);
      arpGain.gain.exponentialRampToValueAtTime(0.001, now + stepMs / 1000);
      arpOsc.connect(arpGain);
      arpGain.connect(this.masterGain);
      arpOsc.start(now);
      arpOsc.stop(now + stepMs / 1000 + 0.02);

      // Kick drum pulse on beats 0 and 2
      if (this.step % 2 === 0) {
        const kick = this.ctx.createOscillator();
        const kGain = this.ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(135, now);
        kick.frequency.exponentialRampToValueAtTime(42, now + 0.12);
        kGain.gain.setValueAtTime(0.4, now);
        kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        kick.connect(kGain);
        kGain.connect(this.masterGain);
        kick.start(now);
        kick.stop(now + 0.15);
      }

      this.step++;
    };

    tick();
    this.timer = window.setInterval(tick, stepMs);
  }

  stop() {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}

export function generateWaveform(seedStr: string, bars = 64): number[] {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) % 100000;
  }
  const out: number[] = [];
  for (let i = 0; i < bars; i++) {
    const wave = Math.abs(Math.sin((i + hash * 0.13) * 0.42) * Math.cos((i * 0.19) + hash));
    out.push(Number((0.22 + wave * 0.78).toFixed(2)));
  }
  return out;
}
