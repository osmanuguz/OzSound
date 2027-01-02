import React, { useEffect, useRef, useState } from 'react';
import { CloudRain, Disc, Flame, Pause, Play, RotateCcw, Timer, Wind, X } from 'lucide-react';
import type { AppLang } from '../lib/i18n';

interface AmbiencePomodoroModalProps {
  isOpen: boolean;
  darkMode: boolean;
  lang: AppLang;
  onClose: () => void;
}

type LayerKey = 'rain' | 'vinyl' | 'fire' | 'wind';

interface AudioLayersEngine {
  ctx: AudioContext;
  gains: Record<LayerKey, GainNode>;
  stopAll: () => void;
}

function createNoiseBuffer(ctx: AudioContext, type: LayerKey): AudioBuffer {
  const sr = ctx.sampleRate || 44100;
  const len = sr * 3;
  const buf = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (type === 'rain' || type === 'wind') {
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        d[i] = (b0 + b1 + b2 + white * 0.06) * 0.6;
      } else if (type === 'vinyl') {
        const pop = Math.random() < 0.00055 ? (Math.random() * 2 - 1) * 0.85 : 0;
        d[i] = white * 0.025 + pop;
      } else {
        // fireplace warm crackle
        b0 = 0.992 * b0 + white * 0.04;
        const spark = Math.random() < 0.0009 ? (Math.random() * 2 - 1) * 0.7 : 0;
        d[i] = b0 * 1.6 + spark;
      }
    }
  }
  return buf;
}

function startAmbienceEngine(): AudioLayersEngine {
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  const gains = {} as Record<LayerKey, GainNode>;
  const sources: AudioBufferSourceNode[] = [];

  (['rain', 'vinyl', 'fire', 'wind'] as LayerKey[]).forEach((key) => {
    const src = ctx.createBufferSource();
    src.buffer = createNoiseBuffer(ctx, key);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    if (key === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 1200;
      filter.Q.value = 0.5;
    } else if (key === 'vinyl') {
      filter.type = 'highpass';
      filter.frequency.value = 1800;
    } else if (key === 'fire') {
      filter.type = 'lowpass';
      filter.frequency.value = 420;
    } else {
      filter.type = 'bandpass';
      filter.frequency.value = 520;
      filter.Q.value = 1.6;
    }

    const g = ctx.createGain();
    g.gain.value = 0;
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start();
    sources.push(src);
    gains[key] = g;
  });

  return {
    ctx,
    gains,
    stopAll: () => {
      sources.forEach((s) => {
        try {
          s.stop();
        } catch {
          // ignore
        }
      });
      ctx.close().catch(() => {});
    },
  };
}

export const AmbiencePomodoroModal: React.FC<AmbiencePomodoroModalProps> = ({
  isOpen,
  darkMode,
  lang,
  onClose,
}) => {
  const isEn = lang === 'en';
  const [levels, setLevels] = useState<Record<LayerKey, number>>({
    rain: 0,
    vinyl: 0,
    fire: 0,
    wind: 0,
  });
  const engineRef = useRef<AudioLayersEngine | null>(null);

  // Pomodoro state (25m focus / 5m break)
  const [mode, setMode] = useState<'focus' | 'break'>('focus');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [completedSessions, setCompletedSessions] = useState(0);

  useEffect(() => {
    const anyOn = Object.values(levels).some((v) => v > 0);
    if (anyOn && !engineRef.current) {
      engineRef.current = startAmbienceEngine();
    }
    if (engineRef.current) {
      if (engineRef.current.ctx.state === 'suspended') {
        engineRef.current.ctx.resume().catch(() => {});
      }
      (['rain', 'vinyl', 'fire', 'wind'] as LayerKey[]).forEach((k) => {
        const gainVal = (levels[k] / 100) * (k === 'vinyl' ? 0.35 : 0.45);
        engineRef.current?.gains[k].gain.setTargetAtTime(gainVal, engineRef.current.ctx.currentTime, 0.08);
      });
    }
  }, [levels]);

  useEffect(() => {
    return () => {
      engineRef.current?.stopAll();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          // Soft chime
          try {
            const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            const c = new Ctx();
            const o = c.createOscillator();
            const g = c.createGain();
            o.frequency.value = 528;
            g.gain.setValueAtTime(0.18, c.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.9);
            o.connect(g);
            g.connect(c.destination);
            o.start();
            o.stop(c.currentTime + 0.95);
            window.setTimeout(() => c.close().catch(() => {}), 1100);
          } catch {
            // ignore
          }
          if (mode === 'focus') {
            setCompletedSessions((s) => s + 1);
            setMode('break');
            return 5 * 60;
          }
          setMode('focus');
          return 25 * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, mode]);

  if (!isOpen) return null;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const layerItems: { key: LayerKey; label: string; icon: React.ReactNode }[] = [
    { key: 'rain', label: isEn ? 'Rain' : 'Yağmur Sesi', icon: <CloudRain className="h-4 w-4 text-sky-400" /> },
    { key: 'vinyl', label: isEn ? 'Vinyl Crackle' : 'Plak Çıtırtısı', icon: <Disc className="h-4 w-4 text-amber-400" /> },
    { key: 'fire', label: isEn ? 'Fireplace' : 'Şömine', icon: <Flame className="h-4 w-4 text-[#ff5500]" /> },
    { key: 'wind', label: isEn ? 'Night Breeze' : 'Gece Rüzgarı', icon: <Wind className="h-4 w-4 text-emerald-400" /> },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Focus Ambience & Pomodoro' : 'Odak Ambiyans Mikseri & Pomodoro'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-md overflow-hidden rounded-3xl border shadow-2xl ${
          darkMode ? 'border-[#242429] bg-[#131316] text-neutral-100' : 'border-neutral-200 bg-white text-neutral-900'
        }`}
      >
        <div className={`flex items-center justify-between border-b px-5 py-4 ${darkMode ? 'border-[#242429]' : 'border-neutral-200'}`}>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ff5500]/15 text-[#ff5500]">
              <Timer className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold">{isEn ? 'Focus Ambience & Pomodoro' : 'Odak Ambiyans & Pomodoro'}</h2>
              <p className="text-[11px] text-neutral-400">{isEn ? 'Mix live ambient layers over any track' : 'Çalan şarkının arkasına canlı ambiyans ekle'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/10 text-neutral-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          {/* Pomodoro Clock */}
          <div className="rounded-2xl border border-white/10 bg-[#0b0b0d] p-4 text-center">
            <div className="mb-2 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setMode('focus');
                  setSecondsLeft(25 * 60);
                }}
                className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-bold ${
                  mode === 'focus' ? 'bg-[#ff5500] text-white' : 'bg-white/5 text-neutral-400'
                }`}
              >
                {isEn ? 'Focus 25m' : 'Odak 25 dk'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setMode('break');
                  setSecondsLeft(5 * 60);
                }}
                className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-bold ${
                  mode === 'break' ? 'bg-emerald-500 text-white' : 'bg-white/5 text-neutral-400'
                }`}
              >
                {isEn ? 'Break 5m' : 'Mola 5 dk'}
              </button>
            </div>
            <div className="font-mono text-5xl font-black tracking-tight text-white">
              {mins}:{secs}
            </div>
            <div className="mt-3 flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setRunning((v) => !v)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#ff5500] px-5 py-2 text-xs font-bold text-white hover:bg-[#ff6a1a]"
              >
                {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {running ? (isEn ? 'Pause' : 'Duraklat') : (isEn ? 'Start' : 'Başlat')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(mode === 'focus' ? 25 * 60 : 5 * 60);
                }}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/5 text-neutral-300 hover:bg-white/10"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-[11px] text-neutral-500">
              {isEn ? `Completed sessions: ${completedSessions}` : `Tamamlanan odak seansı: ${completedSessions}`}
            </p>
          </div>

          {/* Ambience Sliders */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-neutral-300">
                {isEn ? 'Ambient Layers (keeps playing after closing)' : 'Ambiyans Katmanları (kapatınca çalmaya devam eder)'}
              </span>
              <button
                type="button"
                onClick={() => setLevels({ rain: 0, vinyl: 0, fire: 0, wind: 0 })}
                className="cursor-pointer text-[11px] text-neutral-400 hover:text-white"
              >
                {isEn ? 'Mute All' : 'Tümünü Kıs'}
              </button>
            </div>
            {layerItems.map((item) => (
              <div key={item.key} className="flex items-center gap-3 rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5">
                {item.icon}
                <span className="w-28 text-xs font-semibold">{item.label}</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={levels[item.key]}
                  onChange={(e) => setLevels((prev) => ({ ...prev, [item.key]: Number(e.target.value) }))}
                  className="flex-1 accent-[#ff5500]"
                />
                <span className="w-9 text-right text-[11px] font-mono text-neutral-400">{levels[item.key]}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
