import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Camera, Check, ExternalLink, Link2, MapPin, MessageCircle, Pencil, Play, Plus, Repeat2, Trash2, UserCheck, UserPlus, X } from 'lucide-react';
import type { Track } from '../types/music';
import { formatTime, type ArtistEvent, type ArtistProfileCustomization } from '../store/useMusicStore';
import { VerifiedBadge } from './VerifiedBadge';
import type { AppLang } from '../lib/i18n';
import type { CloudRepost } from '../lib/cloudSync';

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

function safeExternalUrl(raw?: string, prefix?: string): string | null {
  if (!raw || !raw.trim()) return null;
  const trimmed = raw.trim();
  const candidate =
    /^https?:\/\//i.test(trimmed)
      ? trimmed.replace(/^http:\/\//i, 'https://')
      : prefix
        ? `${prefix}${trimmed.replace(/^@/, '')}`
        : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function compressAvatarToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Dosya okunamadı'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Görsel yüklenemedi'));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

interface ArtistProfilePanelProps {
  artist: string;
  tracks: Track[];
  reposts?: CloudRepost[];
  currentUserUid?: string;
  isAdmin?: boolean;
  isFollowed: boolean;
  cloudFollowerCount?: number;
  isVerified?: boolean;
  isListenerProfile?: boolean;
  darkMode: boolean;
  lang?: AppLang;
  canEdit: boolean;
  customProfile?: ArtistProfileCustomization;
  onSaveProfile: (patch: ArtistProfileCustomization) => void;
  onToggleFollow: () => void;
  isMutualFollow?: boolean;
  onMessageClick?: () => void;
  onPlayTrack: (track: Track) => void;
  onUndoRepost?: (repostId: string) => void;
  onClose: () => void;
}

export const ArtistProfilePanel: React.FC<ArtistProfilePanelProps> = ({
  artist,
  tracks,
  reposts = [],
  currentUserUid,
  isAdmin = false,
  isFollowed,
  cloudFollowerCount,
  isVerified = false,
  isListenerProfile = false,
  darkMode,
  lang = 'tr',
  canEdit,
  customProfile,
  onSaveProfile,
  onToggleFollow,
  isMutualFollow = false,
  onMessageClick,
  onPlayTrack,
  onUndoRepost,
  onClose,
}) => {
  const isEn = lang === 'en';
  const artistTracks = useMemo(() => {
    const target = artist.trim().toLocaleLowerCase('tr-TR');
    return tracks
      .filter((t) => t.artist.trim().toLocaleLowerCase('tr-TR') === target)
      .sort((a, b) => b.plays - a.plays);
  }, [tracks, artist]);

  const totalPlays = artistTracks.reduce((s, t) => s + t.plays, 0);
  const totalLikes = artistTracks.reduce((s, t) => s + t.likes, 0);
  const totalComments = artistTracks.reduce((s, t) => s + t.comments.length, 0);
  const badges: string[] = [];
  if (artistTracks.length > 0) badges.push(isEn ? 'First Release' : 'İlk Yayın');
  if (totalPlays >= 2000) badges.push(isEn ? 'Trending' : 'Haftanın Trendi');
  if (totalLikes >= 350 || totalComments >= 2) badges.push(isEn ? 'Community Favorite' : 'Topluluk Favorisi');
  const albums = useMemo(() => {
    const map = new Map<string, Track[]>();
    for (const t of artistTracks) {
      if (t.album && t.album.trim()) {
        const list = map.get(t.album.trim()) || [];
        list.push(t);
        map.set(t.album.trim(), list);
      }
    }
    return Array.from(map.entries());
  }, [artistTracks]);
  const meta = ARTIST_BIOS[artist] || {
    bio: isEn
      ? 'Emerging independent artist sharing original music on OzSound.'
      : 'OzSound üzerinde sesini duyuran bağımsız sanatçı.',
    baseFollowers: 120,
  };
  const activeBio = customProfile?.bio?.trim() ? customProfile.bio : meta.bio;
  const activeAvatar = customProfile?.avatarDataUrl;
  const approvedCount = artistTracks.filter((t) => (t.moderationStatus ?? 'approved') === 'approved').length;
  const effectiveVerified = isVerified || approvedCount >= 10;
  const followerCount =
    cloudFollowerCount !== undefined ? cloudFollowerCount : (isFollowed ? 1 : 0);

  const artistRepostItems = useMemo(() => {
    const target = artist.trim().toLocaleLowerCase('tr-TR');
    return reposts
      .filter((r) => r.authorName.trim().toLocaleLowerCase('tr-TR') === target)
      .map((r) => ({ repost: r, track: tracks.find((t) => t.id === r.trackId) }))
      .filter((x): x is { repost: CloudRepost; track: Track } => Boolean(x.track));
  }, [reposts, artist, tracks]);

  const [activeSubTab, setActiveSubTab] = useState<'tracks' | 'reposts' | 'events' | 'about'>(
    isListenerProfile ? 'reposts' : 'tracks'
  );
  const [editing, setEditing] = useState(false);
  const [draftBio, setDraftBio] = useState(activeBio);
  const [draftAvatar, setDraftAvatar] = useState<string | undefined>(activeAvatar);
  const [copiedBioLink, setCopiedBioLink] = useState(false);
  const [addingEvent, setAddingEvent] = useState(false);
  const [eventDate, setEventDate] = useState('');
  const [eventCity, setEventCity] = useState('');
  const [eventVenue, setEventVenue] = useState('');
  const events: ArtistEvent[] = customProfile?.events ?? [];

  useEffect(() => {
    setEditing(false);
    setAddingEvent(false);
    setActiveSubTab(isListenerProfile ? 'reposts' : 'tracks');
  }, [artist, isListenerProfile]);

  useEffect(() => {
    setDraftBio(customProfile?.bio?.trim() ? customProfile.bio : meta.bio);
    setDraftAvatar(customProfile?.avatarDataUrl);
  }, [artist, customProfile?.bio, customProfile?.avatarDataUrl, meta.bio]);

  const cardCls = darkMode
    ? 'oz-glass-card text-neutral-100'
    : 'border-neutral-200 bg-white/92 text-neutral-900 shadow-md backdrop-blur-xl';
  const borderCls = darkMode ? 'border-white/10' : 'border-neutral-200';
  const pillCls = darkMode
    ? 'border-white/12 bg-black/35 text-neutral-200 backdrop-blur-md hover:border-[#ff5500]/60 hover:bg-white/[0.1] hover:text-white'
    : 'border-neutral-200 bg-white/85 text-neutral-700 backdrop-blur-md hover:border-[#ff5500] hover:text-[#ff5500]';
  const statCardCls = darkMode
    ? 'border-white/10 bg-white/[0.035] text-neutral-100'
    : 'border-neutral-200 bg-neutral-50/90 text-neutral-900';
  const inputCls = darkMode
    ? 'w-full rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs text-neutral-100 placeholder:text-neutral-500 focus:border-[#ff5500]/70 focus:outline-none'
    : 'w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-[#ff5500] focus:outline-none';

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressAvatarToDataUrl(file);
      setDraftAvatar(dataUrl);
    } catch {
      // Sessizce geç
    }
  };

  const handleCopyProfileLink = () => {
    const bioUrl = `https://ozsound.com/?artist=${encodeURIComponent(artist)}`;
    navigator.clipboard?.writeText(bioUrl).catch(() => {});
    setCopiedBioLink(true);
    window.setTimeout(() => setCopiedBioLink(false), 2200);
  };

  const igUrl = safeExternalUrl(customProfile?.instagram, 'https://instagram.com/');
  const ytUrl = safeExternalUrl(customProfile?.youtube);
  const webUrl = safeExternalUrl(customProfile?.website);

  return (
    <section className={`overflow-hidden rounded-3xl border ${cardCls}`}>
      {/* Seçenek 1: Sinematik Sahne Işığı Banner */}
      <div
        className="relative flex min-h-[108px] items-start justify-end px-4 pt-4 sm:min-h-[124px] sm:px-6"
        style={{
          background: darkMode
            ? 'radial-gradient(circle at 18% 85%, rgba(255,85,0,0.48), transparent 52%), radial-gradient(circle at 82% 20%, rgba(255,140,40,0.22), transparent 50%), linear-gradient(120deg, #1b1210 0%, #111116 55%, #161113 100%)'
            : 'radial-gradient(circle at 18% 85%, rgba(255,85,0,0.24), transparent 54%), radial-gradient(circle at 82% 20%, rgba(255,140,40,0.14), transparent 52%), linear-gradient(120deg, #fff3eb 0%, #f5f5f7 60%, #ffefe4 100%)',
        }}
      >
        {activeAvatar && (
          <img
            src={activeAvatar}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-20 blur-2xl"
          />
        )}
        <div className="relative z-10 flex flex-wrap items-center justify-end gap-2">
          {artistTracks.length > 0 && (
            <button
              type="button"
              onClick={() => onPlayTrack(artistTracks[0])}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#ff5500] px-4 py-1.5 text-xs font-bold text-white shadow-[0_6px_20px_rgba(255,85,0,0.42)] transition hover:brightness-110"
            >
              <Play className="h-3.5 w-3.5 fill-current" /> {isEn ? 'Play All' : 'Tümünü Çal'}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleFollow}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold backdrop-blur-md transition ${
              isFollowed
                ? 'border-[#ff5500]/60 bg-[#ff5500]/18 text-[#ff6a1a]'
                : pillCls
            }`}
          >
            {isFollowed ? (
              <>
                <UserCheck className="h-3.5 w-3.5" /> {isEn ? 'Following' : 'Takip Ediliyor'}
              </>
            ) : (
              <>
                <UserPlus className="h-3.5 w-3.5" /> {isEn ? 'Follow' : 'Takip Et'}
              </>
            )}
          </button>
          {onMessageClick && (
            <button
              type="button"
              onClick={onMessageClick}
              title={
                isMutualFollow
                  ? isEn
                    ? 'Send message, share tracks or listen together'
                    : 'Mesaj gönder, şarkı öner veya beraber dinle'
                  : isEn
                    ? 'Mutual follow required to message'
                    : 'Mesajlaşmak için karşılıklı takipleşmeniz gerekir'
              }
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold backdrop-blur-md transition ${
                isMutualFollow
                  ? 'border-[#ff5500]/60 bg-[#ff5500]/15 text-[#ff6a1a] hover:bg-[#ff5500]/25'
                  : `${pillCls} opacity-75`
              }`}
            >
              <MessageCircle className="h-3.5 w-3.5" />
              {isEn ? 'Message' : 'Mesaj'}
            </button>
          )}
          <button
            type="button"
            onClick={handleCopyProfileLink}
            title={isEn ? 'Copy artist profile link' : 'Sanatçı profil linkini kopyala'}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${pillCls}`}
          >
            {copiedBioLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" /> {isEn ? 'Copied' : 'Kopyalandı'}
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5 text-[#ff5500]" /> {isEn ? 'Share' : 'Paylaş'}
              </>
            )}
          </button>
          {canEdit && (
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${pillCls}`}
            >
              <Pencil className="h-3.5 w-3.5" /> {isEn ? 'Edit' : 'Düzenle'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close artist profile' : 'Sanatçı profilini kapat'}
            className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition ${pillCls}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Profil Gövdesi */}
      <div className="px-4 pb-5 sm:px-6 sm:pb-6">
        {/* Banner Üzerine Oturan Avatar + İsim + Sosyal Linkler */}
        <div className="-mt-10 mb-5 flex flex-col gap-4 sm:-mt-11 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-end sm:gap-4">
            {activeAvatar ? (
              <img
                src={activeAvatar}
                alt={artist}
                className="relative z-10 h-20 w-20 shrink-0 rounded-full border-2 border-white/20 object-cover shadow-[0_12px_32px_rgba(0,0,0,0.6),0_0_24px_rgba(255,85,0,0.28)] sm:h-24 sm:w-24"
              />
            ) : (
              <div className="relative z-10 flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-white/20 bg-gradient-to-br from-[#ff5500]/90 via-[#3a1608] to-[#0e0e12] text-xl font-extrabold text-white shadow-[0_12px_32px_rgba(0,0,0,0.6),0_0_24px_rgba(255,85,0,0.3)] sm:h-24 sm:w-24 sm:text-2xl">
                {artist.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="space-y-1 sm:pb-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="inline-flex items-center gap-2 text-xl font-extrabold tracking-tight sm:text-2xl">
                  <span>{artist}</span>
                  {effectiveVerified && <VerifiedBadge size={20} />}
                </h2>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                    darkMode
                      ? 'border-white/12 bg-white/[0.06] text-neutral-300'
                      : 'border-neutral-200 bg-neutral-100 text-neutral-600'
                  }`}
                >
                  {effectiveVerified
                    ? isEn
                      ? 'Verified Artist'
                      : 'Doğrulanmış Sanatçı'
                    : isListenerProfile
                      ? isEn
                        ? 'Listener'
                        : 'Dinleyici'
                      : isEn
                        ? 'Emerging Artist'
                        : 'Bağımsız Sanatçı'}
                </span>
                {badges.map((b) => (
                  <span
                    key={b}
                    className="rounded-full border border-[#ff5500]/40 bg-[#ff5500]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#ff5500]"
                  >
                    {b}
                  </span>
                ))}
              </div>
              <p className={`max-w-xl text-xs leading-relaxed ${darkMode ? 'text-neutral-400' : 'text-neutral-600'}`}>
                {activeBio}
              </p>
            </div>
          </div>

          {(igUrl || ytUrl || webUrl) && (
            <div className="flex flex-wrap items-center gap-2 sm:pb-1">
              {igUrl && (
                <a
                  href={igUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${pillCls}`}
                >
                  Instagram <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {ytUrl && (
                <a
                  href={ytUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${pillCls}`}
                >
                  YouTube <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {webUrl && (
                <a
                  href={webUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${pillCls}`}
                >
                  Web <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          )}
        </div>

        {/* Buzlu Cam İstatistik Kartları */}
        <div
          className={`mb-5 grid gap-2.5 sm:gap-3 ${
            isListenerProfile ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'
          }`}
        >
          <div className={`rounded-2xl border px-4 py-3 ${statCardCls}`}>
            <div className="text-lg font-extrabold tabular-nums sm:text-xl">
              {followerCount.toLocaleString('tr-TR')}
            </div>
            <div className="text-[11px] text-neutral-400">{isEn ? 'Followers' : 'Takipçi'}</div>
          </div>
          {isListenerProfile ? (
            <div className={`rounded-2xl border px-4 py-3 ${statCardCls}`}>
              <div className="text-lg font-extrabold tabular-nums sm:text-xl">
                {artistRepostItems.length}
              </div>
              <div className="text-[11px] text-neutral-400">
                {isEn ? 'Reposts' : 'Tekrar Paylaşım'}
              </div>
            </div>
          ) : (
            <>
              <div className={`rounded-2xl border px-4 py-3 ${statCardCls}`}>
                <div className="text-lg font-extrabold tabular-nums sm:text-xl">
                  {totalPlays.toLocaleString('tr-TR')}
                </div>
                <div className="text-[11px] text-neutral-400">{isEn ? 'Total Plays' : 'Toplam Dinlenme'}</div>
              </div>
              <div className={`rounded-2xl border px-4 py-3 ${statCardCls}`}>
                <div className="text-lg font-extrabold tabular-nums sm:text-xl">
                  {totalLikes.toLocaleString('tr-TR')}
                </div>
                <div className="text-[11px] text-neutral-400">{isEn ? 'Total Likes' : 'Toplam Beğeni'}</div>
              </div>
              <div className={`rounded-2xl border px-4 py-3 ${statCardCls}`}>
                <div className="text-lg font-extrabold tabular-nums sm:text-xl">
                  {artistTracks.length}
                </div>
                <div className="text-[11px] text-neutral-400">{isEn ? 'Published Tracks' : 'Yayınlanan Parça'}</div>
              </div>
            </>
          )}
        </div>

        {/* Profil Düzenleme Formu (Yalnızca Düzenle açıkken) */}
        {canEdit && editing && (
          <div
            className={`mb-5 space-y-3 rounded-2xl border p-4 ${
              darkMode ? 'border-white/10 bg-white/[0.03]' : 'border-neutral-200 bg-neutral-50'
            }`}
          >
            <div className="flex flex-wrap items-center gap-4">
              {draftAvatar ? (
                <img
                  src={draftAvatar}
                  alt="Önizleme"
                  className="h-14 w-14 rounded-full border border-white/15 object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#ff5500]/80 to-neutral-900 text-sm font-bold text-white">
                  {artist.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <label
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${pillCls}`}
                >
                  <Camera className="h-3.5 w-3.5" /> {isEn ? 'Choose Photo' : 'Fotoğraf Seç'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoSelect}
                  />
                </label>
                {draftAvatar && (
                  <button
                    type="button"
                    onClick={() => setDraftAvatar(undefined)}
                    className="cursor-pointer text-xs text-neutral-400 hover:text-red-400"
                  >
                    {isEn ? 'Remove Photo' : 'Fotoğrafı Kaldır'}
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-medium text-neutral-400">
                {isEn ? 'Artist Bio' : 'Sanatçı Biyografisi'}
              </label>
              <textarea
                rows={2}
                value={draftBio}
                onChange={(e) => setDraftBio(e.target.value)}
                maxLength={240}
                className={inputCls}
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className={`cursor-pointer rounded-full border px-4 py-1.5 text-xs font-semibold transition ${pillCls}`}
              >
                {isEn ? 'Cancel' : 'İptal'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveProfile({
                    bio: draftBio.trim(),
                    avatarDataUrl: draftAvatar,
                  });
                  setEditing(false);
                }}
                className="cursor-pointer rounded-full bg-[#ff5500] px-4 py-1.5 text-xs font-bold text-white shadow-[0_4px_16px_rgba(255,85,0,0.4)] hover:brightness-110"
              >
                {isEn ? 'Save' : 'Kaydet'}
              </button>
            </div>
          </div>
        )}

        {/* Sekmeli Alt Navigasyon (Parçalar | Konser & Sahne | Hakkında & Destek) */}
        <div className={`flex flex-wrap items-center justify-between gap-3 border-b pb-2.5 ${borderCls}`}>
          <div className="flex items-center gap-5 text-xs font-semibold sm:text-sm">
            {(
              isListenerProfile
                ? ([
                    ['reposts', `${isEn ? 'Reposts' : 'Tekrar Paylaşımlar'} (${artistRepostItems.length})`],
                    ['about', isEn ? 'About' : 'Hakkında'],
                  ] as const)
                : ([
                    ['tracks', `${isEn ? 'Tracks' : 'Parçalar'} (${artistTracks.length})`],
                    ['reposts', `${isEn ? 'Reposts' : 'Tekrar Paylaşımlar'} (${artistRepostItems.length})`],
                    ['events', `${isEn ? 'Live & Shows' : 'Konser & Sahne'} (${events.length})`],
                    ['about', isEn ? 'About' : 'Hakkında'],
                  ] as const)
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveSubTab(key)}
                className={`relative cursor-pointer pb-1 transition ${
                  activeSubTab === key
                    ? 'text-[#ff5500]'
                    : darkMode
                      ? 'text-neutral-400 hover:text-white'
                      : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                {label}
                {activeSubTab === key && (
                  <span className="absolute inset-x-0 -bottom-[11px] h-[2px] rounded-full bg-[#ff5500] shadow-[0_0_10px_rgba(255,85,0,0.9)]" />
                )}
              </button>
            ))}
          </div>
          {canEdit && !isListenerProfile && (
            <button
              type="button"
              onClick={() => {
                setActiveSubTab('events');
                setAddingEvent((v) => !v);
              }}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${pillCls}`}
            >
              <Plus className="h-3 w-3 text-[#ff5500]" /> {isEn ? 'Add Date' : 'Tarih Ekle'}
            </button>
          )}
        </div>

        {/* Sekme 1: Parçalar & Albümler */}
        {activeSubTab === 'tracks' && (
          <div className="pt-4 space-y-4">
            {albums.length > 0 && (
              <div>
                <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-neutral-400">
                  {isEn ? 'Albums & EPs' : 'Albümler & EP’ler'}
                </div>
                <div className="flex flex-wrap gap-2">
                  {albums.map(([albumName, albumTracks]) => (
                    <button
                      key={albumName}
                      type="button"
                      onClick={() => onPlayTrack(albumTracks[0])}
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs transition ${pillCls}`}
                    >
                      <Play className="h-3 w-3 fill-current text-[#ff5500]" />
                      <span className="font-semibold">{albumName}</span>
                      <span className="text-[11px] text-neutral-400">
                        ({albumTracks.length} {isEn ? 'tracks' : 'parça'})
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {artistTracks.length > 0 ? (
              <div>
                <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-neutral-400">
                  {isEn ? 'Popular Tracks' : 'Popüler Parçalar'}
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {artistTracks.slice(0, 6).map((t, idx) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onPlayTrack(t)}
                      className={`flex cursor-pointer items-center justify-between rounded-2xl border px-4 py-2.5 text-left text-xs transition ${
                        darkMode
                          ? 'border-white/10 bg-white/[0.035] hover:border-[#ff5500]/60 hover:bg-white/[0.08]'
                          : 'border-neutral-200 bg-neutral-50 hover:border-[#ff5500]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="w-5 font-bold tracking-tight tabular-nums text-[#ff5500]">
                          #{idx + 1}
                        </span>
                        <span className="truncate font-semibold">{t.title}</span>
                      </div>
                      <span className="ml-2 shrink-0 text-[11px] font-medium tracking-tight tabular-nums text-neutral-400">
                        {t.plays.toLocaleString('tr-TR')} · {formatTime(t.durationSec)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-neutral-400">
                {isEn
                  ? 'This artist has not published any tracks yet.'
                  : 'Bu sanatçı henüz parça yayınlamadı.'}
              </p>
            )}
          </div>
        )}

        {/* Sekme 1B: Tekrar Paylaşımlar (Reposts) */}
        {activeSubTab === 'reposts' && (
          <div className="pt-4 space-y-3">
            {artistRepostItems.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-neutral-400">
                <Repeat2 className="h-3.5 w-3.5 text-[#ff5500]" />
                <span>
                  {isEn
                    ? 'This account has not reposted any tracks yet.'
                    : 'Bu hesap henüz bir parça tekrar paylaşmadı.'}
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {artistRepostItems.map(({ repost, track }) => (
                  <div
                    key={repost.id}
                    className={`rounded-2xl border p-3.5 transition ${
                      darkMode
                        ? 'border-white/10 bg-white/[0.035] hover:border-[#ff5500]/50'
                        : 'border-neutral-200 bg-neutral-50 hover:border-[#ff5500]/50'
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2 text-[11px] text-neutral-400">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <Repeat2 className="h-3.5 w-3.5 text-[#ff5500]" />
                        {isEn ? 'Reposted' : 'Tekrar paylaştı'}
                      </span>
                      {onUndoRepost &&
                        currentUserUid &&
                        (repost.uid === currentUserUid || isAdmin) && (
                          <button
                            type="button"
                            onClick={() => onUndoRepost(repost.id)}
                            className="cursor-pointer text-[10px] text-neutral-500 hover:text-red-400"
                          >
                            {isEn ? 'Undo' : 'Geri Al'}
                          </button>
                        )}
                    </div>
                    {repost.note && (
                      <p
                        className={`mb-2.5 rounded-xl border-l-2 border-[#ff5500] px-3 py-1.5 text-xs italic ${
                          darkMode ? 'bg-white/[0.04] text-neutral-200' : 'bg-orange-50/70 text-neutral-700'
                        }`}
                      >
                        “{repost.note}”
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => onPlayTrack(track)}
                      className="flex w-full cursor-pointer items-center justify-between gap-2.5 text-left"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ff5500] text-white shadow-[0_0_14px_rgba(255,85,0,0.45)]">
                          <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold">{track.title}</div>
                          <div className="truncate text-[11px] text-neutral-400">
                            {track.artist}
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 text-[11px] font-medium tracking-tight tabular-nums text-neutral-400">
                        {formatTime(track.durationSec)}
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Sekme 2: Konser & Sahne Takvimi */}
        {activeSubTab === 'events' && (
          <div className="pt-4 space-y-3">
            {canEdit && addingEvent && (
              <div
                className={`grid grid-cols-1 gap-2 rounded-2xl border p-3 sm:grid-cols-4 ${
                  darkMode ? 'border-white/10 bg-white/[0.03]' : 'border-neutral-200 bg-neutral-50'
                }`}
              >
                <input
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className={inputCls}
                />
                <input
                  type="text"
                  value={eventCity}
                  onChange={(e) => setEventCity(e.target.value)}
                  placeholder={isEn ? 'City (e.g. Istanbul)' : 'Şehir (örn: İstanbul)'}
                  className={inputCls}
                />
                <input
                  type="text"
                  value={eventVenue}
                  onChange={(e) => setEventVenue(e.target.value)}
                  placeholder={isEn ? 'Venue (e.g. Live Stage)' : 'Mekan (örn: Kadıköy Sahne)'}
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!eventDate || !eventCity.trim() || !eventVenue.trim()) return;
                    const nextEvents: ArtistEvent[] = [
                      ...events,
                      {
                        id: `ev-${Date.now()}`,
                        date: eventDate,
                        city: eventCity.trim(),
                        venue: eventVenue.trim(),
                      },
                    ];
                    onSaveProfile({ events: nextEvents });
                    setEventDate('');
                    setEventCity('');
                    setEventVenue('');
                    setAddingEvent(false);
                  }}
                  className="cursor-pointer rounded-full bg-[#ff5500] px-4 py-1.5 text-xs font-bold text-white shadow-[0_4px_14px_rgba(255,85,0,0.4)] hover:brightness-110"
                >
                  {isEn ? 'Add' : 'Ekle'}
                </button>
              </div>
            )}

            {events.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-neutral-400">
                <Calendar className="h-3.5 w-3.5 text-[#ff5500]" />
                <span>
                  {isEn
                    ? 'No upcoming concerts or stage dates added yet.'
                    : 'Yaklaşan konser veya sahne tarihi eklenmemiş.'}
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-xs ${
                      darkMode ? 'border-white/10 bg-white/[0.04]' : 'border-neutral-200 bg-neutral-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-[#ff5500]">{ev.date}</div>
                      <div className="truncate text-xs font-semibold">{ev.venue}</div>
                      <div className="inline-flex items-center gap-1 text-[11px] text-neutral-400">
                        <MapPin className="h-3 w-3" /> {ev.city}
                      </div>
                    </div>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => onSaveProfile({ events: events.filter((e) => e.id !== ev.id) })}
                        title={isEn ? 'Delete event' : 'Etkinliği sil'}
                        aria-label={isEn ? 'Delete event' : 'Etkinliği sil'}
                        className="cursor-pointer p-1.5 text-neutral-400 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Sekme 3: Hakkında */}
        {activeSubTab === 'about' && (
          <div className="pt-4 space-y-4">
            <div className={`rounded-2xl border p-4 text-xs leading-relaxed ${statCardCls}`}>
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-neutral-400">
                {isEn ? 'About Artist' : 'Sanatçı Hakkında'}
              </div>
              <p className={darkMode ? 'text-neutral-300' : 'text-neutral-700'}>{activeBio}</p>
              {!effectiveVerified && canEdit && (
                <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] text-neutral-400">
                  <span>{isEn ? 'Verified Badge Progress:' : 'Doğrulanmış Rozet İlerlemesi:'}</span>
                  <strong className="text-[#ff5500]">{Math.min(approvedCount, 10)}/10</strong>
                  <span>{isEn ? 'approved tracks' : 'onaylı şarkı'}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
