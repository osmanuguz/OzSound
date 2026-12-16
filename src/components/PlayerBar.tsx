import React from 'react';
import {
  Car,
  Headphones,
  Heart,
  Pause,
  Play,
  Radio,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Track } from '../types/music';
import { formatTime } from '../store/useMusicStore';
import { UI_STRINGS, type AppLang } from '../lib/i18n';

export type SpatialMode = 'standard' | 'atmos_hrtf' | 'concert' | 'bass_boost';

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
  playbackRate,
  sleepMinutesLeft,
  onTogglePlay,
  onToggleShuffle,
  onToggleRepeatOne,
  onToggleRadioMode,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onSpatialModeChange,
  onPlaybackRateChange,
  onSleepTimerChange,
  onToggleLike,
  onOpenNowPlaying,
  onOpenCarMode,
}: PlayerBarProps) {
  if (!track) return null;
  const s = UI_STRINGS[lang];

  return (
    <footer
      className={`fixed inset-x-0 bottom-0 z-40 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1 sm:px-4 sm:pb-3`}
    >
      <div
        className={`mx-auto flex max-w-6xl flex-col gap-2 rounded-2xl border px-3.5 py-2.5 md:flex-row md:items-center md:justify-between ${
          darkMode
            ? 'border-white/10 bg-neutral-950/85 text-neutral-100 shadow-[0_14px_44px_rgba(0,0,0,0.7)] backdrop-blur-xl'
            : 'border-neutral-200 bg-white/95 text-neutral-900 shadow-lg backdrop-blur-xl'
        }`}
      >
        {/* Parça (Tıklayınca Tam Ekran Şu An Çalıyor açılır) */}
        <div className="flex min-w-0 items-center gap-2.5 md:w-60 lg:w-64">
          <button
            type="button"
            onClick={onOpenNowPlaying}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left hover:opacity-85"
            title="Tam ekran görünümü aç"
          >
            {track.coverImageUrl ? (
              <img
                src={track.coverImageUrl}
                alt={track.title}
                className="h-10 w-10 shrink-0 rounded object-cover"
              />
            ) : (
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded text-xs font-semibold ${
                  darkMode ? 'bg-neutral-800 text-neutral-300' : 'bg-neutral-200 text-neutral-700'
                }`}
              >
                {track.title.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="truncate text-sm font-medium">{track.title}</div>
              <div className="truncate text-xs text-neutral-500">{track.artist}</div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => onToggleLike(track.id)}
            aria-label="Beğen"
            className="ml-auto cursor-pointer p-1 text-neutral-500 hover:text-[#ff5500]"
          >
            <Heart
              className={`h-4 w-4 ${track.likedByMe ? 'fill-[#ff5500] text-[#ff5500]' : ''}`}
            />
          </button>
        </div>

        {/* Kontroller */}
        <div className="flex flex-1 flex-col items-center gap-1 px-2">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-label="Karıştır"
              className={`cursor-pointer ${
                shuffle ? 'text-[#ff5500]' : 'text-neutral-500 hover:text-neutral-300'
              }`}
            >
              <Shuffle className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onPrev}
              aria-label="Önceki"
              className="cursor-pointer text-neutral-500 hover:text-current"
            >
              <SkipBack className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
              className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition ${
                darkMode ? 'bg-white text-black hover:bg-neutral-200' : 'bg-neutral-900 text-white hover:bg-neutral-700'
              }`}
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="ml-0.5 h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label="Sonraki"
              className="cursor-pointer text-neutral-500 hover:text-current"
            >
              <SkipForward className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToggleRepeatOne}
              aria-label="Parçayı tekrarla"
              className={`cursor-pointer ${
                repeatOne ? 'text-[#ff5500]' : 'text-neutral-500 hover:text-neutral-300'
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
                className={`cursor-pointer ${
                  radioMode ? 'text-[#ff5500]' : 'text-neutral-500 hover:text-neutral-300'
                }`}
              >
                <Radio className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex w-full max-w-md items-center gap-2 text-[11px] tabular-nums text-neutral-500">
            <span>{formatTime(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={Math.max(duration, 1)}
              value={Math.min(currentTime, duration)}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Şarkı ilerleme"
              className="h-1 flex-1 cursor-pointer accent-[#ff5500]"
            />
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Hız, Uyku Zamanlayıcısı, Uzamsal Ses + Ses (Tablet & Masaüstü) */}
        <div className="hidden flex-wrap items-center justify-end gap-2 md:flex md:w-auto">
          {onOpenCarMode && (
            <button
              type="button"
              onClick={onOpenCarMode}
              title={s.carMode}
              aria-label={s.carMode}
              className={`inline-flex cursor-pointer items-center gap-1 rounded border px-1.5 py-1 text-[11px] font-medium ${
                darkMode
                  ? 'border-neutral-800 bg-neutral-900 text-neutral-300 hover:border-[#ff5500] hover:text-[#ff5500]'
                  : 'border-neutral-300 bg-neutral-50 text-neutral-700 hover:border-[#ff5500] hover:text-[#ff5500]'
              }`}
            >
              <Car className="h-3.5 w-3.5" />
            </button>
          )}
          <select
            aria-label={lang === 'en' ? 'Playback speed' : 'Çalma hızı'}
            value={String(playbackRate)}
            onChange={(e) => onPlaybackRateChange(Number(e.target.value))}
            className={`cursor-pointer rounded border px-1.5 py-1 text-[11px] font-medium focus:outline-none ${
              darkMode
                ? 'border-neutral-800 bg-neutral-900 text-neutral-200'
                : 'border-neutral-300 bg-neutral-50 text-neutral-800'
            }`}
          >
            <option value="0.85">0.85x Slowed</option>
            <option value="1">1x</option>
            <option value="1.25">1.25x</option>
          </select>

          <div className="flex items-center gap-1">
            <Timer
              className={`h-3.5 w-3.5 ${sleepMinutesLeft ? 'text-[#ff5500]' : 'text-neutral-500'}`}
            />
            <select
              aria-label={lang === 'en' ? 'Sleep timer' : 'Uyku zamanlayıcısı'}
              value={sleepMinutesLeft === null ? '' : String(sleepMinutesLeft)}
              onChange={(e) =>
                onSleepTimerChange(e.target.value ? Number(e.target.value) : null)
              }
              className={`cursor-pointer rounded border px-1.5 py-1 text-[11px] font-medium focus:outline-none ${
                darkMode
                  ? 'border-neutral-800 bg-neutral-900 text-neutral-200'
                  : 'border-neutral-300 bg-neutral-50 text-neutral-800'
              }`}
            >
              <option value="">{s.sleepOff}</option>
              <option value="15">{s.min15}</option>
              <option value="30">{s.min30}</option>
              <option value="60">{s.min60}</option>
            </select>
          </div>

          <div className="flex items-center gap-1">
            <Headphones
              className={`h-3.5 w-3.5 ${spatialMode !== 'standard' ? 'text-[#ff5500]' : 'text-neutral-500'}`}
            />
            <select
              aria-label={lang === 'en' ? 'Sound profile' : 'Ses profili'}
              value={spatialMode}
              onChange={(e) => onSpatialModeChange(e.target.value as SpatialMode)}
              className={`cursor-pointer rounded border px-1.5 py-1 text-[11px] font-medium focus:outline-none ${
                darkMode
                  ? 'border-neutral-800 bg-neutral-900 text-neutral-200'
                  : 'border-neutral-300 bg-neutral-50 text-neutral-800'
              }`}
            >
              <option value="standard">{s.stereo}</option>
              <option value="atmos_hrtf">{s.atmos}</option>
              <option value="concert">{s.concert}</option>
              <option value="bass_boost">{s.bass}</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => onVolumeChange(volume > 0 ? 0 : 0.75)}
            aria-label="Ses"
            className="cursor-pointer text-neutral-500 hover:text-current"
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
            className="hidden h-1 w-16 cursor-pointer accent-[#ff5500] md:block"
          />
        </div>
      </div>
    </footer>
  );
}
