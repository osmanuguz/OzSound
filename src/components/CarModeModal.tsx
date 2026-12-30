import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Car,
  Heart,
  LayoutGrid,
  ListMusic,
  Mic2,
  Music,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  Signal,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react';
import type { Track } from '../types/music';
import { formatTime } from '../store/useMusicStore';
import { UI_STRINGS, type AppLang } from '../lib/i18n';
import { getActiveLyricIndex, parseTimedLyricsWithInterludes } from '../lib/timedLyrics';

interface CarModeModalProps {
  isOpen: boolean;
  darkMode?: boolean;
  lang?: AppLang;
  track: Track | null;
  upNextTracks?: Track[];
  isPlaying: boolean;
  currentTime: number;
  shuffle?: boolean;
  repeatOne?: boolean;
  onClose: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek?: (sec: number) => void;
  onToggleLike: (id: string) => void;
  onToggleShuffle?: () => void;
  onToggleRepeatOne?: () => void;
  onPlayTrack?: (track: Track) => void;
}

function getClockHHMM(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function CarModeModal({
  isOpen,
  darkMode = true,
  lang = 'tr',
  track,
  upNextTracks = [],
  isPlaying,
  currentTime,
  shuffle = false,
  repeatOne = false,
  onClose,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onToggleLike,
  onToggleShuffle,
  onToggleRepeatOne,
  onPlayTrack,
}: CarModeModalProps) {
  const activeLineRef = useRef<HTMLButtonElement | null>(null);
  const [rightPane, setRightPane] = useState<'queue' | 'lyrics'>('lyrics');
  const [clock, setClock] = useState<string>(getClockHHMM);

  useEffect(() => {
    if (!isOpen) return;
    setClock(getClockHHMM());
    const id = window.setInterval(() => setClock(getClockHHMM()), 15000);
    return () => window.clearInterval(id);
  }, [isOpen]);

  const timedLines = useMemo(
    () => parseTimedLyricsWithInterludes(track?.lyrics, track?.durationSec || 180),
    [track?.lyrics, track?.durationSec]
  );

  const activeIdx = getActiveLyricIndex(timedLines, currentTime);

  useEffect(() => {
    if (rightPane === 'lyrics' && isOpen) {
      activeLineRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeIdx, isOpen, rightPane]);

  if (!isOpen || !track) return null;
  const s = UI_STRINGS[lang];
  const isEn = lang === 'en';
  const total = Math.max(track.durationSec, 1);
  const pct = Math.min(100, Math.max(0, (currentTime / total) * 100));
  const activeLyricText =
    activeIdx >= 0 && timedLines[activeIdx] && !timedLines[activeIdx].isInterlude
      ? timedLines[activeIdx].text
      : '';

  const bgCls = darkMode ? 'bg-[#0B0B0D] text-[#F5F5F5]' : 'bg-[#FAFAFA] text-[#171717]';
  const cardCls = darkMode ? 'border-[#242429] bg-[#131316]' : 'border-neutral-200 bg-white';
  const subCardCls = darkMode ? 'border-[#242429] bg-[#0B0B0D]' : 'border-neutral-200 bg-neutral-50';
  const dividerCls = darkMode ? 'border-[#1E1E22]' : 'border-neutral-200';
  const mutedCls = darkMode ? 'text-neutral-400' : 'text-neutral-600';
  const btnCls = darkMode
    ? 'border-[#242429] bg-[#0B0B0D] text-neutral-200 hover:border-[#3F3F46] hover:text-white'
    : 'border-neutral-200 bg-neutral-50 text-neutral-800 hover:border-neutral-400 hover:text-black';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={s.carMode}
      className={`fixed inset-0 z-50 flex flex-col select-none sm:flex-row ${bgCls}`}
    >
      {/* APPLE CARPLAY SABİT SOL DOCK (Yatay/Tablet/PC'de sol şerit, telefonda üst şerit) */}
      <aside
        className={`flex shrink-0 items-center justify-between border-b px-4 py-2.5 sm:w-20 sm:flex-col sm:border-b-0 sm:border-r sm:px-2 sm:py-5 ${
          darkMode ? 'border-[#1E1E22] bg-[#131316]' : 'border-neutral-200 bg-white'
        }`}
      >
        {/* Canlı Saat + Sinyal */}
        <div className="flex items-center gap-2 sm:flex-col sm:gap-1">
          <span className="font-mono text-sm font-extrabold tracking-tight">{clock}</span>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-500">
            <Signal className="h-3.5 w-3.5" />
            <span>5G</span>
          </span>
        </div>

        {/* CarPlay Hızlı Uygulama & Görünüm Kısayolları */}
        <div className="flex items-center gap-2.5 sm:flex-col">
          <div
            title="OzSound CarPlay"
            className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#ff5500] text-sm font-black text-white shadow-[0_6px_18px_rgba(255,85,0,0.4)]"
          >
            OZ
          </div>
          <button
            type="button"
            onClick={() => setRightPane('lyrics')}
            aria-label={s.timedLyrics}
            title={s.timedLyrics}
            className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-2xl border transition active:scale-95 ${
              rightPane === 'lyrics'
                ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]'
                : btnCls
            }`}
          >
            <Mic2 className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setRightPane('queue')}
            aria-label={isEn ? 'Up Next' : 'Sıradaki'}
            title={isEn ? 'Up Next' : 'Sıradaki'}
            className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-2xl border transition active:scale-95 ${
              rightPane === 'queue'
                ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]'
                : btnCls
            }`}
          >
            <ListMusic className="h-5 w-5" />
          </button>
        </div>

        {/* CarPlay Ana Ekrana Dön / Çıkış */}
        <button
          type="button"
          onClick={onClose}
          aria-label={s.exit}
          title={s.exit}
          className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border transition active:scale-95 ${btnCls}`}
        >
          <LayoutGrid className="h-5 w-5" />
        </button>
      </aside>

      {/* CARPLAY ANA KOKPİT SAHNESİ */}
      <div className="flex min-h-0 flex-1 flex-col p-4 sm:p-6">
        {/* Üst CarPlay Aksiyon Şeridi */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition active:scale-95 ${btnCls}`}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{s.exit}</span>
            </button>
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[#ff5500]">
              <Car className="h-4 w-4" />
              <span>{s.carMode}</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            {onToggleShuffle && (
              <button
                type="button"
                onClick={onToggleShuffle}
                aria-label={isEn ? 'Shuffle' : 'Karıştır'}
                title={isEn ? 'Shuffle' : 'Karıştır'}
                className={`relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition active:scale-95 ${
                  shuffle
                    ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]'
                    : btnCls
                }`}
              >
                <Shuffle className="h-4 w-4" />
                {shuffle && (
                  <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[#ff5500]" />
                )}
              </button>
            )}
            {onToggleRepeatOne && (
              <button
                type="button"
                onClick={onToggleRepeatOne}
                aria-label={isEn ? 'Repeat Track' : 'Tek Parça Tekrarla'}
                title={isEn ? 'Repeat Track' : 'Tek Parça Tekrarla'}
                className={`relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition active:scale-95 ${
                  repeatOne
                    ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]'
                    : btnCls
                }`}
              >
                {repeatOne ? <Repeat1 className="h-4 w-4" /> : <Repeat className="h-4 w-4" />}
                {repeatOne && (
                  <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[#ff5500]" />
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => onToggleLike(track.id)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition active:scale-95 ${
                track.likedByMe
                  ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]'
                  : btnCls
              }`}
            >
              <Heart className={`h-4 w-4 ${track.likedByMe ? 'fill-[#ff5500] text-[#ff5500]' : ''}`} />
              <span>{track.likedByMe ? s.liked : s.like}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={s.close}
              className={`hidden h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition sm:flex ${btnCls}`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 2 Sütunlu Bölünmüş CarPlay Gövdesi */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-y-auto md:grid-cols-12 md:overflow-hidden">
          {/* SOL %58: Kapak + Büyük Başlık + Kalın İlerleme + Dev 3'lü Dokunmatik Kontrol */}
          <div className={`flex flex-col justify-between gap-5 rounded-2xl border p-5 sm:p-6 md:col-span-7 ${cardCls}`}>
            <div className="flex items-center gap-4 sm:gap-5">
              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-[#242429] bg-[#0B0B0D] sm:h-32 sm:w-32">
                {track.coverImageUrl ? (
                  <img
                    src={track.coverImageUrl}
                    alt={track.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#2a150b] via-[#17171b] to-[#0B0B0D] text-3xl font-black text-white">
                    {track.title.slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#ff5500]">
                  {track.genre}
                </div>
                <h2 className="truncate text-2xl font-black tracking-tight sm:text-3xl">
                  {track.title}
                </h2>
                <p className={`truncate text-base font-semibold ${mutedCls}`}>
                  {track.artist}
                </p>
              </div>
            </div>

            {/* Kalın Dokunmatik İlerleme Çubuğu */}
            <div className="space-y-2">
              <div
                role="slider"
                tabIndex={0}
                aria-label={isEn ? 'Track progress' : 'Parça ilerleme'}
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={Math.floor(currentTime)}
                onClick={(e) => {
                  if (!onSeek) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
                  onSeek(Math.round(ratio * total));
                }}
                className={`h-3 w-full cursor-pointer overflow-hidden rounded-full ${
                  darkMode ? 'bg-[#242429]' : 'bg-neutral-200'
                }`}
              >
                <div
                  className="h-full rounded-full bg-[#ff5500] transition-all duration-150"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className={`flex justify-between font-mono text-xs font-bold tabular-nums ${mutedCls}`}>
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(total)}</span>
              </div>
            </div>

            {/* Dev 3'lü CarPlay Dokunmatik Kontrol Izgarası */}
            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              <button
                type="button"
                onClick={onPrev}
                aria-label={isEn ? 'Previous track' : 'Önceki parça'}
                className={`flex h-20 cursor-pointer items-center justify-center rounded-2xl border transition active:scale-95 sm:h-24 ${btnCls}`}
              >
                <SkipBack className="h-8 w-8 fill-current sm:h-9 sm:w-9" />
              </button>
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? (isEn ? 'Pause' : 'Duraklat') : (isEn ? 'Play' : 'Oynat')}
                className="flex h-20 cursor-pointer items-center justify-center rounded-2xl bg-[#ff5500] text-white transition hover:brightness-110 active:scale-95 sm:h-24"
              >
                {isPlaying ? (
                  <Pause className="h-10 w-10 fill-current sm:h-11 sm:w-11" />
                ) : (
                  <Play className="ml-1 h-10 w-10 fill-current sm:h-11 sm:w-11" />
                )}
              </button>
              <button
                type="button"
                onClick={onNext}
                aria-label={isEn ? 'Next track' : 'Sonraki parça'}
                className={`flex h-20 cursor-pointer items-center justify-center rounded-2xl border transition active:scale-95 sm:h-24 ${btnCls}`}
              >
                <SkipForward className="h-8 w-8 fill-current sm:h-9 sm:w-9" />
              </button>
            </div>
          </div>

          {/* SAĞ %42: Sıradaki Parçalar / Canlı Şarkı Sözleri Paneli */}
          <div className={`flex min-h-[260px] flex-col rounded-2xl border p-4 sm:p-5 md:col-span-5 md:min-h-0 ${cardCls}`}>
            <div className={`mb-3 flex items-center justify-between gap-2 border-b pb-3 ${dividerCls}`}>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setRightPane('lyrics')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
                    rightPane === 'lyrics'
                      ? 'bg-[#ff5500] text-white'
                      : `border ${btnCls}`
                  }`}
                >
                  <Mic2 className="h-3.5 w-3.5" />
                  <span>{isEn ? 'Lyrics' : 'Canlı Sözler'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRightPane('queue')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
                    rightPane === 'queue'
                      ? 'bg-[#ff5500] text-white'
                      : `border ${btnCls}`
                  }`}
                >
                  <ListMusic className="h-3.5 w-3.5" />
                  <span>{isEn ? 'Up Next' : 'Sıradaki'}</span>
                </button>
              </div>
              <span className={`text-[11px] font-semibold ${mutedCls}`}>
                {rightPane === 'queue' ? `${upNextTracks.length}` : ''}
              </span>
            </div>

            {rightPane === 'queue' ? (
              <div className="flex-1 space-y-2 overflow-y-auto pr-1">
                {upNextTracks.length === 0 ? (
                  <div className={`flex h-full items-center justify-center text-xs ${mutedCls}`}>
                    {isEn ? 'No upcoming tracks in queue.' : 'Sırada başka parça yok.'}
                  </div>
                ) : (
                  upNextTracks.slice(0, 12).map((item) => {
                    const isCurrent = item.id === track.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onPlayTrack?.(item)}
                        className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border p-2.5 text-left transition active:scale-[0.99] ${
                          isCurrent
                            ? 'border-[#ff5500] bg-[#ff5500]/12'
                            : `${subCardCls} hover:border-[#ff5500]/50`
                        }`}
                      >
                        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-[#242429] bg-[#131316]">
                          {item.coverImageUrl ? (
                            <img
                              src={item.coverImageUrl}
                              alt={item.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-xs font-black text-white">
                              {item.title.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div
                            className={`truncate text-sm font-bold ${
                              isCurrent ? 'text-[#ff5500]' : ''
                            }`}
                          >
                            {item.title}
                          </div>
                          <div className={`truncate text-xs ${mutedCls}`}>{item.artist}</div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            ) : (
              <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
                {timedLines.length > 0 ? (
                  timedLines.map((line, idx) => {
                    const isActive = idx === activeIdx;
                    const isPast = activeIdx >= 0 && idx < activeIdx;
                    if (line.isInterlude) {
                      return (
                        <button
                          key={`car-interlude-${idx}`}
                          ref={isActive ? activeLineRef : undefined}
                          type="button"
                          onClick={() => onSeek?.(line.timeSec)}
                          className="flex w-full cursor-pointer items-center gap-2 px-2 py-2"
                        >
                          {[0, 1, 2].map((dot) => (
                            <span
                              key={dot}
                              className={`inline-block h-2.5 w-2.5 rounded-full ${
                                isActive ? 'bg-[#ff5500]' : 'bg-neutral-600'
                              }`}
                              style={{ opacity: isActive ? 0.9 : 0.3 }}
                            />
                          ))}
                        </button>
                      );
                    }
                    return (
                      <button
                        key={`car-line-${idx}`}
                        ref={isActive ? activeLineRef : undefined}
                        type="button"
                        onClick={() => onSeek?.(line.timeSec)}
                        className="block w-full cursor-pointer rounded-xl px-2.5 py-1.5 text-left transition"
                      >
                        <span
                          className={`block leading-snug ${
                            isActive
                              ? 'text-xl font-extrabold text-[#ff5500] sm:text-2xl'
                              : `text-base font-semibold sm:text-lg ${mutedCls}`
                          }`}
                          style={{ opacity: isActive ? 1 : isPast ? 0.35 : 0.55 }}
                        >
                          {line.text}
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <div className={`flex h-full items-center justify-center text-sm ${mutedCls}`}>
                    {s.noLyrics}
                  </div>
                )}
              </div>
            )}

            {/* Alt Aktif Söz Bandı (Sıradaki açıkken de aktif satır görünür) */}
            {rightPane === 'queue' && activeLyricText && (
              <div
                className={`mt-3 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold text-[#ff5500] ${subCardCls}`}
              >
                <Music className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{activeLyricText}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
