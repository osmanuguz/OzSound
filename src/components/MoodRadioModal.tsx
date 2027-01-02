import React, { useMemo, useState } from 'react';
import { Gauge, Play, Radio, X } from 'lucide-react';
import type { Track } from '../types/music';
import type { AppLang } from '../lib/i18n';

interface MoodRadioModalProps {
  isOpen: boolean;
  tracks: Track[];
  darkMode: boolean;
  lang: AppLang;
  onStartRadio: (queueTracks: Track[], label: string) => void;
  onClose: () => void;
}

const MOOD_PRESETS = [
  { id: 'night', tr: 'Gece Sürüşü', en: 'Night Drive', bpm: 108, genres: ['Indie / Alternatif', 'Elektronik / EDM', 'R&B / Soul'] },
  { id: 'lofi', tr: 'Yağmurlu Lo-Fi', en: 'Rainy Lo-Fi', bpm: 84, genres: ['Lo-Fi / Beat', 'Enstrümantal', 'Klasik'] },
  { id: 'workout', tr: 'Antrenman 135+', en: 'Workout 135+', bpm: 138, genres: ['Elektronik / EDM', 'Rap / Hip-Hop', 'Rock / Metal'] },
  { id: 'acoustic', tr: 'Akustik Odak', en: 'Acoustic Focus', bpm: 96, genres: ['Akustik', 'Anadolu Rock', 'Caz / Blues', 'Türk Halk Müziği'] },
  { id: 'stage', tr: 'Enerjik Sahne', en: 'Live Stage Energy', bpm: 124, genres: ['Türkçe Pop', 'Pop', 'Anadolu Rock', 'Indie / Alternatif'] },
] as const;

export const MoodRadioModal: React.FC<MoodRadioModalProps> = ({
  isOpen,
  tracks,
  darkMode,
  lang,
  onStartRadio,
  onClose,
}) => {
  const isEn = lang === 'en';
  const [targetBpm, setTargetBpm] = useState<number>(112);
  const [selectedMood, setSelectedMood] = useState<string>('night');

  const activePreset = MOOD_PRESETS.find((m) => m.id === selectedMood) || MOOD_PRESETS[0];

  const matchingTracks = useMemo(() => {
    const pool = tracks.filter((t) => !t.isUnlistedDemo);
    const scored = pool.map((t) => {
      const bpm = t.bpm || 110;
      const bpmDist = Math.abs(bpm - targetBpm);
      const genreBonus = (activePreset.genres as readonly string[]).includes(t.genre) ? 40 : 0;
      return { track: t, score: Math.max(0, 60 - bpmDist) + genreBonus };
    });
    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, 18)
      .map((s) => s.track);
  }, [tracks, targetBpm, activePreset]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'BPM & Mood Radio' : 'BPM & Ruh Hali Radyosu'}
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
              <Radio className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold">{isEn ? 'BPM & Mood Radio' : 'BPM & Ruh Hali Radyosu'}</h2>
              <p className="text-[11px] text-neutral-400">{isEn ? 'Endless indie stream matched to your tempo' : 'Tempo ve ruh haline göre sonsuz bağımsız radyo'}</p>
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

        <div className="space-y-4 p-5">
          <div className="flex flex-wrap gap-2">
            {MOOD_PRESETS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setSelectedMood(m.id);
                  setTargetBpm(m.bpm);
                }}
                className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  selectedMood === m.id
                    ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff7a33]'
                    : 'border-white/10 bg-white/[0.04] text-neutral-300'
                }`}
              >
                {isEn ? m.en : m.tr}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0b0b0d] p-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-neutral-300">
                <Gauge className="h-4 w-4 text-[#ff5500]" />
                {isEn ? 'Target Tempo' : 'Hedef Tempo'}
              </span>
              <span className="font-mono text-base font-black text-[#ff5500]">{targetBpm} BPM</span>
            </div>
            <input
              type="range"
              min={65}
              max={160}
              value={targetBpm}
              onChange={(e) => setTargetBpm(Number(e.target.value))}
              className="w-full accent-[#ff5500]"
            />
            <div className="mt-1 flex justify-between text-[10px] text-neutral-500">
              <span>65 BPM ({isEn ? 'Slow' : 'Sakin'})</span>
              <span>115 BPM ({isEn ? 'Groove' : 'Orta'})</span>
              <span>160 BPM ({isEn ? 'Fast' : 'Hızlı'})</span>
            </div>
          </div>

          <div className="text-xs text-neutral-400">
            {isEn
              ? `${matchingTracks.length} matching indie tracks ready to stream.`
              : `Tempona uygun ${matchingTracks.length} bağımsız parça sıraya hazır.`}
          </div>

          <button
            type="button"
            disabled={matchingTracks.length === 0}
            onClick={() => {
              onStartRadio(matchingTracks, `${isEn ? activePreset.en : activePreset.tr} · ${targetBpm} BPM`);
              onClose();
            }}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#ff5500] px-4 py-3 text-xs font-bold text-white hover:bg-[#ff6a1a] disabled:opacity-50"
          >
            <Play className="h-4 w-4 fill-current" />
            {isEn ? 'Start Endless Mood Radio' : 'Sonsuz Radyoyu Başlat'}
          </button>
        </div>
      </div>
    </div>
  );
};
