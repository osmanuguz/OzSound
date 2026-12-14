import React from 'react';
import { Car, Heart, Pause, Play, SkipBack, SkipForward, X } from 'lucide-react';
import type { Track } from '../types/music';
import { formatTime } from '../store/useMusicStore';
import { UI_STRINGS, type AppLang } from '../lib/i18n';

interface CarModeModalProps {
  isOpen: boolean;
  lang?: AppLang;
  track: Track | null;
  isPlaying: boolean;
  currentTime: number;
  onClose: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleLike: (id: string) => void;
}

export function CarModeModal({
  isOpen,
  lang = 'tr',
  track,
  isPlaying,
  currentTime,
  onClose,
  onTogglePlay,
  onPrev,
  onNext,
  onToggleLike,
}: CarModeModalProps) {
  if (!isOpen || !track) return null;
  const s = UI_STRINGS[lang];

  const total = Math.max(track.durationSec, 1);
  const pct = Math.min(100, Math.max(0, (currentTime / total) * 100));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sürüş Modu"
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#080808] px-6 py-6 text-white select-none"
    >
      {/* Üst Bar */}
      <div className="mx-auto flex w-full max-w-2xl items-center justify-between">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#ff5500]">
          <Car className="h-4 w-4" />
          {s.carMode}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-neutral-700 px-4 py-2.5 text-sm font-semibold text-neutral-200 hover:border-white hover:text-white"
        >
          <X className="h-5 w-5" /> {s.exit}
        </button>
      </div>

      {/* Orta: Büyük Parça Bilgisi & İlerleme */}
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center text-center">
        <div className="text-xs font-medium uppercase tracking-widest text-neutral-500">
          {track.genre}
        </div>
        <h2 className="mt-2 line-clamp-2 text-3xl font-bold tracking-tight sm:text-5xl">
          {track.title}
        </h2>
        <p className="mt-2 text-lg font-medium text-neutral-400 sm:text-2xl">{track.artist}</p>

        <div className="mt-8 w-full space-y-2">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-neutral-800">
            <div
              className="h-full bg-[#ff5500] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex justify-between text-sm font-medium tabular-nums text-neutral-400">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(total)}</span>
          </div>
        </div>
      </div>

      {/* Alt: Dev Dokunmatik Kontroller */}
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-6 pb-4">
        <div className="flex w-full items-center justify-around gap-4">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Önceki parça"
            className="flex h-20 w-20 cursor-pointer items-center justify-center rounded-2xl border border-neutral-800 bg-neutral-900 text-white active:scale-95 sm:h-24 sm:w-24"
          >
            <SkipBack className="h-9 w-9" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
            className="flex h-24 w-24 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white active:scale-95 sm:h-28 sm:w-28"
          >
            {isPlaying ? <Pause className="h-12 w-12" /> : <Play className="ml-1.5 h-12 w-12" />}
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label="Sonraki parça"
            className="flex h-20 w-20 cursor-pointer items-center justify-center rounded-2xl border border-neutral-800 bg-neutral-900 text-white active:scale-95 sm:h-24 sm:w-24"
          >
            <SkipForward className="h-9 w-9" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onToggleLike(track.id)}
          className={`inline-flex cursor-pointer items-center gap-2.5 rounded-xl border px-8 py-3.5 text-base font-semibold transition active:scale-95 ${
            track.likedByMe
              ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]'
              : 'border-neutral-800 bg-neutral-900 text-neutral-300'
          }`}
        >
          <Heart className={`h-5 w-5 ${track.likedByMe ? 'fill-[#ff5500] text-[#ff5500]' : ''}`} />
          {track.likedByMe ? s.liked : s.like}
        </button>
      </div>
    </div>
  );
}
