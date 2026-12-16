// OzSound Studio DAW — Web Audio 16-Step Synthesizer & Offline WAV Exporter

export type DrumTrackId = 'kick' | 'snare' | 'hihat' | 'openhat' | 'bass' | 'lead';

export interface StudioChannel {
  id: DrumTrackId;
  name: string;
  color: string;
  volume: number; // 0..1
  muted: boolean;
  solo: boolean;
  steps: boolean[]; // length 16
}

export const PIANO_NOTES = [
  { name: 'A4', freq: 440.0 },
  { name: 'G4', freq: 392.0 },
  { name: 'F4', freq: 349.23 },
  { name: 'E4', freq: 329.63 },
  { name: 'D4', freq: 293.66 },
  { name: 'C4', freq: 261.63 },
  { name: 'B3', freq: 246.94 },
  { name: 'A3', freq: 220.0 },
] as const;

export interface StudioPreset {
  id: string;
  label: string;
  bpm: number;
  patterns: Record<DrumTrackId, number[]>;
  melody: [number, number][]; // [noteRowIdx, stepIdx]
}

export const STUDIO_PRESETS: StudioPreset[] = [
  {
    id: 'trap',
    label: 'Trap 808',
    bpm: 136,
    patterns: {
      kick: [0, 3, 6, 10],
      snare: [4, 12],
      hihat: [0, 2, 4, 6, 7, 8, 10, 12, 14, 15],
      openhat: [14],
      bass: [0, 6, 10],
      lead: [0, 3, 8, 11],
    },
    melody: [
      [7, 0],
      [5, 3],
      [3, 6],
      [4, 8],
      [5, 11],
      [6, 14],
    ],
  },
  {
    id: 'lofi',
    label: 'Lo-Fi Chill',
    bpm: 84,
    patterns: {
      kick: [0, 7, 10],
      snare: [4, 12],
      hihat: [0, 2, 4, 6, 8, 10, 12, 14],
      openhat: [],
      bass: [0, 8],
      lead: [0, 6, 12],
    },
    melody: [
      [5, 0],
      [3, 2],
      [1, 6],
      [3, 10],
      [4, 12],
    ],
  },
  {
    id: 'house',
    label: 'House / Club',
    bpm: 124,
    patterns: {
      kick: [0, 4, 8, 12],
      snare: [4, 12],
      hihat: [2, 6, 10, 14],
      openhat: [2, 10],
      bass: [0, 3, 6, 8, 11, 14],
      lead: [0, 4, 7, 10, 14],
    },
    melody: [
      [7, 0],
      [5, 2],
      [3, 4],
      [0, 7],
      [1, 10],
      [3, 12],
    ],
  },
  {
    id: 'rock',
    label: 'Anadolu Rock',
    bpm: 112,
    patterns: {
      kick: [0, 6, 8, 10],
      snare: [4, 12],
      hihat: [0, 2, 4, 6, 8, 10, 12, 14],
      openhat: [14],
      bass: [0, 4, 8, 12],
      lead: [0, 2, 6, 8, 12],
    },
    melody: [
      [7, 0],
      [6, 2],
      [4, 4],
      [3, 6],
      [4, 8],
      [5, 12],
    ],
  },
];

export function createInitialChannels(preset = STUDIO_PRESETS[0]): StudioChannel[] {
  const defs: { id: DrumTrackId; name: string; color: string; volume: number }[] = [
    { id: 'kick', name: '808 Kick', color: '#ff5500', volume: 0.9 },
    { id: 'snare', name: 'Snare / Clap', color: '#f59e0b', volume: 0.8 },
    { id: 'hihat', name: 'Closed Hat', color: '#10b981', volume: 0.65 },
    { id: 'openhat', name: 'Open Hat', color: '#06b6d4', volume: 0.55 },
    { id: 'bass', name: 'Sub Bass', color: '#8b5cf6', volume: 0.78 },
    { id: 'lead', name: 'Synth Pluck', color: '#ec4899', volume: 0.65 },
  ];
  return defs.map((d) => {
    const steps = Array(16).fill(false);
    for (const idx of preset.patterns[d.id] || []) {
      if (idx >= 0 && idx < 16) steps[idx] = true;
    }
    return { ...d, muted: false, solo: false, steps };
  });
}

export function createInitialMelody(preset = STUDIO_PRESETS[0]): boolean[][] {
  const grid = Array.from({ length: PIANO_NOTES.length }, () => Array(16).fill(false));
  for (const [r, c] of preset.melody) {
    if (r >= 0 && r < grid.length && c >= 0 && c < 16) {
      grid[r][c] = true;
    }
  }
  return grid;
}

let cachedNoiseBuffer: AudioBuffer | null = null;
function getNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }
  const len = Math.floor(ctx.sampleRate * 0.5);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  if (ctx instanceof AudioContext) cachedNoiseBuffer = buf;
  return buf;
}

export function triggerDrumSound(
  ctx: BaseAudioContext,
  dest: AudioNode,
  id: DrumTrackId,
  time: number,
  vol: number,
  stepIdx: number
): void {
  const gain = ctx.createGain();
  gain.connect(dest);

  if (id === 'kick') {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.12);
    gain.gain.setValueAtTime(vol * 0.95, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.32);
    osc.connect(gain);
    osc.start(time);
    osc.stop(time + 0.34);
    return;
  }

  if (id === 'snare') {
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1100;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(vol * 0.65, time);
    nGain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
    noise.connect(hp);
    hp.connect(nGain);
    nGain.connect(dest);
    noise.start(time);
    noise.stop(time + 0.17);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(195, time);
    osc.frequency.exponentialRampToValueAtTime(95, time + 0.08);
    gain.gain.setValueAtTime(vol * 0.45, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
    osc.connect(gain);
    osc.start(time);
    osc.stop(time + 0.11);
    return;
  }

  if (id === 'hihat' || id === 'openhat') {
    const dur = id === 'openhat' ? 0.24 : 0.055;
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = id === 'openhat' ? 6500 : 8000;
    gain.gain.setValueAtTime(vol * (id === 'openhat' ? 0.4 : 0.35), time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    noise.connect(hp);
    hp.connect(gain);
    noise.start(time);
    noise.stop(time + dur + 0.01);
    return;
  }

  if (id === 'bass') {
    const notes = [55.0, 55.0, 65.41, 73.42]; // A1, A1, C2, D2
    const freq = notes[Math.floor(stepIdx / 4) % notes.length];
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(360, time);
    gain.gain.setValueAtTime(vol * 0.55, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);
    osc.connect(lp);
    lp.connect(gain);
    osc.start(time);
    osc.stop(time + 0.3);
    return;
  }

  if (id === 'lead') {
    const arp = [220, 261.63, 329.63, 392.0];
    const freq = arp[stepIdx % arp.length];
    triggerPianoNote(ctx, dest, freq, time, vol * 0.45, 0.2);
  }
}

export function triggerPianoNote(
  ctx: BaseAudioContext,
  dest: AudioNode,
  freq: number,
  time: number,
  vol = 0.4,
  dur = 0.24
): void {
  const osc = ctx.createOscillator();
  const lp = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, time);
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(2400, time);
  lp.frequency.exponentialRampToValueAtTime(700, time + dur);
  gain.gain.setValueAtTime(0.001, time);
  gain.gain.linearRampToValueAtTime(vol, time + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
  osc.connect(lp);
  lp.connect(gain);
  gain.connect(dest);
  osc.start(time);
  osc.stop(time + dur + 0.02);
}

function encodeWav(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = buffer.length * numChannels * 2;
  const arrayBuffer = new ArrayBuffer(44 + length);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + length, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, length, true);

  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export async function exportStudioMixToWav(options: {
  channels: StudioChannel[];
  melody: boolean[][];
  bpm: number;
  bars?: number;
  masterVolume: number;
  filterCutoff: number;
}): Promise<Blob> {
  const { channels, melody, bpm, bars = 4, masterVolume, filterCutoff } = options;
  const stepSec = 60 / bpm / 4;
  const totalSteps = bars * 16;
  const totalDur = totalSteps * stepSec + 0.5;
  const sampleRate = 44100;

  const offline = new OfflineAudioContext(2, Math.ceil(totalDur * sampleRate), sampleRate);
  const master = offline.createGain();
  master.gain.value = masterVolume;
  const filter = offline.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterCutoff;
  filter.connect(master);
  master.connect(offline.destination);

  const hasSolo = channels.some((c) => c.solo);

  for (let s = 0; s < totalSteps; s++) {
    const stepIdx = s % 16;
    const t = s * stepSec;
    for (const ch of channels) {
      if (ch.muted || (hasSolo && !ch.solo)) continue;
      if (ch.steps[stepIdx]) {
        triggerDrumSound(offline, filter, ch.id, t, ch.volume, stepIdx);
      }
    }
    for (let r = 0; r < melody.length; r++) {
      if (melody[r][stepIdx]) {
        triggerPianoNote(offline, filter, PIANO_NOTES[r].freq, t, 0.38, stepSec * 1.6);
      }
    }
  }

  const rendered = await offline.startRendering();
  return encodeWav(rendered);
}
