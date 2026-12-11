import React, { useMemo, useState } from 'react';
import {
  Car,
  Check,
  ChevronDown,
  Heart,
  Instagram,
  Link2,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import type { Track } from '../types/music';
import { formatTime } from '../store/useMusicStore';
import { WaveformBars } from './WaveformBars';
import type { SpatialMode } from './PlayerBar';

interface NowPlayingModalProps {
  isOpen: boolean;
  darkMode: boolean;
  track: Track | null;
  isPlaying: boolean;
  currentTime: number;
  spatialMode: SpatialMode;
  loopA: number | null;
  loopB: number | null;
  onSetLoopA: () => void;
  onSetLoopB: () => void;
  onClearLoop: () => void;
  onClose: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
  onToggleLike: (id: string) => void;
  onSpatialModeChange: (m: SpatialMode) => void;
  onOpenStoryShare: (track: Track) => void;
  onOpenCarMode?: () => void;
}

interface TimedLyricLine {
  timeSec: number;
  text: string;
}

function parseTimedLyrics(raw: string | undefined, durationSec: number): TimedLyricLine[] {
  if (!raw || !raw.trim()) return [];
  const rawLines = raw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (rawLines.length === 0) return [];

  const tsRegex = /^\[(\d{1,2}):(\d{2})(?:\.\d+)?\]\s*(.*)$/;
  const hasAnyTimestamp = rawLines.some((l) => tsRegex.test(l));

  if (hasAnyTimestamp) {
    const parsed: TimedLyricLine[] = [];
    let lastSec = 0;
    for (const line of rawLines) {
      const m = line.match(tsRegex);
      if (m) {
        lastSec = Number(m[1]) * 60 + Number(m[2]);
        if (m[3].trim()) parsed.push({ timeSec: lastSec, text: m[3].trim() });
      } else {
        parsed.push({ timeSec: lastSec, text: line });
      }
    }
    return parsed;
  }

  const step = Math.max(2, Math.floor(Math.max(durationSec, rawLines.length * 4) / rawLines.length));
  return rawLines.map((text, idx) => ({
    timeSec: Math.min(Math.max(durationSec - 1, 0), idx * step),
    text,
  }));
}

export function NowPlayingModal({
  isOpen,
  darkMode,
  track,
  isPlaying,
  currentTime,
  spatialMode,
  loopA,
  loopB,
  onSetLoopA,
  onSetLoopB,
  onClearLoop,
  onClose,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onToggleLike,
  onSpatialModeChange,
  onOpenStoryShare,
  onOpenCarMode,
}: NowPlayingModalProps) {
  const [copiedTimeLink, setCopiedTimeLink] = useState(false);

  const timedLines = useMemo(
    () => parseTimedLyrics(track?.lyrics, track?.durationSec || 180),
    [track?.lyrics, track?.durationSec],
  );

  if (!isOpen || !track) return null;

  let activeLyricIdx = -1;
  for (let i = 0; i < timedLines.length; i++) {
    if (currentTime >= timedLines[i].timeSec) {
      activeLyricIdx = i;
    } else {
      break;
    }
  }

  const progress = currentTime / Math.max(track.durationSec, 1);

  const handleCopyTimestampLink = () => {
    const sec = Math.floor(currentTime);
    const url = `https://osmanuguz.github.io/OzSound/?track=${encodeURIComponent(track.id)}&t=${sec}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedTimeLink(true);
    window.setTimeout(() => setCopiedTimeLink(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Şu an çalıyor"
      className={`fixed inset-0 z-50 flex flex-col overflow-y-auto px-6 py-6 ${
        darkMode ? 'bg-neutral-950 text-neutral-100' : 'bg-white text-neutral-900'
      }`}
    >
      {/* Üst Kapatma */}
      <div className="mx-auto flex w-full max-w-4xl items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-widest text-neutral-500">
          Şu An Çalıyor · {track.genre}
        </span>
        <div className="flex items-center gap-2">
          {onOpenCarMode && (
            <button
              type="button"
              onClick={onOpenCarMode}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-neutral-800 px-3 py-1.5 text-xs text-neutral-300 hover:border-[#ff5500] hover:text-[#ff5500]"
            >
              <Car className="h-3.5 w-3.5" /> Sürüş Modu
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenStoryShare(track)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-neutral-800 px-3 py-1.5 text-xs text-neutral-300 hover:border-[#ff5500] hover:text-[#ff5500]"
          >
            <Instagram className="h-3.5 w-3.5" /> Story Paylaş
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tam ekranı kapat"
            className="inline-flex cursor-pointer items-center gap-1 rounded border border-neutral-800 px-3 py-1.5 text-xs text-neutral-400 hover:text-current"
          >
            <ChevronDown className="h-4 w-4" /> Kapat
          </button>
        </div>
      </div>

      {/* Ana İçerik */}
      <div className="mx-auto my-auto grid w-full max-w-4xl grid-cols-1 items-center gap-10 py-8 md:grid-cols-2">
        {/* Sol: Büyük Kapak + Kontroller */}
        <div className="space-y-6">
          <div className="aspect-square w-full max-w-sm overflow-hidden rounded-lg border border-neutral-800/70">
            {track.coverImageUrl ? (
              <img
                src={track.coverImageUrl}
                alt={track.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className={`flex h-full w-full items-center justify-center text-5xl font-bold ${
                  darkMode
                    ? 'bg-neutral-900 text-neutral-400'
                    : 'bg-neutral-100 text-neutral-500'
                }`}
              >
                {track.title.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>

          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">{track.title}</h2>
              <p className="mt-1 text-sm text-neutral-500">{track.artist}</p>
            </div>
            <button
              type="button"
              onClick={() => onToggleLike(track.id)}
              aria-label="Beğen"
              className="cursor-pointer p-2 text-neutral-500 hover:text-[#ff5500]"
            >
              <Heart
                className={`h-5 w-5 ${track.likedByMe ? 'fill-[#ff5500] text-[#ff5500]' : ''}`}
              />
            </button>
          </div>

          <div className="space-y-2">
            <WaveformBars
              bars={track.waveform}
              progressRatio={progress}
              isActive={true}
              darkMode={darkMode}
              durationSec={track.durationSec}
              comments={track.comments}
              height={52}
              onSeek={(ratio) => onSeek(Math.round(ratio * track.durationSec))}
            />
            <div className="flex justify-between text-xs tabular-nums text-neutral-500">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(track.durationSec)}</span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={onPrev}
                aria-label="Önceki"
                className="cursor-pointer p-2 text-neutral-500 hover:text-current"
              >
                <SkipBack className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
                className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white hover:opacity-90"
              >
                {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
              </button>
              <button
                type="button"
                onClick={onNext}
                aria-label="Sonraki"
                className="cursor-pointer p-2 text-neutral-500 hover:text-current"
              >
                <SkipForward className="h-5 w-5" />
              </button>
            </div>

            <select
              aria-label="Ses profili"
              value={spatialMode}
              onChange={(e) => onSpatialModeChange(e.target.value as SpatialMode)}
              className={`cursor-pointer rounded border px-2.5 py-1.5 text-xs font-medium ${
                darkMode
                  ? 'border-neutral-800 bg-neutral-900 text-neutral-200'
                  : 'border-neutral-300 bg-neutral-50 text-neutral-800'
              }`}
            >
              <option value="standard">Stereo</option>
              <option value="atmos_hrtf">3D Atmos (HRTF)</option>
              <option value="concert">Konser Salonu</option>
              <option value="bass_boost">Bas Boost</option>
            </select>
          </div>

          {/* A-B Bölüm Tekrarı & Saniyeden Paylaş */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onSetLoopA}
                className={`inline-flex cursor-pointer items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium ${
                  loopA !== null
                    ? 'border-[#ff5500] text-[#ff5500]'
                    : 'border-neutral-800 text-neutral-400 hover:text-current'
                }`}
              >
                <Repeat className="h-3 w-3" />
                {loopA !== null ? `A: ${formatTime(loopA)}` : 'A Noktası'}
              </button>
              <button
                type="button"
                onClick={onSetLoopB}
                disabled={loopA === null}
                className={`cursor-pointer rounded border px-2 py-1 text-[11px] font-medium disabled:opacity-40 ${
                  loopB !== null
                    ? 'border-[#ff5500] bg-[#ff5500] text-white'
                    : 'border-neutral-800 text-neutral-400 hover:text-current'
                }`}
              >
                {loopB !== null ? `B: ${formatTime(loopB)}` : 'B Noktası'}
              </button>
              {(loopA !== null || loopB !== null) && (
                <button
                  type="button"
                  onClick={onClearLoop}
                  className="cursor-pointer px-1.5 py-1 text-[11px] text-neutral-500 hover:text-red-500"
                >
                  Temizle
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleCopyTimestampLink}
              className="inline-flex cursor-pointer items-center gap-1 rounded border border-neutral-800 px-2.5 py-1 text-[11px] text-neutral-400 hover:border-[#ff5500] hover:text-[#ff5500]"
            >
              {copiedTimeLink ? (
                <>
                  <Check className="h-3 w-3 text-emerald-500" /> {formatTime(currentTime)} kopyalandı
                </>
              ) : (
                <>
                  <Link2 className="h-3 w-3" /> {formatTime(currentTime)} anından paylaş
                </>
              )}
            </button>
          </div>
        </div>

        {/* Sağ: Odaklanmış Şarkı Sözleri */}
        <div
          className={`flex h-full max-h-[480px] flex-col rounded-lg border p-6 ${
            darkMode
              ? 'border-neutral-800 bg-neutral-900/40'
              : 'border-neutral-200 bg-neutral-50'
          }`}
        >
          <h3 className="mb-3 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-neutral-500">
            <span>Zamanlı Şarkı Sözleri</span>
            {timedLines.length > 0 && (
              <span className="text-[10px] font-normal normal-case">
                Satıra tıklayıp o ana sarın
              </span>
            )}
          </h3>
          {track.description && (
            <p className="mb-4 text-xs leading-relaxed text-neutral-500">{track.description}</p>
          )}
          <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
            {timedLines.length > 0 ? (
              timedLines.map((line, idx) => {
                const isActive = idx === activeLyricIdx;
                return (
                  <button
                    key={`${line.timeSec}-${idx}`}
                    type="button"
                    onClick={() => onSeek(line.timeSec)}
                    className={`flex w-full cursor-pointer items-baseline gap-3 rounded px-2.5 py-1.5 text-left transition ${
                      isActive
                        ? 'border-l-2 border-[#ff5500] bg-[#ff5500]/10 font-semibold text-[#ff5500]'
                        : darkMode
                          ? 'text-neutral-300 hover:bg-neutral-800/60 hover:text-white'
                          : 'text-neutral-700 hover:bg-neutral-200/70 hover:text-black'
                    }`}
                  >
                    <span className="shrink-0 font-mono text-[11px] tabular-nums opacity-60">
                      {formatTime(line.timeSec)}
                    </span>
                    <span className="text-base leading-snug">{line.text}</span>
                  </button>
                );
              })
            ) : (
              <p className="text-sm text-neutral-500">
                Bu enstrümantal veya demo parça için şarkı sözü girilmemiş.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
