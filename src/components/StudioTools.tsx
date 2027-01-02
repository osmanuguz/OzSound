import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Check,
  Copy,
  Download,
  FileText,
  Gauge,
  Mic,
  Music2,
  Play,
  Sliders,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import type { AppLang } from '../lib/i18n';
import type { Track } from '../types/music';
import { StudioExtraTools } from './StudioExtraTools';
import { SongwriterAndCertTools } from './SongwriterAndCertTools';
import {
  createInitialChannels,
  createInitialMelody,
  exportStudioMixToWav,
  PIANO_NOTES,
  STUDIO_PRESETS,
  triggerDrumSound,
  triggerPianoNote,
  type StudioChannel,
} from '../lib/studioAudio';

interface StudioToolsProps {
  darkMode: boolean;
  lang?: AppLang;
  artistName?: string;
  myTracks?: Track[];
  onExportLyricsToUpload?: (lyrics: string) => void;
}

type DawTab = 'rack' | 'piano' | 'mixer' | 'vocal' | 'mix' | 'tuner' | 'ideas' | 'songwriter' | 'certificate';

const NOTEPAD_KEY = 'ozsound-studio-lyrics-draft-v1';

export function StudioTools({
  darkMode,
  lang = 'tr',
  artistName = '',
  myTracks = [],
  onExportLyricsToUpload,
}: StudioToolsProps) {
  const isEn = lang === 'en';
  const borderCls = darkMode ? 'border-white/10' : 'border-neutral-200';
  const cardCls = darkMode
    ? 'oz-glass-card rounded-2xl'
    : 'border-neutral-200 bg-white rounded-2xl shadow-sm';
  const subCardCls = darkMode
    ? 'border-white/10 bg-white/[0.03] backdrop-blur-md'
    : 'border-neutral-200 bg-neutral-50';

  const [dawTab, setDawTab] = useState<DawTab>('rack');
  const [activePresetId, setActivePresetId] = useState<string>(STUDIO_PRESETS[0].id);
  const [bpm, setBpm] = useState<number>(STUDIO_PRESETS[0].bpm);
  const [swing, setSwing] = useState<number>(0); // 0..35%
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);
  const [channels, setChannels] = useState<StudioChannel[]>(() =>
    createInitialChannels(STUDIO_PRESETS[0])
  );
  const [melody, setMelody] = useState<boolean[][]>(() =>
    createInitialMelody(STUDIO_PRESETS[0])
  );

  // Master FX & Mixer
  const [masterVol, setMasterVol] = useState(0.85);
  const [filterCutoff, setFilterCutoff] = useState(14000);
  const [delayMix, setDelayMix] = useState(0.18);
  const [exporting, setExporting] = useState(false);

  // Audio Graph Refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const filterRef = useRef<BiquadFilterNode | null>(null);
  const delayWetRef = useRef<GainNode | null>(null);
  const channelsRef = useRef(channels);
  const melodyRef = useRef(melody);
  const stepRef = useRef(0);
  const tapTimesRef = useRef<number[]>([]);

  channelsRef.current = channels;
  melodyRef.current = melody;

  const ensureAudioGraph = (): { ctx: AudioContext; input: AudioNode } | null => {
    try {
      if (!audioCtxRef.current) {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new Ctx();
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = filterCutoff;

        const master = ctx.createGain();
        master.gain.value = masterVol;

        // Stereo Echo/Delay send
        const delay = ctx.createDelay(1.0);
        delay.delayTime.value = 0.28;
        const feedback = ctx.createGain();
        feedback.gain.value = 0.32;
        const delayWet = ctx.createGain();
        delayWet.gain.value = delayMix;

        filter.connect(master);
        filter.connect(delay);
        delay.connect(feedback);
        feedback.connect(delay);
        delay.connect(delayWet);
        delayWet.connect(master);
        master.connect(ctx.destination);

        audioCtxRef.current = ctx;
        filterRef.current = filter;
        masterGainRef.current = master;
        delayWetRef.current = delayWet;
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      return { ctx: audioCtxRef.current, input: filterRef.current! };
    } catch {
      return null;
    }
  };

  useEffect(() => {
    if (masterGainRef.current && audioCtxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(masterVol, audioCtxRef.current.currentTime, 0.03);
    }
  }, [masterVol]);

  useEffect(() => {
    if (filterRef.current && audioCtxRef.current) {
      filterRef.current.frequency.setTargetAtTime(
        filterCutoff,
        audioCtxRef.current.currentTime,
        0.04
      );
    }
  }, [filterCutoff]);

  useEffect(() => {
    if (delayWetRef.current && audioCtxRef.current) {
      delayWetRef.current.gain.setTargetAtTime(delayMix, audioCtxRef.current.currentTime, 0.04);
    }
  }, [delayMix]);

  // 16-Step Sequencer Clock
  useEffect(() => {
    if (!isPlaying) {
      setCurrentStep(-1);
      stepRef.current = 0;
      return;
    }
    const graph = ensureAudioGraph();
    if (!graph) return;

    const stepMs = (60 / bpm / 4) * 1000;
    let timerId = 0;
    let cancelled = false;

    const tick = () => {
      if (cancelled) return;
      const idx = stepRef.current;
      setCurrentStep(idx);

      const now = graph.ctx.currentTime + 0.01;
      const chs = channelsRef.current;
      const hasSolo = chs.some((c) => c.solo);

      for (const ch of chs) {
        if (ch.muted || (hasSolo && !ch.solo)) continue;
        if (ch.steps[idx]) {
          triggerDrumSound(graph.ctx, graph.input, ch.id, now, ch.volume, idx);
        }
      }

      const mel = melodyRef.current;
      for (let r = 0; r < mel.length; r++) {
        if (mel[r][idx]) {
          triggerPianoNote(graph.ctx, graph.input, PIANO_NOTES[r].freq, now, 0.36, (stepMs / 1000) * 1.5);
        }
      }

      const isOdd = idx % 2 === 1;
      const swingDelta = (swing / 100) * stepMs * 0.4;
      const nextDelay = Math.max(40, stepMs + (isOdd ? -swingDelta : swingDelta));
      stepRef.current = (idx + 1) % 16;
      timerId = window.setTimeout(tick, nextDelay);
    };

    tick();
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [isPlaying, bpm, swing]);

  const applyPreset = (presetId: string) => {
    const preset = STUDIO_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(preset.id);
    setBpm(preset.bpm);
    setChannels(createInitialChannels(preset));
    setMelody(createInitialMelody(preset));
  };

  const clearPattern = () => {
    setChannels((prev) => prev.map((c) => ({ ...c, steps: Array(16).fill(false) })));
    setMelody(Array.from({ length: PIANO_NOTES.length }, () => Array(16).fill(false)));
  };

  const handleTapTempo = () => {
    const now = Date.now();
    const recent = tapTimesRef.current.filter((t) => now - t < 2500);
    recent.push(now);
    tapTimesRef.current = recent.slice(-6);
    if (recent.length >= 2) {
      let sum = 0;
      for (let i = 1; i < recent.length; i++) sum += recent[i] - recent[i - 1];
      const computed = Math.round(60000 / (sum / (recent.length - 1)));
      if (computed >= 60 && computed <= 190) setBpm(computed);
    }
  };

  const handleExportWav = async () => {
    setExporting(true);
    try {
      const wavBlob = await exportStudioMixToWav({
        channels,
        melody,
        bpm,
        bars: 4,
        masterVolume: masterVol,
        filterCutoff,
      });
      const url = URL.createObjectURL(wavBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ozsound-beat-${activePresetId}-${bpm}bpm.wav`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 2500);
    } finally {
      setExporting(false);
    }
  };

  // --- Vokal Demo Kaydedici & Söz Defteri ---
  const [recording, setRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [recError, setRecError] = useState<string | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => setRecordSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [recording]);

  const startRecording = async () => {
    setRecError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setRecError(isEn ? 'Microphone recording is not supported.' : 'Tarayıcı mikrofon kaydını desteklemiyor.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const mr = new MediaRecorder(stream);
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
        if (recordedUrl) URL.revokeObjectURL(recordedUrl);
        setRecordedUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setRecordSec(0);
      setRecording(true);
    } catch {
      setRecError(isEn ? 'Microphone permission denied.' : 'Mikrofon izni verilmedi veya bulunamadı.');
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  const [draft, setDraft] = useState<string>(() => {
    try {
      return window.localStorage.getItem(NOTEPAD_KEY) || '';
    } catch {
      return '';
    }
  });
  const [copiedDraft, setCopiedDraft] = useState(false);

  const handleDraftChange = (val: string) => {
    setDraft(val);
    try {
      window.localStorage.setItem(NOTEPAD_KEY, val);
    } catch {}
  };

  const wordCount = draft.trim() ? draft.trim().split(/\s+/).length : 0;

  return (
    <div className={`overflow-hidden rounded-xl border ${cardCls}`}>
      {/* ÜST TRANSPORT BAR (FL Studio Tarzı) */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 ${borderCls} ${
          darkMode ? 'bg-neutral-900/90' : 'bg-neutral-100/90'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 pr-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5500]" />
            <span className="text-xs font-bold tracking-wider uppercase">OzSound DAW</span>
          </div>

          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded px-3.5 py-1.5 text-xs font-bold text-white transition ${
              isPlaying ? 'bg-red-600 hover:bg-red-500' : 'bg-[#ff5500] hover:opacity-90'
            }`}
          >
            {isPlaying ? (
              <>
                <Square className="h-3 w-3 fill-current" /> {isEn ? 'STOP' : 'DURDUR'}
              </>
            ) : (
              <>
                <Play className="h-3 w-3 fill-current" /> {isEn ? 'PLAY' : 'ÇAL'}
              </>
            )}
          </button>

          {/* BPM LCD Gösterge */}
          <div
            className={`flex items-center gap-2 rounded border px-2.5 py-1 ${borderCls} ${
              darkMode ? 'bg-black/60' : 'bg-white'
            }`}
          >
            <span className="font-mono text-xs font-bold tabular-nums text-[#ff5500]">
              {bpm} BPM
            </span>
            <input
              type="range"
              min={60}
              max={190}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              aria-label="BPM"
              className="h-1 w-20 cursor-pointer accent-[#ff5500]"
            />
            <button
              type="button"
              onClick={handleTapTempo}
              className={`cursor-pointer rounded px-1.5 py-0.5 text-[10px] font-semibold hover:text-[#ff5500] ${
                darkMode ? 'bg-neutral-800 text-neutral-300' : 'bg-neutral-200 text-neutral-700'
              }`}
            >
              TAP
            </button>
          </div>

          {/* Preset Seçici */}
          <select
            aria-label="Pattern Preset"
            value={activePresetId}
            onChange={(e) => applyPreset(e.target.value)}
            className={`cursor-pointer rounded border px-2 py-1.5 text-xs font-medium focus:outline-none ${
              darkMode
                ? 'border-neutral-700 bg-neutral-900 text-neutral-200'
                : 'border-neutral-300 bg-white text-neutral-800'
            }`}
          >
            {STUDIO_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                Preset: {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={clearPattern}
            className={`inline-flex cursor-pointer items-center gap-1 rounded border px-2.5 py-1.5 text-xs text-neutral-400 hover:border-red-500 hover:text-red-500 ${borderCls}`}
          >
            <Trash2 className="h-3.5 w-3.5" /> {isEn ? 'Clear' : 'Temizle'}
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handleExportWav}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[#ff5500] bg-[#ff5500]/10 px-3 py-1.5 text-xs font-semibold text-[#ff5500] hover:bg-[#ff5500] hover:text-white disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {exporting
              ? isEn
                ? 'Rendering...'
                : 'Hazırlanıyor...'
              : isEn
                ? 'Export WAV (4 Bar)'
                : 'WAV İndir (4 Bar)'}
          </button>
        </div>
      </div>

      {/* DAW ÇALIŞMA SEKMELERİ */}
      <div className={`flex flex-wrap items-center gap-1 border-b px-3 py-2 ${borderCls}`}>
        {(
          [
            ['rack', isEn ? 'Channel Rack (16-Step)' : 'Channel Rack (Ritim)', Music2],
            ['piano', isEn ? 'Piano Roll (Melody)' : 'Piano Roll (Melodi)', Music2],
            ['mixer', isEn ? 'Mixer & Master FX' : 'Mikser & Efektler', Sliders],
            ['vocal', isEn ? 'Vocal Rec & Lyrics' : 'Vokal Kayıt & Sözler', Mic],
            ['mix', isEn ? 'Mix Coach' : 'Mix Analizi', Activity],
            ['tuner', isEn ? 'Tuner' : 'Akort Aleti', Gauge],
            ['ideas', isEn ? 'Idea Vault' : 'Fikir Kasası', Mic],
            ['songwriter', isEn ? 'Songwriter Pad' : 'Söz & Hece Defteri', FileText],
            ['certificate', isEn ? 'SHA-256 Cert' : 'Zaman Damgası', Check],
          ] as [DawTab, string, typeof Music2][]
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setDawTab(key)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition ${
              dawTab === key
                ? 'bg-[#ff5500] text-white'
                : 'text-neutral-500 hover:text-current'
            }`}
          >
            <Icon className="h-3.5 w-3.5" /> {label}
          </button>
        ))}
      </div>

      {/* 1. CHANNEL RACK (FL Studio 4-4-4-4 Step Grid) */}
      {dawTab === 'rack' && (
        <div className="overflow-x-auto p-4">
          <div className="min-w-[680px] space-y-2">
            {/* Step LED Başlıkları */}
            <div className="flex items-center gap-2 pl-[178px]">
              <div className="grid flex-1 grid-cols-16 gap-1">
                {Array.from({ length: 16 }).map((_, idx) => (
                  <div
                    key={idx}
                    className={`flex h-4 items-center justify-center rounded-sm font-mono text-[10px] tabular-nums ${
                      currentStep === idx
                        ? 'bg-[#ff5500] font-bold text-white'
                        : idx % 4 === 0
                          ? 'text-neutral-400'
                          : 'text-neutral-600'
                    }`}
                  >
                    {idx + 1}
                  </div>
                ))}
              </div>
            </div>

            {channels.map((ch) => (
              <div
                key={ch.id}
                className={`flex items-center gap-2 rounded-md border p-1.5 ${subCardCls}`}
              >
                {/* Kanal Kontrolleri */}
                <div className="flex w-[170px] shrink-0 items-center gap-1.5">
                  <span
                    className="h-7 w-1.5 rounded-full"
                    style={{ backgroundColor: ch.color }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const g = ensureAudioGraph();
                      if (g) triggerDrumSound(g.ctx, g.input, ch.id, g.ctx.currentTime, ch.volume, 0);
                    }}
                    className="min-w-0 flex-1 cursor-pointer truncate text-left text-xs font-semibold hover:text-[#ff5500]"
                    title="Önizle"
                  >
                    {ch.name}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setChannels((prev) =>
                        prev.map((c) => (c.id === ch.id ? { ...c, muted: !c.muted } : c))
                      )
                    }
                    className={`h-5 w-5 cursor-pointer rounded text-[10px] font-bold ${
                      ch.muted
                        ? 'bg-red-600 text-white'
                        : darkMode
                          ? 'bg-neutral-800 text-neutral-400 hover:text-white'
                          : 'bg-neutral-200 text-neutral-700 hover:text-neutral-950'
                    }`}
                    title="Mute"
                  >
                    M
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setChannels((prev) =>
                        prev.map((c) => (c.id === ch.id ? { ...c, solo: !c.solo } : c))
                      )
                    }
                    className={`h-5 w-5 cursor-pointer rounded text-[10px] font-bold ${
                      ch.solo
                        ? 'bg-amber-500 text-black'
                        : darkMode
                          ? 'bg-neutral-800 text-neutral-400 hover:text-white'
                          : 'bg-neutral-200 text-neutral-700 hover:text-neutral-950'
                    }`}
                    title="Solo"
                  >
                    S
                  </button>
                </div>

                {/* 16 Step Pads (4'lü FL blok renklendirmesi) */}
                <div className="grid flex-1 grid-cols-16 gap-1">
                  {ch.steps.map((active, stepIdx) => {
                    const isGroupAlt = Math.floor(stepIdx / 4) % 2 === 1;
                    const isHead = currentStep === stepIdx;
                    return (
                      <button
                        key={stepIdx}
                        type="button"
                        onClick={() =>
                          setChannels((prev) =>
                            prev.map((c) =>
                              c.id === ch.id
                                ? {
                                    ...c,
                                    steps: c.steps.map((v, i) => (i === stepIdx ? !v : v)),
                                  }
                                : c
                            )
                          )
                        }
                        aria-label={`${ch.name} step ${stepIdx + 1}`}
                        style={
                          active
                            ? { backgroundColor: ch.color, borderColor: ch.color }
                            : undefined
                        }
                        className={`h-8 cursor-pointer rounded border transition ${
                          active
                            ? isHead
                              ? 'scale-105 brightness-125'
                              : 'opacity-90 hover:opacity-100'
                            : isHead
                              ? 'border-[#ff5500] bg-[#ff5500]/20'
                              : isGroupAlt
                                ? darkMode
                                  ? 'border-neutral-700/70 bg-neutral-800/80 hover:border-neutral-500'
                                  : 'border-neutral-300 bg-neutral-200/80 hover:border-neutral-400'
                                : darkMode
                                  ? 'border-neutral-800 bg-neutral-950 hover:border-neutral-600'
                                  : 'border-neutral-200 bg-white hover:border-neutral-400'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. PIANO ROLL (Melodi Editörü) */}
      {dawTab === 'piano' && (
        <div className="overflow-x-auto p-4">
          <div className="mb-2 flex items-center justify-between text-xs text-neutral-500">
            <span>
              {isEn
                ? 'Click keys on the left to preview, click grid cells to draw melody notes (Am scale).'
                : 'Soldaki piyano tuşlarına basarak sesi duy, kutulara tıklayarak melodi yaz (La Minör / Am).'}
            </span>
          </div>
          <div className="min-w-[680px] space-y-1">
            {PIANO_NOTES.map((note, rowIdx) => (
              <div key={note.name} className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const g = ensureAudioGraph();
                    if (g) triggerPianoNote(g.ctx, g.input, note.freq, g.ctx.currentTime, 0.42, 0.3);
                  }}
                  className={`flex h-7 w-14 shrink-0 cursor-pointer items-center justify-center rounded border font-mono text-[11px] font-bold transition hover:border-[#ff5500] hover:text-[#ff5500] ${
                    darkMode
                      ? 'border-neutral-700 bg-neutral-900 text-neutral-200'
                      : 'border-neutral-300 bg-neutral-100 text-neutral-800'
                  }`}
                >
                  {note.name}
                </button>
                <div className="grid flex-1 grid-cols-16 gap-1">
                  {melody[rowIdx].map((active, colIdx) => {
                    const isHead = currentStep === colIdx;
                    const isBeat = colIdx % 4 === 0;
                    return (
                      <button
                        key={colIdx}
                        type="button"
                        onClick={() => {
                          const nextVal = !active;
                          setMelody((prev) =>
                            prev.map((row, r) =>
                              r === rowIdx ? row.map((v, c) => (c === colIdx ? nextVal : v)) : row
                            )
                          );
                          if (nextVal) {
                            const g = ensureAudioGraph();
                            if (g)
                              triggerPianoNote(g.ctx, g.input, note.freq, g.ctx.currentTime, 0.36, 0.22);
                          }
                        }}
                        aria-label={`${note.name} step ${colIdx + 1}`}
                        className={`h-7 cursor-pointer rounded-sm border transition ${
                          active
                            ? isHead
                              ? 'border-[#ff5500] bg-[#ff5500] brightness-125'
                              : 'border-[#ff5500] bg-[#ff5500]/85 hover:bg-[#ff5500]'
                            : isHead
                              ? 'border-[#ff5500]/60 bg-[#ff5500]/15'
                              : isBeat
                                ? darkMode
                                  ? 'border-neutral-800 bg-neutral-900/90 hover:border-neutral-600'
                                  : 'border-neutral-300 bg-neutral-100 hover:border-neutral-400'
                                : darkMode
                                  ? 'border-neutral-800/60 bg-neutral-950 hover:border-neutral-700'
                                  : 'border-neutral-200 bg-white hover:border-neutral-400'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. MİKSER & MASTER FX */}
      {dawTab === 'mixer' && (
        <div className="grid grid-cols-1 gap-4 p-4 lg:grid-cols-3">
          {/* Kanal Faderları */}
          <div className={`rounded-lg border p-4 lg:col-span-2 ${subCardCls}`}>
            <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-400">
              <Volume2 className="h-3.5 w-3.5 text-[#ff5500]" />
              {isEn ? 'Channel Faders' : 'Kanal Mikseri'}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {channels.map((ch) => (
                <div key={ch.id} className={`rounded border p-3 space-y-2 ${borderCls}`}>
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="truncate" style={{ color: ch.color }}>
                      {ch.name}
                    </span>
                    <span className="font-mono text-[10px] text-neutral-500">
                      {Math.round(ch.volume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={ch.volume}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setChannels((prev) =>
                        prev.map((c) => (c.id === ch.id ? { ...c, volume: v } : c))
                      );
                    }}
                    className="h-1.5 w-full cursor-pointer accent-[#ff5500]"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Master FX */}
          <div className={`rounded-lg border p-4 space-y-3.5 ${subCardCls}`}>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#ff5500]">
              <Sliders className="h-3.5 w-3.5" /> Master FX
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span>Master Volume</span>
                <span className="font-mono text-neutral-400">{Math.round(masterVol * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={masterVol}
                onChange={(e) => setMasterVol(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer accent-[#ff5500]"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span>Low-Pass Filter</span>
                <span className="font-mono text-neutral-400">{filterCutoff} Hz</span>
              </div>
              <input
                type="range"
                min={350}
                max={16000}
                step={50}
                value={filterCutoff}
                onChange={(e) => setFilterCutoff(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer accent-[#ff5500]"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span>Echo / Delay Mix</span>
                <span className="font-mono text-neutral-400">{Math.round(delayMix * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={0.65}
                step={0.02}
                value={delayMix}
                onChange={(e) => setDelayMix(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer accent-[#ff5500]"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span>Groove Swing</span>
                <span className="font-mono text-neutral-400">{swing}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={35}
                step={1}
                value={swing}
                onChange={(e) => setSwing(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer accent-[#ff5500]"
              />
            </div>
          </div>
        </div>
      )}

      {/* 4. VOKAL KAYIT & SÖZ DEFTERİ */}
      {dawTab === 'vocal' && (
        <div className="grid grid-cols-1 gap-4 p-4 lg:grid-cols-2">
          <div className={`rounded-lg border p-4 space-y-3 ${subCardCls}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Mic className="h-4 w-4 text-[#ff5500]" />
                {isEn ? 'Vocal Demo Recorder' : 'Vokal & Demo Kaydedici'}
              </div>
              <span className="font-mono text-xs tabular-nums text-neutral-500">
                {Math.floor(recordSec / 60)}:{String(recordSec % 60).padStart(2, '0')}
              </span>
            </div>
            <p className="text-xs text-neutral-500">
              {isEn
                ? 'Play your beat above and record your vocals live on top of it.'
                : 'Yukarıdaki beati çalarken kulaklıkla üzerine canlı vokal demosu kaydedebilirsin.'}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {!recording ? (
                <button
                  type="button"
                  onClick={startRecording}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-[#ff5500] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                >
                  <Mic className="h-3.5 w-3.5" /> {isEn ? 'Record Vocal' : 'Kayda Başla'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <Square className="h-3 w-3 fill-current" /> {isEn ? 'Stop' : 'Kaydı Durdur'}
                </button>
              )}
              {recordedUrl && !recording && (
                <a
                  href={recordedUrl}
                  download={`ozsound-vokal-${Date.now()}.webm`}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-medium hover:border-[#ff5500] hover:text-[#ff5500] ${borderCls}`}
                >
                  <Download className="h-3.5 w-3.5" /> {isEn ? 'Download' : 'İndir'}
                </a>
              )}
            </div>
            {recError && <p className="text-xs text-red-500">{recError}</p>}
            {recordedUrl && !recording && (
              <audio controls src={recordedUrl} className="mt-1 h-9 w-full" />
            )}
          </div>

          <div className={`flex flex-col rounded-lg border p-4 space-y-2 ${subCardCls}`}>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold">
                <FileText className="h-4 w-4 text-[#ff5500]" />
                {isEn ? 'Lyric Notepad' : 'Şarkı Sözü Defteri'}
              </span>
              <div className="flex items-center gap-2 text-[11px] text-neutral-500">
                <span>
                  {wordCount} {isEn ? 'words' : 'kelime'}
                </span>
                {draft.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(draft).catch(() => {});
                      setCopiedDraft(true);
                      window.setTimeout(() => setCopiedDraft(false), 1800);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 text-[#ff5500]"
                  >
                    {copiedDraft ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copiedDraft ? (isEn ? 'Copied' : 'Kopyalandı') : isEn ? 'Copy' : 'Kopyala'}
                  </button>
                )}
              </div>
            </div>
            <textarea
              rows={6}
              value={draft}
              onChange={(e) => handleDraftChange(e.target.value)}
              placeholder={
                isEn
                  ? 'Write lyrics or chords here (auto-saved)...'
                  : 'Sözlerini ve akor notlarını buraya yaz (otomatik kaydedilir)...'
              }
              className={`w-full flex-1 rounded border p-2.5 text-xs focus:border-[#ff5500] focus:outline-none ${
                darkMode
                  ? 'border-neutral-800 bg-neutral-950 text-neutral-100'
                  : 'border-neutral-300 bg-white text-neutral-900'
              }`}
            />
          </div>
        </div>
      )}

      {(dawTab === 'mix' || dawTab === 'tuner' || dawTab === 'ideas') && (
        <StudioExtraTools mode={dawTab} darkMode={darkMode} lang={lang} />
      )}

      {(dawTab === 'songwriter' || dawTab === 'certificate') && (
        <div className="p-4">
          <SongwriterAndCertTools
            mode={dawTab}
            darkMode={darkMode}
            lang={lang}
            artistName={artistName}
            myTracks={myTracks}
            onExportLyricsToUpload={onExportLyricsToUpload}
          />
        </div>
      )}
    </div>
  );
}
