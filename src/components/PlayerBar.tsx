import React, { useEffect, useRef, useState } from 'react';
import {
  Car,
  ChevronUp,
  Heart,
  Maximize2,
  MessageSquareText,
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
  const userPinnedRef = useRef(false);

  useEffect(() => {
    setCollapsed(false);
    userPinnedRef.current = false;
  }, [track?.id]);

  useEffect(() => {
    const checkOverlapAndScroll = () => {
      const y = window.scrollY;
      const goingDown = y > lastScrollYRef.current + 6;
      const mainEl = document.querySelector('main');
      const mainRect = mainEl?.getBoundingClientRect();
      // Ana içerik alt barın kapladığı alana (alt 96px) girdi mi?
      const contentUnderBar = Boolean(mainRect && mainRect.bottom > window.innerHeight - 92);

      if (goingDown && (y > 20 || contentUnderBar)) {
        userPinnedRef.current = false;
        setCollapsed(true);
      } else if (y < 16 && !contentUnderBar) {
        setCollapsed(false);
      } else if (contentUnderBar && !userPinnedRef.current && y > 10) {
        setCollapsed(true);
      }
      lastScrollYRef.current = y;
    };

    const onResize = () => {
      const mainEl = document.querySelector('main');
      const mainRect = mainEl?.getBoundingClientRect();
      const contentUnderBar = Boolean(mainRect && mainRect.bottom > window.innerHeight - 92);
      if (contentUnderBar && !userPinnedRef.current) {
        setCollapsed(true);
      } else if (!contentUnderBar && window.scrollY < 16) {
        setCollapsed(false);
      }
    };

    const mainEl = document.querySelector('main');
    const ro =
      typeof ResizeObserver !== 'undefined' && mainEl
        ? new ResizeObserver(() => {
            onResize();
          })
        : null;
    if (ro && mainEl) ro.observe(mainEl);

    window.addEventListener('scroll', checkOverlapAndScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('scroll', checkOverlapAndScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  if (!track) return null;
  const s = UI_STRINGS[lang];

  const spatialLabel =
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

  return (
    <>
      {/* Alt barın altına içerik geldiğinde gizlenen barı tek tıkla geri getiren mini cam buton (Telefon, Tablet & PC) */}
      {collapsed && (
        <button
          type="button"
          onClick={() => {
            userPinnedRef.current = true;
            setCollapsed(false);
          }}
          aria-label={lang === 'en' ? 'Show player bar' : 'Oynatıcıyı göster'}
          className={`fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-40 flex cursor-pointer items-center gap-2 rounded-full border p-1.5 pr-3.5 shadow-[0_10px_30px_rgba(0,0,0,0.65)] backdrop-blur-2xl transition hover:border-[#ff5500]/60 active:scale-95 sm:right-6 ${
            darkMode
              ? 'oz-glass-bar text-neutral-100'
              : 'border-neutral-200 bg-white/90 text-neutral-900'
          }`}
        >
          {track.coverImageUrl ? (
            <img
              src={track.coverImageUrl}
              alt={track.title}
              className="h-8 w-8 rounded-full border border-white/15 object-cover"
            />
          ) : (
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#ff5500] to-neutral-900 text-[10px] font-bold text-white">
              {track.title.slice(0, 2).toUpperCase()}
            </span>
          )}
          <span className="max-w-[140px] truncate text-xs font-semibold">{track.title}</span>
          <ChevronUp className="h-3.5 w-3.5 text-[#ff5500]" />
        </button>
      )}

      <footer
        className={`fixed inset-x-0 bottom-0 z-40 pb-[max(0.65rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pt-1 transition-all duration-300 sm:px-6 sm:pb-3.5 ${
          collapsed ? 'pointer-events-none translate-y-[120%] opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
      <div
        className={`mx-auto flex max-w-7xl flex-col gap-2 rounded-2xl border px-4 py-2.5 sm:px-5 md:flex-row md:items-center md:justify-between ${
          darkMode
            ? 'oz-glass-bar text-neutral-100'
            : 'border-neutral-200/90 bg-white/95 text-neutral-900 shadow-lg backdrop-blur-2xl'
        }`}
      >
        {/* Sol: Kapak + Ad + Kalp + Sözler */}
        <div className="flex min-w-0 items-center gap-3 md:w-72 lg:w-80">
          <button
            type="button"
            onClick={onOpenNowPlaying}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left hover:opacity-90"
            title={lang === 'en' ? 'Open full screen' : 'Tam ekran görünümü aç'}
          >
            {track.coverImageUrl ? (
              <img
                src={track.coverImageUrl}
                alt={track.title}
                className="h-11 w-11 shrink-0 rounded-lg border border-white/10 object-cover"
              />
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#ff5500]/80 to-neutral-900 text-xs font-bold text-white">
                {track.title.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">{track.title}</div>
              <div className="truncate text-xs text-neutral-400">{track.artist}</div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => onToggleLike(track.id)}
            aria-label={lang === 'en' ? 'Like' : 'Beğen'}
            className="cursor-pointer p-1 text-neutral-400 hover:text-[#ff5500]"
          >
            <Heart
              className={`h-4 w-4 ${track.likedByMe ? 'fill-[#ff5500] text-[#ff5500]' : ''}`}
            />
          </button>
          <button
            type="button"
            onClick={onOpenNowPlaying}
            aria-label={lang === 'en' ? 'Lyrics' : 'Sözler'}
            title={lang === 'en' ? 'Lyrics & Full Screen' : 'Sözler & Tam Ekran'}
            className={`hidden cursor-pointer p-1 sm:inline-flex ${
              darkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-600 hover:text-neutral-950'
            }`}
          >
            <MessageSquareText className="h-4 w-4" />
          </button>
        </div>

        {/* Orta: Kontroller + İnce Turuncu İlerleme Çubuğu */}
        <div className="flex flex-1 flex-col items-center gap-1.5 px-2">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onPrev}
              aria-label={lang === 'en' ? 'Previous' : 'Önceki'}
              className={`cursor-pointer transition ${
                darkMode ? 'text-neutral-300 hover:text-white' : 'text-neutral-700 hover:text-neutral-950'
              }`}
            >
              <SkipBack className="h-4 w-4" />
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
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white shadow-[0_0_22px_rgba(255,85,0,0.5)] transition hover:brightness-110"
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
              <SkipForward className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-label={lang === 'en' ? 'Shuffle' : 'Karıştır'}
              className={`cursor-pointer transition ${
                shuffle
                  ? 'text-[#ff5500]'
                  : darkMode
                    ? 'text-neutral-400 hover:text-white'
                    : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              <Shuffle className="h-3.5 w-3.5" />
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
                    : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              <Repeat1 className="h-3.5 w-3.5" />
            </button>
            {onToggleRadioMode && (
              <button
                type="button"
                onClick={onToggleRadioMode}
                title={
                  lang === 'en'
                    ? 'Similar Tracks Radio (Auto-Flow)'
                    : 'Benzer Şarkılar Radyosu (Otomatik Akış)'
                }
                aria-label="Benzer şarkılar radyosu"
                className={`cursor-pointer transition ${
                  radioMode
                    ? 'text-[#ff5500]'
                    : darkMode
                      ? 'text-neutral-400 hover:text-white'
                      : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                <Radio className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div
            className={`flex w-full max-w-lg items-center gap-2.5 text-[11px] font-medium tracking-tight tabular-nums ${
              darkMode ? 'text-neutral-400' : 'text-neutral-600'
            }`}
          >
            <span className="min-w-[2.25rem] text-right">{formatTime(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={Math.max(duration, 1)}
              step={0.25}
              value={Math.min(currentTime, duration)}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Şarkı ilerleme"
              className="h-1 flex-1 cursor-pointer accent-[#ff5500]"
            />
            <span className="min-w-[2.25rem]">{formatTime(duration)}</span>
          </div>
        </div>

        {/* Sağ: Ses + Sürüş Modu + HQ Rozeti + Tam Ekran (Seçenek A ile birebir) */}
        <div className="hidden items-center justify-end gap-3 md:flex md:w-64 lg:w-72">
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
            className="h-1 w-20 cursor-pointer accent-[#ff5500]"
          />
          {onOpenCarMode && (
            <button
              type="button"
              onClick={onOpenCarMode}
              title={s.carMode}
              aria-label={s.carMode}
              className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide transition hover:border-[#ff5500]/70 hover:text-[#ff5500] ${
                darkMode
                  ? 'border-white/10 bg-white/[0.05] text-neutral-300'
                  : 'border-neutral-300 bg-neutral-100 text-neutral-700'
              }`}
            >
              <Car className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">{s.carMode}</span>
            </button>
          )}
          <button
            type="button"
            onClick={cycleSpatial}
            title={lang === 'en' ? 'Switch audio profile' : 'Ses profilini değiştir'}
            className={`cursor-pointer whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide transition hover:border-[#ff5500] hover:text-[#ff5500] ${
              spatialMode !== 'standard'
                ? 'border-[#ff5500]/50 bg-[#ff5500]/15 text-[#ff5500]'
                : darkMode
                  ? 'border-white/10 bg-white/[0.05] text-neutral-300'
                  : 'border-neutral-300 bg-neutral-100 text-neutral-700'
            }`}
          >
            {spatialLabel}
          </button>
          <button
            type="button"
            onClick={onOpenNowPlaying}
            aria-label="Tam ekran"
            title={lang === 'en' ? 'Full screen' : 'Tam ekran'}
            className={`cursor-pointer transition ${
              darkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-600 hover:text-neutral-950'
            }`}
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </footer>
    </>
  );
}
