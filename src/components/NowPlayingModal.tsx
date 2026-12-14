import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Car,
  Check,
  ChevronDown,
  Clock,
  Heart,
  Instagram,
  Link2,
  Pause,
  Play,
  Repeat,
  Save,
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
  onSaveSyncedLyrics?: (trackId: string, syncedLyrics: string) => void;
  onAutoSyncLyrics?: (trackId: string) => Promise<void>;
}

interface TimedLyricLine {
  timeSec: number;
  text: string;
}

function formatLrcTag(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `[${mm}:${ss}]`;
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

  // Intro/outro payı ve satır uzunluğuna göre akıllı ağırlıklı dağıtım
  const totalDur = Math.max(durationSec, rawLines.length * 3);
  const introSec = Math.min(12, Math.floor(totalDur * 0.06));
  const outroSec = Math.min(10, Math.floor(totalDur * 0.05));
  const usableDur = Math.max(rawLines.length * 2, totalDur - introSec - outroSec);
  const weights = rawLines.map((l) => Math.max(8, l.length));
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  let acc = introSec;
  return rawLines.map((text, idx) => {
    const lineSec = Math.min(Math.max(durationSec - 1, 0), Math.round(acc));
    acc += (weights[idx] / totalWeight) * usableDur;
    return { timeSec: lineSec, text };
  });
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
  onSaveSyncedLyrics,
  onAutoSyncLyrics,
}: NowPlayingModalProps) {
  const [copiedTimeLink, setCopiedTimeLink] = useState(false);
  const [autoSyncBusy, setAutoSyncBusy] = useState(false);
  const [autoSyncError, setAutoSyncError] = useState<string | null>(null);
  const [syncMode, setSyncMode] = useState(false);
  const [draftLines, setDraftLines] = useState<TimedLyricLine[]>([]);
  const [stampCursor, setStampCursor] = useState(0);
  const [syncSaved, setSyncSaved] = useState(false);
  const activeLineRef = useRef<HTMLButtonElement | null>(null);

  const parsedLines = useMemo(
    () => parseTimedLyrics(track?.lyrics, track?.durationSec || 180),
    [track?.lyrics, track?.durationSec],
  );

  const timedLines = syncMode ? draftLines : parsedLines;

  useEffect(() => {
    setSyncMode(false);
    setDraftLines([]);
    setStampCursor(0);
    setSyncSaved(false);
  }, [track?.id]);

  let activeLyricIdx = -1;
  for (let i = 0; i < timedLines.length; i++) {
    if (currentTime >= timedLines[i].timeSec) {
      activeLyricIdx = i;
    } else {
      break;
    }
  }

  useEffect(() => {
    if (!isOpen || syncMode) return;
    activeLineRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [activeLyricIdx, isOpen, syncMode]);

  if (!isOpen || !track) return null;

  const enterSyncMode = () => {
    setDraftLines(parsedLines.map((l) => ({ ...l })));
    setStampCursor(0);
    setSyncSaved(false);
    setSyncMode(true);
  };

  const shiftAllDraftLines = (deltaSec: number) => {
    setDraftLines((prev) =>
      prev.map((l) => ({
        ...l,
        timeSec: Math.max(0, Math.min(Math.max(track.durationSec - 1, 0), l.timeSec + deltaSec)),
      }))
    );
  };

  const stampLineAt = (idx: number) => {
    const sec = Math.max(0, Math.floor(currentTime));
    setDraftLines((prev) => prev.map((l, i) => (i === idx ? { ...l, timeSec: sec } : l)));
    setStampCursor(Math.min(draftLines.length - 1, idx + 1));
  };

  const saveSyncedLyrics = () => {
    if (!onSaveSyncedLyrics || draftLines.length === 0) return;
    const formatted = draftLines
      .map((l) => `${formatLrcTag(l.timeSec)} ${l.text}`)
      .join('\n');
    onSaveSyncedLyrics(track.id, formatted);
    setSyncSaved(true);
    setSyncMode(false);
    window.setTimeout(() => setSyncSaved(false), 2500);
  };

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
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Zamanlı Şarkı Sözleri
            </h3>
            {timedLines.length > 0 && (
              <div className="flex items-center gap-1.5">
                {syncSaved && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-500">
                    <Check className="h-3 w-3" /> Senkronize edildi
                  </span>
                )}
                {onAutoSyncLyrics && !syncMode && (
                  <button
                    type="button"
                    disabled={autoSyncBusy}
                    onClick={async () => {
                      setAutoSyncBusy(true);
                      setAutoSyncError(null);
                      try {
                        await onAutoSyncLyrics(track.id);
                        setSyncSaved(true);
                        window.setTimeout(() => setSyncSaved(false), 2500);
                      } catch (err) {
                        setAutoSyncError(err instanceof Error ? err.message : 'Eşitleme başarısız');
                      } finally {
                        setAutoSyncBusy(false);
                      }
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded bg-[#ff5500] px-2 py-0.5 text-[11px] font-semibold text-white hover:opacity-90 disabled:opacity-60"
                  >
                    <Clock className="h-3 w-3" />
                    {autoSyncBusy ? 'Gemini dinliyor (~1 dk)...' : 'Gemini ile Eşitle'}
                  </button>
                )}
                {onSaveSyncedLyrics && !syncMode && (
                  <button
                    type="button"
                    onClick={enterSyncMode}
                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-neutral-700 px-2 py-0.5 text-[11px] font-medium text-neutral-300 hover:border-[#ff5500] hover:text-[#ff5500]"
                  >
                    <Clock className="h-3 w-3" /> Elle Eşitle
                  </button>
                )}
                {syncMode && (
                  <>
                    <button
                      type="button"
                      onClick={() => shiftAllDraftLines(-1)}
                      className="cursor-pointer rounded border border-neutral-700 px-1.5 py-0.5 text-[11px] hover:border-[#ff5500]"
                    >
                      -1s
                    </button>
                    <button
                      type="button"
                      onClick={() => shiftAllDraftLines(1)}
                      className="cursor-pointer rounded border border-neutral-700 px-1.5 py-0.5 text-[11px] hover:border-[#ff5500]"
                    >
                      +1s
                    </button>
                    <button
                      type="button"
                      onClick={saveSyncedLyrics}
                      className="inline-flex cursor-pointer items-center gap-1 rounded bg-[#ff5500] px-2 py-0.5 text-[11px] font-semibold text-white hover:opacity-90"
                    >
                      <Save className="h-3 w-3" /> Kaydet
                    </button>
                    <button
                      type="button"
                      onClick={() => setSyncMode(false)}
                      className="cursor-pointer px-1 text-[11px] text-neutral-500 hover:text-current"
                    >
                      İptal
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          {autoSyncError && (
            <div className="mb-3 rounded border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-[11px] text-red-400">
              {autoSyncError}
            </div>
          )}
          {syncMode && timedLines.length > 0 && (
            <div className="mb-3 flex items-center justify-between gap-2 rounded border border-[#ff5500]/40 bg-[#ff5500]/10 px-3 py-2 text-xs">
              <span className="truncate text-neutral-200">
                Sıradaki satır #{stampCursor + 1}:{' '}
                <strong className="text-[#ff5500]">{timedLines[stampCursor]?.text}</strong>
              </span>
              <button
                type="button"
                onClick={() => stampLineAt(stampCursor)}
                className="shrink-0 cursor-pointer rounded bg-[#ff5500] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90"
              >
                Şimdi Damgala ({formatTime(currentTime)})
              </button>
            </div>
          )}
          {track.description && !syncMode && (
            <p className="mb-4 text-xs leading-relaxed text-neutral-500">{track.description}</p>
          )}
          <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
            {timedLines.length > 0 ? (
              timedLines.map((line, idx) => {
                const isActive = syncMode ? idx === stampCursor : idx === activeLyricIdx;
                return (
                  <button
                    key={`${idx}-${line.text.slice(0, 12)}`}
                    ref={isActive && !syncMode ? activeLineRef : undefined}
                    type="button"
                    onClick={() => (syncMode ? stampLineAt(idx) : onSeek(line.timeSec))}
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
