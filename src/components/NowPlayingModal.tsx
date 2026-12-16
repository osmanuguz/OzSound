import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Car,
  Check,
  ChevronDown,
  Clock,
  Heart,
  Instagram,
  Link2,
  Mic2,
  Pause,
  Play,
  Quote,
  Repeat,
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
  onAddReaction,
  isAutoSyncingLyrics,
  analyser = null,
  karaokeMode = false,
  onToggleKaraoke,
}: NowPlayingModalProps) {
  const [copiedTimeLink, setCopiedTimeLink] = useState(false);
  const [showSpectrum, setShowSpectrum] = useState(true);
  const [syncMode, setSyncMode] = useState(false);
  const [draftLines, setDraftLines] = useState<TimedLyricLine[]>([]);
  const [stampCursor, setStampCursor] = useState(0);
  const [syncSaved, setSyncSaved] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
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
  }, [track?.id]);

  const activeLyricIdx = getActiveLyricIndex(timedLines, currentTime);

  useEffect(() => {
    if (!isOpen || syncMode) return;
    activeLineRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [activeLyricIdx, isOpen, syncMode]);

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
      className={`fixed inset-0 z-50 flex flex-col overflow-y-auto px-4 pb-8 sm:px-6 ${
        darkMode ? 'bg-neutral-950 text-neutral-100' : 'bg-white text-neutral-900'
      }`}
    >
      {/* Sabit Üst Bar (Mobilde de asla ekran dışına çıkmaz) */}
      <div
        className={`sticky top-0 z-20 -mx-4 border-b px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 ${
          darkMode
            ? 'border-neutral-900 bg-neutral-950/95'
            : 'border-neutral-200 bg-white/95'
        }`}
      >
        <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium uppercase tracking-widest text-neutral-500 sm:text-xs">
            {s.nowPlaying} · {track.genre}
          </span>
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {onToggleKaraoke && (
            <button
              type="button"
              onClick={onToggleKaraoke}
              title={
                lang === 'en'
                  ? 'Karaoke Mode (Vocal Reduction)'
                  : 'Karaoke Modu (Vokal Azaltma)'
              }
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs ${
                karaokeMode
                  ? 'border-[#ff5500] bg-[#ff5500]/10 font-semibold text-[#ff5500]'
                  : 'border-neutral-800 text-neutral-400 hover:text-current'
              }`}
            >
              <Mic2 className="h-3.5 w-3.5" /> Karaoke
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowSpectrum((v) => !v)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs ${
              showSpectrum
                ? 'border-[#ff5500] text-[#ff5500]'
                : 'border-neutral-800 text-neutral-400 hover:text-current'
            }`}
          >
            <Activity className="h-3.5 w-3.5" /> {lang === 'en' ? 'Spectrum' : 'Spektrum'}
          </button>
          {onOpenCarMode && (
            <button
              type="button"
              onClick={onOpenCarMode}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-neutral-800 px-3 py-1.5 text-xs text-neutral-300 hover:border-[#ff5500] hover:text-[#ff5500]"
            >
              <Car className="h-3.5 w-3.5" /> {s.carMode}
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenStoryShare(track)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-neutral-800 px-3 py-1.5 text-xs text-neutral-300 hover:border-[#ff5500] hover:text-[#ff5500]"
          >
            <Instagram className="h-3.5 w-3.5" /> {s.shareStory}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={s.close}
            className="inline-flex cursor-pointer items-center gap-1 rounded border border-neutral-800 px-3 py-1.5 text-xs text-neutral-400 hover:text-current"
          >
            <ChevronDown className="h-4 w-4" /> {s.close}
          </button>
          </div>
        </div>
      </div>

      {/* Ana İçerik */}
      <div className="mx-auto grid w-full max-w-4xl grid-cols-1 items-start gap-6 py-4 sm:gap-8 sm:py-6 md:grid-cols-2 md:items-center md:gap-10 md:py-8">
        {/* Sol: Ambiyanslı Büyük Kapak + Kontroller */}
        <div className="space-y-4 sm:space-y-6">
          <div className="relative mx-auto w-full max-w-[240px] sm:max-w-xs md:max-w-sm">
            {/* Albüm kapağı ambiyans ışığı */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-5 -z-0 overflow-hidden rounded-3xl opacity-55 blur-3xl transition-opacity duration-700"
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
                      'radial-gradient(circle at 35% 35%, rgba(255,85,0,0.45), rgba(38,38,38,0.15) 70%)',
                  }}
                />
              )}
            </div>
            <div className="relative z-10 aspect-square w-full overflow-hidden rounded-xl border border-white/10 shadow-2xl">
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
              className={`group relative h-2.5 w-full cursor-pointer overflow-hidden rounded-full ${
                darkMode ? 'bg-neutral-800' : 'bg-neutral-200'
              }`}
            >
              <div
                className="h-full rounded-full bg-[#ff5500] transition-all duration-150"
                style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }}
              />
            </div>
            <div className="flex justify-between text-xs tabular-nums text-neutral-500">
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
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition hover:border-[#ff5500] active:scale-95 ${
                          darkMode
                            ? 'border-neutral-800 bg-neutral-900/70 text-neutral-300'
                            : 'border-neutral-200 bg-neutral-100 text-neutral-700'
                        }`}
                      >
                        <span>{emoji}</span>
                        {count > 0 && (
                          <span className="text-[10px] tabular-nums text-neutral-500">{count}</span>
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
                  const recentEmojis = Array.from(new Set(nearby.map((r) => r.emoji))).slice(0, 4);
                  return (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#ff5500]/40 bg-[#ff5500]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#ff5500]">
                      <span>{recentEmojis.join(' ')}</span>
                      <span className="tabular-nums">{nearby.length}</span>
                    </span>
                  );
                })()}
              </div>
            )}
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
              <option value="standard">{s.stereo}</option>
              <option value="atmos_hrtf">3D Atmos (HRTF)</option>
              <option value="concert">{s.concertHall}</option>
              <option value="bass_boost">{s.bassBoost}</option>
            </select>
          </div>

          {/* Şarkının Hikayesi & Akor / BPM Notları */}
          {(track.story || track.musicalKey || track.bpm || track.chords) && (
            <div
              className={`rounded-lg border p-3 text-xs space-y-2 ${
                darkMode
                  ? 'border-neutral-800 bg-neutral-900/50 text-neutral-300'
                  : 'border-neutral-200 bg-neutral-50 text-neutral-700'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#ff5500]">
                  {lang === 'en' ? 'Behind the Track' : 'Şarkının Hikayesi & Notlar'}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {track.musicalKey && (
                    <span className="rounded border border-neutral-700/60 px-1.5 py-0.5 text-[10px] font-semibold">
                      Ton: {track.musicalKey}
                    </span>
                  )}
                  {track.bpm && (
                    <span className="rounded border border-neutral-700/60 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums">
                      {track.bpm} BPM
                    </span>
                  )}
                  {track.chords && (
                    <span className="rounded border border-[#ff5500]/40 bg-[#ff5500]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#ff5500]">
                      {track.chords}
                    </span>
                  )}
                </div>
              </div>
              {track.story && <p className="leading-relaxed text-neutral-400">{track.story}</p>}
            </div>
          )}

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
                {loopA !== null ? `A: ${formatTime(loopA)}` : s.pointA}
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
                {loopB !== null ? `B: ${formatTime(loopB)}` : s.pointB}
              </button>
              {(loopA !== null || loopB !== null) && (
                <button
                  type="button"
                  onClick={onClearLoop}
                  className="cursor-pointer px-1.5 py-1 text-[11px] text-neutral-500 hover:text-red-500"
                >
                  {s.clear}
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
                  <Check className="h-3 w-3 text-emerald-500" /> {formatTime(currentTime)} {s.copied}
                </>
              ) : (
                <>
                  <Link2 className="h-3 w-3" />{' '}
                  {lang === 'en'
                    ? `${s.shareFrom} ${formatTime(currentTime)}`
                    : `${formatTime(currentTime)} ${s.shareFrom}`}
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
              {s.timedLyrics}
            </h3>
            {timedLines.length > 0 && (
              <div className="flex items-center gap-1.5">
                {syncSaved && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-500">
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
                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-neutral-700 px-2 py-0.5 text-[11px] font-medium text-neutral-300 hover:border-[#ff5500] hover:text-[#ff5500]"
                  >
                    <Quote className="h-3 w-3" /> {lang === 'en' ? 'Quote Card' : 'Söz Kartı'}
                  </button>
                )}
                {onSaveSyncedLyrics && !syncMode && (
                  <button
                    type="button"
                    onClick={enterSyncMode}
                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-neutral-700 px-2 py-0.5 text-[11px] font-medium text-neutral-300 hover:border-[#ff5500] hover:text-[#ff5500]"
                  >
                    <Clock className="h-3 w-3" /> {s.fineTune}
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
                      <Save className="h-3 w-3" /> {s.save}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSyncMode(false)}
                      className="cursor-pointer px-1 text-[11px] text-neutral-500 hover:text-current"
                    >
                      {s.cancel}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          {syncMode && timedLines.length > 0 && (
            <div className="mb-3 flex items-center justify-between gap-2 rounded border border-[#ff5500]/40 bg-[#ff5500]/10 px-3 py-2 text-xs">
              <span className="truncate text-neutral-200">
                {s.nextLine} #{stampCursor + 1}:{' '}
                <strong className="text-[#ff5500]">{timedLines[stampCursor]?.text}</strong>
              </span>
              <button
                type="button"
                onClick={() => stampLineAt(stampCursor)}
                className="shrink-0 cursor-pointer rounded bg-[#ff5500] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90"
              >
                {s.stampNow} ({formatTime(currentTime)})
              </button>
            </div>
          )}
          {track.description && !syncMode && (
            <p className="mb-4 text-xs leading-relaxed text-neutral-500">{track.description}</p>
          )}
          <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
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
