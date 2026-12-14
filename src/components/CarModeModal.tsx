import React, { useEffect, useMemo, useRef } from 'react';
import { Car, Heart, Pause, Play, SkipBack, SkipForward, X } from 'lucide-react';
import type { Track } from '../types/music';
import { formatTime } from '../store/useMusicStore';
import { UI_STRINGS, type AppLang } from '../lib/i18n';
import { getActiveLyricIndex, parseTimedLyricsWithInterludes } from '../lib/timedLyrics';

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
  onSeek?: (sec: number) => void;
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
  onSeek,
  onToggleLike,
}: CarModeModalProps) {
  const activeLineRef = useRef<HTMLButtonElement | null>(null);

  const timedLines = useMemo(
    () => parseTimedLyricsWithInterludes(track?.lyrics, track?.durationSec || 180),
    [track?.lyrics, track?.durationSec],
  );

  const activeIdx = getActiveLyricIndex(timedLines, currentTime);

  useEffect(() => {
    if (!isOpen) return;
    activeLineRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [activeIdx, isOpen]);

  if (!isOpen || !track) return null;
  const s = UI_STRINGS[lang];

  const total = Math.max(track.durationSec, 1);
  const pct = Math.min(100, Math.max(0, (currentTime / total) * 100));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={s.carMode}
      className="fixed inset-0 z-50 flex flex-col bg-[#080808] px-5 py-4 text-white select-none sm:px-8 sm:py-6"
    >
      {/* Üst Bar */}
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between pb-4">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#ff5500]">
          <Car className="h-4 w-4" />
          {s.carMode}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-neutral-700 px-4 py-2 text-sm font-semibold text-neutral-200 hover:border-white hover:text-white"
        >
          <X className="h-4 w-4" /> {s.exit}
        </button>
      </div>

      {/* Ana 2 Sütunlu CarPlay Düzeni */}
      <div className="mx-auto grid min-h-0 w-full max-w-6xl flex-1 grid-cols-1 gap-6 overflow-y-auto md:grid-cols-12 md:gap-8 md:overflow-hidden">
        {/* SOL SÜTUN: Ambiyanslı Albüm Kapağı + Parça Bilgisi + İlerleme + Büyük Kontroller + Beğen */}
        <div className="flex flex-col items-center justify-center gap-5 md:col-span-5">
          {/* Ambiyanslı Albüm Kapağı */}
          <div className="relative w-full max-w-[260px] sm:max-w-[300px]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-4 -z-0 overflow-hidden rounded-3xl opacity-50 blur-3xl"
            >
              {track.coverImageUrl ? (
                <img
                  src={track.coverImageUrl}
                  alt=""
                  className="h-full w-full scale-125 object-cover saturate-150"
                />
              ) : (
                <div
                  className="h-full w-full"
                  style={{
                    background:
                      'radial-gradient(circle at 35% 35%, rgba(255,85,0,0.45), rgba(24,24,24,0.15) 70%)',
                  }}
                />
              )}
            </div>
            <div className="relative z-10 aspect-square w-full overflow-hidden rounded-2xl border border-white/10 shadow-2xl">
              {track.coverImageUrl ? (
                <img
                  src={track.coverImageUrl}
                  alt={track.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-neutral-900 text-5xl font-bold text-neutral-400">
                  {track.title.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>
          </div>

          {/* Parça & Sanatçı */}
          <div className="w-full max-w-sm text-center">
            <div className="text-[11px] font-medium uppercase tracking-widest text-neutral-500">
              {track.genre}
            </div>
            <h2 className="mt-1 truncate text-2xl font-bold tracking-tight sm:text-3xl">
              {track.title}
            </h2>
            <p className="mt-0.5 truncate text-base font-medium text-neutral-400">{track.artist}</p>
          </div>

          {/* İlerleme Çubuğu */}
          <div className="w-full max-w-sm space-y-1.5">
            <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-800">
              <div
                className="h-full bg-[#ff5500] transition-all duration-200"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="flex justify-between text-xs font-medium tabular-nums text-neutral-400">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(total)}</span>
            </div>
          </div>

          {/* Dev Kontroller + Beğen */}
          <div className="flex w-full max-w-sm flex-col items-center gap-3.5">
            <div className="flex w-full items-center justify-center gap-5">
              <button
                type="button"
                onClick={onPrev}
                aria-label="Önceki parça"
                className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-2xl border border-neutral-800 bg-neutral-900 text-white active:scale-95 sm:h-18 sm:w-18"
              >
                <SkipBack className="h-7 w-7" />
              </button>

              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
                className="flex h-20 w-20 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white active:scale-95 sm:h-22 sm:w-22"
              >
                {isPlaying ? <Pause className="h-9 w-9" /> : <Play className="ml-1 h-9 w-9" />}
              </button>

              <button
                type="button"
                onClick={onNext}
                aria-label="Sonraki parça"
                className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-2xl border border-neutral-800 bg-neutral-900 text-white active:scale-95 sm:h-18 sm:w-18"
              >
                <SkipForward className="h-7 w-7" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onToggleLike(track.id)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-7 py-2.5 text-sm font-semibold transition active:scale-95 ${
                track.likedByMe
                  ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]'
                  : 'border-neutral-800 bg-neutral-900 text-neutral-300'
              }`}
            >
              <Heart className={`h-4 w-4 ${track.likedByMe ? 'fill-[#ff5500] text-[#ff5500]' : ''}`} />
              {track.likedByMe ? s.liked : s.like}
            </button>
          </div>
        </div>

        {/* SAĞ SÜTUN: Büyük Apple Music Tarzı Kelime Kelime Şarkı Sözleri Kutusu */}
        <div className="flex min-h-[260px] flex-col rounded-2xl border border-neutral-800/80 bg-neutral-900/40 p-5 sm:p-7 md:col-span-7 md:min-h-0">
          <div className="mb-3 text-xs font-semibold uppercase tracking-widest text-neutral-500">
            {s.timedLyrics}
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto pr-2">
            {timedLines.length > 0 ? (
              timedLines.map((line, idx) => {
                const isActive = idx === activeIdx;
                const isPast = activeIdx >= 0 && idx < activeIdx;
                const lineProgress = isActive
                  ? Math.min(
                      1,
                      Math.max(
                        0,
                        (currentTime - line.timeSec) / Math.max(0.4, line.endSec - line.timeSec)
                      )
                    )
                  : isPast
                    ? 1
                    : 0;

                if (line.isInterlude) {
                  return (
                    <button
                      key={`car-interlude-${idx}`}
                      ref={isActive ? activeLineRef : undefined}
                      type="button"
                      onClick={() => onSeek?.(line.timeSec)}
                      className="flex w-full cursor-pointer items-center gap-2.5 px-2 py-3 text-left"
                    >
                      {[0, 1, 2].map((dot) => {
                        const lit = isActive && lineProgress >= dot / 3;
                        return (
                          <span
                            key={dot}
                            className="inline-block h-3 w-3 rounded-full bg-white transition-all duration-300"
                            style={{
                              opacity: isActive ? (lit ? 0.95 : 0.25) : 0.18,
                              transform: lit ? 'translateY(-3px) scale(1.15)' : 'translateY(0)',
                            }}
                          />
                        );
                      })}
                    </button>
                  );
                }

                return (
                  <button
                    key={`car-line-${idx}`}
                    ref={isActive ? activeLineRef : undefined}
                    type="button"
                    onClick={() => onSeek?.(line.timeSec)}
                    className="block w-full cursor-pointer rounded-lg px-2 py-1.5 text-left transition-all duration-300"
                  >
                    {isActive ? (
                      <span className="flex flex-wrap gap-x-2 gap-y-1 text-2xl font-bold leading-snug tracking-tight text-white sm:text-3xl">
                        {line.text.split(/\s+/).filter(Boolean).map((word, wi, arr) => {
                          const ratio = wi / Math.max(arr.length, 1);
                          const lit = lineProgress >= ratio;
                          return (
                            <span
                              key={`${wi}-${word}`}
                              className="inline-block transition-all duration-200"
                              style={{
                                opacity: lit ? 1 : 0.32,
                                transform: lit ? 'translateY(-3px)' : 'translateY(0)',
                              }}
                            >
                              {word}
                            </span>
                          );
                        })}
                      </span>
                    ) : (
                      <span
                        className="block text-xl font-semibold leading-snug text-neutral-300 transition-opacity duration-300 sm:text-2xl"
                        style={{ opacity: isPast ? 0.3 : 0.4 }}
                      >
                        {line.text}
                      </span>
                    )}
                  </button>
                );
              })
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-neutral-500">
                {s.noLyrics}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
