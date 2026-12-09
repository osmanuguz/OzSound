import React from 'react';
import {
  Headphones,
  Heart,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Track } from '../types/music';
import { formatTime } from '../store/useMusicStore';

export type SpatialMode = 'standard' | 'atmos_hrtf' | 'concert' | 'bass_boost';

interface PlayerBarProps {
  track: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  spatialMode: SpatialMode;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
  onVolumeChange: (v: number) => void;
  onSpatialModeChange: (m: SpatialMode) => void;
  onToggleLike: (id: string) => void;
}

export function PlayerBar({
  track,
  isPlaying,
  currentTime,
  duration,
  volume,
  spatialMode,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onSpatialModeChange,
  onToggleLike,
}: PlayerBarProps) {
  if (!track) return null;

  const isSpatialOn = spatialMode !== 'standard';

  return (
    <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-800 bg-zinc-950/95 px-4 py-3 backdrop-blur-lg">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        {/* Şarkı Bilgisi */}
        <div className="flex min-w-0 items-center gap-3 sm:w-64">
          {track.coverImageUrl ? (
            <img
              src={track.coverImageUrl}
              alt={track.title}
              className="h-11 w-11 shrink-0 rounded-lg object-cover"
            />
          ) : (
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${track.coverGradient} text-lg font-bold text-white`}
            >
              ♪
            </div>
          )}
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-white">{track.title}</div>
            <div className="truncate text-xs text-zinc-400">{track.artist}</div>
          </div>
          <button
            type="button"
            onClick={() => onToggleLike(track.id)}
            aria-label="Beğen"
            className="ml-auto cursor-pointer p-1 text-zinc-400 hover:text-rose-400"
          >
            <Heart
              className={`h-4 w-4 ${track.likedByMe ? 'fill-rose-500 text-rose-500' : ''}`}
            />
          </button>
        </div>

        {/* Kontroller & İlerleme */}
        <div className="flex flex-1 flex-col items-center gap-1.5 px-2">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onPrev}
              aria-label="Önceki şarkı"
              className="cursor-pointer text-zinc-400 hover:text-white"
            >
              <SkipBack className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white text-zinc-950 transition hover:scale-105"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label="Sonraki şarkı"
              className="cursor-pointer text-zinc-400 hover:text-white"
            >
              <SkipForward className="h-4 w-4" />
            </button>
          </div>

          <div className="flex w-full max-w-md items-center gap-2 text-[11px] text-zinc-400">
            <span>{formatTime(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={Math.max(duration, 1)}
              value={Math.min(currentTime, duration)}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Şarkı ilerleme çubuğu"
              className="h-1 flex-1 cursor-pointer accent-orange-500"
            />
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* 3D Uzamsal Ses (Atmos Modu) + Ses Seviyesi */}
        <div className="flex items-center justify-end gap-2.5 sm:w-72">
          <div className="flex items-center gap-1.5">
            <Headphones
              className={`h-4 w-4 ${isSpatialOn ? 'text-sky-400' : 'text-zinc-500'}`}
            />
            <select
              aria-label="3D Uzamsal Ses Modu"
              value={spatialMode}
              onChange={(e) => onSpatialModeChange(e.target.value as SpatialMode)}
              className={`cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-semibold focus:outline-none ${
                isSpatialOn
                  ? 'border-sky-500/50 bg-sky-500/15 text-sky-300'
                  : 'border-zinc-700 bg-zinc-900 text-zinc-300'
              }`}
            >
              <option value="standard">Standart Stereo</option>
              <option value="atmos_hrtf">🎧 3D Atmos (HRTF)</option>
              <option value="concert">🏟️ Konser Salonu 360°</option>
              <option value="bass_boost">🔊 Stüdyo Bas Boost</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => onVolumeChange(volume > 0 ? 0 : 0.75)}
            aria-label="Sesi kapat veya aç"
            className="cursor-pointer text-zinc-400 hover:text-white"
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
            className="hidden h-1 w-16 cursor-pointer accent-orange-500 md:block"
          />
        </div>
      </div>
    </footer>
  );
}
