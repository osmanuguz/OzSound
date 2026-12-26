import React, { useEffect, useRef, useState } from 'react';
import {
  Car,
  ChevronUp,
  Heart,
  ListMusic,
  Maximize2,
  Pause,
  Play,
  Radio,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Track } from '../types/music';
import { formatTime } from '../store/useMusicStore';
import { UI_STRINGS, type AppLang } from '../lib/i18n';

export type SpatialMode = 'standard' | 'atmos_hrtf' | 'concert' | 'bass_boost';

const SPATIAL_ORDER: SpatialMode[] = ['standard', 'atmos_hrtf', 'concert', 'bass_boost'];

interface PlayerBarProps {
  track: Track | null;
  isPlaying: boolean;
  shuffle: boolean;
  repeatOne: boolean;
  radioMode?: boolean;
  darkMode: boolean;
  lang?: AppLang;
  currentTime: number;
  duration: number;
  volume: number;
  spatialMode: SpatialMode;
  playbackRate: number;
  sleepMinutesLeft: number | null;
  onTogglePlay: () => void;
  onToggleShuffle: () => void;
  onToggleRepeatOne: () => void;
  onToggleRadioMode?: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
  onVolumeChange: (v: number) => void;
  onSpatialModeChange: (m: SpatialMode) => void;
  onPlaybackRateChange: (r: number) => void;
  onSleepTimerChange: (mins: number | null) => void;
  onToggleLike: (id: string) => void;
  onOpenNowPlaying: () => void;
  onOpenCarMode?: () => void;
}

/** Referans 2A — Tam genişlikte düz, mat koyu alt oynatıcı çubuğu (sıfır neon) */
export function PlayerBar({
  track,
  isPlaying,
  shuffle,
  repeatOne,
  radioMode = true,
  darkMode,
  lang = 'tr',
  currentTime,
  duration,
  volume,
  spatialMode,
  onTogglePlay,
  onToggleShuffle,
  onToggleRepeatOne,
  onToggleRadioMode,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onSpatialModeChange,
  onToggleLike,
  onOpenNowPlaying,
  onOpenCarMode,
}: PlayerBarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const lastScrollYRef = useRef(0);

  useEffect(() => {
    setCollapsed(false);
  }, [track?.id]);

  // Yalnızca mobil dar ekranlarda aşağı kaydırınca kompakt kapsüle küçült; masaüstünde 2A gibi sabit dursun
  useEffect(() => {
    const onScroll = () => {
      if (window.innerWidth >= 768) {
        if (collapsed) setCollapsed(false);
        return;
      }
      const y = window.scrollY;
      if (y > lastScrollYRef.current + 12 && y > 40) {
        setCollapsed(true);
      } else if (y < 20) {
        setCollapsed(false);
      }
      lastScrollYRef.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [collapsed]);

  if (!track) return null;
  const s = UI_STRINGS[lang];

  const spatialTitle =
    spatialMode === 'atmos_hrtf'
      ? 'HQ · 3D Atmos'
      : spatialMode === 'concert'
        ? 'HQ · Konser'
        : spatialMode === 'bass_boost'
          ? 'HQ · Bas'
          : 'HQ · Lossless';

  const cycleSpatial = () => {
    const idx = SPATIAL_ORDER.indexOf(spatialMode);
    onSpatialModeChange(SPATIAL_ORDER[(idx + 1) % SPATIAL_ORDER.length]);
  };

  const pct = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  return (
    <>
      {collapsed && (
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          aria-label={lang === 'en' ? 'Show player bar' : 'Oynatıcıyı göster'}
          className={`fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-40 flex cursor-pointer items-center gap-2 rounded-full border p-1.5 pr-3.5 shadow-lg transition md:hidden ${
            darkMode
              ? 'border-[#242429] bg-[#131316] text-neutral-100'
              : 'border-neutral-200 bg-white text-neutral-900'
          }`}
        >
          {track.coverImageUrl ? (
            <img
              src={track.coverImageUrl}
              alt={track.title}
              className="h-8 w-8 rounded-full object-cover"
            />
          ) : (
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ff5500] text-[10px] font-bold text-white">
              {track.title.slice(0, 2).toUpperCase()}
            </span>
          )}
          <span className="max-w-[130px] truncate text-xs font-semibold">{track.title}</span>
          <ChevronUp className="h-3.5 w-3.5 text-[#ff5500]" />
        </button>
      )}

      <footer
        className={`fixed inset-x-0 bottom-0 z-40 border-t transition-transform duration-200 ${
          darkMode
            ? 'border-[#1E1E22] bg-[#0E0E11] text-neutral-100'
            : 'border-neutral-200 bg-white text-neutral-900'
        } ${collapsed ? 'translate-y-full md:translate-y-0' : 'translate-y-0'}`}
      >
        <div className="mx-auto flex max-w-[1600px] flex-col gap-2 px-4 py-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] sm:px-5 md:h-[76px] md:flex-row md:items-center md:justify-between md:py-0">
          {/* Sol: 44x44 Kapak + Başlık/Sanatçı + Kalp */}
          <div className="flex min-w-0 items-center gap-3 md:w-72">
            <button
              type="button"
              onClick={onOpenNowPlaying}
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left transition hover:opacity-90"
              title={lang === 'en' ? 'Open full screen' : 'Tam ekran görünümü aç'}
            >
              {track.coverImageUrl ? (
                <img
                  src={track.coverImageUrl}
                  alt={track.title}
                  className="h-11 w-11 shrink-0 rounded-md border border-white/10 object-cover"
                />
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-[#ff5500] to-[#2b1206] text-xs font-bold text-white">
                  {track.title.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="truncate text-[13px] font-semibold leading-snug">{track.title}</div>
                <div className="truncate text-[11px] text-neutral-400">{track.artist}</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => onToggleLike(track.id)}
              aria-label={lang === 'en' ? 'Like' : 'Beğen'}
              className="cursor-pointer p-1 text-neutral-400 transition hover:text-[#ff5500]"
            >
              <Heart
                className={`h-4 w-4 ${track.likedByMe ? 'fill-[#ff5500] text-[#ff5500]' : ''}`}
              />
            </button>
          </div>

          {/* Orta: Referans 2A sırasıyla Shuffle · Prev · Play(#FF5500) · Next · Repeat + İnce Çubuk */}
          <div className="flex flex-1 flex-col items-center gap-1.5 px-2">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={onToggleShuffle}
                aria-label={lang === 'en' ? 'Shuffle' : 'Karıştır'}
                className={`cursor-pointer transition ${
                  shuffle
                    ? 'text-[#ff5500]'
                    : darkMode
                      ? 'text-neutral-400 hover:text-white'
                      : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                <Shuffle className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onPrev}
                aria-label={lang === 'en' ? 'Previous' : 'Önceki'}
                className={`cursor-pointer transition ${
                  darkMode ? 'text-neutral-300 hover:text-white' : 'text-neutral-700 hover:text-neutral-950'
                }`}
              >
                <SkipBack className="h-4 w-4 fill-current" />
              </button>
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={
                  isPlaying
                    ? lang === 'en'
                      ? 'Pause'
                      : 'Duraklat'
                    : lang === 'en'
                      ? 'Play'
                      : 'Oynat'
                }
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white transition hover:brightness-110"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-4 w-4 fill-current" />
                )}
              </button>
              <button
                type="button"
                onClick={onNext}
                aria-label={lang === 'en' ? 'Next' : 'Sonraki'}
                className={`cursor-pointer transition ${
                  darkMode ? 'text-neutral-300 hover:text-white' : 'text-neutral-700 hover:text-neutral-950'
                }`}
              >
                <SkipForward className="h-4 w-4 fill-current" />
              </button>
              <button
                type="button"
                onClick={onToggleRepeatOne}
                aria-label={lang === 'en' ? 'Repeat track' : 'Parçayı tekrarla'}
                className={`cursor-pointer transition ${
                  repeatOne
                    ? 'text-[#ff5500]'
                    : darkMode
                      ? 'text-neutral-400 hover:text-white'
                      : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                <Repeat1 className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex w-full max-w-xl items-center gap-2.5 text-[11px] font-medium tabular-nums text-neutral-400">
              <span className="min-w-[2.25rem] text-right">{formatTime(currentTime)}</span>
              <div
                role="slider"
                aria-label="Şarkı ilerleme"
                aria-valuemin={0}
                aria-valuemax={Math.max(duration, 1)}
                aria-valuenow={Math.min(currentTime, duration)}
                tabIndex={0}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  onSeek(Math.round(ratio * Math.max(duration, 1)));
                }}
                className={`relative h-[3px] flex-1 cursor-pointer overflow-hidden rounded-full ${
                  darkMode ? 'bg-[#27272A]' : 'bg-neutral-200'
                }`}
              >
                <div
                  className="h-full rounded-full bg-[#ff5500]"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="min-w-[2.25rem]">{formatTime(duration)}</span>
            </div>
          </div>

          {/* Sağ: Referans 2A sade ikonlar + ses sürgüsü + kare çerçeveli HQ rozeti */}
          <div className="hidden items-center justify-end gap-3 md:flex md:w-72">
            {onToggleRadioMode && (
              <button
                type="button"
                onClick={onToggleRadioMode}
                title={lang === 'en' ? 'Auto Radio Flow' : 'Otomatik Radyo Akışı'}
                className={`cursor-pointer transition ${
                  radioMode ? 'text-[#ff5500]' : 'text-neutral-400 hover:text-white'
                }`}
              >
                <Radio className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onOpenNowPlaying}
              title={lang === 'en' ? 'Full Screen & Lyrics' : 'Tam Ekran & Sözler'}
              className={`cursor-pointer transition ${
                darkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              <ListMusic className="h-4 w-4" />
            </button>
            {onOpenCarMode && (
              <button
                type="button"
                onClick={onOpenCarMode}
                title={s.carMode}
                className={`cursor-pointer transition ${
                  darkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                <Car className="h-4 w-4" />
              </button>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onVolumeChange(volume > 0 ? 0 : 0.75)}
                aria-label="Ses"
                className={`cursor-pointer transition ${
                  darkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                {volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => onVolumeChange(Number(e.target.value))}
                aria-label="Ses seviyesi"
                className="h-1 w-20 cursor-pointer accent-neutral-200"
              />
            </div>
            <button
              type="button"
              onClick={cycleSpatial}
              title={spatialTitle}
              className={`cursor-pointer rounded border px-1.5 py-0.5 text-[10px] font-bold tracking-wider transition ${
                spatialMode !== 'standard'
                  ? 'border-[#ff5500] text-[#ff5500]'
                  : darkMode
                    ? 'border-[#3F3F46] text-neutral-300 hover:border-neutral-200 hover:text-white'
                    : 'border-neutral-300 text-neutral-700 hover:border-neutral-900'
              }`}
            >
              HQ
            </button>
            <button
              type="button"
              onClick={onOpenNowPlaying}
              aria-label="Tam ekran"
              className={`cursor-pointer transition ${
                darkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </footer>
    </>
  );
}
