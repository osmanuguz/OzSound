import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Film,
  Heart,
  ListPlus,
  Lock,
  Pause,
  Play,
  Quote,
  Radio,
  Repeat2,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
} from 'lucide-react';
import type { Track } from '../types/music';
import { formatTime } from '../store/useMusicStore';
import type { AppLang } from '../lib/i18n';

interface TrackDetailViewProps {
  track: Track;
  allTracks: Track[];
  activeTrackId: string | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  shuffle: boolean;
  darkMode: boolean;
  lang: AppLang;
  repostCount: number;
  commentAuthorName: string;
  onBack: () => void;
  onPlayTrack: (track: Track) => void;
  onPlayAlbum?: (tracks: Track[], shuffle?: boolean) => void;
  onSeek: (sec: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleShuffle: () => void;
  onToggleLike: (trackId: string) => void;
  onOpenRepost: (track: Track) => void;
  onOpenLyricPoster?: (track: Track) => void;
  onOpenReelsClip?: (track: Track) => void;
  onCreateRemix?: (track: Track) => void;
  onJoinPremiereGala?: (track: Track) => void;
  onOpenPlaylistPicker?: (track: Track) => void;
  onCopyLink: (track: Track) => void;
  onSelectArtist: (artist: string) => void;
  onAddComment: (trackId: string, text: string) => void;
  onToggleCommentLike?: (trackId: string, commentId: string) => void;
  onSeekToTimestamp: (track: Track, sec: number) => void;
}

export const TrackDetailView: React.FC<TrackDetailViewProps> = ({
  track,
  allTracks,
  activeTrackId,
  isPlaying,
  currentTime,
  duration,
  shuffle,
  darkMode,
  lang,
  repostCount,
  commentAuthorName,
  onBack,
  onPlayTrack,
  onPlayAlbum,
  onSeek,
  onPrev,
  onNext,
  onToggleShuffle,
  onToggleLike,
  onOpenRepost,
  onOpenLyricPoster,
  onOpenReelsClip,
  onCreateRemix,
  onJoinPremiereGala,
  onOpenPlaylistPicker,
  onCopyLink,
  onSelectArtist,
  onAddComment,
  onToggleCommentLike,
  onSeekToTimestamp,
}) => {
  const isEn = lang === 'en';
  const [panelTab, setPanelTab] = useState<'lyrics' | 'comments'>(
    track.isUnlistedDemo ? 'comments' : 'lyrics'
  );
  const [commentText, setCommentText] = useState('');
  const [memoryPromptText, setMemoryPromptText] = useState('');
  const [copiedDemoLink, setCopiedDemoLink] = useState(false);

  const remixes = useMemo(
    () => allTracks.filter((t) => t.remixOfTrackId === track.id),
    [allTracks, track.id]
  );

  // Compute replay peak intensity across 24 buckets from reactions + hookStartSec
  const replayPeaks = useMemo(() => {
    const buckets = new Array<number>(24).fill(0.18);
    const dur = Math.max(1, track.durationSec);
    const hookIdx = Math.min(23, Math.floor(((track.hookStartSec ?? Math.floor(dur * 0.28)) / dur) * 24));
    buckets[hookIdx] = 0.95;
    if (hookIdx + 1 < 24) buckets[hookIdx + 1] = 0.72;
    if (hookIdx > 0) buckets[hookIdx - 1] = 0.62;
    (track.reactions || []).forEach((r) => {
      const idx = Math.min(23, Math.max(0, Math.floor((r.timestampSec / dur) * 24)));
      buckets[idx] = Math.min(1, buckets[idx] + 0.28);
    });
    return buckets;
  }, [track.durationSec, track.hookStartSec, track.reactions]);

  const showPremiereGala = Boolean(
    track.releaseAtMs && Math.abs(Date.now() - track.releaseAtMs) <= 30 * 60 * 1000
  );
  const commentInputRef = useRef<HTMLInputElement | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const isCurrent = activeTrackId === track.id;
  const totalSec = isCurrent && duration > 0 ? duration : track.durationSec;
  const shownSec = isCurrent ? Math.min(currentTime, totalSec) : 0;
  const progressPct = totalSec > 0 ? Math.min(100, (shownSec / totalSec) * 100) : 0;
  const hasAlbum = Boolean(track.album && track.album.trim());

  const relatedTracks = useMemo(() => {
    const others = allTracks.filter((t) => {
      if (t.id === track.id) return false;
      if (hasAlbum && t.album?.trim().toLowerCase() === track.album?.trim().toLowerCase()) {
        return true;
      }
      return t.artist.trim().toLowerCase() === track.artist.trim().toLowerCase();
    });
    return [track, ...others];
  }, [track, allTracks, hasAlbum]);

  const cardCls = darkMode
    ? 'oz-glass-card text-neutral-100'
    : 'border-neutral-200 bg-white/92 text-neutral-900 shadow-md backdrop-blur-xl';
  const borderCls = darkMode ? 'border-white/10' : 'border-neutral-200';
  const mutedCls = darkMode ? 'text-neutral-400' : 'text-neutral-500';

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = commentText.trim();
    if (!cleaned) return;
    onAddComment(track.id, cleaned);
    setCommentText('');
  };

  return (
    <section
      className={`overflow-hidden rounded-3xl border ${cardCls}`}
      onTouchStart={(e) => {
        if (window.scrollY <= 8) {
          touchStartYRef.current = e.touches[0]?.clientY ?? null;
        } else {
          touchStartYRef.current = null;
        }
      }}
      onTouchEnd={(e) => {
        const startY = touchStartYRef.current;
        touchStartYRef.current = null;
        if (startY === null) return;
        const endY = e.changedTouches[0]?.clientY ?? startY;
        if (endY - startY > 90 && window.scrollY <= 8) {
          onBack();
        }
      }}
    >
      {/* Konsept C — Sinematik Gradient Hero Başlık */}
      <div className="relative overflow-hidden px-5 pb-6 pt-3 sm:px-7 sm:pb-7">
        {/* Aşağı kaydırarak kapatma tutamacı */}
        <div className="relative z-10 mb-2 flex justify-center sm:hidden">
          <button
            type="button"
            onClick={onBack}
            aria-label={isEn ? 'Swipe down to close' : 'Kapatmak için aşağı kaydır'}
            className="h-1 w-10 rounded-full bg-white/30"
          />
        </div>

        {track.coverImageUrl && (
          <img
            src={track.coverImageUrl}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-3xl"
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: darkMode
              ? 'linear-gradient(180deg, rgba(84,24,14,0.68) 0%, rgba(16,13,18,0.88) 70%, rgba(11,11,15,0.98) 100%)'
              : 'linear-gradient(180deg, rgba(255,235,224,0.85) 0%, rgba(255,255,255,0.96) 100%)',
          }}
        />

        <div className="relative z-10 space-y-5">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onBack}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                darkMode
                  ? 'border-white/15 bg-black/45 text-neutral-100 hover:border-[#ff5500]/60'
                  : 'border-neutral-200 bg-white/90 text-neutral-800 hover:border-[#ff5500]'
              }`}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {isEn ? 'Back' : 'Geri'}
            </button>

            <button
              type="button"
              onClick={() => onCopyLink(track)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                darkMode
                  ? 'border-white/15 bg-black/45 text-neutral-100 hover:border-[#ff5500]/60'
                  : 'border-neutral-200 bg-white/90 text-neutral-800 hover:border-[#ff5500]'
              }`}
            >
              <Share2 className="h-3.5 w-3.5 text-[#ff5500]" />
              {isEn ? 'Share' : 'Paylaş'}
            </button>
          </div>

          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-end sm:gap-6">
            <div className="h-40 w-40 shrink-0 overflow-hidden rounded-2xl border border-white/15 shadow-[0_18px_48px_rgba(0,0,0,0.55)] sm:h-48 sm:w-48">
              {track.coverImageUrl ? (
                <img
                  src={track.coverImageUrl}
                  alt={track.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#ff5500] via-[#3a1608] to-[#0b0b0f] text-4xl font-black text-white">
                  {track.title.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-[#ff5500]">
                {track.isUnlistedDemo ? (
                  <>
                    <Lock className="h-3 w-3" />
                    {isEn ? 'Private Demo' : 'Gizli Demo'}
                  </>
                ) : hasAlbum ? (
                  isEn ? 'Album' : 'Albüm'
                ) : isEn ? (
                  'Single'
                ) : (
                  'Tekli'
                )}
              </span>
              <h1 className="text-2xl font-black tracking-tight sm:text-4xl lg:text-5xl">
                {track.title}
              </h1>
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => onSelectArtist(track.artist)}
                  className="inline-flex cursor-pointer items-center gap-1.5 font-bold hover:text-[#ff5500] hover:underline"
                >
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#ff5500] text-[10px] font-extrabold text-white">
                    {track.artist.slice(0, 1).toUpperCase()}
                  </span>
                  {track.artist}
                </button>
                <span className={mutedCls}>·</span>
                <span className={mutedCls}>{track.genre}</span>
                <span className={mutedCls}>·</span>
                <span className={mutedCls}>{formatTime(track.durationSec)}</span>
                <span className={mutedCls}>·</span>
                <span className={mutedCls}>
                  {track.plays.toLocaleString('tr-TR')} {isEn ? 'plays' : 'dinlenme'}
                </span>
              </div>
            </div>
          </div>

          {track.isUnlistedDemo && (
            <div
              className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
                darkMode
                  ? 'border-[#ff5500]/40 bg-[#131316]/90 text-neutral-100'
                  : 'border-[#ff5500]/40 bg-orange-50 text-neutral-900'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#ff5500]/15 text-[#ff5500]">
                  <Lock className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold">
                    {isEn
                      ? 'Private Demo · Timestamped Mix Feedback'
                      : 'Gizli Demo · Saniyeli Mix Geri Bildirim Modu'}
                  </div>
                  <p className={`text-[11px] ${mutedCls}`}>
                    {isEn
                      ? 'Hidden from Discover & Search. Only people with your private link can listen and drop timestamped notes.'
                      : 'Keşfet ve aramalarda gizlidir. Yalnızca özel linki olanlar dinleyip saniyeli mix notu bırakabilir.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onCopyLink(track);
                  setCopiedDemoLink(true);
                  window.setTimeout(() => setCopiedDemoLink(false), 2200);
                }}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#ff5500] px-3.5 py-1.5 text-xs font-bold text-white transition hover:brightness-110"
              >
                {copiedDemoLink ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    {isEn ? 'Link Copied' : 'Link Kopyalandı'}
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    {isEn ? 'Copy Private Demo Link' : 'Özel Demo Linkini Kopyala'}
                  </>
                )}
              </button>
            </div>
          )}

          {/* Aksiyon Barı */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onPrev}
              className={`inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition ${
                darkMode
                  ? 'border-white/12 bg-white/[0.05] text-neutral-200 hover:border-white/30'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:border-[#ff5500]'
              }`}
              title={isEn ? 'Previous' : 'Önceki'}
            >
              <SkipBack className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => onPlayTrack(track)}
              className="inline-flex h-13 w-13 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white transition hover:scale-105 hover:brightness-110"
              aria-label={isCurrent && isPlaying ? 'Duraklat' : 'Oynat'}
            >
              {isCurrent && isPlaying ? (
                <Pause className="h-6 w-6 fill-current" />
              ) : (
                <Play className="ml-0.5 h-6 w-6 fill-current" />
              )}
            </button>

            {onOpenReelsClip && (
              <button
                type="button"
                onClick={() => onOpenReelsClip(track)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition ${
                  darkMode
                    ? 'border-[#ff5500]/40 bg-[#ff5500]/15 text-[#ff7a33] hover:bg-[#ff5500]/25'
                    : 'border-[#ff5500]/40 bg-orange-50 text-[#ff5500]'
                }`}
              >
                <Film className="h-3.5 w-3.5" />
                {isEn ? 'Reels Clip' : 'Reels Klibi'}
              </button>
            )}

            {track.openForRemix && onCreateRemix && (
              <button
                type="button"
                onClick={() => onCreateRemix(track)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition ${
                  darkMode
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-700'
                }`}
              >
                <Repeat2 className="h-3.5 w-3.5" />
                {isEn ? 'Publish Remix / Duet' : 'Remix / Düet Yayınla'}
              </button>
            )}

            {showPremiereGala && onJoinPremiereGala && (
              <button
                type="button"
                onClick={() => onJoinPremiereGala(track)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-emerald-500 px-4 py-2 text-xs font-bold text-white shadow-lg transition hover:brightness-110"
              >
                <Radio className="h-3.5 w-3.5" />
                {isEn ? 'Join Premiere Gala Room' : 'Premiere Gala Odasına Katıl'}
              </button>
            )}

            {relatedTracks.length > 1 && onPlayAlbum && (
              <>
                <button
                  type="button"
                  onClick={() => onPlayAlbum(relatedTracks, false)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                    darkMode
                      ? 'border-[#242429] bg-[#131316] text-neutral-200 hover:border-[#3F3F46] hover:text-white'
                      : 'border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-100'
                  }`}
                >
                  <Play className="h-3.5 w-3.5 fill-current text-[#ff5500]" />
                  {isEn ? `Play Album (${relatedTracks.length})` : `Albümü Oynat (${relatedTracks.length})`}
                </button>
                <button
                  type="button"
                  onClick={() => onPlayAlbum(relatedTracks, true)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                    darkMode
                      ? 'border-[#242429] bg-[#131316] text-neutral-200 hover:border-[#3F3F46] hover:text-white'
                      : 'border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-100'
                  }`}
                >
                  <Shuffle className="h-3.5 w-3.5 text-[#ff5500]" />
                  {isEn ? 'Shuffle Album' : 'Albümü Karıştır'}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onNext}
              className={`inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition ${
                darkMode
                  ? 'border-white/12 bg-white/[0.05] text-neutral-200 hover:border-white/30'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:border-[#ff5500]'
              }`}
              title={isEn ? 'Next' : 'Sonraki'}
            >
              <SkipForward className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onToggleShuffle}
              className={`inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition ${
                shuffle
                  ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]'
                  : darkMode
                    ? 'border-white/12 bg-white/[0.05] text-neutral-300 hover:border-white/30'
                    : 'border-neutral-200 bg-white text-neutral-700 hover:border-[#ff5500]'
              }`}
              title={isEn ? 'Shuffle' : 'Karıştır'}
            >
              <Shuffle className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => onToggleLike(track.id)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition ${
                track.likedByMe
                  ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]'
                  : darkMode
                    ? 'border-white/12 bg-white/[0.05] text-neutral-200 hover:border-[#ff5500]/60'
                    : 'border-neutral-200 bg-white text-neutral-700 hover:border-[#ff5500]'
              }`}
            >
              <Heart className={`h-4 w-4 ${track.likedByMe ? 'fill-current' : ''}`} />
              {track.likes}
            </button>

            <button
              type="button"
              onClick={() => onOpenRepost(track)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition ${
                darkMode
                  ? 'border-white/12 bg-white/[0.05] text-neutral-200 hover:border-[#ff5500]/60'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:border-[#ff5500]'
              }`}
            >
              <Repeat2 className="h-4 w-4 text-[#ff5500]" />
              {isEn ? 'Repost' : 'Tekrar Paylaş'}
              {repostCount > 0 ? ` (${repostCount})` : ''}
            </button>

            {onOpenLyricPoster && (
              <button
                type="button"
                onClick={() => onOpenLyricPoster(track)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition ${
                  darkMode
                    ? 'border-white/12 bg-white/[0.05] text-neutral-200 hover:border-[#ff5500]/60'
                    : 'border-neutral-200 bg-white text-neutral-700 hover:border-[#ff5500]'
                }`}
              >
                <Quote className="h-4 w-4 text-[#ff5500]" />
                {isEn ? 'Lyric Poster' : 'Söz Posteri'}
              </button>
            )}

            {onOpenPlaylistPicker && (
              <button
                type="button"
                onClick={() => onOpenPlaylistPicker(track)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition ${
                  darkMode
                    ? 'border-white/12 bg-white/[0.05] text-neutral-200 hover:border-[#ff5500]/60'
                    : 'border-neutral-200 bg-white text-neutral-700 hover:border-[#ff5500]'
                }`}
              >
                <ListPlus className="h-4 w-4 text-[#ff5500]" />
                {isEn ? 'Add to Playlist' : 'Listeye Ekle'}
              </button>
            )}
          </div>

          {/* Detay İçi Canlı Oynatma & Sarma Çubuğu */}
          <div className="flex items-center gap-3 pt-1">
            <span className={`w-10 text-right text-[11px] font-semibold tabular-nums ${mutedCls}`}>
              {formatTime(shownSec)}
            </span>
            <div
              role="slider"
              aria-valuemin={0}
              aria-valuemax={totalSec}
              aria-valuenow={shownSec}
              tabIndex={0}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                if (!isCurrent) onPlayTrack(track);
                onSeek(Math.round(ratio * totalSec));
              }}
              className={`relative h-2 flex-1 cursor-pointer overflow-hidden rounded-full ${
                darkMode ? 'bg-white/15' : 'bg-neutral-200'
              }`}
            >
              <div
                className="h-full rounded-full bg-[#ff5500] transition-all duration-150"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className={`w-10 text-[11px] font-semibold tabular-nums ${mutedCls}`}>
              {formatTime(totalSec)}
            </span>
          </div>
        </div>
      </div>

      {/* Konsept C — 2 Sütunlu Alt Alan (Solda Parça Tablosu, Sağda Sözler & Yorumlar Cam Kartı) */}
      <div className={`grid grid-cols-1 gap-6 border-t p-5 sm:p-7 lg:grid-cols-12 ${borderCls}`}>
        <div className="lg:col-span-7">
          <div
            className={`grid grid-cols-[28px_1fr_72px_48px] items-center gap-3 border-b px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider ${borderCls} ${mutedCls}`}
          >
            <span>#</span>
            <span>{isEn ? 'Title' : 'Başlık'}</span>
            <span className="text-right">{isEn ? 'Plays' : 'Çalma'}</span>
            <span className="text-right">{isEn ? 'Time' : 'Süre'}</span>
          </div>

          <div className="mt-2 space-y-1">
            {relatedTracks.map((t, i) => {
              const active = activeTrackId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onPlayTrack(t)}
                  className={`grid w-full cursor-pointer grid-cols-[28px_1fr_72px_48px] items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                    active
                      ? 'bg-[#ff5500]/14 text-[#ff5500]'
                      : darkMode
                        ? 'hover:bg-white/[0.05]'
                        : 'hover:bg-neutral-100'
                  }`}
                >
                  <span className={`text-xs font-bold tabular-nums ${active ? 'text-[#ff5500]' : mutedCls}`}>
                    {i + 1}
                  </span>
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg">
                      {t.coverImageUrl ? (
                        <img src={t.coverImageUrl} alt={t.title} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#ff5500] to-[#2b1206] text-xs font-extrabold text-white">
                          {t.title.slice(0, 1).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className={`truncate text-sm font-bold ${active ? 'text-[#ff5500]' : ''}`}>
                        {t.title}
                      </div>
                      <div className={`truncate text-xs ${mutedCls}`}>{t.artist}</div>
                    </div>
                  </div>
                  <span className={`text-right text-xs tabular-nums ${mutedCls}`}>
                    {t.plays.toLocaleString('tr-TR')}
                  </span>
                  <span className={`text-right text-xs tabular-nums ${mutedCls}`}>
                    {formatTime(t.durationSec)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sağ Sütun: Cam Şarkı Sözleri & Yorumlar Kartı */}
        <div
          className={`rounded-2xl border p-4 lg:col-span-5 ${
            darkMode ? 'border-white/10 bg-white/[0.03]' : 'border-neutral-200 bg-neutral-50/80'
          }`}
        >
          <div
            className={`mb-3 grid grid-cols-2 gap-1 rounded-xl border p-1 ${
              darkMode ? 'border-white/10 bg-black/30' : 'border-neutral-200 bg-white'
            }`}
          >
            <button
              type="button"
              onClick={() => setPanelTab('lyrics')}
              className={`cursor-pointer rounded-lg py-1.5 text-xs font-bold transition ${
                panelTab === 'lyrics' ? 'bg-[#ff5500]/20 text-[#ff5500]' : mutedCls
              }`}
            >
              {isEn ? 'Lyrics' : 'Şarkı Sözleri'}
            </button>
            <button
              type="button"
              onClick={() => setPanelTab('comments')}
              className={`cursor-pointer rounded-lg py-1.5 text-xs font-bold transition ${
                panelTab === 'comments' ? 'bg-[#ff5500]/20 text-[#ff5500]' : mutedCls
              }`}
            >
              {isEn ? 'Comments' : 'Yorumlar'} ({track.comments.length})
            </button>
          </div>

          {panelTab === 'lyrics' ? (
            <div className="max-h-80 overflow-y-auto whitespace-pre-line text-xs leading-relaxed">
              {track.lyrics && track.lyrics.trim() ? (
                track.lyrics.trim()
              ) : (
                <p className={mutedCls}>
                  {isEn
                    ? 'This track is instrumental or has no lyrics yet.'
                    : 'Bu parça enstrümantal veya henüz şarkı sözü eklenmemiş.'}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="max-h-60 space-y-2.5 overflow-y-auto">
                {track.comments.length === 0 ? (
                  <p className={`text-xs ${mutedCls}`}>
                    {isEn ? 'No comments yet.' : 'Henüz yorum yok. İlk yorumu sen bırak.'}
                  </p>
                ) : (
                  track.comments.map((c) => (
                    <div key={c.id} className="flex items-start gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => onSeekToTimestamp(track, c.timestampSec)}
                        className="shrink-0 cursor-pointer rounded border border-[#ff5500]/50 px-1.5 py-0.5 text-[10px] font-bold text-[#ff5500]"
                      >
                        {formatTime(c.timestampSec)}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className={`text-[11px] font-semibold ${mutedCls}`}>
                          {c.author} · {c.createdAt}
                        </div>
                        <p className="break-words">{c.text}</p>
                        <div className="mt-1 flex items-center gap-3 text-[10px]">
                          {onToggleCommentLike && (
                            <button
                              type="button"
                              onClick={() => onToggleCommentLike(track.id, c.id)}
                              className={`inline-flex cursor-pointer items-center gap-1 transition ${
                                c.likedByMe
                                  ? 'font-bold text-[#ff5500]'
                                  : `${mutedCls} hover:text-[#ff5500]`
                              }`}
                            >
                              <Heart
                                className={`h-3 w-3 ${c.likedByMe ? 'fill-current' : ''}`}
                              />
                              <span>{c.likes ?? 0}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setCommentText(`@${c.author} `);
                              commentInputRef.current?.focus();
                            }}
                            className={`cursor-pointer font-semibold transition hover:text-[#ff5500] ${mutedCls}`}
                          >
                            {isEn ? 'Reply' : 'Yanıtla'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleSubmitComment} className="flex gap-2">
                <input
                  ref={commentInputRef}
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={
                    isEn
                      ? `Comment as ${commentAuthorName}...`
                      : `${commentAuthorName} olarak yorum yaz...`
                  }
                  className={`min-w-0 flex-1 rounded-xl border px-3 py-2 text-xs focus:border-[#ff5500] focus:outline-none ${
                    darkMode
                      ? 'border-white/10 bg-white/[0.05] text-neutral-100 placeholder:text-neutral-500'
                      : 'border-neutral-300 bg-white text-neutral-900'
                  }`}
                />
                <button
                  type="submit"
                  className="shrink-0 cursor-pointer rounded-full bg-[#ff5500] px-4 py-2 text-xs font-bold text-white transition hover:brightness-110"
                >
                  {isEn ? 'Send' : 'Gönder'}
                </button>
              </form>

              {/* Duygu Anı Duvarı */}
              <div className={`rounded-2xl border p-3 ${borderCls} ${darkMode ? 'bg-white/[0.03]' : 'bg-neutral-50'}`}>
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-[#ff7a33]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {isEn ? 'Memory Wall — Where does this song take you?' : 'Duygu Anı Duvarı — Bu şarkı seni nereye götürüyor?'}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={140}
                    value={memoryPromptText}
                    onChange={(e) => setMemoryPromptText(e.target.value)}
                    placeholder={
                      isEn
                        ? 'e.g. Late night bus ride in the rain...'
                        : 'Örn. Gece 2’de yağmurlu otobüs camında dinlenecek parça...'
                    }
                    className={`min-w-0 flex-1 rounded-xl border px-3 py-1.5 text-xs focus:border-[#ff5500] focus:outline-none ${
                      darkMode
                        ? 'border-white/10 bg-[#0b0b0d] text-neutral-100 placeholder:text-neutral-500'
                        : 'border-neutral-300 bg-white text-neutral-900'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!memoryPromptText.trim()) return;
                      onAddComment(track.id, `[Anı] ${memoryPromptText.trim()}`);
                      setMemoryPromptText('');
                    }}
                    className="shrink-0 cursor-pointer rounded-xl bg-[#ff5500]/20 px-3 py-1.5 text-[11px] font-bold text-[#ff7a33] hover:bg-[#ff5500] hover:text-white"
                  >
                    {isEn ? 'Pin Memory' : 'Anı Bırak'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* En Çok Dinlenen An (Replay Peak Heatmap) */}
          <div className={`mt-4 rounded-2xl border p-3 ${borderCls} ${darkMode ? 'bg-[#0b0b0d]' : 'bg-neutral-50'}`}>
            <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold text-neutral-400">
              <span>{isEn ? 'MOST REPLAYED MOMENTS & HOOK PEAK' : 'EN ÇOK DİNLENEN AN & NAKARAT TEPESİ'}</span>
              <button
                type="button"
                onClick={() =>
                  onSeekToTimestamp(
                    track,
                    track.hookStartSec ?? Math.min(35, Math.floor(track.durationSec * 0.25))
                  )
                }
                className="cursor-pointer text-[#ff5500] hover:underline"
              >
                {isEn ? 'Jump to Hook →' : 'Nakarata Atla →'}
              </button>
            </div>
            <div className="flex h-8 items-end gap-1">
              {replayPeaks.map((val, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    onSeekToTimestamp(track, Math.floor((idx / replayPeaks.length) * track.durationSec))
                  }
                  className="flex-1 cursor-pointer rounded-t bg-[#ff5500]/75 transition hover:bg-[#ff5500]"
                  style={{ height: `${Math.max(18, Math.round(val * 100))}%` }}
                  title={formatTime(Math.floor((idx / replayPeaks.length) * track.durationSec))}
                />
              ))}
            </div>
          </div>

          {/* Resmi Remix & Düet Zinciri */}
          {(remixes.length > 0 || track.remixOfTitle) && (
            <div className={`mt-4 space-y-2 rounded-2xl border p-3.5 ${borderCls} ${darkMode ? 'bg-white/[0.025]' : 'bg-neutral-50'}`}>
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#ff7a33]">
                <Repeat2 className="h-4 w-4" />
                {isEn ? 'Official Remix & Duet Chain' : 'Resmi Remix & Düet Zinciri'}
              </div>
              {track.remixOfTitle && (
                <div className="text-[11px] text-neutral-400">
                  {isEn ? 'Remix of:' : 'Orijinal Parça:'}{' '}
                  <span className="font-bold text-white">{track.remixOfTitle}</span> — {track.remixOfArtist}
                </div>
              )}
              {remixes.map((rx) => (
                <div
                  key={rx.id}
                  onClick={() => onPlayTrack(rx)}
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs hover:bg-white/[0.07]"
                >
                  <span className="truncate font-semibold">{rx.title} — <span className="text-neutral-400">{rx.artist}</span></span>
                  <Play className="h-3.5 w-3.5 text-[#ff5500]" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
