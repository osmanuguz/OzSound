import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Bell,
  Calendar,
  CalendarClock,
  Camera,
  Check,
  Crown,
  ExternalLink,
  FileText,
  Heart,
  Image as ImageIcon,
  Link2,
  MapPin,
  Megaphone,
  MessageCircle,
  Music2,
  Pencil,
  Play,
  Plus,
  Repeat2,
  Send,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import type { ArtistSupportLinks, EarlyDiscovererBadge, Playlist, Track } from '../types/music';
import { formatTime, type ArtistEvent, type ArtistProfileCustomization } from '../store/useMusicStore';
import { VerifiedBadge } from './VerifiedBadge';
import { ArtistEpkModal } from './ArtistEpkModal';
import type { AppLang } from '../lib/i18n';
import type { CloudArtistBroadcast, CloudRepost } from '../lib/cloudSync';
import type { TasteMatchResult } from '../lib/tasteMatch';
import { CATALOG_ARTIST_PROFILES } from '../data/catalogTracks';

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
};

function safeExternalUrl(raw?: string, prefix?: string): string | null {
  if (!raw || !raw.trim()) return null;
  const trimmed = raw.trim();
  const candidate = /^https?:\/\//i.test(trimmed)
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

function compressImageToDataUrl(file: File, maxW: number, maxH: number, square = false): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Dosya okunamadı'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Görsel yüklenemedi'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        if (square) {
          canvas.width = maxW;
          canvas.height = maxW;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(String(reader.result || ''));
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, maxW, maxW);
          return resolve(canvas.toDataURL('image/jpeg', 0.82));
        }
        const scale = Math.min(maxW / img.width, maxH / img.height, 1);
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(String(reader.result || ''));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

interface ArtistProfilePanelProps {
  artist: string;
  tracks: Track[];
  playlists?: Playlist[];
  reposts?: CloudRepost[];
  currentUserUid?: string;
  isAdmin?: boolean;
  isFollowed: boolean;
  isOwnProfile?: boolean;
  accountRole?: 'artist' | 'listener';
  onChangeAccountRole?: (role: 'artist' | 'listener') => void;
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
  tasteMatch?: TasteMatchResult | null;
  earlyBadges?: EarlyDiscovererBadge[];
  broadcasts?: CloudArtistBroadcast[];
  onPublishBroadcast?: (text: string) => Promise<void>;
  onDeleteBroadcast?: (id: string) => Promise<void>;
  topSupporters?: { name: string; score: number; detail: string }[];
  upcomingTracks?: Track[];
  preSavedTrackIds?: Set<string>;
  preSaveCounts?: Record<string, number>;
  onTogglePreSave?: (track: Track) => void;
  onMessageClick?: () => void;
  onPlayTrack: (track: Track) => void;
  onPlayPlaylist?: (playlistId: string) => void;
  onOpenTrackDetail?: (track: Track) => void;
  onUndoRepost?: (repostId: string) => void;
  initialTab?: 'tracks' | 'playlists' | 'reposts' | 'about';
  onClose: () => void;
}

/** Seçenek 3 — Editoryal Sahne & Öne Çıkanlar Sanatçı Profili */
export const ArtistProfilePanel: React.FC<ArtistProfilePanelProps> = ({
  artist,
  tracks,
  playlists = [],
  reposts = [],
  currentUserUid,
  isAdmin = false,
  isFollowed,
  isOwnProfile = false,
  accountRole = 'artist',
  onChangeAccountRole,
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
  tasteMatch = null,
  earlyBadges = [],
  broadcasts = [],
  onPublishBroadcast,
  onDeleteBroadcast,
  topSupporters = [],
  upcomingTracks = [],
  preSavedTrackIds,
  preSaveCounts = {},
  onTogglePreSave,
  onMessageClick,
  onPlayTrack,
  onPlayPlaylist,
  onOpenTrackDetail,
  onUndoRepost,
  initialTab,
  onClose,
}) => {
  const isEn = lang === 'en';
  const artistTracks = useMemo(() => {
    const target = artist.trim().toLocaleLowerCase('tr-TR');
    return tracks
      .filter((t) => t.artist.trim().toLocaleLowerCase('tr-TR') === target)
      .sort((a, b) => b.plays - a.plays);
  }, [tracks, artist]);

  const featuredTrack = artistTracks[0];
  const totalPlays = artistTracks.reduce((s, t) => s + t.plays, 0);
  const totalLikes = artistTracks.reduce((s, t) => s + t.likes, 0);
  const totalComments = artistTracks.reduce((s, t) => s + t.comments.length, 0);
  const badges: string[] = [];
  if (artistTracks.length > 0) badges.push(isEn ? 'First Release' : 'İlk Yayın');
  if (totalPlays >= 2000) badges.push(isEn ? 'Trending' : 'Haftanın Trendi');
  if (totalLikes >= 350 || totalComments >= 2) {
    badges.push(isEn ? 'Community Favorite' : 'Topluluk Favorisi');
  }
  if (playlists.some((pl) => pl.trackIds.length >= 3)) {
    badges.push(isEn ? 'Community Curator' : 'Topluluk Küratörü');
  }

  const [epkOpen, setEpkOpen] = useState(false);
  const [draftSignatureId, setDraftSignatureId] = useState<string>(customProfile?.signatureTrackId || '');
  const [draftSupport, setDraftSupport] = useState<ArtistSupportLinks>(customProfile?.supportLinks || {});

  const signatureTrack = useMemo(() => {
    const id = customProfile?.signatureTrackId;
    if (!id) return null;
    return tracks.find((t) => t.id === id) || null;
  }, [customProfile?.signatureTrackId, tracks]);

  const supportButtons = useMemo(() => {
    const s = customProfile?.supportLinks;
    if (!s) return [];
    const raw: { label: string; url?: string }[] = [
      { label: 'Shopier', url: s.shopier },
      { label: 'Buy Me a Coffee', url: s.buyMeACoffee },
      { label: 'Patreon', url: s.patreon },
      { label: isEn ? 'Tickets' : 'Konser Bileti', url: s.tickets },
      { label: 'Spotify', url: s.spotify },
      { label: s.customLabel || (isEn ? 'Support' : 'Destek'), url: s.customUrl },
    ];
    return raw
      .map((item) => {
        const safe = safeExternalUrl(item.url);
        return safe ? { label: item.label, url: safe } : null;
      })
      .filter((x): x is { label: string; url: string } => Boolean(x));
  }, [customProfile?.supportLinks, isEn]);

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

  const catalogMeta = CATALOG_ARTIST_PROFILES[artist];
  const meta = ARTIST_BIOS[artist] || (catalogMeta ? { bio: catalogMeta.bio, baseFollowers: catalogMeta.baseFollowers } : {
    bio: isEn
      ? 'Emerging independent artist sharing original music on OzSound.'
      : 'OzSound üzerinde sesini duyuran bağımsız sanatçı.',
    baseFollowers: 0,
  });
  const activeBio = customProfile?.bio?.trim() ? customProfile.bio : meta.bio;
  const activeAvatar = customProfile?.avatarDataUrl || catalogMeta?.avatarDataUrl;
  const activeBanner =
    customProfile?.bannerDataUrl || catalogMeta?.bannerDataUrl || featuredTrack?.coverImageUrl || activeAvatar;
  const approvedCount = artistTracks.filter(
    (t) => (t.moderationStatus ?? 'approved') === 'approved'
  ).length;
  const effectiveVerified = isVerified || approvedCount >= 10;
  const followerCount =
    cloudFollowerCount !== undefined ? cloudFollowerCount : isFollowed ? 1 : 0;

  const artistRepostItems = useMemo(() => {
    const target = artist.trim().toLocaleLowerCase('tr-TR');
    return reposts
      .filter((r) => r.authorName.trim().toLocaleLowerCase('tr-TR') === target)
      .map((r) => ({ repost: r, track: tracks.find((t) => t.id === r.trackId) }))
      .filter((x): x is { repost: CloudRepost; track: Track } => Boolean(x.track));
  }, [reposts, artist, tracks]);

  const [activeSubTab, setActiveSubTab] = useState<'tracks' | 'playlists' | 'reposts' | 'about'>(
    initialTab || (isListenerProfile ? 'playlists' : 'tracks')
  );
  const [editing, setEditing] = useState(false);
  const [draftBio, setDraftBio] = useState(activeBio);
  const [draftAvatar, setDraftAvatar] = useState<string | undefined>(activeAvatar);
  const [draftBanner, setDraftBanner] = useState<string | undefined>(customProfile?.bannerDataUrl);
  const [draftRole, setDraftRole] = useState<'artist' | 'listener'>(accountRole);
  const [copiedBioLink, setCopiedBioLink] = useState(false);
  const [addingEvent, setAddingEvent] = useState(false);
  const [eventDate, setEventDate] = useState('');
  const [eventCity, setEventCity] = useState('');
  const [eventVenue, setEventVenue] = useState('');
  const [broadcastDraft, setBroadcastDraft] = useState('');
  const [broadcastBusy, setBroadcastBusy] = useState(false);
  const events: ArtistEvent[] =
    customProfile?.events && customProfile.events.length > 0
      ? customProfile.events
      : catalogMeta?.events ?? [];

  useEffect(() => {
    setEditing(false);
    setAddingEvent(false);
    setActiveSubTab(initialTab || (isListenerProfile ? 'playlists' : 'tracks'));
  }, [artist, isListenerProfile, initialTab]);

  useEffect(() => {
    setDraftBio(customProfile?.bio?.trim() ? customProfile.bio : meta.bio);
    setDraftAvatar(customProfile?.avatarDataUrl);
    setDraftBanner(customProfile?.bannerDataUrl);
    setDraftRole(accountRole);
  }, [artist, customProfile?.bio, customProfile?.avatarDataUrl, customProfile?.bannerDataUrl, meta.bio, accountRole]);

  const cardCls = darkMode
    ? 'oz-glass-card text-neutral-100'
    : 'border-neutral-200 bg-white/92 text-neutral-900 shadow-md backdrop-blur-xl';
  const borderCls = darkMode ? 'border-white/10' : 'border-neutral-200';
  const mutedCls = darkMode ? 'text-neutral-400' : 'text-neutral-500';
  const pillCls = darkMode
    ? 'border-white/12 bg-white/[0.06] text-neutral-200 hover:border-[#ff5500]/60 hover:text-white'
    : 'border-neutral-200 bg-white text-neutral-700 hover:border-[#ff5500] hover:text-[#ff5500]';
  const inputCls = darkMode
    ? 'w-full rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs text-neutral-100 placeholder:text-neutral-500 focus:border-[#ff5500]/70 focus:outline-none'
    : 'w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-[#ff5500] focus:outline-none';

  const handleAvatarSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setDraftAvatar(await compressImageToDataUrl(file, 256, 256, true));
    } catch {}
  };

  const handleBannerSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setDraftBanner(await compressImageToDataUrl(file, 1280, 480, false));
    } catch {}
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
      {/* SEÇENEK 3 — TAM GENİŞLİK SİNEMATİK BANNER HERO */}
      <div className="relative flex min-h-[220px] flex-col justify-between overflow-hidden px-5 pb-6 pt-5 sm:min-h-[280px] sm:px-7">
        {activeBanner ? (
          <img
            src={activeBanner}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 20% 25%, rgba(255,85,0,0.45), transparent 55%), linear-gradient(135deg, #2b1308 0%, #14121b 55%, #0b0b0f 100%)',
            }}
          />
        )}
        {/* Sinematik alt vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: darkMode
              ? 'linear-gradient(180deg, rgba(8,8,12,0.45) 0%, rgba(8,8,12,0.28) 42%, rgba(11,11,15,0.96) 100%)'
              : 'linear-gradient(180deg, rgba(0,0,0,0.25) 0%, rgba(255,255,255,0.92) 100%)',
          }}
        />

        {/* Üst yüzen cam butonlar */}
        <div className="relative z-10 flex items-center justify-end gap-2">
          {canEdit && (
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition hover:border-[#ff5500]"
            >
              <Pencil className="h-3.5 w-3.5 text-[#ff5500]" />
              {editing ? (isEn ? 'Close Edit' : 'Düzenlemeyi Kapat') : isEn ? 'Edit Profile' : 'Profili & Bannerı Düzenle'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/45 text-white backdrop-blur-md transition hover:border-[#ff5500]"
            aria-label="Kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sol Alt Dev Editoryal Sanatçı Başlığı */}
        <div className="relative z-10 mt-10 space-y-1.5">
          {effectiveVerified && (
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-white">
              <VerifiedBadge size={16} />
              <span>{isEn ? 'Verified by OzSound' : 'OzSound Doğrulandı'}</span>
            </div>
          )}
          <h1 className="text-3xl font-black tracking-tight text-white drop-shadow sm:text-5xl">
            {artist}
          </h1>
          <p className="text-xs font-semibold text-neutral-200/90 sm:text-sm">
            {isListenerProfile ? (
              <>
                {isEn ? 'Listener' : 'Dinleyici'} · {followerCount.toLocaleString('tr-TR')}{' '}
                {isEn ? 'followers' : 'takipçi'} · {playlists.length}{' '}
                {isEn ? 'playlists' : 'çalma listesi'}
              </>
            ) : (
              <>
                {followerCount.toLocaleString('tr-TR')} {isEn ? 'followers' : 'takipçi'} ·{' '}
                {totalPlays.toLocaleString('tr-TR')} {isEn ? 'plays' : 'dinlenme'} ·{' '}
                {artistTracks.length} {isEn ? 'tracks' : 'parça'}
              </>
            )}
          </p>
        </div>
      </div>

      {/* Aksiyon Satırı */}
      <div className="flex flex-wrap items-center gap-3 px-5 py-4 sm:px-7">
        {artistTracks.length > 0 && (
          <button
            type="button"
            onClick={() => onPlayTrack(artistTracks[0])}
            className="inline-flex h-13 w-13 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white transition hover:scale-105 hover:brightness-110"
            title={isEn ? 'Play All' : 'Tümünü Çal'}
          >
            <Play className="ml-0.5 h-6 w-6 fill-current" />
          </button>
        )}

        {!isOwnProfile && (
          <button
            type="button"
            onClick={onToggleFollow}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition ${
              isFollowed
                ? 'border-[#ff5500] bg-[#ff5500]/16 text-[#ff5500]'
                : pillCls
            }`}
          >
            {isFollowed ? <UserCheck className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            {isFollowed ? (isEn ? 'Following' : 'Takip Ediliyor') : isEn ? 'Follow' : 'Takip Et'}
          </button>
        )}

        {onMessageClick && (
          <button
            type="button"
            onClick={onMessageClick}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition ${
              isMutualFollow
                ? 'border-[#ff5500]/60 bg-[#ff5500]/12 text-[#ff5500]'
                : pillCls
            }`}
          >
            <MessageCircle className="h-4 w-4" />
            {isEn ? 'Message' : 'Mesaj'}
          </button>
        )}

        <button
          type="button"
          onClick={handleCopyProfileLink}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition ${pillCls}`}
        >
          {copiedBioLink ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              {isEn ? 'Copied!' : 'Kopyalandı!'}
            </>
          ) : (
            <>
              <Link2 className="h-3.5 w-3.5 text-[#ff5500]" />
              {isEn ? 'Profile Link' : 'Profil Linki'}
            </>
          )}
        </button>

        {!isListenerProfile && (
          <button
            type="button"
            onClick={() => setEpkOpen(true)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition ${pillCls}`}
          >
            <FileText className="h-3.5 w-3.5 text-[#ff5500]" />
            {isEn ? 'Link-in-Bio & EPK' : 'Basın Kiti (EPK)'}
          </button>
        )}
      </div>

      {/* Profil Müziği (İmza Şarkı) & Sanatçıyı Destekle (%0 Komisyon) */}
      {(signatureTrack || supportButtons.length > 0) && (
        <div className="mx-5 mb-4 grid gap-3 sm:mx-7 md:grid-cols-2">
          {signatureTrack && (
            <div className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 ${borderCls} ${darkMode ? 'bg-white/[0.03]' : 'bg-neutral-50'}`}>
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ff5500]/15 text-[#ff5500]">
                  <Music2 className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold tracking-wider text-[#ff5500] uppercase">
                    {isEn ? 'PROFILE SIGNATURE TRACK' : 'PROFİL MÜZİĞİ (İMZA ŞARKI)'}
                  </div>
                  <div className="truncate text-xs font-extrabold">{signatureTrack.title}</div>
                  <div className={`truncate text-[11px] ${mutedCls}`}>{signatureTrack.artist}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onPlayTrack(signatureTrack)}
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white hover:brightness-110"
              >
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              </button>
            </div>
          )}
          {supportButtons.length > 0 && (
            <div className={`rounded-2xl border p-3.5 ${borderCls} ${darkMode ? 'bg-emerald-500/[0.06] border-emerald-500/25' : 'bg-emerald-50 border-emerald-200'}`}>
              <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-emerald-400 uppercase">
                <Heart className="h-3.5 w-3.5" />
                {isEn ? 'Direct Artist Support · 0% Cut' : 'Sanatçıyı Destekle · %0 Komisyon'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {supportButtons.map((b) => (
                  <a
                    key={b.label + b.url}
                    href={b.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/25"
                  >
                    {b.label}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <ArtistEpkModal
        isOpen={epkOpen}
        artist={artist}
        tracks={tracks}
        followerCount={followerCount}
        isVerified={effectiveVerified}
        customProfile={customProfile}
        darkMode={darkMode}
        lang={lang}
        onPlayTrack={onPlayTrack}
        onClose={() => setEpkOpen(false)}
      />

      {/* Profil & Banner Düzenleme Paneli */}
      {editing && canEdit && (
        <div className={`mx-5 mb-4 space-y-3 rounded-2xl border p-4 sm:mx-7 ${borderCls} ${darkMode ? 'bg-white/[0.03]' : 'bg-neutral-50'}`}>
          {isOwnProfile && onChangeAccountRole && (
            <div className="space-y-1.5">
              <div className={`text-[11px] font-bold uppercase tracking-wider ${mutedCls}`}>
                {isEn ? 'Account Type' : 'Hesap Türü'}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDraftRole('listener')}
                  className={`cursor-pointer rounded-xl border py-2 text-xs font-bold transition ${
                    draftRole === 'listener'
                      ? 'border-[#ff5500] bg-[#ff5500]/16 text-[#ff5500]'
                      : pillCls
                  }`}
                >
                  {isEn ? 'Listener Account' : 'Dinleyici Hesabı'}
                </button>
                <button
                  type="button"
                  onClick={() => setDraftRole('artist')}
                  className={`cursor-pointer rounded-xl border py-2 text-xs font-bold transition ${
                    draftRole === 'artist'
                      ? 'border-[#ff5500] bg-[#ff5500]/16 text-[#ff5500]'
                      : pillCls
                  }`}
                >
                  {isEn ? 'Artist Account' : 'Sanatçı Hesabı'}
                </button>
              </div>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <label className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${pillCls}`}>
              <ImageIcon className="h-3.5 w-3.5 text-[#ff5500]" />
              {isEn ? 'Upload Banner' : 'Banner Fotoğrafı Seç'}
              <input type="file" accept="image/*" className="hidden" onChange={handleBannerSelect} />
            </label>
            <label className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${pillCls}`}>
              <Camera className="h-3.5 w-3.5 text-[#ff5500]" />
              {isEn ? 'Upload Avatar' : 'Avatar Seç'}
              <input type="file" accept="image/*" className="hidden" onChange={handleAvatarSelect} />
            </label>
          </div>
          <textarea
            value={draftBio}
            onChange={(e) => setDraftBio(e.target.value)}
            rows={2}
            maxLength={240}
            placeholder={isEn ? 'Artist biography...' : 'Sanatçı biyografisi...'}
            className={inputCls}
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                {isEn ? 'Profile Signature Track' : 'Profil Müziği (İmza Şarkı)'}
              </label>
              <select
                value={draftSignatureId}
                onChange={(e) => setDraftSignatureId(e.target.value)}
                className={inputCls}
              >
                <option value="">{isEn ? 'None' : 'Seçilmedi'}</option>
                {tracks.slice(0, 40).map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.title} — {tr.artist}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                {isEn ? 'Shopier / BuyMeACoffee / Support URL (0% cut)' : 'Destek Linki (Shopier / BuyMeACoffee / Patreon)'}
              </label>
              <input
                type="url"
                value={draftSupport.buyMeACoffee || ''}
                onChange={(e) => setDraftSupport((prev) => ({ ...prev, buyMeACoffee: e.target.value }))}
                placeholder="https://buymeacoffee.com/... veya shopier.com/..."
                className={inputCls}
              />
            </div>
            <div>
              <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                {isEn ? 'Concert Tickets / Live Stream URL' : 'Konser Bileti / Canlı Yayın Linki'}
              </label>
              <input
                type="url"
                value={draftSupport.tickets || ''}
                onChange={(e) => setDraftSupport((prev) => ({ ...prev, tickets: e.target.value }))}
                placeholder="https://..."
                className={inputCls}
              />
            </div>
            <div>
              <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                {isEn ? 'Spotify / Custom Link' : 'Spotify / Özel Destek Linki'}
              </label>
              <input
                type="url"
                value={draftSupport.customUrl || ''}
                onChange={(e) => setDraftSupport((prev) => ({ ...prev, customUrl: e.target.value }))}
                placeholder="https://..."
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className={`cursor-pointer rounded-full border px-4 py-1.5 text-xs font-semibold ${pillCls}`}
            >
              {isEn ? 'Cancel' : 'İptal'}
            </button>
            <button
              type="button"
              onClick={() => {
                onSaveProfile({
                  ...customProfile,
                  bio: draftBio,
                  avatarDataUrl: draftAvatar,
                  bannerDataUrl: draftBanner,
                  signatureTrackId: draftSignatureId || undefined,
                  supportLinks: draftSupport,
                });
                if (isOwnProfile && onChangeAccountRole && draftRole !== accountRole) {
                  onChangeAccountRole(draftRole);
                }
                setEditing(false);
              }}
              className="cursor-pointer rounded-full bg-[#ff5500] px-5 py-1.5 text-xs font-bold text-white"
            >
              {isEn ? 'Save' : 'Kaydet'}
            </button>
          </div>
        </div>
      )}

      {/* Müzik Uyumu (Taste Match) Kartı */}
      {tasteMatch && !isOwnProfile && (
        <div
          className={`mx-5 mb-4 rounded-2xl border p-4 sm:mx-7 ${
            darkMode
              ? 'border-[#ff5500]/30 bg-gradient-to-r from-[#ff5500]/14 via-[#ff5500]/6 to-transparent'
              : 'border-[#ff5500]/30 bg-gradient-to-r from-[#ff5500]/10 via-orange-50/70 to-white'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#ff5500] text-sm font-black text-white shadow-[0_6px_18px_rgba(255,85,0,0.4)]">
                %{tasteMatch.score}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold tracking-tight">
                    {isEn ? 'Music Taste Match' : 'Müzik Uyumunuz'}
                  </span>
                  <span className="rounded-full bg-[#ff5500]/20 px-2 py-0.5 text-[10px] font-bold text-[#ff5500]">
                    {tasteMatch.label}
                  </span>
                </div>
                <p className={`mt-0.5 text-[11px] ${mutedCls}`}>
                  {tasteMatch.sharedTrackIds.length > 0
                    ? isEn
                      ? `${tasteMatch.sharedTrackIds.length} shared liked tracks`
                      : `${tasteMatch.sharedTrackIds.length} ortak beğendiğiniz şarkı`
                    : tasteMatch.sharedArtists.length > 0
                      ? isEn
                        ? `${tasteMatch.sharedArtists.length} shared artists`
                        : `${tasteMatch.sharedArtists.length} ortak takip ettiğiniz sanatçı`
                      : isEn
                        ? 'Based on your listening genres & likes'
                        : 'Dinlediğiniz türler ve beğenilerinize göre hesaplandı'}
                </p>
              </div>
            </div>
            {(tasteMatch.sharedGenres.length > 0 || tasteMatch.sharedArtists.length > 0) && (
              <div className="flex flex-wrap gap-1.5">
                {tasteMatch.sharedGenres.map((g) => (
                  <span
                    key={`g-${g}`}
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                      darkMode
                        ? 'border-white/15 bg-white/[0.06] text-neutral-200'
                        : 'border-neutral-300 bg-white text-neutral-700'
                    }`}
                  >
                    #{g}
                  </span>
                ))}
                {tasteMatch.sharedArtists.map((a) => (
                  <span
                    key={`a-${a}`}
                    className="rounded-full border border-[#ff5500]/35 bg-[#ff5500]/12 px-2.5 py-0.5 text-[10px] font-semibold text-[#ff6a1a]"
                  >
                    {a}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className={`mt-3 h-1.5 w-full overflow-hidden rounded-full ${darkMode ? 'bg-white/10' : 'bg-neutral-200'}`}>
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#ff5500] to-amber-400 transition-all duration-500"
              style={{ width: `${tasteMatch.score}%` }}
            />
          </div>
        </div>
      )}

      {/* SEÇENEK 3 — 2 SÜTUNLU EDİTORYAL GÖVDE */}
      <div className={`grid grid-cols-1 gap-6 border-t p-5 sm:p-7 lg:grid-cols-12 ${borderCls}`}>
        {/* SOL SÜTUN (%65): Popüler / Tekrar Paylaşım / Hakkında */}
        <div className="space-y-4 lg:col-span-8">
          <div
            className={`inline-flex rounded-xl border p-1 ${
              darkMode ? 'border-white/10 bg-black/30' : 'border-neutral-200 bg-neutral-100'
            }`}
          >
            {!isListenerProfile && (
              <button
                type="button"
                onClick={() => setActiveSubTab('tracks')}
                className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                  activeSubTab === 'tracks' ? 'bg-[#ff5500]/20 text-[#ff5500]' : mutedCls
                }`}
              >
                {isEn ? 'Popular' : 'Popüler'} ({artistTracks.length})
              </button>
            )}
            {(isListenerProfile || playlists.length > 0) && (
              <button
                type="button"
                onClick={() => setActiveSubTab('playlists')}
                className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                  activeSubTab === 'playlists' ? 'bg-[#ff5500]/20 text-[#ff5500]' : mutedCls
                }`}
              >
                {isEn ? 'Playlists' : 'Çalma Listeleri'} ({playlists.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveSubTab('reposts')}
              className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                activeSubTab === 'reposts' ? 'bg-[#ff5500]/20 text-[#ff5500]' : mutedCls
              }`}
            >
              {isEn ? 'Reposts' : 'Tekrar Paylaşım'} ({artistRepostItems.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('about')}
              className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                activeSubTab === 'about' ? 'bg-[#ff5500]/20 text-[#ff5500]' : mutedCls
              }`}
            >
              {isEn ? 'About' : 'Hakkında'}
            </button>
          </div>

          {activeSubTab === 'tracks' && (
            <div className="space-y-1">
              {artistTracks.length === 0 ? (
                <p className={`py-6 text-center text-xs ${mutedCls}`}>
                  {isEn ? 'No published tracks yet.' : 'Henüz yayınlanmış parça bulunmuyor.'}
                </p>
              ) : (
                artistTracks.map((t, i) => (
                  <div
                    key={t.id}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition ${
                      darkMode ? 'hover:bg-white/[0.05]' : 'hover:bg-neutral-100'
                    }`}
                  >
                    <span className={`w-5 text-xs font-bold tabular-nums ${mutedCls}`}>
                      {i + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => onPlayTrack(t)}
                      className="h-11 w-11 shrink-0 cursor-pointer overflow-hidden rounded-lg"
                    >
                      {t.coverImageUrl ? (
                        <img src={t.coverImageUrl} alt={t.title} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#ff5500] to-[#2b1206] text-xs font-extrabold text-white">
                          {t.title.slice(0, 1).toUpperCase()}
                        </div>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => (onOpenTrackDetail ? onOpenTrackDetail(t) : onPlayTrack(t))}
                      className="min-w-0 flex-1 cursor-pointer text-left"
                    >
                      <div className="truncate text-sm font-bold hover:text-[#ff5500]">
                        {t.title}
                      </div>
                      <div className={`truncate text-xs ${mutedCls}`}>
                        {t.genre} · {t.likes} {isEn ? 'likes' : 'beğeni'}
                      </div>
                    </button>
                    <span className={`hidden text-xs tabular-nums sm:inline ${mutedCls}`}>
                      {t.plays.toLocaleString('tr-TR')}
                    </span>
                    <span className={`w-11 text-right text-xs tabular-nums ${mutedCls}`}>
                      {formatTime(t.durationSec)}
                    </span>
                  </div>
                ))
              )}

              {/* Albümler (Profilim ve sanatçı profillerinde görünür) */}
              {albums.length > 0 && (
                <div className={`mt-6 border-t pt-5 ${borderCls}`}>
                  <h3 className="mb-3 text-sm font-bold tracking-tight">
                    {isEn ? 'Albums' : 'Albümler'} ({albums.length})
                  </h3>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    {albums.map(([albumName, albumTracks]) => {
                      const cover = albumTracks[0]?.coverImageUrl;
                      return (
                        <button
                          key={`prof-alb-${albumName}`}
                          type="button"
                          onClick={() =>
                            onOpenTrackDetail
                              ? onOpenTrackDetail(albumTracks[0])
                              : onPlayTrack(albumTracks[0])
                          }
                          className={`group cursor-pointer rounded-xl border p-2.5 text-left transition ${
                            darkMode
                              ? 'border-[#242429] bg-[#131316] hover:border-[#3F3F46]'
                              : 'border-neutral-200 bg-neutral-50 hover:border-neutral-300'
                          }`}
                        >
                          <div className="aspect-square w-full overflow-hidden rounded-lg border border-[#242429] bg-[#0B0B0D]">
                            {cover ? (
                              <img
                                src={cover}
                                alt={albumName}
                                className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-xl font-black text-white">
                                {albumName.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                          </div>
                          <div className="mt-2 truncate text-xs font-bold group-hover:text-[#ff5500]">
                            {albumName}
                          </div>
                          <div className={`text-[11px] ${mutedCls}`}>
                            {albumTracks.length} {isEn ? 'tracks' : 'parça'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeSubTab === 'playlists' && (
            <div className="space-y-2.5">
              {playlists.length === 0 ? (
                <p className={`py-6 text-center text-xs ${mutedCls}`}>
                  {isEn
                    ? 'No playlists created yet.'
                    : 'Henüz oluşturulmuş bir çalma listesi yok.'}
                </p>
              ) : (
                playlists.map((pl) => {
                  const plTracks = pl.trackIds
                    .map((id) => tracks.find((tr) => tr.id === id))
                    .filter((tr): tr is Track => Boolean(tr));
                  const firstCover = plTracks.find((tr) => tr.coverImageUrl)?.coverImageUrl;
                  return (
                    <div
                      key={pl.id}
                      className={`rounded-2xl border p-3.5 ${borderCls} ${
                        darkMode ? 'bg-white/[0.03]' : 'bg-neutral-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl">
                          {firstCover ? (
                            <img
                              src={firstCover}
                              alt={pl.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#ff5500] to-[#2b1206] text-sm font-black text-white">
                              {pl.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-extrabold">{pl.name}</div>
                          <div className={`text-xs ${mutedCls}`}>
                            {plTracks.length} {isEn ? 'tracks' : 'parça'}
                          </div>
                        </div>
                        {plTracks.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              onPlayPlaylist
                                ? onPlayPlaylist(pl.id)
                                : onPlayTrack(plTracks[0])
                            }
                            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white transition hover:brightness-110"
                            title={isEn ? 'Play playlist' : 'Listeyi çal'}
                          >
                            <Play className="ml-0.5 h-4 w-4 fill-current" />
                          </button>
                        )}
                      </div>
                      {plTracks.length > 0 && (
                        <div className="mt-2.5 space-y-1 border-t border-white/5 pt-2">
                          {plTracks.slice(0, 4).map((tr, i) => (
                            <button
                              key={`${pl.id}-${tr.id}`}
                              type="button"
                              onClick={() =>
                                onOpenTrackDetail ? onOpenTrackDetail(tr) : onPlayTrack(tr)
                              }
                              className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-1 text-left text-xs transition ${
                                darkMode ? 'hover:bg-white/[0.05]' : 'hover:bg-neutral-200/60'
                              }`}
                            >
                              <span className="truncate font-semibold">
                                {i + 1}. {tr.title}{' '}
                                <span className={`font-normal ${mutedCls}`}>— {tr.artist}</span>
                              </span>
                              <span className={`ml-2 shrink-0 tabular-nums ${mutedCls}`}>
                                {formatTime(tr.durationSec)}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeSubTab === 'reposts' && (
            <div className="space-y-2">
              {artistRepostItems.length === 0 ? (
                <p className={`py-6 text-center text-xs ${mutedCls}`}>
                  {isEn ? 'No reposts yet.' : 'Henüz tekrar paylaşılan bir parça yok.'}
                </p>
              ) : (
                artistRepostItems.map(({ repost, track }) => (
                  <div
                    key={repost.id}
                    className={`flex items-center gap-3 rounded-2xl border p-3 ${borderCls} ${
                      darkMode ? 'bg-white/[0.03]' : 'bg-neutral-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onPlayTrack(track)}
                      className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#ff5500] text-white"
                    >
                      <Play className="ml-0.5 h-4 w-4 fill-current" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1 text-[11px] font-bold text-[#ff5500]">
                        <Repeat2 className="h-3 w-3" />
                        {isEn ? 'Reposted' : 'Tekrar paylaştı'}
                      </div>
                      <div className="truncate text-sm font-bold">
                        {track.title} · <span className={mutedCls}>{track.artist}</span>
                      </div>
                      {repost.note && (
                        <p className={`truncate text-xs italic ${mutedCls}`}>"{repost.note}"</p>
                      )}
                    </div>
                    {onUndoRepost && (isAdmin || (currentUserUid && repost.uid === currentUserUid)) && (
                      <button
                        type="button"
                        onClick={() => onUndoRepost(repost.id)}
                        className="cursor-pointer rounded-full p-1.5 text-neutral-400 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {activeSubTab === 'about' && (
            <div className={`space-y-4 rounded-2xl border p-4 ${borderCls} ${darkMode ? 'bg-white/[0.03]' : 'bg-neutral-50'}`}>
              <div>
                <h3 className={`text-[11px] font-extrabold uppercase tracking-wider ${mutedCls}`}>
                  {isEn ? 'Biography' : 'Biyografi'}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed">{activeBio}</p>
              </div>
              {(igUrl || ytUrl || webUrl) && (
                <div className="flex flex-wrap gap-2">
                  {igUrl && (
                    <a href={igUrl} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${pillCls}`}>
                      Instagram <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {ytUrl && (
                    <a href={ytUrl} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${pillCls}`}>
                      YouTube <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {webUrl && (
                    <a href={webUrl} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${pillCls}`}>
                      Web <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}
              {badges.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {badges.map((b) => (
                    <span
                      key={b}
                      className="rounded-full border border-[#ff5500]/40 bg-[#ff5500]/15 px-3 py-0.5 text-[11px] font-bold text-[#ff5500]"
                    >
                      {b}
                    </span>
                  ))}
                </div>
              )}
              {albums.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {albums.map(([name, list]) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => onOpenTrackDetail ? onOpenTrackDetail(list[0]) : onPlayTrack(list[0])}
                      className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold ${pillCls}`}
                    >
                      {name} ({list.length})
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* SAĞ SÜTUN (%35): Yakında (Pre-Save) + Duyuru Kanalı + En Büyük Destekçiler + İlk 50 + Öne Çıkan + Konser */}
        <div className="space-y-4 lg:col-span-4">
          {upcomingTracks.length > 0 && (
            <div
              className={`rounded-2xl border p-4 ${
                darkMode
                  ? 'border-[#ff5500]/35 bg-[#131316]'
                  : 'border-[#ff5500]/35 bg-orange-50/40'
              }`}
            >
              <div className="mb-3 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#ff5500]">
                <CalendarClock className="h-3.5 w-3.5" />
                {isEn ? 'Coming Soon · Pre-Save' : 'Yakında Çıkıyor · Pre-Save'}
              </div>
              <div className="space-y-2.5">
                {upcomingTracks.map((up) => {
                  const saved = Boolean(preSavedTrackIds?.has(up.id));
                  const cnt = preSaveCounts[up.id] || 0;
                  const diffMs = Math.max(0, (up.releaseAtMs || 0) - Date.now());
                  const days = Math.floor(diffMs / 86400000);
                  const hrs = Math.floor((diffMs % 86400000) / 3600000);
                  const mins = Math.floor((diffMs % 3600000) / 60000);
                  return (
                    <div
                      key={`up-${up.id}`}
                      className={`rounded-xl border p-3 ${
                        darkMode ? 'border-[#242429] bg-[#0B0B0D]' : 'border-neutral-200 bg-white'
                      }`}
                    >
                      <div className="truncate text-xs font-bold">{up.title}</div>
                      <div className={`mt-0.5 text-[11px] ${mutedCls}`}>
                        {days > 0 ? `${days}g ` : ''}
                        {hrs}s {mins}dk · {cnt} Pre-Save
                      </div>
                      {onTogglePreSave && (
                        <button
                          type="button"
                          onClick={() => onTogglePreSave(up)}
                          className={`mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                            saved
                              ? 'border border-[#ff5500] bg-[#ff5500]/16 text-[#ff5500]'
                              : 'bg-[#ff5500] text-white hover:brightness-110'
                          }`}
                        >
                          <Bell className="h-3 w-3" />
                          {saved
                            ? isEn
                              ? 'Pre-Saved'
                              : 'Pre-Save Yapıldı'
                            : isEn
                              ? 'Pre-Save'
                              : 'Pre-Save / Hatırlat'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {!isListenerProfile && (broadcasts.length > 0 || (canEdit && onPublishBroadcast)) && (
            <div
              className={`rounded-2xl border p-4 ${
                darkMode
                  ? 'border-[#242429] bg-[#131316]'
                  : 'border-neutral-200 bg-neutral-50'
              }`}
            >
              <div className="mb-3 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#ff5500]">
                <Megaphone className="h-3.5 w-3.5" />
                {isEn ? 'Backstage Broadcasts' : 'Sahne Arkası Duyuru Kanalı'}
              </div>
              {canEdit && onPublishBroadcast && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!broadcastDraft.trim() || broadcastBusy) return;
                    setBroadcastBusy(true);
                    try {
                      await onPublishBroadcast(broadcastDraft.trim());
                      setBroadcastDraft('');
                    } finally {
                      setBroadcastBusy(false);
                    }
                  }}
                  className="mb-3 flex gap-2"
                >
                  <input
                    type="text"
                    maxLength={280}
                    value={broadcastDraft}
                    onChange={(e) => setBroadcastDraft(e.target.value)}
                    placeholder={
                      isEn
                        ? 'Post an announcement to followers...'
                        : 'Takipçilerine duyuru bırak...'
                    }
                    className={inputCls}
                  />
                  <button
                    type="submit"
                    disabled={broadcastBusy || !broadcastDraft.trim()}
                    className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#ff5500] px-3 text-white disabled:opacity-40"
                    aria-label={isEn ? 'Send' : 'Gönder'}
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>
              )}
              {broadcasts.length === 0 ? (
                <p className={`text-xs ${mutedCls}`}>
                  {isEn
                    ? 'No backstage announcements yet.'
                    : 'Henüz sahne arkası duyurusu paylaşılmamış.'}
                </p>
              ) : (
                <div className="space-y-2">
                  {broadcasts.slice(0, 5).map((bc) => (
                    <div
                      key={bc.id}
                      className={`rounded-xl border px-3 py-2.5 text-xs ${
                        darkMode ? 'border-[#242429] bg-[#0B0B0D]' : 'border-neutral-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="leading-relaxed">{bc.text}</p>
                        {onDeleteBroadcast && (isAdmin || (currentUserUid && bc.uid === currentUserUid)) && (
                          <button
                            type="button"
                            onClick={() => onDeleteBroadcast(bc.id)}
                            className="shrink-0 cursor-pointer text-neutral-500 hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <div className={`mt-1 text-[10px] ${mutedCls}`}>
                        {bc.createdAtMs
                          ? new Date(bc.createdAtMs).toLocaleDateString('tr-TR', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : ''}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {!isListenerProfile && topSupporters.length > 0 && (
            <div
              className={`rounded-2xl border p-4 ${
                darkMode
                  ? 'border-[#242429] bg-[#131316]'
                  : 'border-neutral-200 bg-neutral-50'
              }`}
            >
              <div className="mb-3 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#ff5500]">
                <Crown className="h-3.5 w-3.5" />
                {isEn ? 'Top Supporters' : 'En Büyük Destekçiler'}
              </div>
              <div className="space-y-2">
                {topSupporters.slice(0, 3).map((sup, idx) => (
                  <div
                    key={`sup-${sup.name}`}
                    className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 ${
                      darkMode ? 'border-[#242429] bg-[#0B0B0D]' : 'border-neutral-200 bg-white'
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-black ${
                        idx === 0
                          ? 'bg-[#ff5500] text-white'
                          : darkMode
                            ? 'bg-[#18181C] text-neutral-300'
                            : 'bg-neutral-200 text-neutral-700'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-bold">{sup.name}</div>
                      <div className={`truncate text-[10.5px] ${mutedCls}`}>{sup.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {earlyBadges.length > 0 && (
            <div
              className={`rounded-2xl border p-4 ${
                darkMode
                  ? 'border-[#242429] bg-[#131316]'
                  : 'border-neutral-200 bg-neutral-50'
              }`}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#ff5500]">
                  <Award className="h-3.5 w-3.5" />
                  {isEn ? 'Early 50 Discoverer' : 'İlk 50 Keşifçi Rozetleri'}
                </div>
                <span className="rounded-full border border-[#ff5500]/35 bg-[#ff5500]/12 px-2 py-0.5 text-[10px] font-bold text-[#ff5500]">
                  {earlyBadges.length}
                </span>
              </div>
              <div className="space-y-2">
                {earlyBadges.slice(0, 8).map((badge) => {
                  const matched = tracks.find((t) => t.id === badge.trackId);
                  return (
                    <button
                      key={`eb-${badge.trackId}`}
                      type="button"
                      disabled={!matched}
                      onClick={() => {
                        if (!matched) return;
                        if (onOpenTrackDetail) onOpenTrackDetail(matched);
                        else onPlayTrack(matched);
                      }}
                      className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition ${
                        matched ? 'cursor-pointer hover:border-[#ff5500]/60' : 'cursor-default opacity-80'
                      } ${
                        darkMode
                          ? 'border-[#242429] bg-[#0B0B0D]'
                          : 'border-neutral-200 bg-white'
                      }`}
                    >
                      <span className="inline-flex shrink-0 items-center justify-center rounded-lg border border-[#ff5500]/40 bg-[#ff5500]/15 px-2 py-1 text-[11px] font-extrabold tabular-nums text-[#ff5500]">
                        #{Math.max(1, Math.min(50, badge.rankAtDiscovery))}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold">{badge.trackTitle}</div>
                        <div className={`truncate text-[11px] ${mutedCls}`}>
                          {badge.artist}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {featuredTrack && (
            <div className={`rounded-2xl border p-4 ${borderCls} ${darkMode ? 'bg-white/[0.03]' : 'bg-neutral-50'}`}>
              <div className="mb-3 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#ff5500]">
                <Sparkles className="h-3.5 w-3.5" />
                {isEn ? 'Artist Pick' : 'Öne Çıkan Parça'}
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    onOpenTrackDetail ? onOpenTrackDetail(featuredTrack) : onPlayTrack(featuredTrack)
                  }
                  className="h-14 w-14 shrink-0 cursor-pointer overflow-hidden rounded-xl"
                >
                  {featuredTrack.coverImageUrl ? (
                    <img
                      src={featuredTrack.coverImageUrl}
                      alt={featuredTrack.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#ff5500] to-[#2b1206] text-base font-black text-white">
                      {featuredTrack.title.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenTrackDetail ? onOpenTrackDetail(featuredTrack) : onPlayTrack(featuredTrack)
                    }
                    className="block w-full cursor-pointer truncate text-left text-sm font-extrabold hover:text-[#ff5500]"
                  >
                    {featuredTrack.title}
                  </button>
                  <div className={`truncate text-xs ${mutedCls}`}>
                    {featuredTrack.genre} · {featuredTrack.plays.toLocaleString('tr-TR')}{' '}
                    {isEn ? 'plays' : 'dinlenme'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onPlayTrack(featuredTrack)}
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white transition hover:brightness-110"
                >
                  <Play className="ml-0.5 h-4 w-4 fill-current" />
                </button>
              </div>
            </div>
          )}

          {/* Konser & Sahne Takvimi (yalnızca sanatçı hesaplarında) */}
          {!isListenerProfile && (
          <div className={`rounded-2xl border p-4 ${borderCls} ${darkMode ? 'bg-white/[0.03]' : 'bg-neutral-50'}`}>
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className={`flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider ${mutedCls}`}>
                <Calendar className="h-3.5 w-3.5 text-[#ff5500]" />
                {isEn ? 'Concert Schedule' : 'Konser & Sahne Takvimi'}
              </div>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setAddingEvent((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#ff5500]/45 bg-[#ff5500]/15 px-2.5 py-1 text-[11px] font-bold text-[#ff5500]"
                >
                  <Plus className="h-3 w-3" />
                  {isEn ? 'Add' : 'Tarih Ekle'}
                </button>
              )}
            </div>

            {addingEvent && canEdit && (
              <div className="mb-3 space-y-2">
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
                  placeholder={isEn ? 'Venue (e.g. Kadikoy Stage)' : 'Mekan (örn: Kadıköy Sahne)'}
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!eventDate.trim() || !eventCity.trim() || !eventVenue.trim()) return;
                    const next: ArtistEvent[] = [
                      ...events,
                      {
                        id: `ev-${Date.now()}`,
                        date: eventDate.trim(),
                        city: eventCity.trim(),
                        venue: eventVenue.trim(),
                      },
                    ];
                    onSaveProfile({ ...customProfile, events: next });
                    setEventDate('');
                    setEventCity('');
                    setEventVenue('');
                    setAddingEvent(false);
                  }}
                  className="w-full cursor-pointer rounded-full bg-[#ff5500] py-1.5 text-xs font-bold text-white"
                >
                  {isEn ? 'Save Date' : 'Tarihi Ekle'}
                </button>
              </div>
            )}

            {events.length === 0 ? (
              <p className={`text-xs ${mutedCls}`}>
                {isEn
                  ? 'No upcoming concerts or stage dates added yet.'
                  : 'Yaklaşan konser veya sahne tarihi eklenmemiş.'}
              </p>
            ) : (
              <div className="space-y-2">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 ${borderCls} ${
                      darkMode ? 'bg-black/25' : 'bg-white'
                    }`}
                  >
                    <span className="shrink-0 rounded-lg border border-[#ff5500]/40 bg-[#ff5500]/15 px-2 py-1 text-[11px] font-extrabold text-[#ff5500]">
                      {ev.date.slice(5, 10) || ev.date}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-bold">{ev.venue}</div>
                      <div className={`flex items-center gap-1 truncate text-[11px] ${mutedCls}`}>
                        <MapPin className="h-3 w-3" />
                        {ev.city}
                      </div>
                    </div>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() =>
                          onSaveProfile({
                            ...customProfile,
                            events: events.filter((x) => x.id !== ev.id),
                          })
                        }
                        className="cursor-pointer text-neutral-400 hover:text-red-400"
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
        </div>
      </div>
    </section>
  );
};
