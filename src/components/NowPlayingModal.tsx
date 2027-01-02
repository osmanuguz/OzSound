import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Car,
  Check,
  ChevronDown,
  Clock,
  Film,
  Flame,
  Gauge,
  Headphones,
  Heart,
  Instagram,
  ListMusic,
  Mic2,
  MoreHorizontal,
  Pause,
  PictureInPicture2,
  Play,
  Quote,
  Repeat,
  Repeat1,
  Save,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  Timer,
  Volume2,
} from 'lucide-react';
import type { AudioFxPreset, Track } from '../types/music';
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
  upNextTracks?: Track[];
  isPlaying: boolean;
  currentTime: number;
  spatialMode: SpatialMode;
  audioFxPreset?: AudioFxPreset;
  shuffle?: boolean;
  repeatOne?: boolean;
  volume?: number;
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
  onToggleShuffle?: () => void;
  onToggleRepeatOne?: () => void;
  onVolumeChange?: (v: number) => void;
  onPlayTrack?: (track: Track) => void;
  onSpatialModeChange: (m: SpatialMode) => void;
  onAudioFxChange?: (fx: AudioFxPreset) => void;
  onOpenStoryShare: (track: Track) => void;
  onOpenLyricPoster?: (track: Track) => void;
  onOpenReelsClip?: (track: Track) => void;
  onOpenTimeCapsule?: () => void;
  onOpenAmbience?: () => void;
  onOpenPip?: () => void;
  onOpenCarMode?: () => void;
  transposeSemitones?: number;
  onTransposeChange?: (semitones: number) => void;
  vocalSuppress?: boolean;
  onToggleVocalSuppress?: () => void;
  loudnessNormalize?: boolean;
  onToggleLoudnessNormalize?: () => void;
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
  upNextTracks = [],
  isPlaying,
  currentTime,
  spatialMode,
  audioFxPreset = 'normal',
  shuffle = false,
  repeatOne = false,
  volume = 0.75,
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
  onToggleShuffle,
  onToggleRepeatOne,
  onVolumeChange,
  onPlayTrack,
  onSpatialModeChange,
  onAudioFxChange,
  onOpenStoryShare,
  onOpenLyricPoster,
  onOpenReelsClip,
  onOpenTimeCapsule,
  onOpenAmbience,
  onOpenPip,
  onOpenCarMode,
  transposeSemitones = 0,
  onTransposeChange,
  vocalSuppress = false,
  onToggleVocalSuppress,
  loudnessNormalize = true,
  onToggleLoudnessNormalize,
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
  const [metronomeOn, setMetronomeOn] = useState(false);
  const [metroBeat, setMetroBeat] = useState(0);

  useEffect(() => {
    if (!metronomeOn || !isOpen || !isPlaying) return;
    const bpm = track?.bpm && track.bpm >= 50 && track.bpm <= 220 ? track.bpm : 120;
    const intervalMs = Math.round((60 / bpm) * 1000);
    const id = window.setInterval(() => {
      setMetroBeat((b) => (b + 1) % 4);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [metronomeOn, isOpen, isPlaying, track?.bpm]);
  const [draftLines, setDraftLines] = useState<TimedLyricLine[]>([]);
  const [stampCursor, setStampCursor] = useState(0);
  const [syncSaved, setSyncSaved] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [rightTab, setRightTab] = useState<'lyrics' | 'queue'>('lyrics');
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
    ? 'border-[#242429] bg-[#131316] text-neutral-200 hover:border-[#3F3F46] hover:text-white'
    : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400 hover:text-neutral-950';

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
        darkMode ? 'bg-[#0B0B0D] text-neutral-100' : 'bg-neutral-50 text-neutral-900'
      }`}
    >
      {/* Mobilde aşağı kaydırarak kapatma tutamacı (iPhone Dynamic Island safe-area uyumlu) */}
      <div className="flex justify-center pt-[max(0.5rem,env(safe-area-inset-top))] sm:hidden">
        <span className="h-1 w-10 rounded-full bg-white/25" />
      </div>

      {/* Referans 2A-2: Temiz Mat Stüdyo Üst Bar */}
      <div
        className={`sticky top-0 z-30 border-b ${
          darkMode
            ? 'border-[#1E1E22] bg-[#0B0B0D] text-neutral-100'
            : 'border-neutral-200 bg-white text-neutral-900'
        }`}
      >
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              aria-label={s.close}
              className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border transition ${pillBtnCls}`}
            >
              <ArrowLeft className="hidden h-4 w-4 sm:block" />
              <ChevronDown className="h-4 w-4 sm:hidden" />
            </button>
            <span className="h-2 w-2 shrink-0 rounded-full bg-[#ff5500]" />
            <span className="truncate text-[11px] font-semibold uppercase tracking-widest text-neutral-400 sm:text-xs">
              {s.nowPlaying} ·{' '}
              <span className={darkMode ? 'text-neutral-200' : 'text-neutral-800'}>
                {track.genre}
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* Ana İçerik — Telefon (1 sütun) · Tablet (2 sütun) · Bilgisayar (3 sütun) */}
      <div className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 items-start gap-6 px-4 pt-5 pb-10 sm:px-6 md:grid-cols-12 lg:gap-7">
        {/* Sol: Keskin Mat Kare Kapak + Kontrol Kartı */}
        <div className="space-y-5 md:col-span-5 xl:col-span-4">
          <div className="relative mx-auto w-full max-w-[260px] sm:max-w-[300px] lg:max-w-[340px]">
            <div className="relative z-10 aspect-square w-full overflow-hidden rounded-2xl border border-[#242429] bg-[#131316]">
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
                      ? 'bg-gradient-to-br from-[#2a150b] via-[#17171b] to-[#0B0B0D] text-white'
                      : 'bg-gradient-to-br from-[#ff5500]/20 to-neutral-200 text-neutral-700'
                  }`}
                >
                  {track.title.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>
          </div>

          <div
            className={`rounded-2xl border p-5 space-y-4 ${
              darkMode
                ? 'border-[#242429] bg-[#131316]'
                : 'border-neutral-200 bg-white'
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
                      className={`absolute right-0 z-30 mt-2 w-56 space-y-1 rounded-2xl border p-2 shadow-2xl ${
                        darkMode
                          ? 'border-[#242429] bg-[#131316] text-neutral-100'
                          : 'border-neutral-200 bg-white text-neutral-900'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={cycleSpatial}
                        className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                          spatialMode !== 'standard'
                            ? 'bg-[#ff5500]/15 text-[#ff5500]'
                            : darkMode
                              ? 'text-neutral-200 hover:bg-white/[0.07]'
                              : 'text-neutral-700 hover:bg-neutral-100'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <Headphones className="h-3.5 w-3.5 text-[#ff5500]" />
                          {spatialLabel}
                        </span>
                        <span className="text-[10px] opacity-70">
                          {lang === 'en' ? 'Switch' : 'Değiştir'}
                        </span>
                      </button>
                      {onAudioFxChange && (
                        <button
                          type="button"
                          onClick={() => {
                            const order: AudioFxPreset[] = [
                              'normal',
                              'slowed_reverb',
                              'nightcore',
                              'practice_75',
                            ];
                            const next = order[(order.indexOf(audioFxPreset) + 1) % order.length];
                            onAudioFxChange(next);
                          }}
                          className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                            audioFxPreset !== 'normal'
                              ? 'bg-[#ff5500]/15 text-[#ff5500]'
                              : darkMode
                                ? 'text-neutral-200 hover:bg-white/[0.07]'
                                : 'text-neutral-700 hover:bg-neutral-100'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2">
                            <Sparkles className="h-3.5 w-3.5 text-[#ff5500]" />
                            {audioFxPreset === 'slowed_reverb'
                              ? 'Slowed + Reverb'
                              : audioFxPreset === 'nightcore'
                                ? 'Nightcore'
                                : audioFxPreset === 'practice_75'
                                  ? lang === 'en'
                                    ? 'Practice 75%'
                                    : 'Pratik %75'
                                  : lang === 'en'
                                    ? 'FX: Normal'
                                    : 'Efekt: Normal'}
                          </span>
                          <span className="text-[10px] opacity-70">
                            {lang === 'en' ? 'Switch' : 'Değiştir'}
                          </span>
                        </button>
                      )}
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
                          if (loopA === null) onSetLoopA();
                          else if (loopB === null) onSetLoopB();
                          else onClearLoop();
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                          loopA !== null
                            ? 'bg-[#ff5500]/15 text-[#ff5500]'
                            : darkMode
                              ? 'text-neutral-200 hover:bg-white/[0.07]'
                              : 'text-neutral-700 hover:bg-neutral-100'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <Repeat className="h-3.5 w-3.5" />
                          {lang === 'en' ? 'A-B Loop' : 'A-B Döngü'}
                        </span>
                        <span className="font-mono text-[10px]">
                          {loopA === null
                            ? lang === 'en'
                              ? 'Set A'
                              : 'A Seç'
                            : loopB === null
                              ? `A: ${formatTime(loopA)}`
                              : `${formatTime(loopA)}-${formatTime(loopB)}`}
                        </span>
                      </button>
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

                      {/* Gelişmiş Pratik: Ton Kaydırma (±6), Vokal Bastırma, Metronom, Loudness */}
                      {onTransposeChange && (
                        <div className={`flex items-center justify-between rounded-xl px-3 py-1.5 text-xs ${darkMode ? 'bg-white/[0.03]' : 'bg-neutral-50'}`}>
                          <span className="text-[11px] font-semibold">
                            {lang === 'en' ? 'Transpose' : 'Ton (±6)'}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onTransposeChange(Math.max(-6, transposeSemitones - 1))}
                              className="h-6 w-6 cursor-pointer rounded bg-white/10 text-xs font-bold hover:bg-white/20"
                            >
                              -
                            </button>
                            <button
                              type="button"
                              onClick={() => onTransposeChange(0)}
                              className="min-w-[34px] cursor-pointer text-center font-mono text-[11px] font-bold text-[#ff5500]"
                            >
                              {transposeSemitones > 0 ? `+${transposeSemitones}` : transposeSemitones}
                            </button>
                            <button
                              type="button"
                              onClick={() => onTransposeChange(Math.min(6, transposeSemitones + 1))}
                              className="h-6 w-6 cursor-pointer rounded bg-white/10 text-xs font-bold hover:bg-white/20"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      )}

                      {onToggleVocalSuppress && (
                        <button
                          type="button"
                          onClick={onToggleVocalSuppress}
                          className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                            vocalSuppress
                              ? 'bg-[#ff5500]/15 text-[#ff5500]'
                              : darkMode
                                ? 'text-neutral-200 hover:bg-white/[0.07]'
                                : 'text-neutral-700 hover:bg-neutral-100'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2">
                            <Mic2 className="h-3.5 w-3.5" />
                            {lang === 'en' ? 'Vocal Suppress (Karaoke)' : 'Vokal Bastırma (Karaoke)'}
                          </span>
                          {vocalSuppress && <Check className="h-3.5 w-3.5" />}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setMetronomeOn((v) => !v)}
                        className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                          metronomeOn
                            ? 'bg-[#ff5500]/15 text-[#ff5500]'
                            : darkMode
                              ? 'text-neutral-200 hover:bg-white/[0.07]'
                              : 'text-neutral-700 hover:bg-neutral-100'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <Gauge className="h-3.5 w-3.5" />
                          {lang === 'en' ? `Visual Metronome (${track.bpm || 120} BPM)` : `Görsel Metronom (${track.bpm || 120} BPM)`}
                        </span>
                        {metronomeOn && <Check className="h-3.5 w-3.5" />}
                      </button>

                      {onToggleLoudnessNormalize && (
                        <button
                          type="button"
                          onClick={onToggleLoudnessNormalize}
                          className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                            loudnessNormalize
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : darkMode
                                ? 'text-neutral-200 hover:bg-white/[0.07]'
                                : 'text-neutral-700 hover:bg-neutral-100'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2">
                            <Volume2 className="h-3.5 w-3.5" />
                            {lang === 'en' ? 'Loudness Leveling' : 'Ses Normalizasyonu'}
                          </span>
                          {loudnessNormalize && <Check className="h-3.5 w-3.5" />}
                        </button>
                      )}

                      {onOpenReelsClip && (
                        <button
                          type="button"
                          onClick={() => {
                            setOptionsOpen(false);
                            onOpenReelsClip(track);
                          }}
                          className={`flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition ${
                            darkMode
                              ? 'text-neutral-200 hover:bg-white/[0.07]'
                              : 'text-neutral-700 hover:bg-neutral-100'
                          }`}
                        >
                          <Film className="h-3.5 w-3.5 text-[#ff5500]" />
                          {lang === 'en' ? '15–30s Reels Clip' : '15–30 sn Reels Klibi'}
                        </button>
                      )}

                      {onOpenTimeCapsule && (
                        <button
                          type="button"
                          onClick={() => {
                            setOptionsOpen(false);
                            onOpenTimeCapsule();
                          }}
                          className={`flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition ${
                            darkMode
                              ? 'text-neutral-200 hover:bg-white/[0.07]'
                              : 'text-neutral-700 hover:bg-neutral-100'
                          }`}
                        >
                          <Clock className="h-3.5 w-3.5 text-[#ff5500]" />
                          {lang === 'en' ? 'Music Time Capsule' : 'Müzik Zaman Kapsülü'}
                        </button>
                      )}

                      {onOpenAmbience && (
                        <button
                          type="button"
                          onClick={() => {
                            setOptionsOpen(false);
                            onOpenAmbience();
                          }}
                          className={`flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition ${
                            darkMode
                              ? 'text-neutral-200 hover:bg-white/[0.07]'
                              : 'text-neutral-700 hover:bg-neutral-100'
                          }`}
                        >
                          <Timer className="h-3.5 w-3.5 text-[#ff5500]" />
                          {lang === 'en' ? 'Ambience & Pomodoro' : 'Odak Ambiyans & Pomodoro'}
                        </button>
                      )}

                      {onOpenPip && (
                        <button
                          type="button"
                          onClick={() => {
                            setOptionsOpen(false);
                            onOpenPip();
                          }}
                          className={`flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition ${
                            darkMode
                              ? 'text-neutral-200 hover:bg-white/[0.07]'
                              : 'text-neutral-700 hover:bg-neutral-100'
                          }`}
                        >
                          <PictureInPicture2 className="h-3.5 w-3.5 text-[#ff5500]" />
                          {lang === 'en' ? 'Floating Mini Player' : 'Yüzen Mini Oynatıcı'}
                        </button>
                      )}
                      {onOpenLyricPoster && (
                        <button
                          type="button"
                          onClick={() => {
                            setOptionsOpen(false);
                            onOpenLyricPoster(track);
                          }}
                          className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                            darkMode
                              ? 'text-neutral-200 hover:bg-white/[0.07]'
                              : 'text-neutral-700 hover:bg-neutral-100'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2">
                            <Quote className="h-3.5 w-3.5 text-[#ff5500]" />
                            {lang === 'en' ? 'Lyric Poster' : 'Söz Posteri'}
                          </span>
                        </button>
                      )}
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
              {metronomeOn && (
                <div className="flex items-center justify-between rounded-xl border border-[#ff5500]/30 bg-[#ff5500]/10 px-3 py-1.5">
                  <span className="text-[10px] font-bold text-[#ff7a33]">
                    METRONOM · {track.bpm || 120} BPM
                  </span>
                  <div className="flex items-center gap-1.5">
                    {[0, 1, 2, 3].map((dot) => (
                      <span
                        key={dot}
                        className={`h-2.5 w-2.5 rounded-full transition ${
                          metroBeat === dot
                            ? 'scale-125 bg-[#ff5500] shadow-[0_0_10px_#ff5500]'
                            : 'bg-white/20'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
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
                  className="h-full rounded-full bg-gradient-to-r from-[#ff5500] to-[#ff7a29] transition-all duration-150"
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

              {/* Anlık saniye tepkileri (Emoji yerine özel OzSound vektör ikonları) */}
              {onAddReaction && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { key: '🔥', label: 'Ateş', Icon: Flame },
                        { key: '❤️', label: 'Sevdim', Icon: Heart },
                        { key: '🎧', label: 'Ses', Icon: Headphones },
                        { key: '👏', label: 'Harika', Icon: Sparkles },
                      ] as const
                    ).map(({ key, label, Icon }) => {
                      const count = (track.reactions || []).filter((r) => r.emoji === key).length;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => onAddReaction(track.id, key, Math.floor(currentTime))}
                          title={`${formatTime(currentTime)} — ${label}`}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition active:scale-95 ${pillBtnCls}`}
                        >
                          <Icon className="h-3.5 w-3.5 text-[#ff5500]" />
                          {count > 0 && (
                            <span className="text-[10px] font-semibold tabular-nums text-neutral-400">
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
                    return (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#ff5500]/40 bg-[#ff5500]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#ff5500]">
                        <Flame className="h-3 w-3" />
                        <span className="tabular-nums">{nearby.length}</span>
                      </span>
                    );
                  })()}
                </div>
              )}
            </div>

            {/* Özel OzSound Kontrol Satırı: Karıştır · Önceki · Oynat · Sonraki · Tekrarla */}
            <div className="flex items-center justify-between pt-1">
              {onToggleShuffle ? (
                <button
                  type="button"
                  onClick={onToggleShuffle}
                  aria-label={lang === 'en' ? 'Shuffle' : 'Karıştır'}
                  title={lang === 'en' ? 'Shuffle' : 'Karıştır'}
                  className={`relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition active:scale-95 ${
                    shuffle
                      ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]'
                      : pillBtnCls
                  }`}
                >
                  <Shuffle className="h-4 w-4" />
                  {shuffle && (
                    <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[#ff5500]" />
                  )}
                </button>
              ) : (
                <span className="w-9" />
              )}

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onPrev}
                  aria-label="Önceki"
                  className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition active:scale-95 ${pillBtnCls}`}
                >
                  <SkipBack className="h-4 w-4 fill-current" />
                </button>
                <button
                  type="button"
                  onClick={onTogglePlay}
                  aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
                  className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white transition hover:scale-105 hover:brightness-110 active:scale-95"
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
                  className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition active:scale-95 ${pillBtnCls}`}
                >
                  <SkipForward className="h-4 w-4 fill-current" />
                </button>
              </div>

              {onToggleRepeatOne ? (
                <button
                  type="button"
                  onClick={onToggleRepeatOne}
                  aria-label={lang === 'en' ? 'Repeat Track' : 'Tek Parça Tekrarla'}
                  title={lang === 'en' ? 'Repeat Track' : 'Tek Parça Tekrarla'}
                  className={`relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition active:scale-95 ${
                    repeatOne
                      ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]'
                      : pillBtnCls
                  }`}
                >
                  {repeatOne ? <Repeat1 className="h-4 w-4" /> : <Repeat className="h-4 w-4" />}
                  {repeatOne && (
                    <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[#ff5500]" />
                  )}
                </button>
              ) : (
                <span className="w-9" />
              )}
            </div>

            {/* Ses seviyesi */}
            {onVolumeChange && (
              <div className="flex items-center gap-2 border-t border-white/10 pt-3">
                <Volume2 className="h-4 w-4 shrink-0 text-neutral-400" />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={volume}
                  onChange={(e) => onVolumeChange(Number(e.target.value))}
                  aria-label={lang === 'en' ? 'Volume' : 'Ses seviyesi'}
                  className="h-1 flex-1 cursor-pointer accent-[#ff5500]"
                />
              </div>
            )}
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

        {/* Orta / Sağ: Canlı Şarkı Sözleri (+ Telefon/Tablet için Sıradaki sekmesi) */}
        <div
          className={`flex h-[480px] flex-col rounded-2xl border p-5 sm:p-6 md:col-span-7 md:h-[600px] xl:col-span-5 ${
            darkMode
              ? 'border-[#242429] bg-[#131316]'
              : 'border-neutral-200 bg-white'
          }`}
        >
          <div className={`mb-4 flex flex-wrap items-center justify-between gap-2 border-b pb-3 ${darkMode ? 'border-[#1E1E22]' : 'border-neutral-200'}`}>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRightTab('lyrics')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
                  rightTab === 'lyrics'
                    ? 'bg-[#ff5500] text-white'
                    : `border ${pillBtnCls}`
                }`}
              >
                <Mic2 className="h-3.5 w-3.5" />
                <span>{s.timedLyrics}</span>
              </button>
              <button
                type="button"
                onClick={() => setRightTab('queue')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition xl:hidden ${
                  rightTab === 'queue'
                    ? 'bg-[#ff5500] text-white'
                    : `border ${pillBtnCls}`
                }`}
              >
                <ListMusic className="h-3.5 w-3.5" />
                <span>{lang === 'en' ? 'Up Next' : 'Sıradaki'} ({upNextTracks.length})</span>
              </button>
            </div>
            {rightTab === 'lyrics' && timedLines.length > 0 && (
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
                className="w-full cursor-pointer rounded-full bg-[#ff5500] px-4 py-2 text-xs font-bold text-white transition hover:brightness-110 active:scale-[0.98]"
              >
                {s.stampNow} ({formatTime(currentTime)}) — Satır #{stampCursor + 1}
              </button>
            </div>
          )}
          {track.description && !syncMode && (
            <p className="mb-4 text-xs leading-relaxed text-neutral-500">{track.description}</p>
          )}
          <div
            ref={lyricsScrollRef}
            className={`relative flex-1 space-y-2.5 overflow-y-auto pr-1 ${
              rightTab === 'queue' ? 'hidden xl:block' : ''
            }`}
          >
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
          {rightTab === 'queue' && (
            <div className="flex-1 space-y-2 overflow-y-auto pr-1 xl:hidden">
              {upNextTracks.length === 0 ? (
                <p className="py-10 text-center text-xs text-neutral-500">
                  {lang === 'en' ? 'No upcoming tracks in queue.' : 'Sırada başka parça yok.'}
                </p>
              ) : (
                upNextTracks.map((item) => (
                  <button
                    key={`m-q-${item.id}`}
                    type="button"
                    onClick={() => onPlayTrack?.(item)}
                    className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border p-2.5 text-left transition ${
                      darkMode
                        ? 'border-[#242429] bg-[#0B0B0D] hover:border-[#ff5500]/60'
                        : 'border-neutral-200 bg-neutral-50 hover:border-[#ff5500]'
                    }`}
                  >
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-[#242429] bg-[#131316]">
                      {item.coverImageUrl ? (
                        <img src={item.coverImageUrl} alt={item.title} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs font-bold text-white">
                          {item.title.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-bold">{item.title}</div>
                      <div className="truncate text-[11px] text-neutral-400">{item.artist}</div>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Sağ 3. Sütun (Bilgisayar / 1280px+): Sıradaki Parçalar */}
        <div
          className={`hidden h-[600px] flex-col rounded-2xl border p-5 xl:col-span-3 xl:flex ${
            darkMode
              ? 'border-[#242429] bg-[#131316]'
              : 'border-neutral-200 bg-white'
          }`}
        >
          <div className={`mb-3 flex items-center justify-between border-b pb-3 ${darkMode ? 'border-[#1E1E22]' : 'border-neutral-200'}`}>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-400">
              <ListMusic className="h-3.5 w-3.5 text-[#ff5500]" />
              <span>{lang === 'en' ? 'Up Next' : 'Sıradaki'}</span>
            </span>
            <span className="text-[11px] font-semibold text-neutral-500">
              {upNextTracks.length}
            </span>
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {upNextTracks.length === 0 ? (
              <p className="py-10 text-center text-xs text-neutral-500">
                {lang === 'en' ? 'No upcoming tracks.' : 'Sırada başka parça yok.'}
              </p>
            ) : (
              upNextTracks.map((item) => (
                <button
                  key={`d-q-${item.id}`}
                  type="button"
                  onClick={() => onPlayTrack?.(item)}
                  className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl border p-2 text-left transition ${
                    darkMode
                      ? 'border-[#242429] bg-[#0B0B0D] hover:border-[#ff5500]/60'
                      : 'border-neutral-200 bg-neutral-50 hover:border-[#ff5500]'
                  }`}
                >
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-[#242429] bg-[#131316]">
                    {item.coverImageUrl ? (
                      <img src={item.coverImageUrl} alt={item.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs font-bold text-white">
                        {item.title.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-bold">{item.title}</div>
                    <div className="truncate text-[11px] text-neutral-400">{item.artist}</div>
                  </div>
                </button>
              ))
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
