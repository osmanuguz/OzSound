import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Download,
  Gauge,
  Mic,
  Play,
  Square,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import type { AppLang } from '../lib/i18n';
import { deleteAudioBlob, getAudioBlob, saveAudioBlob } from '../lib/audioDb';

interface StudioExtraToolsProps {
  mode: 'mix' | 'tuner' | 'ideas';
  darkMode: boolean;
  lang: AppLang;
}

interface MixReport {
  fileName: string;
  durationSec: number;
  sampleRate: number;
  channels: number;
  approxLufs: number;
  peakDb: number;
  crestDb: number;
  clippingSamples: number;
  stereoWidthPct: number;
  bassPct: number;
  midPct: number;
  treblePct: number;
  estimatedBpm: number;
  tips: string[];
}

interface SavedIdea {
  id: string;
  title: string;
  note: string;
  durationSec: number;
  createdAt: string;
}

const IDEAS_STORAGE_KEY = 'ozsound-studio-ideas-v1';
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
const GUITAR_STRINGS = [
  { label: 'E2 (6. Tel)', note: 'E2', freq: 82.41 },
  { label: 'A2 (5. Tel)', note: 'A2', freq: 110.0 },
  { label: 'D3 (4. Tel)', note: 'D3', freq: 146.83 },
  { label: 'G3 (3. Tel)', note: 'G3', freq: 196.0 },
  { label: 'B3 (2. Tel)', note: 'B3', freq: 246.94 },
  { label: 'E4 (1. Tel)', note: 'E4', freq: 329.63 },
] as const;

function detectPitchAutoCorrelate(buf: Float32Array, sampleRate: number): number {
  let rms = 0;
  for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / buf.length);
  if (rms < 0.015) return -1;

  const minLag = Math.floor(sampleRate / 1000);
  const maxLag = Math.min(Math.floor(sampleRate / 65), Math.floor(buf.length / 2));
  let bestLag = -1;
  let bestCorr = 0;

  for (let lag = minLag; lag < maxLag; lag++) {
    let corr = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < maxLag; i++) {
      const a = buf[i];
      const b = buf[i + lag];
      corr += a * b;
      normA += a * a;
      normB += b * b;
    }
    const denom = Math.sqrt(normA * normB) || 1;
    const score = corr / denom;
    if (score > bestCorr && score > 0.84) {
      bestCorr = score;
      bestLag = lag;
    }
  }
  return bestLag > 0 ? sampleRate / bestLag : -1;
}

function freqToNoteInfo(freq: number): { note: string; cents: number; targetHz: number } {
  const midi = Math.round(12 * Math.log2(freq / 440) + 69);
  const targetHz = 440 * Math.pow(2, (midi - 69) / 12);
  const cents = Math.round(1200 * Math.log2(freq / targetHz));
  const name = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return { note: `${name}${octave}`, cents, targetHz };
}

async function analyzeAudioFile(file: File, isEn: boolean): Promise<MixReport> {
  const arrBuf = await file.arrayBuffer();
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  try {
    const audioBuf = await ctx.decodeAudioData(arrBuf.slice(0));
    const left = audioBuf.getChannelData(0);
    const right = audioBuf.numberOfChannels > 1 ? audioBuf.getChannelData(1) : left;
    const len = left.length;
    const sr = audioBuf.sampleRate;

    let sumSq = 0;
    let peak = 0;
    let clippingSamples = 0;
    let midSq = 0;
    let sideSq = 0;

    // 1. derece basit filtrelerle Bas (<250Hz), Mid, Tiz (>4kHz) enerji oranları
    let lpState = 0;
    let hpPrevIn = 0;
    let hpState = 0;
    const lpAlpha = (2 * Math.PI * 250) / (sr + 2 * Math.PI * 250);
    const hpAlpha = sr / (sr + 2 * Math.PI * 4000);
    let bassSq = 0;
    let trebleSq = 0;
    let midBandSq = 0;

    const stride = len > sr * 90 ? 2 : 1;
    let counted = 0;
    for (let i = 0; i < len; i += stride) {
      const l = left[i];
      const r = right[i];
      const mono = 0.5 * (l + r);
      const side = 0.5 * (l - r);
      const absMax = Math.max(Math.abs(l), Math.abs(r));
      if (absMax > peak) peak = absMax;
      if (absMax >= 0.992) clippingSamples++;
      sumSq += mono * mono;
      midSq += mono * mono;
      sideSq += side * side;

      lpState += lpAlpha * (mono - lpState);
      hpState = hpAlpha * (hpState + mono - hpPrevIn);
      hpPrevIn = mono;
      const midVal = mono - lpState - hpState;
      bassSq += lpState * lpState;
      trebleSq += hpState * hpState;
      midBandSq += midVal * midVal;
      counted++;
    }

    const rms = Math.sqrt(sumSq / Math.max(1, counted));
    const approxLufs = Number((20 * Math.log10(Math.max(rms, 1e-6)) - 0.691).toFixed(1));
    const peakDb = Number((20 * Math.log10(Math.max(peak, 1e-6))).toFixed(1));
    const crestDb = Number(Math.max(0, peakDb - approxLufs).toFixed(1));
    const stereoWidthPct =
      audioBuf.numberOfChannels > 1
        ? Math.min(100, Math.round((Math.sqrt(sideSq) / (Math.sqrt(midSq) + 1e-6)) * 115))
        : 0;

    const totalBand = bassSq + midBandSq + trebleSq + 1e-9;
    const bassPct = Math.round((bassSq / totalBand) * 100);
    const treblePct = Math.round((trebleSq / totalBand) * 100);
    const midPct = Math.max(0, 100 - bassPct - treblePct);

    // Otomatik BPM tahmini (enerji zarfı otokorelasyonu)
    const hop = Math.max(1, Math.floor(sr / 100)); // ~100 Hz zarf
    const envLen = Math.min(3000, Math.floor(len / hop)); // ilk 30 sn
    const env = new Float32Array(envLen);
    for (let f = 0; f < envLen; f++) {
      let e = 0;
      const start = f * hop;
      for (let k = 0; k < hop && start + k < len; k += 4) {
        const s = left[start + k];
        e += s * s;
      }
      env[f] = Math.sqrt(e);
    }
    const envRate = sr / hop;
    const minLag = Math.floor((envRate * 60) / 170);
    const maxLag = Math.min(envLen - 1, Math.floor((envRate * 60) / 72));
    let bestBpmLag = minLag;
    let bestBpmScore = -1;
    for (let lag = minLag; lag <= maxLag; lag++) {
      let s = 0;
      for (let i = 0; i < envLen - lag; i++) {
        s += env[i] * env[i + lag];
      }
      if (s > bestBpmScore) {
        bestBpmScore = s;
        bestBpmLag = lag;
      }
    }
    const estimatedBpm = Math.round((envRate * 60) / Math.max(1, bestBpmLag));

    const tips: string[] = [];
    if (clippingSamples > 25 || peakDb > -0.3) {
      tips.push(
        isEn
          ? `True peak hits ${peakDb} dBFS (${clippingSamples} clipped samples). Lower limiter ceiling to -1.0 dBFS.`
          : `Tepe seviye ${peakDb} dBFS (${clippingSamples} patlama örneği). Limiter tavanını -1.0 dBFS'e çekmen önerilir.`
      );
    } else {
      tips.push(
        isEn
          ? `Clean headroom at ${peakDb} dBFS with zero harsh clipping.`
          : `Tepe seviyesi ${peakDb} dBFS ile temiz ve patlamasız görünüyor.`
      );
    }

    if (approxLufs > -9.5) {
      tips.push(
        isEn
          ? `Master is quite loud (${approxLufs} LUFS). Backing off compression by ~2 dB preserves dynamics.`
          : `Ses yüksekliği (${approxLufs} LUFS) oldukça agresif; kompresörü ~2 dB rahatlatmak dinamikleri korur.`
      );
    } else if (approxLufs < -18) {
      tips.push(
        isEn
          ? `Level is quiet (${approxLufs} LUFS). Raising gain toward -14 LUFS will match streaming loudness.`
          : `Ses seviyesi düşük (${approxLufs} LUFS); streaming standardı için -14 LUFS civarına yaklaştırabilirsin.`
      );
    } else {
      tips.push(
        isEn
          ? `Great streaming loudness (${approxLufs} LUFS, target is around -14 LUFS).`
          : `Streaming platformları için dengeli ses yüksekliği (${approxLufs} LUFS, ideal hedef ~-14 LUFS).`
      );
    }

    if (bassPct > 58) {
      tips.push(
        isEn
          ? 'Low-end is heavy; consider a gentle high-pass cut under 35 Hz to clear muddiness.'
          : 'Alt frekanslar yoğun; 35 Hz altına yumuşak bir high-pass filtresi eklemek miksi ferahlatır.'
      );
    } else if (treblePct > 35) {
      tips.push(
        isEn
          ? 'High frequencies are bright; watch sibilance around 6–9 kHz with a de-esser.'
          : 'Tizler belirgin; 6–9 kHz aralığında hafif bir de-esser sesi daha pürüzsüz yapar.'
      );
    }

    return {
      fileName: file.name,
      durationSec: Math.round(audioBuf.duration),
      sampleRate: sr,
      channels: audioBuf.numberOfChannels,
      approxLufs,
      peakDb,
      crestDb,
      clippingSamples,
      stereoWidthPct,
      bassPct,
      midPct,
      treblePct,
      estimatedBpm,
      tips,
    };
  } finally {
    ctx.close().catch(() => {});
  }
}

export const StudioExtraTools: React.FC<StudioExtraToolsProps> = ({
  mode,
  darkMode,
  lang,
}) => {
  const isEn = lang === 'en';
  const borderCls = darkMode ? 'border-[#242429]' : 'border-neutral-200';
  const subCls = darkMode ? 'border-[#242429] bg-[#0B0B0D]' : 'border-neutral-200 bg-neutral-50';
  const mutedCls = darkMode ? 'text-neutral-400' : 'text-neutral-500';

  // --- 1. AI MIX ANALİZİ ---
  const [analyzing, setAnalyzing] = useState(false);
  const [mixError, setMixError] = useState<string | null>(null);
  const [report, setReport] = useState<MixReport | null>(null);

  const handleAnalyzeFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnalyzing(true);
    setMixError(null);
    try {
      const res = await analyzeAudioFile(file, isEn);
      setReport(res);
    } catch {
      setMixError(
        isEn
          ? 'Could not decode audio file. Try MP3 or WAV.'
          : 'Ses dosyası çözümlenemedi. Lütfen MP3 veya WAV dosyası dene.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  // --- 2. CANLI AKORT ALETİ (TUNER) ---
  const [tunerActive, setTunerActive] = useState(false);
  const [tunerError, setTunerError] = useState<string | null>(null);
  const [detectedFreq, setDetectedFreq] = useState<number | null>(null);
  const tunerStreamRef = useRef<MediaStream | null>(null);
  const tunerCtxRef = useRef<AudioContext | null>(null);
  const tunerRafRef = useRef<number | null>(null);

  const stopTuner = () => {
    if (tunerRafRef.current !== null) {
      cancelAnimationFrame(tunerRafRef.current);
      tunerRafRef.current = null;
    }
    tunerStreamRef.current?.getTracks().forEach((t) => t.stop());
    tunerStreamRef.current = null;
    tunerCtxRef.current?.close().catch(() => {});
    tunerCtxRef.current = null;
    setTunerActive(false);
    setDetectedFreq(null);
  };

  useEffect(() => {
    return () => stopTuner();
  }, []);

  const startTuner = async () => {
    setTunerError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setTunerError(isEn ? 'Microphone unavailable.' : 'Mikrofon desteklenmiyor.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      src.connect(analyser);

      tunerStreamRef.current = stream;
      tunerCtxRef.current = ctx;
      setTunerActive(true);

      const buf = new Float32Array(analyser.fftSize);
      const loop = () => {
        analyser.getFloatTimeDomainData(buf);
        const hz = detectPitchAutoCorrelate(buf, ctx.sampleRate);
        if (hz > 60 && hz < 1100) {
          setDetectedFreq(Number(hz.toFixed(1)));
        }
        tunerRafRef.current = requestAnimationFrame(loop);
      };
      loop();
    } catch {
      setTunerError(isEn ? 'Microphone permission denied.' : 'Mikrofon izni verilmedi.');
    }
  };

  const playReferenceTone = (freq: number) => {
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.28, ctx.currentTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.4);
      window.setTimeout(() => ctx.close().catch(() => {}), 1500);
    } catch {
      // ignore
    }
  };

  // --- 3. HIZLI MELODİ / FİKİR KAYDEDİCİ ---
  const [ideas, setIdeas] = useState<SavedIdea[]>(() => {
    try {
      const raw = window.localStorage.getItem(IDEAS_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? (parsed as SavedIdea[]) : [];
    } catch {
      return [];
    }
  });
  const [ideaTitle, setIdeaTitle] = useState('');
  const [ideaNote, setIdeaNote] = useState('');
  const [ideaRecording, setIdeaRecording] = useState(false);
  const [ideaRecSec, setIdeaRecSec] = useState(0);
  const [ideaErr, setIdeaErr] = useState<string | null>(null);
  const [playingIdeaId, setPlayingIdeaId] = useState<string | null>(null);
  const ideaRecorderRef = useRef<MediaRecorder | null>(null);
  const ideaChunksRef = useRef<Blob[]>([]);
  const ideaAudioRef = useRef<HTMLAudioElement | null>(null);
  const ideaSecRef = useRef(0);

  useEffect(() => {
    if (!ideaRecording) return;
    const id = window.setInterval(() => {
      ideaSecRef.current += 1;
      setIdeaRecSec(ideaSecRef.current);
    }, 1000);
    return () => window.clearInterval(id);
  }, [ideaRecording]);

  const persistIdeas = (next: SavedIdea[]) => {
    setIdeas(next);
    try {
      window.localStorage.setItem(IDEAS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const startIdeaRecording = async () => {
    setIdeaErr(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setIdeaErr(isEn ? 'Microphone recording unavailable.' : 'Mikrofon kaydı desteklenmiyor.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      ideaChunksRef.current = [];
      ideaSecRef.current = 0;
      setIdeaRecSec(0);
      const mr = new MediaRecorder(stream);
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) ideaChunksRef.current.push(ev.data);
      };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(ideaChunksRef.current, { type: mr.mimeType || 'audio/webm' });
        const id = `idea-${Date.now()}`;
        await saveAudioBlob(id, blob).catch(() => {});
        const entry: SavedIdea = {
          id,
          title:
            ideaTitle.trim() ||
            (isEn ? `Melody Sketch #${ideas.length + 1}` : `Melodi Taslağı #${ideas.length + 1}`),
          note: ideaNote.trim(),
          durationSec: Math.max(1, ideaSecRef.current),
          createdAt: new Date().toLocaleString('tr-TR', {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
          }),
        };
        persistIdeas([entry, ...ideas].slice(0, 25));
        setIdeaTitle('');
        setIdeaNote('');
      };
      ideaRecorderRef.current = mr;
      mr.start();
      setIdeaRecording(true);
    } catch {
      setIdeaErr(isEn ? 'Microphone permission denied.' : 'Mikrofon izni verilmedi.');
    }
  };

  const stopIdeaRecording = () => {
    ideaRecorderRef.current?.stop();
    setIdeaRecording(false);
  };

  const playIdea = async (idea: SavedIdea) => {
    if (playingIdeaId === idea.id) {
      ideaAudioRef.current?.pause();
      setPlayingIdeaId(null);
      return;
    }
    const blob = await getAudioBlob(idea.id).catch(() => null);
    if (!blob) return;
    if (ideaAudioRef.current) {
      ideaAudioRef.current.pause();
    }
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.onended = () => {
      setPlayingIdeaId(null);
      URL.revokeObjectURL(url);
    };
    ideaAudioRef.current = audio;
    setPlayingIdeaId(idea.id);
    audio.play().catch(() => setPlayingIdeaId(null));
  };

  const downloadIdea = async (idea: SavedIdea) => {
    const blob = await getAudioBlob(idea.id).catch(() => null);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${idea.title.replace(/[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ_-]/g, '') || idea.id}.webm`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2500);
  };

  const removeIdea = async (id: string) => {
    if (playingIdeaId === id) {
      ideaAudioRef.current?.pause();
      setPlayingIdeaId(null);
    }
    await deleteAudioBlob(id).catch(() => {});
    persistIdeas(ideas.filter((x) => x.id !== id));
  };

  if (mode === 'mix') {
    return (
      <div className="space-y-4 p-4">
        <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${subCls}`}>
          <div>
            <div className="flex items-center gap-2 text-sm font-bold">
              <Activity className="h-4 w-4 text-[#ff5500]" />
              {isEn ? 'On-Device Mix & Mastering Coach' : 'Cihaz İçi Mix & Mastering Analizi'}
            </div>
            <p className={`mt-0.5 text-xs ${mutedCls}`}>
              {isEn
                ? 'Analyze LUFS loudness, peak clipping, spectral balance, stereo width & BPM locally.'
                : 'MP3/WAV dosyanı cihazında analiz ederek LUFS, clipping, bas-mid-tiz dengesi ve BPM raporunu çıkar.'}
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#ff5500] px-4 py-2 text-xs font-bold text-white hover:brightness-110">
            <Upload className="h-3.5 w-3.5" />
            {analyzing
              ? isEn
                ? 'Analyzing...'
                : 'Analiz Ediliyor...'
              : isEn
                ? 'Select Audio File'
                : 'Ses Dosyası Seç'}
            <input
              type="file"
              accept="audio/*"
              onChange={handleAnalyzeFile}
              className="hidden"
            />
          </label>
        </div>

        {mixError && <p className="text-xs text-red-400">{mixError}</p>}

        {report && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {[
                { k: 'LUFS (Yaklaşık)', v: `${report.approxLufs} dB` },
                { k: 'True Peak', v: `${report.peakDb} dBFS` },
                { k: isEn ? 'Dynamics' : 'Dinamik Aralık', v: `${report.crestDb} dB` },
                { k: isEn ? 'Stereo Width' : 'Stereo Genişlik', v: `%${report.stereoWidthPct}` },
                { k: isEn ? 'Est. BPM' : 'Tahmini BPM', v: `${report.estimatedBpm}` },
              ].map((m) => (
                <div key={m.k} className={`rounded-xl border p-3 ${subCls}`}>
                  <div className={`text-[10px] font-bold uppercase tracking-wider ${mutedCls}`}>
                    {m.k}
                  </div>
                  <div className="mt-1 text-base font-black tabular-nums text-[#ff5500]">
                    {m.v}
                  </div>
                </div>
              ))}
            </div>

            <div className={`space-y-2.5 rounded-xl border p-4 ${subCls}`}>
              <div className="flex items-center justify-between text-xs font-bold">
                <span>{isEn ? 'Frequency Balance' : 'Frekans Dengesi (Bas / Mid / Tiz)'}</span>
                <span className={mutedCls}>
                  {report.fileName} · {report.sampleRate} Hz
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                {[
                  { label: 'Bas', pct: report.bassPct },
                  { label: 'Mid', pct: report.midPct },
                  { label: 'Tiz', pct: report.treblePct },
                ].map((b) => (
                  <div key={b.label} className="space-y-1">
                    <div className="flex justify-between">
                      <span className={mutedCls}>{b.label}</span>
                      <span className="font-bold tabular-nums">%{b.pct}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#1E1E22]">
                      <div
                        className="h-full rounded-full bg-[#ff5500]"
                        style={{ width: `${Math.min(100, b.pct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className={`space-y-2 rounded-xl border p-4 ${subCls}`}>
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#ff5500]">
                {isEn ? 'Mastering Recommendations' : 'Mastering Önerileri'}
              </div>
              {report.tips.map((tip, idx) => (
                <div key={`tip-${idx}`} className="flex items-start gap-2 text-xs">
                  {report.clippingSamples > 25 && idx === 0 ? (
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  )}
                  <span>{tip}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (mode === 'tuner') {
    const info = detectedFreq ? freqToNoteInfo(detectedFreq) : null;
    const inTune = info !== null && Math.abs(info.cents) <= 5;
    const meterRatio = info ? Math.max(0, Math.min(100, ((info.cents + 50) / 100) * 100)) : 50;

    return (
      <div className="grid grid-cols-1 gap-4 p-4 lg:grid-cols-2">
        <div className={`flex flex-col items-center justify-between gap-4 rounded-xl border p-5 text-center ${subCls}`}>
          <div className="flex w-full items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold">
              <Gauge className="h-4 w-4 text-[#ff5500]" />
              {isEn ? 'Live Chromatic Tuner' : 'Canlı Enstrüman Akort Aleti'}
            </span>
            {!tunerActive ? (
              <button
                type="button"
                onClick={startTuner}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#ff5500] px-3.5 py-1.5 text-xs font-bold text-white"
              >
                <Mic className="h-3.5 w-3.5" />
                {isEn ? 'Start Tuner' : 'Mikrofonu Aç'}
              </button>
            ) : (
              <button
                type="button"
                onClick={stopTuner}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white"
              >
                <Square className="h-3 w-3 fill-current" />
                {isEn ? 'Stop' : 'Durdur'}
              </button>
            )}
          </div>

          <div className="py-2">
            <div
              className={`text-5xl font-black tracking-tight tabular-nums ${
                inTune ? 'text-emerald-400' : 'text-[#ff5500]'
              }`}
            >
              {info ? info.note : '--'}
            </div>
            <div className={`mt-1 font-mono text-xs ${mutedCls}`}>
              {detectedFreq ? `${detectedFreq} Hz` : isEn ? 'Play a note...' : 'Bir tel veya nota çal...'}
              {info ? ` · ${info.cents > 0 ? `+${info.cents}` : info.cents}¢` : ''}
            </div>
          </div>

          <div className="w-full max-w-xs space-y-1">
            <div className="relative h-2.5 w-full rounded-full bg-[#1E1E22]">
              <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-emerald-400/70" />
              <div
                className={`absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-75 ${
                  inTune ? 'bg-emerald-400' : 'bg-[#ff5500]'
                }`}
                style={{ left: `${meterRatio}%` }}
              />
            </div>
            <div className={`flex justify-between text-[10px] font-mono ${mutedCls}`}>
              <span>-50¢</span>
              <span>{inTune ? (isEn ? 'IN TUNE' : 'TAM AKORT') : '0¢'}</span>
              <span>+50¢</span>
            </div>
          </div>

          {tunerError && <p className="text-xs text-red-400">{tunerError}</p>}
        </div>

        <div className={`space-y-3 rounded-xl border p-5 ${subCls}`}>
          <div className="flex items-center gap-1.5 text-xs font-bold">
            <Volume2 className="h-4 w-4 text-[#ff5500]" />
            {isEn ? 'Guitar Reference Tones (EADGBE)' : 'Gitar Referans Sesleri (Standart EADGBE)'}
          </div>
          <p className={`text-xs ${mutedCls}`}>
            {isEn
              ? 'Tap any string to hear its exact reference frequency.'
              : 'Kulağınla akort etmek için herhangi bir tele basarak referans tonunu dinle.'}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {GUITAR_STRINGS.map((st) => (
              <button
                key={st.note}
                type="button"
                onClick={() => playReferenceTone(st.freq)}
                className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-bold transition hover:border-[#ff5500] hover:text-[#ff5500] ${borderCls}`}
              >
                <span>{st.label}</span>
                <span className={`font-mono text-[11px] ${mutedCls}`}>{st.freq} Hz</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // mode === 'ideas'
  return (
    <div className="grid grid-cols-1 gap-4 p-4 lg:grid-cols-2">
      <div className={`space-y-3 rounded-xl border p-4 ${subCls}`}>
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-sm font-bold">
            <Mic className="h-4 w-4 text-[#ff5500]" />
            {isEn ? 'Quick Melody / Idea Recorder' : 'Hızlı Melodi & Fikir Kaydedici'}
          </span>
          <span className="font-mono text-xs tabular-nums text-[#ff5500]">
            {Math.floor(ideaRecSec / 60)}:{String(ideaRecSec % 60).padStart(2, '0')}
          </span>
        </div>
        <input
          type="text"
          value={ideaTitle}
          onChange={(e) => setIdeaTitle(e.target.value)}
          placeholder={isEn ? 'Idea title (e.g. Chorus hook Am)' : 'Taslak adı (örn: Nakarat melodisi Am)'}
          className={`w-full rounded-xl border px-3 py-2 text-xs focus:border-[#ff5500] focus:outline-none ${borderCls} bg-transparent`}
        />
        <input
          type="text"
          value={ideaNote}
          onChange={(e) => setIdeaNote(e.target.value)}
          placeholder={isEn ? 'Optional chord / BPM note...' : 'İsteğe bağlı akor / BPM notu...'}
          className={`w-full rounded-xl border px-3 py-2 text-xs focus:border-[#ff5500] focus:outline-none ${borderCls} bg-transparent`}
        />
        {!ideaRecording ? (
          <button
            type="button"
            onClick={startIdeaRecording}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#ff5500] px-4 py-2 text-xs font-bold text-white hover:brightness-110"
          >
            <Mic className="h-3.5 w-3.5" />
            {isEn ? 'Record Idea' : 'Fikir Kaydet'}
          </button>
        ) : (
          <button
            type="button"
            onClick={stopIdeaRecording}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-red-600 px-4 py-2 text-xs font-bold text-white"
          >
            <Square className="h-3 w-3 fill-current" />
            {isEn ? 'Stop & Save' : 'Durdur ve Kasaya Kaydet'}
          </button>
        )}
        {ideaErr && <p className="text-xs text-red-400">{ideaErr}</p>}
      </div>

      <div className={`space-y-2.5 rounded-xl border p-4 ${subCls}`}>
        <div className="text-xs font-bold">
          {isEn ? `Saved Ideas (${ideas.length})` : `Kayıtlı Fikirlerim (${ideas.length})`}
        </div>
        {ideas.length === 0 ? (
          <p className={`py-6 text-center text-xs ${mutedCls}`}>
            {isEn
              ? 'No voice sketches saved yet. Record your first melody idea.'
              : 'Henüz kayıtlı melodi fikri yok. Aklına gelen ilk melodiyi hemen kaydet.'}
          </p>
        ) : (
          <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
            {ideas.map((idea) => (
              <div
                key={idea.id}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${borderCls}`}
              >
                <button
                  type="button"
                  onClick={() => playIdea(idea)}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#ff5500] text-white">
                    {playingIdeaId === idea.id ? (
                      <Square className="h-3 w-3 fill-current" />
                    ) : (
                      <Play className="ml-0.5 h-3 w-3 fill-current" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate font-bold">{idea.title}</div>
                    <div className={`truncate text-[10.5px] ${mutedCls}`}>
                      {idea.durationSec}s · {idea.createdAt}
                      {idea.note ? ` · ${idea.note}` : ''}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => downloadIdea(idea)}
                  aria-label="İndir"
                  className="cursor-pointer p-1 text-neutral-400 hover:text-[#ff5500]"
                >
                  <Download className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => removeIdea(idea.id)}
                  aria-label="Sil"
                  className="cursor-pointer p-1 text-neutral-400 hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
