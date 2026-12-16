import React, { useMemo, useState } from 'react';
import { Flame, Heart, Pause, Play, TrendingUp, Users } from 'lucide-react';
import type { Track, TrackGenre } from '../types/music';
import { TRACK_GENRE_LIST } from '../types/music';
import { formatTime } from '../store/useMusicStore';
import type { AppLang } from '../lib/i18n';

interface ChartsPanelProps {
  tracks: Track[];
  activeTrackId: string | null;
  isPlaying: boolean;
  darkMode: boolean;
  lang?: AppLang;
  onPlayTrack: (id: string) => void;
  onTogglePlayPause: () => void;
  onPlayQueue: (ids: string[]) => void;
  onToggleLike: (id: string) => void;
  onSelectArtist: (artist: string) => void;
}

function trackScore(t: Track): number {
  const reactionsCount = t.reactions?.length || 0;
  return t.plays + t.likes * 5 + t.comments.length * 3 + reactionsCount * 2;
}

export function ChartsPanel({
  tracks,
  activeTrackId,
  isPlaying,
  darkMode,
  lang = 'tr',
  onPlayTrack,
  onTogglePlayPause,
  onPlayQueue,
  onToggleLike,
  onSelectArtist,
}: ChartsPanelProps) {
  const [genre, setGenre] = useState<TrackGenre>('Tümü');

  const borderCls = darkMode ? 'border-white/10' : 'border-neutral-200';
  const cardCls = darkMode ? 'oz-glass-card' : 'bg-white shadow-xs';

  const topTracks = useMemo(() => {
    const filtered = genre === 'Tümü' ? tracks : tracks.filter((t) => t.genre === genre);
    return [...filtered].sort((a, b) => trackScore(b) - trackScore(a)).slice(0, 10);
  }, [tracks, genre]);

  const risingArtists = useMemo(() => {
    const map = new Map<
      string,
      { artist: string; score: number; plays: number; likes: number; trackCount: number }
    >();
    for (const t of tracks) {
      const prev = map.get(t.artist) || {
        artist: t.artist,
        score: 0,
        plays: 0,
        likes: 0,
        trackCount: 0,
      };
      prev.score += trackScore(t);
      prev.plays += t.plays;
      prev.likes += t.likes;
      prev.trackCount += 1;
      map.set(t.artist, prev);
    }
    return Array.from(map.values())
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);
  }, [tracks]);

  return (
    <section className="space-y-6">
      {/* Üst Başlık */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-[#ff5500]" />
            <h1 className="text-xl font-bold tracking-tight">
              {lang === 'en' ? 'Weekly Top 10 & Charts' : 'Haftalık Top 10 & Trendler'}
            </h1>
          </div>
          <p className="mt-0.5 text-xs text-neutral-500">
            {lang === 'en'
              ? 'Ranked automatically by plays, likes, comments and live reactions.'
              : 'Dinlenme, beğeni, yorum ve saniye tepkilerine göre otomatik sıralanır.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Tür filtresi"
            value={genre}
            onChange={(e) => setGenre(e.target.value as TrackGenre)}
            className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs focus:outline-none ${
              darkMode
                ? 'border-white/10 bg-white/[0.05] text-neutral-200 [&>option]:bg-[#141418]'
                : 'border-neutral-300 bg-white text-neutral-800'
            }`}
          >
            <option value="Tümü">{lang === 'en' ? 'All Genres' : 'Tüm Türler'}</option>
            {TRACK_GENRE_LIST.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          {topTracks.length > 0 && (
            <button
              type="button"
              onClick={() => onPlayQueue(topTracks.map((t) => t.id))}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#ff5500] px-4 py-1.5 text-xs font-bold text-white shadow-[0_4px_18px_rgba(255,85,0,0.4)] hover:brightness-110"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              {lang === 'en' ? 'Play Top 10' : "Top 10'u Çal"}
            </button>
          )}
        </div>
      </div>

      {/* Ana Grid: Sol Top 10, Sağ Yükselen Sanatçılar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-2.5 lg:col-span-2">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-neutral-400">
            <Flame className="h-3.5 w-3.5 text-[#ff5500]" />
            {lang === 'en' ? 'Top 10 Tracks' : 'Top 10 Parçalar'}
          </div>

          {topTracks.length === 0 ? (
            <div className={`rounded-3xl border p-8 text-center text-sm text-neutral-400 ${darkMode ? 'oz-glass-card' : borderCls}`}>
              {lang === 'en'
                ? 'No tracks in this genre yet.'
                : 'Bu türde henüz yayınlanmış parça yok.'}
            </div>
          ) : (
            <div className={`divide-y overflow-hidden rounded-3xl border ${darkMode ? 'oz-glass-card divide-white/[0.07]' : `${borderCls} ${cardCls}`}`}>
              {topTracks.map((track, idx) => {
                const rank = idx + 1;
                const isCurrent = activeTrackId === track.id;
                const isTop3 = rank <= 3;
                const score = trackScore(track);
                return (
                  <div
                    key={track.id}
                    className={`flex items-center gap-3 px-3.5 py-2.5 transition ${
                      darkMode ? 'hover:bg-neutral-900/80' : 'hover:bg-neutral-50'
                    }`}
                  >
                    <span
                      className={`w-7 text-center text-sm font-bold tabular-nums ${
                        isTop3 ? 'text-[#ff5500]' : 'text-neutral-500'
                      }`}
                    >
                      #{rank}
                    </span>

                    <button
                      type="button"
                      onClick={() => (isCurrent ? onTogglePlayPause() : onPlayTrack(track.id))}
                      aria-label={isCurrent && isPlaying ? 'Duraklat' : 'Oynat'}
                      className="relative h-10 w-10 shrink-0 cursor-pointer overflow-hidden rounded border border-neutral-800"
                    >
                      {track.coverImageUrl ? (
                        <img
                          src={track.coverImageUrl}
                          alt={track.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-neutral-800 text-xs font-bold text-neutral-300">
                          {track.title.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition hover:opacity-100">
                        {isCurrent && isPlaying ? (
                          <Pause className="h-4 w-4 text-white" />
                        ) : (
                          <Play className="h-4 w-4 text-white" />
                        )}
                      </div>
                    </button>

                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => (isCurrent ? onTogglePlayPause() : onPlayTrack(track.id))}
                        className={`block max-w-full cursor-pointer truncate text-left text-sm font-semibold hover:text-[#ff5500] ${
                          isCurrent ? 'text-[#ff5500]' : ''
                        }`}
                      >
                        {track.title}
                      </button>
                      <div className="flex items-center gap-2 text-xs text-neutral-500">
                        <button
                          type="button"
                          onClick={() => onSelectArtist(track.artist)}
                          className="cursor-pointer truncate hover:text-current hover:underline"
                        >
                          {track.artist}
                        </button>
                        <span>·</span>
                        <span className="truncate">{track.genre}</span>
                      </div>
                    </div>

                    <div className="hidden items-center gap-3 text-xs tabular-nums text-neutral-500 sm:flex">
                      <span>{track.plays} {lang === 'en' ? 'plays' : 'dinlenme'}</span>
                      <span className="rounded border border-[#ff5500]/30 bg-[#ff5500]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#ff5500]">
                        {score}p
                      </span>
                      <span>{formatTime(track.durationSec)}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleLike(track.id)}
                      aria-label="Beğen"
                      className="cursor-pointer p-1 text-neutral-500 hover:text-[#ff5500]"
                    >
                      <Heart
                        className={`h-4 w-4 ${
                          track.likedByMe ? 'fill-[#ff5500] text-[#ff5500]' : ''
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Yükselen Sanatçılar */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
            <Users className="h-3.5 w-3.5 text-[#ff5500]" />
            {lang === 'en' ? 'Rising Artists' : 'Yükselen Sanatçılar'}
          </div>

          {risingArtists.length === 0 ? (
            <div className={`rounded-lg border p-6 text-center text-xs text-neutral-500 ${borderCls}`}>
              {lang === 'en' ? 'No artists yet.' : 'Henüz sanatçı yok.'}
            </div>
          ) : (
            <div className={`divide-y rounded-lg border ${borderCls} ${cardCls}`}>
              {risingArtists.map((item, idx) => (
                <button
                  key={item.artist}
                  type="button"
                  onClick={() => onSelectArtist(item.artist)}
                  className={`flex w-full cursor-pointer items-center gap-3 px-3.5 py-3 text-left transition ${
                    darkMode ? 'hover:bg-neutral-900/80' : 'hover:bg-neutral-50'
                  }`}
                >
                  <span
                    className={`w-5 text-xs font-bold tabular-nums ${
                      idx < 3 ? 'text-[#ff5500]' : 'text-neutral-500'
                    }`}
                  >
                    {idx + 1}.
                  </span>
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-800 text-xs font-bold text-white">
                    {item.artist.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{item.artist}</div>
                    <div className="text-[11px] text-neutral-500">
                      {item.trackCount} {lang === 'en' ? 'tracks' : 'parça'} · {item.plays}{' '}
                      {lang === 'en' ? 'plays' : 'dinlenme'}
                    </div>
                  </div>
                  <span className="text-xs font-semibold tabular-nums text-[#ff5500]">
                    {item.score}p
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
