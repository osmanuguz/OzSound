import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Car,
  Check,
  ChevronDown,
  Clock,
  Heart,
  Instagram,
  Mic2,
  MoreHorizontal,
  Pause,
  Play,
  Quote,
  Save,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import type { Track } from '../types/music';
import { formatTime } from '../store/useMusicStore';
import { UI_STRINGS, type AppLang } from '../lib/i18n';
import type { SpatialMode } from './PlayerBar';
import { LyricQuoteModal } from './LyricQuoteModal';
import { AudioSpectrum } from './AudioSpectrum';
import {
  formatLrcTag,
  getActiveLyricIndex,
  parseRawTimedLyrics,
  parseTimedLyricsWithInterludes,
  type TimedLyricLine,
} from '../lib/timedLyrics';

interface NowPlayingModalProps {
  isOpen: boolean;
  darkMode: boolean;
  lang?: AppLang;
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
  onAddReaction?: (trackId: string, emoji: string, timestampSec: number) => void;
  isAutoSyncingLyrics?: boolean;
  analyser?: AnalyserNode | null;
  karaokeMode?: boolean;
  onToggleKaraoke?: () => void;
}

export function NowPlayingModal({
  isOpen,
  darkMode,
  lang = 'tr',
  track,
  isPlaying,
  currentTime,
  spatialMode,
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
  onAddReaction,
  isAutoSyncingLyrics,
  analyser = null,
  karaokeMode = false,
  onToggleKaraoke,
}: NowPlayingModalProps) {
  const [showSpectrum, setShowSpectrum] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [syncMode, setSyncMode] = useState(false);
  const [draftLines, setDraftLines] = useState<TimedLyricLine[]>([]);
  const [stampCursor, setStampCursor] = useState(0);
  const [syncSaved, setSyncSaved] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const touchStartYRef = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const lyricsScrollRef = useRef<HTMLDivElement | null>(null);
  const activeLineRef = useRef<HTMLButtonElement | null>(null);

  const parsedRawLines = useMemo(
    () => parseRawTimedLyrics(track?.lyrics, track?.durationSec || 180),
    [track?.lyrics, track?.durationSec],
  );

  const parsedDisplayLines = useMemo(
    () => parseTimedLyricsWithInterludes(track?.lyrics, track?.durationSec || 180),
    [track?.lyrics, track?.durationSec],
  );

  const timedLines = syncMode ? draftLines : parsedDisplayLines;

  useEffect(() => {
    setSyncMode(false);
    setDraftLines([]);
    setStampCursor(0);
    setSyncSaved(false);
    setOptionsOpen(false);
  }, [track?.id]);

  const activeLyricIdx = getActiveLyricIndex(timedLines, currentTime);

  useEffect(() => {
    if (!isOpen || syncMode) return;
    if (currentTime <= 0.5 && !isPlaying) return;
    const container = lyricsScrollRef.current;
    const activeEl = activeLineRef.current;
    if (!container || !activeEl) return;
    // Yalnızca şarkı sözleri kutusu içinde kaydır (dış modalın mobilde aşağı kayıp başlığı gizlemesini engeller)
    const targetTop =
      activeEl.offsetTop - container.clientHeight / 2 + activeEl.clientHeight / 2;
    container.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
  }, [activeLyricIdx, isOpen, syncMode, isPlaying, currentTime]);

  useEffect(() => {
    if (!isOpen) {
      setDragY(0);
      setIsDragging(false);
      touchStartYRef.current = null;
      return;
    }
    if (dialogRef.current) {
      dialogRef.current.scrollTop = 0;
    }
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [isOpen]);

  const stampLineAt = (idx: number) => {
    const sec = Math.max(0, Math.round(currentTime * 10) / 10);
    setDraftLines((prev) => prev.map((l, i) => (i === idx ? { ...l, timeSec: sec } : l)));
    setStampCursor((curr) => Math.min(draftLines.length - 1, Math.max(curr, idx) + 1));
  };

  useEffect(() => {
    if (!isOpen || !syncMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        stampLineAt(stampCursor);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, syncMode, stampCursor, currentTime, draftLines.length]);

  if (!isOpen || !track) return null;
  const s = UI_STRINGS[lang];

  const enterSyncMode = () => {
    setDraftLines(parsedRawLines.map((l) => ({ ...l })));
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

  const spatialOrder: SpatialMode[] = ['standard', 'atmos_hrtf', 'concert', 'bass_boost'];
  const spatialLabel =
    spatialMode === 'atmos_hrtf'
      ? 'HQ · 3D Atmos'
      : spatialMode === 'concert'
        ? `HQ · ${s.concertHall}`
        : spatialMode === 'bass_boost'
          ? `HQ · ${s.bassBoost}`
          : `HQ · ${s.stereo}`;

  const cycleSpatial = () => {
    const idx = spatialOrder.indexOf(spatialMode);
    onSpatialModeChange(spatialOrder[(idx + 1) % spatialOrder.length]);
  };

  const pillBtnCls = darkMode
    ? 'border-white/10 bg-white/[0.05] text-neutral-200 hover:border-[#ff5500]/60 hover:bg-white/[0.09] hover:text-white'
    : 'border-neutral-200 bg-white/80 text-neutral-700 hover:border-[#ff5500] hover:text-[#ff5500]';

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('input, textarea, select')) return;
    const dialogEl = dialogRef.current;
    if (dialogEl && dialogEl.scrollTop > 4) return;
    const lyricsEl = lyricsScrollRef.current;
    if (lyricsEl && target && lyricsEl.contains(target) && lyricsEl.scrollTop > 4) return;
    touchStartYRef.current = e.touches[0].clientY;
    setIsDragging(true);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartYRef.current === null) return;
    const deltaY = e.touches[0].clientY - touchStartYRef.current;
    if (deltaY > 0) {
      setDragY(Math.min(deltaY, 320));
    } else {
      setDragY(0);
    }
  };

  const handleTouchEnd = () => {
    if (touchStartYRef.current === null) return;
    const finalY = dragY;
    touchStartYRef.current = null;
    setIsDragging(false);
    if (finalY >= 85) {
      setDragY(0);
      onClose();
    } else {
      setDragY(0);
    }
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Şu an çalıyor"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      style={{
        transform: dragY > 0 ? `translateY(${dragY}px)` : undefined,
        opacity: dragY > 0 ? Math.max(0.4, 1 - dragY / 420) : 1,
        transition: isDragging ? 'none' : 'transform 220ms ease-out, opacity 220ms ease-out',
      }}
      className={`fixed inset-0 z-50 flex min-h-[100dvh] flex-col overflow-y-auto pb-[max(2.5rem,env(safe-area-inset-bottom))] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] ${
        darkMode ? 'oz-ambient-dark text-neutral-100' : 'bg-neutral-50 text-neutral-900'
      }`}
    >
      {/* Mobilde aşağı kaydırarak kapatma tutamacı (iPhone Dynamic Island safe-area uyumlu) */}
      <div className="flex justify-center pt-[max(0.5rem,env(safe-area-inset-top))] sm:hidden">
        <span className="h-1 w-10 rounded-full bg-white/25" />
      </div>
      {/* Arka plan bulanık kapak ambiyansı */}
      {darkMode && track.coverImageUrl && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden opacity-25"
        >
          <img
            src={track.coverImageUrl}
            alt=""
            className="h-full w-full scale-125 object-cover blur-3xl saturate-150"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#08080a]/70 via-[#08080a]/60 to-[#08080a]/90" />
        </div>
      )}

      {/* Yüzen, Yuvarlatılmış Cam Üst Bar (opak zeminli, mobilde taşma yapmaz) */}
      <div className="sticky top-0 z-30 px-3 pt-3 sm:px-6 sm:pt-4">
        <div
          className={`mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 sm:px-5 ${
            darkMode
              ? 'border-white/12 bg-[#0b0b10]/95 text-neutral-100 shadow-lg backdrop-blur-2xl'
              : 'border-neutral-200/90 bg-white/95 text-neutral-900 shadow-md backdrop-blur-2xl'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-[#ff5500] shadow-[0_0_10px_rgba(255,85,0,0.9)]" />
            <span className="text-[11px] font-semibold uppercase tracking-widest text-neutral-400 sm:text-xs">
              {s.nowPlaying} ·{' '}
              <span className={darkMode ? 'text-neutral-200' : 'text-neutral-800'}>
                {track.genre}
              </span>
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={s.close}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${pillBtnCls}`}
          >
            <ChevronDown className="h-4 w-4" /> {s.close}
          </button>
        </div>
      </div>

      {/* Ana İçerik */}
      <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-start gap-6 px-3 pt-6 pb-10 sm:px-6 sm:pt-8 lg:grid-cols-12 lg:gap-10 lg:pt-10">
        {/* Sol: Ambiyanslı Büyük Kapak + Cam Kontroller */}
        <div className="space-y-5 lg:col-span-5">
          <div className="relative mx-auto w-full max-w-[260px] sm:max-w-[320px] lg:max-w-[350px]">
            {/* Albüm kapağı ambiyans ışığı */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-4 -z-0 overflow-hidden rounded-[2rem] opacity-65 blur-3xl transition-opacity duration-700"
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
                      'radial-gradient(circle at 35% 30%, rgba(255,85,0,0.65), rgba(255,115,29,0.2) 55%, transparent 75%)',
                  }}
                />
              )}
            </div>
            <div className="relative z-10 aspect-square w-full overflow-hidden rounded-3xl border border-white/15 shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
              {track.coverImageUrl ? (
                <img
                  src={track.coverImageUrl}
                  alt={track.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div
                  className={`flex h-full w-full items-center justify-center text-6xl font-extrabold tracking-tight ${
                    darkMode
                      ? 'bg-gradient-to-br from-[#ff5500]/85 via-[#3a1608] to-[#0e0e12] text-white'
                      : 'bg-gradient-to-br from-[#ff5500]/20 to-neutral-200 text-neutral-700'
                  }`}
                >
                  {track.title.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>
          </div>

          <div
            className={`rounded-3xl border p-5 space-y-4 ${
              darkMode
                ? 'oz-glass-card'
                : 'border-neutral-200/80 bg-white/85 shadow-md backdrop-blur-xl'
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 className="truncate text-xl font-extrabold tracking-tight sm:text-2xl">
                  {track.title}
                </h2>
                <p className="mt-0.5 truncate text-sm text-neutral-400">{track.artist}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleLike(track.id)}
                  aria-label="Beğen"
                  className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition ${
                    track.likedByMe
                      ? 'border-[#ff5500]/50 bg-[#ff5500]/15 text-[#ff5500]'
                      : pillBtnCls
                  }`}
                >
                  <Heart
                    className={`h-4 w-4 ${track.likedByMe ? 'fill-[#ff5500] text-[#ff5500]' : ''}`}
                  />
                </button>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOptionsOpen((v) => !v)}
                    aria-label={lang === 'en' ? 'More options' : 'Daha fazla seçenek'}
                    className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition ${
                      optionsOpen
                        ? 'border-[#ff5500]/60 bg-[#ff5500]/15 text-[#ff5500]'
                        : pillBtnCls
                    }`}
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>

                  {optionsOpen && (
                    <div
                      className={`absolute right-0 z-30 mt-2 w-52 space-y-1 rounded-2xl border p-2 shadow-[0_20px_50px_rgba(0,0,0,0.75)] backdrop-blur-2xl ${
                        darkMode
                          ? 'border-white/12 bg-[#111115]/95 text-neutral-100'
                          : 'border-neutral-200 bg-white/95 text-neutral-900'
                      }`}
                    >
                      {onToggleKaraoke && (
                        <button
                          type="button"
                          onClick={() => {
                            onToggleKaraoke();
                            setOptionsOpen(false);
                          }}
                          className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                            karaokeMode
                              ? 'bg-[#ff5500]/15 text-[#ff5500]'
                              : darkMode
                                ? 'text-neutral-200 hover:bg-white/[0.07]'
                                : 'text-neutral-700 hover:bg-neutral-100'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2">
                            <Mic2 className="h-3.5 w-3.5" /> Karaoke
                          </span>
                          {karaokeMode && <Check className="h-3.5 w-3.5" />}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setShowSpectrum((v) => !v);
                          setOptionsOpen(false);
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                          showSpectrum
                            ? 'bg-[#ff5500]/15 text-[#ff5500]'
                            : darkMode
                              ? 'text-neutral-200 hover:bg-white/[0.07]'
                              : 'text-neutral-700 hover:bg-neutral-100'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <Activity className="h-3.5 w-3.5" />
                          {lang === 'en' ? 'Spectrum' : 'Spektrum'}
                        </span>
                        {showSpectrum && <Check className="h-3.5 w-3.5" />}
                      </button>
                      {onOpenCarMode && (
                        <button
                          type="button"
                          onClick={() => {
                            setOptionsOpen(false);
                            onOpenCarMode();
                          }}
                          className={`flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition ${
                            darkMode
                              ? 'text-neutral-200 hover:bg-white/[0.07]'
                              : 'text-neutral-700 hover:bg-neutral-100'
                          }`}
                        >
                          <Car className="h-3.5 w-3.5 text-[#ff5500]" /> {s.carMode}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setOptionsOpen(false);
                          onOpenStoryShare(track);
                        }}
                        className={`flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition ${
                          darkMode
                            ? 'text-neutral-200 hover:bg-white/[0.07]'
                            : 'text-neutral-700 hover:bg-neutral-100'
                        }`}
                      >
                        <Instagram className="h-3.5 w-3.5 text-[#ff5500]" /> {s.shareStory}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div
                role="slider"
                tabIndex={0}
                aria-label="Şarkı ilerleme"
                aria-valuemin={0}
                aria-valuemax={Math.max(track.durationSec, 1)}
                aria-valuenow={Math.floor(currentTime)}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
                  onSeek(Math.round(ratio * track.durationSec));
                }}
                className={`group relative h-2 w-full cursor-pointer overflow-hidden rounded-full ${
                  darkMode ? 'bg-white/10' : 'bg-neutral-200'
                }`}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#ff5500] to-[#ff7a29] shadow-[0_0_12px_rgba(255,85,0,0.7)] transition-all duration-150"
                  style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }}
                />
              </div>
              <div
                className={`flex justify-between text-[11px] font-medium tracking-tight tabular-nums ${
                  darkMode ? 'text-neutral-400' : 'text-neutral-600'
                }`}
              >
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(track.durationSec)}</span>
              </div>
              {showSpectrum && (
                <div className="pt-1">
                  <AudioSpectrum analyser={analyser} isPlaying={isPlaying} darkMode={darkMode} />
                </div>
              )}

              {/* Anlık saniye tepkileri */}
              {onAddReaction && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5">
                    {(['🔥', '❤️', '🎧', '👏'] as const).map((emoji) => {
                      const count = (track.reactions || []).filter((r) => r.emoji === emoji).length;
                      return (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => onAddReaction(track.id, emoji, Math.floor(currentTime))}
                          title={`${formatTime(currentTime)} anına ${emoji} bırak`}
                          className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition active:scale-95 ${pillBtnCls}`}
                        >
                          <span>{emoji}</span>
                          {count > 0 && (
                            <span className="text-[10px] tabular-nums text-neutral-400">
                              {count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {(() => {
                    const nearby = (track.reactions || []).filter(
                      (r) => Math.abs(r.timestampSec - currentTime) <= 2.2
                    );
                    if (nearby.length === 0) return null;
                    const recentEmojis = Array.from(new Set(nearby.map((r) => r.emoji))).slice(
                      0,
                      4
                    );
                    return (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#ff5500]/40 bg-[#ff5500]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#ff5500]">
                        <span>{recentEmojis.join(' ')}</span>
                        <span className="tabular-nums">{nearby.length}</span>
                      </span>
                    );
                  })()}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onPrev}
                  aria-label="Önceki"
                  className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition ${pillBtnCls}`}
                >
                  <SkipBack className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onTogglePlay}
                  aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
                  className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white shadow-[0_0_32px_rgba(255,85,0,0.55)] transition hover:scale-105 hover:brightness-110 active:scale-95"
                >
                  {isPlaying ? (
                    <Pause className="h-6 w-6 fill-current" />
                  ) : (
                    <Play className="ml-0.5 h-6 w-6 fill-current" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  aria-label="Sonraki"
                  className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition ${pillBtnCls}`}
                >
                  <SkipForward className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={cycleSpatial}
                aria-label="Ses profili"
                title={
                  lang === 'en'
                    ? 'Switch audio profile (Stereo / 3D Atmos / Concert / Bass)'
                    : 'Ses profilini değiştir (Stereo / 3D Atmos / Konser / Bas)'
                }
                className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  spatialMode !== 'standard'
                    ? 'border-[#ff5500]/60 bg-[#ff5500]/15 text-[#ff5500]'
                    : pillBtnCls
                }`}
              >
                {spatialLabel}
              </button>
            </div>
          </div>

          {/* Şarkının Hikayesi & Akor / BPM Notları */}
          {(track.story || track.musicalKey || track.bpm || track.chords) && (
            <div
              className={`rounded-2xl border p-4 text-xs space-y-2 ${
                darkMode
                  ? 'oz-glass-card text-neutral-300'
                  : 'border-neutral-200 bg-white/85 text-neutral-700'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#ff5500]">
                  {lang === 'en' ? 'Behind the Track' : 'Şarkının Hikayesi & Notlar'}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {track.musicalKey && (
                    <span className="rounded-full border border-white/10 bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold">
                      Ton: {track.musicalKey}
                    </span>
                  )}
                  {track.bpm && (
                    <span className="rounded-full border border-white/10 bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold tabular-nums">
                      {track.bpm} BPM
                    </span>
                  )}
                  {track.chords && (
                    <span className="rounded-full border border-[#ff5500]/40 bg-[#ff5500]/15 px-2 py-0.5 font-mono text-[10px] text-[#ff5500]">
                      {track.chords}
                    </span>
                  )}
                </div>
              </div>
              {track.story && <p className="leading-relaxed text-neutral-400">{track.story}</p>}
            </div>
          )}
        </div>

        {/* Sağ: Odaklanmış Şeffaf Cam Şarkı Sözleri Paneli */}
        <div
          className={`flex h-[480px] flex-col rounded-3xl border p-6 sm:p-7 lg:col-span-7 lg:h-[600px] ${
            darkMode
              ? 'oz-glass-card'
              : 'border-neutral-200/80 bg-white/85 shadow-md backdrop-blur-xl'
          }`}
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-400">
              {s.timedLyrics}
            </h3>
            {timedLines.length > 0 && (
              <div className="flex items-center gap-1.5">
                {syncSaved && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                    <Check className="h-3 w-3" /> {s.synced}
                  </span>
                )}
                {isAutoSyncingLyrics && !syncMode && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#ff5500]">
                    <Clock className="h-3 w-3 animate-pulse" /> {s.autoSyncing}
                  </span>
                )}
                {parsedRawLines.length > 0 && !syncMode && (
                  <button
                    type="button"
                    onClick={() => setQuoteOpen(true)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition ${pillBtnCls}`}
                  >
                    <Quote className="h-3 w-3" /> {lang === 'en' ? 'Quote Card' : 'Söz Kartı'}
                  </button>
                )}
                {onSaveSyncedLyrics && !syncMode && (
                  <button
                    type="button"
                    onClick={enterSyncMode}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition ${pillBtnCls}`}
                  >
                    <Clock className="h-3 w-3" /> {s.fineTune}
                  </button>
                )}
                {syncMode && (
                  <>
                    <button
                      type="button"
                      onClick={() => shiftAllDraftLines(-1)}
                      className={`cursor-pointer rounded-full border px-2 py-0.5 text-[11px] transition ${pillBtnCls}`}
                    >
                      -1s
                    </button>
                    <button
                      type="button"
                      onClick={() => shiftAllDraftLines(1)}
                      className={`cursor-pointer rounded-full border px-2 py-0.5 text-[11px] transition ${pillBtnCls}`}
                    >
                      +1s
                    </button>
                    <button
                      type="button"
                      onClick={saveSyncedLyrics}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#ff5500] px-3 py-1 text-[11px] font-semibold text-white hover:brightness-110"
                    >
                      <Save className="h-3 w-3" /> {s.save}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSyncMode(false)}
                      className="cursor-pointer px-2 text-[11px] text-neutral-400 hover:text-white"
                    >
                      {s.cancel}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          {syncMode && timedLines.length > 0 && (
            <div className="mb-3 space-y-2 rounded-2xl border border-[#ff5500]/40 bg-[#ff5500]/10 p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-neutral-200">
                  {s.nextLine} #{stampCursor + 1}/{timedLines.length}:{' '}
                  <strong className="text-[#ff5500]">{timedLines[stampCursor]?.text}</strong>
                </span>
                <span className="hidden shrink-0 rounded-full border border-white/15 bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] text-neutral-300 sm:inline">
                  Space / Enter
                </span>
              </div>
              <button
                type="button"
                onClick={() => stampLineAt(stampCursor)}
                className="w-full cursor-pointer rounded-full bg-[#ff5500] px-4 py-2 text-xs font-bold text-white shadow-[0_4px_18px_rgba(255,85,0,0.45)] transition hover:brightness-110 active:scale-[0.98]"
              >
                {s.stampNow} ({formatTime(currentTime)}) — Satır #{stampCursor + 1}
              </button>
            </div>
          )}
          {track.description && !syncMode && (
            <p className="mb-4 text-xs leading-relaxed text-neutral-500">{track.description}</p>
          )}
          <div ref={lyricsScrollRef} className="relative flex-1 space-y-2.5 overflow-y-auto pr-1">
            {timedLines.length > 0 ? (
              timedLines.map((line, idx) => {
                if (!line.isInterlude && !line.text.trim()) return null;
                const isActive = syncMode ? idx === stampCursor : idx === activeLyricIdx;
                const isPast = !syncMode && activeLyricIdx >= 0 && idx < activeLyricIdx;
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

                if (line.isInterlude && !syncMode) {
                  return (
                    <button
                      key={`interlude-${idx}`}
                      ref={isActive ? activeLineRef : undefined}
                      type="button"
                      aria-label={lang === 'en' ? 'Jump to instrumental section' : 'Enstrümantal bölüme git'}
                      onClick={() => onSeek(line.timeSec)}
                      className="flex w-full cursor-pointer items-center gap-2 px-2 py-2.5 text-left"
                    >
                      {[0, 1, 2].map((dot) => {
                        const dotActive = isActive && lineProgress >= dot / 3;
                        return (
                          <span
                            key={dot}
                            className={`inline-block h-2.5 w-2.5 rounded-full transition-all duration-300 ${
                              darkMode ? 'bg-white' : 'bg-neutral-900'
                            }`}
                            style={{
                              opacity: isActive ? (dotActive ? 0.95 : 0.25) : 0.18,
                              transform: dotActive
                                ? 'translateY(-3px) scale(1.15)'
                                : 'translateY(0) scale(1)',
                            }}
                          />
                        );
                      })}
                    </button>
                  );
                }

                return (
                  <button
                    key={`${idx}-${line.text.slice(0, 12)}`}
                    ref={isActive && !syncMode ? activeLineRef : undefined}
                    type="button"
                    onClick={() => (syncMode ? stampLineAt(idx) : onSeek(line.timeSec))}
                    className={`flex w-full cursor-pointer items-baseline gap-3 rounded-lg px-2.5 py-2 text-left transition-all duration-300 ${
                      syncMode && isActive
                        ? 'border-l-2 border-[#ff5500] bg-[#ff5500]/10 font-semibold text-[#ff5500]'
                        : isActive
                          ? darkMode
                            ? 'text-white'
                            : 'text-neutral-950'
                          : darkMode
                            ? 'text-neutral-300 hover:text-white'
                            : 'text-neutral-700 hover:text-black'
                    }`}
                  >
                    {syncMode && (
                      <span className="shrink-0 font-mono text-[11px] tabular-nums opacity-65">
                        {formatTime(line.timeSec)}
                      </span>
                    )}
                    {isActive && !syncMode ? (
                      <span className="flex flex-wrap gap-x-1.5 gap-y-0.5 text-xl font-bold leading-snug tracking-tight">
                        {line.text.split(/\s+/).filter(Boolean).map((word, wi, arr) => {
                          const ratio = wi / Math.max(arr.length, 1);
                          const lit = lineProgress >= ratio;
                          return (
                            <span
                              key={`${wi}-${word}`}
                              className="inline-block transition-all duration-200"
                              style={{
                                opacity: lit ? 1 : 0.32,
                                transform: lit ? 'translateY(-2.5px)' : 'translateY(0)',
                              }}
                            >
                              {word}
                            </span>
                          );
                        })}
                      </span>
                    ) : (
                      <span
                        className="text-lg font-semibold leading-snug transition-opacity duration-300"
                        style={{ opacity: syncMode ? 0.85 : isPast ? 0.35 : 0.42 }}
                      >
                        {line.text}
                      </span>
                    )}
                  </button>
                );
              })
            ) : (
              <p className="text-sm text-neutral-500">{s.noLyrics}</p>
            )}
          </div>
        </div>
      </div>

      <LyricQuoteModal
        isOpen={quoteOpen}
        darkMode={darkMode}
        track={track}
        onClose={() => setQuoteOpen(false)}
      />
    </div>
  );
}
