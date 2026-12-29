import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Disc3,
  Heart,
  ListPlus,
  Music2,
  Pause,
  Play,
  Share2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import type { Track } from '../types/music';
import type { AppLang } from '../lib/i18n';
import { formatTime } from '../store/useMusicStore';
import { getActiveLyricIndex, parseTimedLyricsWithInterludes } from '../lib/timedLyrics';

interface ReelsViewProps {
  tracks: Track[];
  activeTrackId: string | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  followedArtists: string[];
  darkMode: boolean;
  lang: AppLang;
  isArtistVerified: (artistName?: string | null) => boolean;
  onPlayTrackAt: (track: Track, startSec: number) => void;
  onTogglePlayPause: () => void;
  onToggleLike: (trackId: string) => void;
  onToggleFollow: (artist: string) => void;
  onOpenPlaylistPicker: (track: Track) => void;
  onCopyLink: (track: Track) => void;
  onOpenDetail: (track: Track) => void;
  onSelectArtist: (artist: string) => void;
}

export const ReelsView: React.FC<ReelsViewProps> = ({
  tracks,
  activeTrackId,
  isPlaying,
  currentTime,
  duration,
  followedArtists,
  darkMode,
  lang,
  isArtistVerified,
  onPlayTrackAt,
  onTogglePlayPause,
  onToggleLike,
  onToggleFollow,
  onOpenPlaylistPicker,
  onCopyLink,
  onOpenDetail,
  onSelectArtist,
}) => {
  const isEn = lang === 'en';
  const containerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const lastAutoStartedRef = useRef<string | null>(null);
  const [visibleIndex, setVisibleIndex] = useState(0);

  // Sıralı Reels akışı (kapaklı & sözlü parçalar öncelikli)
  const reelTracks = useMemo(() => {
    const scored = [...tracks].sort((a, b) => {
      const scoreA = (a.lyrics ? 2 : 0) + (a.coverImageUrl ? 1 : 0);
      const scoreB = (b.lyrics ? 2 : 0) + (b.coverImageUrl ? 1 : 0);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return b.plays - a.plays;
    });
    return scored;
  }, [tracks]);

  const chorusStartFor = (tr: Track) => {
    if (tr.durationSec < 45) return 0;
    return Math.min(Math.max(15, Math.round(tr.durationSec * 0.28)), tr.durationSec - 20);
  };

  // İlk açılışta görünür parçayı nakarat noktasından başlat
  useEffect(() => {
    const first = reelTracks[visibleIndex];
    if (!first) return;
    if (lastAutoStartedRef.current === first.id) return;
    lastAutoStartedRef.current = first.id;
    onPlayTrackAt(first, chorusStartFor(first));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleIndex, reelTracks]);

  // Dikey kaydırmada aktif Reel'i algıla
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = Number((entry.target as HTMLElement).dataset.reelIndex);
            if (!Number.isNaN(idx)) {
              setVisibleIndex(idx);
            }
          }
        }
      },
      { root, threshold: [0.6, 0.85] }
    );

    reelTracks.forEach((tr) => {
      const el = itemRefs.current[tr.id];
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [reelTracks]);

  const scrollToIndex = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(reelTracks.length - 1, nextIdx));
    const tr = reelTracks[clamped];
    if (!tr) return;
    itemRefs.current[tr.id]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (reelTracks.length === 0) {
    return (
      <div className="flex h-[70vh] items-center justify-center text-sm text-neutral-500">
        {isEn ? 'No tracks available for Reels yet.' : 'Reels akışı için henüz parça bulunmuyor.'}
      </div>
    );
  }

  return (
    <div className="relative mx-auto flex w-full max-w-[460px] flex-col items-center">
      {/* Masaüstü yukarı/aşağı hızlı geçiş butonları */}
      <div className="pointer-events-none fixed right-6 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-2 md:flex lg:right-[22rem]">
        <button
          type="button"
          onClick={() => scrollToIndex(visibleIndex - 1)}
          disabled={visibleIndex <= 0}
          title={isEn ? 'Previous Reel' : 'Önceki Reel'}
          className={`pointer-events-auto flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition disabled:opacity-30 ${
            darkMode
              ? 'border-[#242429] bg-[#131316]/90 text-neutral-200 hover:border-[#ff5500] hover:text-[#ff5500]'
              : 'border-neutral-300 bg-white/90 text-neutral-800 hover:border-[#ff5500]'
          }`}
        >
          <ChevronUp className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => scrollToIndex(visibleIndex + 1)}
          disabled={visibleIndex >= reelTracks.length - 1}
          title={isEn ? 'Next Reel' : 'Sonraki Reel'}
          className={`pointer-events-auto flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition disabled:opacity-30 ${
            darkMode
              ? 'border-[#242429] bg-[#131316]/90 text-neutral-200 hover:border-[#ff5500] hover:text-[#ff5500]'
              : 'border-neutral-300 bg-white/90 text-neutral-800 hover:border-[#ff5500]'
          }`}
        >
          <ChevronDown className="h-5 w-5" />
        </button>
      </div>

      {/* Dikey Snap-Scroll Reels Akışı */}
      <div
        ref={containerRef}
        className="h-[calc(100vh-11.5rem)] w-full snap-y snap-mandatory overflow-y-auto scroll-smooth rounded-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {reelTracks.map((tr, idx) => {
          const isCurr = activeTrackId === tr.id;
          const playingThis = isCurr && isPlaying;
          const isFollowed = followedArtists.includes(tr.artist);
          const totalSec = isCurr && duration > 0 ? duration : tr.durationSec;
          const shownSec = isCurr ? currentTime : chorusStartFor(tr);
          const pct = totalSec > 0 ? Math.min(100, (shownSec / totalSec) * 100) : 0;

          const parsedLyrics = parseTimedLyricsWithInterludes(tr.lyrics, totalSec);
          const activeLineIdx =
            isCurr && parsedLyrics.length > 0
              ? getActiveLyricIndex(parsedLyrics, shownSec)
              : -1;
          const activeLine = activeLineIdx >= 0 ? parsedLyrics[activeLineIdx] : null;
          const nextLine =
            activeLineIdx >= 0 && activeLineIdx + 1 < parsedLyrics.length
              ? parsedLyrics[activeLineIdx + 1]
              : parsedLyrics.find((l) => !l.isInterlude) ?? null;

          return (
            <div
              key={`reel-${tr.id}`}
              ref={(el) => {
                itemRefs.current[tr.id] = el;
              }}
              data-reel-index={idx}
              className="relative flex h-[calc(100vh-11.5rem)] w-full snap-start flex-col justify-between overflow-hidden rounded-2xl border border-[#242429] bg-[#0B0B0D] text-white"
            >
              {/* Bulanık Sinematik Kapak Arka Planı */}
              {tr.coverImageUrl ? (
                <img
                  src={tr.coverImageUrl}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl"
                />
              ) : (
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#2b1408] via-[#121216] to-[#0B0B0D]" />
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-black/35 to-black/90" />

              {/* Üst Bar: Nakarat Akışı Rozeti + Sıra */}
              <div className="relative z-10 flex items-center justify-between px-4 pt-4">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-3 py-1 text-[11px] font-bold tracking-wide text-neutral-100 backdrop-blur-md">
                  <Disc3 className={`h-3.5 w-3.5 text-[#ff5500] ${playingThis ? 'animate-spin' : ''}`} />
                  {isEn ? 'Chorus Reels' : 'Nakarat Reels'}
                </span>
                <span className="rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-neutral-300 backdrop-blur-md">
                  {idx + 1} / {reelTracks.length}
                </span>
              </div>

              {/* Orta Alan: Dokun-Durdur/Oynat + Kapak + Canlı Senkron Sözler */}
              <div
                onClick={() => {
                  if (isCurr) {
                    onTogglePlayPause();
                  } else {
                    onPlayTrackAt(tr, chorusStartFor(tr));
                  }
                }}
                className="relative z-10 flex flex-1 cursor-pointer flex-col items-center justify-center px-6 text-center"
              >
                <div
                  className={`relative h-44 w-44 overflow-hidden rounded-2xl border border-white/15 shadow-2xl transition-transform duration-300 sm:h-52 sm:w-52 ${
                    playingThis ? 'scale-100' : 'scale-95 opacity-85'
                  }`}
                >
                  {tr.coverImageUrl ? (
                    <img src={tr.coverImageUrl} alt={tr.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#ff5500] to-[#1e100a] text-4xl font-black text-white">
                      {tr.title.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  {!playingThis && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#ff5500] text-white shadow-lg">
                        <Play className="ml-0.5 h-6 w-6 fill-current" />
                      </span>
                    </div>
                  )}
                </div>

                {/* Canlı Senkron Sözler */}
                <div className="mt-5 min-h-[64px] max-w-[300px] space-y-1.5">
                  {activeLine && !activeLine.isInterlude ? (
                    <>
                      <p className="text-base font-extrabold leading-snug text-white drop-shadow">
                        {activeLine.text}
                      </p>
                      {nextLine && !nextLine.isInterlude && nextLine.text !== activeLine.text && (
                        <p className="text-xs font-medium text-white/50">{nextLine.text}</p>
                      )}
                    </>
                  ) : nextLine && !nextLine.isInterlude ? (
                    <p className="text-sm font-semibold text-white/75">{nextLine.text}</p>
                  ) : (
                    <p className="inline-flex items-center gap-1.5 text-xs font-medium text-white/55">
                      <Music2 className="h-3.5 w-3.5 text-[#ff5500]" />
                      {tr.genre} · {formatTime(tr.durationSec)}
                    </p>
                  )}
                </div>
              </div>

              {/* Sağ Dikey Aksiyon Şeridi */}
              <div className="absolute bottom-24 right-3.5 z-20 flex flex-col items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onToggleLike(tr.id)}
                  className="flex cursor-pointer flex-col items-center gap-1"
                >
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition ${
                      tr.likedByMe
                        ? 'border-[#ff5500] bg-[#ff5500]/25 text-[#ff5500]'
                        : 'border-white/15 bg-black/45 text-white hover:border-[#ff5500]'
                    }`}
                  >
                    <Heart className={`h-5 w-5 ${tr.likedByMe ? 'fill-current' : ''}`} />
                  </span>
                  <span className="text-[11px] font-bold tabular-nums text-neutral-200">
                    {tr.likes}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenPlaylistPicker(tr)}
                  className="flex cursor-pointer flex-col items-center gap-1"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white backdrop-blur-md transition hover:border-[#ff5500] hover:text-[#ff5500]">
                    <ListPlus className="h-5 w-5" />
                  </span>
                  <span className="text-[10px] font-semibold text-neutral-300">
                    {isEn ? 'List' : 'Liste'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleFollow(tr.artist)}
                  className="flex cursor-pointer flex-col items-center gap-1"
                >
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition ${
                      isFollowed
                        ? 'border-[#ff5500] bg-[#ff5500]/25 text-[#ff5500]'
                        : 'border-white/15 bg-black/45 text-white hover:border-[#ff5500]'
                    }`}
                  >
                    {isFollowed ? (
                      <UserCheck className="h-5 w-5" />
                    ) : (
                      <UserPlus className="h-5 w-5" />
                    )}
                  </span>
                  <span className="text-[10px] font-semibold text-neutral-300">
                    {isFollowed
                      ? isEn
                        ? 'Following'
                        : 'Takipte'
                      : isEn
                        ? 'Follow'
                        : 'Takip'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onCopyLink(tr)}
                  className="flex cursor-pointer flex-col items-center gap-1"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white backdrop-blur-md transition hover:border-[#ff5500]">
                    <Share2 className="h-4.5 w-4.5" />
                  </span>
                  <span className="text-[10px] font-semibold text-neutral-300">
                    {isEn ? 'Share' : 'Paylaş'}
                  </span>
                </button>
              </div>

              {/* Alt Bilgi + Tamamını Dinle + İlerleme Çubuğu */}
              <div className="relative z-10 space-y-2.5 px-4 pb-4 pr-16">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectArtist(tr.artist)}
                    className="cursor-pointer truncate text-sm font-extrabold text-white hover:text-[#ff5500]"
                  >
                    {tr.artist}
                  </button>
                  {isArtistVerified(tr.artist) && (
                    <span
                      title="OzSound Doğrulandı"
                      className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#ff5500] text-[10px] font-black text-white"
                    >
                      ✓
                    </span>
                  )}
                  <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-neutral-200">
                    {tr.genre}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-base font-bold text-white">{tr.title}</div>
                    <div className="text-[11px] tabular-nums text-neutral-400">
                      {formatTime(shownSec)} / {formatTime(totalSec)} ·{' '}
                      {tr.plays.toLocaleString('tr-TR')} {isEn ? 'plays' : 'dinlenme'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenDetail(tr)}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#ff5500] px-3.5 py-1.5 text-xs font-bold text-white transition hover:brightness-110"
                  >
                    {playingThis ? (
                      <Pause className="h-3.5 w-3.5 fill-current" />
                    ) : (
                      <Play className="h-3.5 w-3.5 fill-current" />
                    )}
                    {isEn ? 'Full Track' : 'Tamamını Dinle'}
                  </button>
                </div>

                <div className="h-1 w-full overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full rounded-full bg-[#ff5500] transition-all duration-200"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
