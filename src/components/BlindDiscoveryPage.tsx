import React, { useMemo, useState } from 'react';
import { ArrowLeft, Disc3, Eye, EyeOff, Heart, Pause, Play, Shuffle, Sparkles, User, X } from 'lucide-react';
import type { Track } from '../types/music';
import type { AppLang } from '../lib/i18n';

interface BlindDiscoveryPageProps {
  tracks: Track[];
  activeTrackId: string | null;
  isPlaying: boolean;
  darkMode: boolean;
  lang: AppLang;
  onPlayTrackAtHook: (track: Track, hookSec: number) => void;
  onTogglePlay: () => void;
  onToggleLike: (trackId: string) => void;
  onSelectArtist: (artist: string) => void;
  onOpenNowPlaying: () => void;
  onBack: () => void;
}

export const BlindDiscoveryPage: React.FC<BlindDiscoveryPageProps> = ({
  tracks,
  activeTrackId,
  isPlaying,
  darkMode,
  lang,
  onPlayTrackAtHook,
  onTogglePlay,
  onToggleLike,
  onSelectArtist,
  onOpenNowPlaying,
  onBack,
}) => {
  const isEn = lang === 'en';
  const eligible = useMemo(() => tracks.filter((t) => !t.isUnlistedDemo), [tracks]);
  const [seedOffset, setSeedOffset] = useState<number>(() => Math.floor(Math.random() * Math.max(1, eligible.length)));
  const [revealed, setRevealed] = useState(false);
  const [discoveredCount, setDiscoveredCount] = useState(0);
  const [passedCount, setPassedCount] = useState(0);

  const currentTrack = eligible.length > 0 ? eligible[seedOffset % eligible.length] : null;
  const isThisPlaying = Boolean(currentTrack && activeTrackId === currentTrack.id && isPlaying);
  const hookSec = currentTrack
    ? currentTrack.hookStartSec ?? Math.min(35, Math.floor(currentTrack.durationSec * 0.25))
    : 0;

  const handleListenBlind = () => {
    if (!currentTrack) return;
    if (activeTrackId === currentTrack.id) {
      onTogglePlay();
    } else {
      onPlayTrackAtHook(currentTrack, hookSec);
    }
  };

  const handleLikeAndReveal = () => {
    if (!currentTrack) return;
    if (!currentTrack.likedByMe) onToggleLike(currentTrack.id);
    setRevealed(true);
    setDiscoveredCount((c) => c + 1);
  };

  const handleNextMystery = (wasPass: boolean) => {
    if (wasPass) setPassedCount((c) => c + 1);
    setRevealed(false);
    const nextIdx = (seedOffset + 1 + Math.floor(Math.random() * Math.min(5, Math.max(1, eligible.length - 1)))) % Math.max(1, eligible.length);
    setSeedOffset(nextIdx);
    const nextTrack = eligible[nextIdx];
    if (nextTrack) {
      const nextHook = nextTrack.hookStartSec ?? Math.min(35, Math.floor(nextTrack.durationSec * 0.25));
      onPlayTrackAtHook(nextTrack, nextHook);
    }
  };

  const cardCls = darkMode
    ? 'border-[#242429] bg-[#131316] text-neutral-100'
    : 'border-neutral-200 bg-white text-neutral-900 shadow-sm';

  return (
    <section className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/[0.04] hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="flex items-center gap-2 text-lg font-extrabold">
              <EyeOff className="h-5 w-5 text-[#ff5500]" />
              {isEn ? 'Blind Discovery' : 'Kör Dinleme — Önyargısız Keşif'}
            </h1>
            <p className="text-xs text-neutral-400">
              {isEn
                ? 'Artist name, cover, and play count stay hidden until you like the sound.'
                : 'Sanatçı adı, kapak ve dinlenme sayısı gizli — sadece sese kulak ver, beğenirsen kimliği açılsın.'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold">
          <span className="rounded-full border border-[#ff5500]/35 bg-[#ff5500]/15 px-3 py-1 text-[#ff7a33]">
            {discoveredCount} {isEn ? 'revealed' : 'keşif'}
          </span>
        </div>
      </div>

      {!currentTrack ? (
        <div className={`rounded-3xl border p-8 text-center text-sm text-neutral-400 ${cardCls}`}>
          {isEn ? 'No tracks available yet.' : 'Henüz keşfedilecek parça yok.'}
        </div>
      ) : (
        <div className={`overflow-hidden rounded-3xl border p-6 text-center ${cardCls}`}>
          {/* Mystery / Revealed Visual */}
          <div className="mx-auto mb-5 flex h-56 w-56 items-center justify-center overflow-hidden rounded-3xl border border-white/10 bg-[#0b0b0d] shadow-2xl relative">
            {revealed ? (
              currentTrack.coverImageUrl ? (
                <img src={currentTrack.coverImageUrl} alt={currentTrack.title} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#ff5500]/20 text-6xl font-black text-[#ff5500]">
                  {(currentTrack.title[0] || 'O').toUpperCase()}
                </div>
              )
            ) : (
              <div className="flex flex-col items-center justify-center gap-3">
                <Disc3 className={`h-24 w-24 text-[#ff5500] ${isThisPlaying ? 'animate-spin' : ''}`} style={{ animationDuration: '5s' }} />
                <span className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-[11px] font-bold text-neutral-300">
                  {currentTrack.genre}
                </span>
              </div>
            )}
          </div>

          {revealed ? (
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-400">
                <Eye className="h-3.5 w-3.5" />
                {isEn ? 'Identity Revealed!' : 'Kimlik Açıldı!'}
              </div>
              <h2 className="text-2xl font-black">{currentTrack.title}</h2>
              <p className="text-sm font-semibold text-[#ff5500]">{currentTrack.artist}</p>
              <p className="text-xs text-neutral-400">
                {currentTrack.genre} · {currentTrack.plays.toLocaleString()} {isEn ? 'plays' : 'dinlenme'}
              </p>

              <div className="mt-5 flex flex-wrap justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => onSelectArtist(currentTrack.artist)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-4 py-2.5 text-xs font-bold hover:bg-white/10"
                >
                  <User className="h-4 w-4" />
                  {isEn ? 'View Artist' : 'Sanatçı Profili'}
                </button>
                <button
                  type="button"
                  onClick={onOpenNowPlaying}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-4 py-2.5 text-xs font-bold hover:bg-white/10"
                >
                  <Sparkles className="h-4 w-4" />
                  {isEn ? 'Listen Full' : 'Tam Ekran Dinle'}
                </button>
                <button
                  type="button"
                  onClick={() => handleNextMystery(false)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#ff5500] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#ff6a1a]"
                >
                  <Shuffle className="h-4 w-4" />
                  {isEn ? 'Next Mystery Track' : 'Sonraki Gizemli Parça'}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-extrabold">{isEn ? 'Mystery Independent Track' : 'Gizemli Bağımsız Parça'}</h2>
                <p className="mt-1 text-xs text-neutral-400">
                  {isEn ? 'Starts straight from the hook — zero bias!' : 'Doğrudan nakarattan başlar — önyargısız dinle!'}
                </p>
              </div>

              <div className="flex items-center justify-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => handleNextMystery(true)}
                  className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.05] text-neutral-300 transition hover:border-red-500/50 hover:text-red-400"
                  title={isEn ? 'Pass' : 'Geç'}
                >
                  <X className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={handleListenBlind}
                  className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white shadow-lg transition hover:scale-105 hover:bg-[#ff6a1a]"
                  title={isThisPlaying ? 'Duraklat' : 'Nakarattan Dinle'}
                >
                  {isThisPlaying ? <Pause className="h-7 w-7 fill-current" /> : <Play className="h-7 w-7 fill-current pl-0.5" />}
                </button>
                <button
                  type="button"
                  onClick={handleLikeAndReveal}
                  className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/15 text-emerald-400 transition hover:scale-105 hover:bg-emerald-500/25"
                  title={isEn ? 'Like & Reveal' : 'Beğen & Kimliği Aç'}
                >
                  <Heart className="h-6 w-6" />
                </button>
              </div>

              <div className="flex justify-center gap-6 text-[11px] text-neutral-500">
                <span>{isEn ? 'Pass' : 'Geç'} ({passedCount})</span>
                <span>{isEn ? 'Play Hook' : 'Nakaratı Dinle'}</span>
                <span>{isEn ? 'Like & Reveal' : 'Beğen & Aç'}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
