import React, { useMemo } from 'react';
import { Play, UserCheck, UserPlus, X } from 'lucide-react';
import type { Track } from '../types/music';
import { formatTime } from '../store/useMusicStore';

const ARTIST_BIOS: Record<string, { bio: string; baseFollowers: number }> = {
  'SoundHelix (Telifsiz)': {
    bio: 'Açık lisanslı yüksek dinamikli elektronik ve enstrümantal ses kayıtları. 3D Atmos ve yüksek kaliteli ses testleri için ideal.',
    baseFollowers: 1240,
  },
  'Kuzey & Vera': {
    bio: 'İstanbul sahilinden ilham alan bağımsız synth-indie ikilisi. Gece yürüyüşleri için atmosferik melodiler.',
    baseFollowers: 860,
  },
  BeatByMert: {
    bio: 'Kadıköy ev stüdyosundan sıcak analog lo-fi beat ve odaklanma enstrümantalleri.',
    baseFollowers: 940,
  },
  'Anadolu Ekspres': {
    bio: 'Modern gitar tonlarını Anadolu rock mirasıyla buluşturan bağımsız dörtlü.',
    baseFollowers: 720,
  },
  'Sarp K.': {
    bio: 'Karanlık 808 prodüksiyonları ve sokak hikâyeleriyle yeraltı hip-hop sanatçısı.',
    baseFollowers: 510,
  },
  'Defne Aksoy': {
    bio: 'Tek mikrofon, klasik gitar ve yalın sözlerle sade akustik kayıtlar.',
    baseFollowers: 630,
  },
};

interface ArtistProfilePanelProps {
  artist: string;
  tracks: Track[];
  isFollowed: boolean;
  darkMode: boolean;
  onToggleFollow: () => void;
  onPlayTrack: (track: Track) => void;
  onClose: () => void;
}

export const ArtistProfilePanel: React.FC<ArtistProfilePanelProps> = ({
  artist,
  tracks,
  isFollowed,
  darkMode,
  onToggleFollow,
  onPlayTrack,
  onClose,
}) => {
  const artistTracks = useMemo(
    () => tracks.filter((t) => t.artist === artist).sort((a, b) => b.plays - a.plays),
    [tracks, artist]
  );

  const totalPlays = artistTracks.reduce((s, t) => s + t.plays, 0);
  const totalLikes = artistTracks.reduce((s, t) => s + t.likes, 0);
  const meta = ARTIST_BIOS[artist] || {
    bio: 'OzSound üzerinde bağımsız olarak müziklerini yayınlayan sanatçı.',
    baseFollowers: 120,
  };
  const followerCount = meta.baseFollowers + (isFollowed ? 1 : 0);

  const cardCls = darkMode
    ? 'border-neutral-800 bg-neutral-900/70'
    : 'border-neutral-200 bg-white';
  const borderCls = darkMode ? 'border-neutral-800' : 'border-neutral-200';

  return (
    <section className={`rounded-lg border p-5 ${cardCls}`}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-neutral-800 text-base font-bold text-white">
            {artist.slice(0, 2).toUpperCase()}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold tracking-tight">{artist}</h2>
              <span className={`rounded border px-1.5 py-0.5 text-[10px] font-medium text-neutral-500 ${borderCls}`}>
                Bağımsız Sanatçı
              </span>
            </div>
            <p className="max-w-xl text-xs leading-relaxed text-neutral-500">{meta.bio}</p>
            <div className="flex flex-wrap gap-4 pt-1 text-xs text-neutral-500">
              <span>
                <strong className={darkMode ? 'text-neutral-200' : 'text-neutral-900'}>
                  {followerCount.toLocaleString('tr-TR')}
                </strong>{' '}
                takipçi
              </span>
              <span>
                <strong className={darkMode ? 'text-neutral-200' : 'text-neutral-900'}>
                  {totalPlays.toLocaleString('tr-TR')}
                </strong>{' '}
                dinlenme
              </span>
              <span>
                <strong className={darkMode ? 'text-neutral-200' : 'text-neutral-900'}>
                  {totalLikes.toLocaleString('tr-TR')}
                </strong>{' '}
                beğeni
              </span>
              <span>
                <strong className={darkMode ? 'text-neutral-200' : 'text-neutral-900'}>
                  {artistTracks.length}
                </strong>{' '}
                parça
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-start">
          {artistTracks.length > 0 && (
            <button
              type="button"
              onClick={() => onPlayTrack(artistTracks[0])}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-[#ff5500] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
            >
              <Play className="h-3.5 w-3.5 fill-current" /> Tümünü Çal
            </button>
          )}
          <button
            type="button"
            onClick={onToggleFollow}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-medium ${
              isFollowed
                ? 'border-[#ff5500] text-[#ff5500]'
                : `${borderCls} text-neutral-400 hover:text-current`
            }`}
          >
            {isFollowed ? (
              <>
                <UserCheck className="h-3.5 w-3.5" /> Takip Ediliyor
              </>
            ) : (
              <>
                <UserPlus className="h-3.5 w-3.5" /> Takip Et
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Sanatçı profilini kapat"
            className="cursor-pointer p-1 text-neutral-500 hover:text-current"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {artistTracks.length > 0 && (
        <div className={`mt-4 border-t pt-3 ${borderCls}`}>
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
            Popüler Parçalar
          </div>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {artistTracks.slice(0, 4).map((t, idx) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onPlayTrack(t)}
                className={`flex cursor-pointer items-center justify-between rounded border px-3 py-2 text-left text-xs transition hover:border-[#ff5500] ${borderCls}`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="w-4 font-bold tabular-nums text-[#ff5500]">#{idx + 1}</span>
                  <span className="truncate font-medium">{t.title}</span>
                </div>
                <span className="ml-2 shrink-0 text-[11px] tabular-nums text-neutral-500">
                  {t.plays.toLocaleString('tr-TR')} · {formatTime(t.durationSec)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
