import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Camera, Check, Copy, ExternalLink, HeartHandshake, Link2, MapPin, Pencil, Play, Plus, Trash2, UserCheck, UserPlus, X } from 'lucide-react';
import type { Track } from '../types/music';
import { formatTime, type ArtistEvent, type ArtistProfileCustomization } from '../store/useMusicStore';
import { VerifiedBadge } from './VerifiedBadge';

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
      ? trimmed
      : prefix
        ? `${prefix}${trimmed.replace(/^@/, '')}`
        : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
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
  isFollowed: boolean;
  cloudFollowerCount?: number;
  isVerified?: boolean;
  darkMode: boolean;
  canEdit: boolean;
  customProfile?: ArtistProfileCustomization;
  onSaveProfile: (patch: ArtistProfileCustomization) => void;
  onToggleFollow: () => void;
  onPlayTrack: (track: Track) => void;
  onClose: () => void;
}

export const ArtistProfilePanel: React.FC<ArtistProfilePanelProps> = ({
  artist,
  tracks,
  isFollowed,
  cloudFollowerCount,
  isVerified = false,
  darkMode,
  canEdit,
  customProfile,
  onSaveProfile,
  onToggleFollow,
  onPlayTrack,
  onClose,
}) => {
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
  if (artistTracks.length > 0) badges.push('İlk Yayın');
  if (totalPlays >= 2000) badges.push('Haftanın Trendi');
  if (totalLikes >= 350 || totalComments >= 2) badges.push('Topluluk Favorisi');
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
    bio: 'OzSound üzerinde bağımsız olarak müziklerini yayınlayan sanatçı.',
    baseFollowers: 120,
  };
  const activeBio = customProfile?.bio?.trim() ? customProfile.bio : meta.bio;
  const activeAvatar = customProfile?.avatarDataUrl;
  const approvedCount = artistTracks.filter((t) => (t.moderationStatus ?? 'approved') === 'approved').length;
  const effectiveVerified = isVerified || approvedCount >= 10;
  const followerCount =
    cloudFollowerCount !== undefined ? cloudFollowerCount : (isFollowed ? 1 : 0);

  const [editing, setEditing] = useState(false);
  const [draftBio, setDraftBio] = useState(activeBio);
  const [draftAvatar, setDraftAvatar] = useState<string | undefined>(activeAvatar);
  const [draftIban, setDraftIban] = useState(customProfile?.supportIban || '');
  const [draftSupportLink, setDraftSupportLink] = useState(customProfile?.supportLink || '');
  const [copiedIban, setCopiedIban] = useState(false);
  const [copiedBioLink, setCopiedBioLink] = useState(false);
  const [addingEvent, setAddingEvent] = useState(false);
  const [eventDate, setEventDate] = useState('');
  const [eventCity, setEventCity] = useState('');
  const [eventVenue, setEventVenue] = useState('');
  const events: ArtistEvent[] = customProfile?.events ?? [];

  useEffect(() => {
    setEditing(false);
    setDraftBio(customProfile?.bio?.trim() ? customProfile.bio : meta.bio);
    setDraftAvatar(customProfile?.avatarDataUrl);
    setDraftIban(customProfile?.supportIban || '');
    setDraftSupportLink(customProfile?.supportLink || '');
  }, [artist, customProfile, meta.bio]);

  const cardCls = darkMode
    ? 'oz-glass-card text-neutral-100'
    : 'border-neutral-200 bg-white/90 text-neutral-900 shadow-sm backdrop-blur-xl';
  const borderCls = darkMode ? 'border-white/10' : 'border-neutral-200';
  const pillCls = darkMode
    ? 'border-white/10 bg-white/[0.05] text-neutral-300 hover:border-[#ff5500]/60 hover:bg-white/[0.09] hover:text-white'
    : 'border-neutral-200 bg-neutral-100 text-neutral-700 hover:border-[#ff5500] hover:text-[#ff5500]';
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

  return (
    <section className={`rounded-3xl border p-5 sm:p-6 ${cardCls}`}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          {activeAvatar ? (
            <img
              src={activeAvatar}
              alt={artist}
              className="h-16 w-16 shrink-0 rounded-full border border-white/15 object-cover shadow-lg"
            />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#ff5500]/85 via-[#3a1608] to-[#0e0e12] text-lg font-extrabold text-white shadow-lg">
              {artist.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="inline-flex items-center gap-1.5 text-lg font-extrabold tracking-tight">
                <span>{artist}</span>
                {effectiveVerified && <VerifiedBadge size={18} />}
              </h2>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                  darkMode
                    ? 'border-white/10 bg-white/[0.05] text-neutral-300'
                    : 'border-neutral-200 bg-neutral-100 text-neutral-600'
                }`}
              >
                {effectiveVerified ? 'Doğrulanmış Sanatçı' : 'Bağımsız Sanatçı'}
              </span>
              {!effectiveVerified && canEdit && (
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-medium text-neutral-400">
                  Doğrulama: {Math.min(approvedCount, 10)}/10 şarkı
                </span>
              )}
              {badges.map((b) => (
                <span
                  key={b}
                  className="rounded-full border border-[#ff5500]/40 bg-[#ff5500]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#ff5500]"
                >
                  {b}
                </span>
              ))}
            </div>
            <p className="max-w-xl text-xs leading-relaxed text-neutral-400">{activeBio}</p>
            {(customProfile?.instagram || customProfile?.youtube || customProfile?.website) && (
              <div className="flex flex-wrap gap-2 pt-1">
                {(() => {
                  const igUrl = safeExternalUrl(customProfile.instagram, 'https://instagram.com/');
                  if (!igUrl) return null;
                  return (
                    <a
                      href={igUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] transition ${pillCls}`}
                    >
                      Instagram <ExternalLink className="h-3 w-3" />
                    </a>
                  );
                })()}
                {(() => {
                  const ytUrl = safeExternalUrl(customProfile.youtube);
                  if (!ytUrl) return null;
                  return (
                    <a
                      href={ytUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] transition ${pillCls}`}
                    >
                      YouTube <ExternalLink className="h-3 w-3" />
                    </a>
                  );
                })()}
                {(() => {
                  const webUrl = safeExternalUrl(customProfile.website);
                  if (!webUrl) return null;
                  return (
                    <a
                      href={webUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] transition ${pillCls}`}
                    >
                      Web <ExternalLink className="h-3 w-3" />
                    </a>
                  );
                })()}
              </div>
            )}
            <div className="flex flex-wrap gap-4 pt-1 text-xs text-neutral-400">
              <span>
                <strong className={darkMode ? 'text-white' : 'text-neutral-900'}>
                  {followerCount.toLocaleString('tr-TR')}
                </strong>{' '}
                takipçi
              </span>
              <span>
                <strong className={darkMode ? 'text-white' : 'text-neutral-900'}>
                  {totalPlays.toLocaleString('tr-TR')}
                </strong>{' '}
                dinlenme
              </span>
              <span>
                <strong className={darkMode ? 'text-white' : 'text-neutral-900'}>
                  {totalLikes.toLocaleString('tr-TR')}
                </strong>{' '}
                beğeni
              </span>
              <span>
                <strong className={darkMode ? 'text-white' : 'text-neutral-900'}>
                  {artistTracks.length}
                </strong>{' '}
                parça
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-end sm:self-start">
          {artistTracks.length > 0 && (
            <button
              type="button"
              onClick={() => onPlayTrack(artistTracks[0])}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#ff5500] px-4 py-1.5 text-xs font-bold text-white shadow-[0_4px_18px_rgba(255,85,0,0.4)] transition hover:brightness-110"
            >
              <Play className="h-3.5 w-3.5 fill-current" /> Tümünü Çal
            </button>
          )}
          <button
            type="button"
            onClick={onToggleFollow}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              isFollowed
                ? 'border-[#ff5500]/60 bg-[#ff5500]/15 text-[#ff5500]'
                : pillCls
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
            onClick={() => {
              const bioUrl = `https://ozsound.com/?artist=${encodeURIComponent(artist)}`;
              navigator.clipboard?.writeText(bioUrl).catch(() => {});
              setCopiedBioLink(true);
              window.setTimeout(() => setCopiedBioLink(false), 2200);
            }}
            title="Instagram biyografisi için sanatçı profil linkini kopyala"
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${pillCls}`}
          >
            {copiedBioLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" /> Link Kopyalandı
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5 text-[#ff5500]" /> Profil Linki
              </>
            )}
          </button>
          {canEdit && (
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${pillCls}`}
            >
              <Pencil className="h-3.5 w-3.5" /> Profili Düzenle
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Sanatçı profilini kapat"
            className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition ${pillCls}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {canEdit && editing && (
        <div
          className={`mt-4 space-y-3 rounded-2xl border p-4 ${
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
                <Camera className="h-3.5 w-3.5" /> Fotoğraf Seç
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
                  Fotoğrafı Kaldır
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-neutral-400">
              Sanatçı Biyografisi
            </label>
            <textarea
              rows={2}
              value={draftBio}
              onChange={(e) => setDraftBio(e.target.value)}
              maxLength={240}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[11px] font-medium text-neutral-400">
                Destek IBAN / Papara No (İsteğe bağlı)
              </label>
              <input
                type="text"
                value={draftIban}
                onChange={(e) => setDraftIban(e.target.value)}
                placeholder="TR00 0000 ... veya Papara No"
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[11px] font-medium text-neutral-400">
                Destek Linki (BuyMeACoffee / Patreon vb.)
              </label>
              <input
                type="text"
                value={draftSupportLink}
                onChange={(e) => setDraftSupportLink(e.target.value)}
                placeholder="https://buymeacoffee.com/..."
                className={inputCls}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className={`cursor-pointer rounded-full border px-4 py-1.5 text-xs font-semibold transition ${pillCls}`}
            >
              İptal
            </button>
            <button
              type="button"
              onClick={() => {
                onSaveProfile({
                  bio: draftBio.trim(),
                  avatarDataUrl: draftAvatar,
                  supportIban: draftIban.trim() || undefined,
                  supportLink: draftSupportLink.trim() || undefined,
                });
                setEditing(false);
              }}
              className="cursor-pointer rounded-full bg-[#ff5500] px-4 py-1.5 text-xs font-bold text-white shadow-[0_4px_16px_rgba(255,85,0,0.4)] hover:brightness-110"
            >
              Kaydet
            </button>
          </div>
        </div>
      )}

      {(customProfile?.supportIban || customProfile?.supportLink) && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ff5500]/35 bg-[#ff5500]/10 p-4">
          <div className="flex items-center gap-2.5">
            <HeartHandshake className="h-4 w-4 shrink-0 text-[#ff5500]" />
            <div>
              <div className="text-xs font-bold">Sanatçıya Destek Ol</div>
              {customProfile.supportIban && (
                <div className="font-mono text-[11px] text-neutral-300">
                  {customProfile.supportIban}
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {customProfile.supportIban && (
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(customProfile.supportIban!).catch(() => {});
                  setCopiedIban(true);
                  window.setTimeout(() => setCopiedIban(false), 2000);
                }}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition ${pillCls}`}
              >
                {copiedIban ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" /> Kopyalandı
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> IBAN / No Kopyala
                  </>
                )}
              </button>
            )}
            {(() => {
              const supUrl = safeExternalUrl(customProfile.supportLink);
              if (!supUrl) return null;
              return (
                <a
                  href={supUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-[#ff5500] px-3.5 py-1 text-xs font-bold text-white shadow-[0_4px_16px_rgba(255,85,0,0.35)] hover:brightness-110"
                >
                  Destek Linki <ExternalLink className="h-3 w-3" />
                </a>
              );
            })()}
          </div>
        </div>
      )}

      {albums.length > 0 && (
        <div className={`mt-5 border-t pt-4 ${borderCls}`}>
          <div className="mb-2.5 text-[10px] font-bold uppercase tracking-widest text-neutral-400">
            Albümler &amp; EP’ler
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
                <span className="text-[11px] text-neutral-400">({albumTracks.length} parça)</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {(events.length > 0 || canEdit) && (
        <div className={`mt-5 border-t pt-4 ${borderCls}`}>
          <div className="mb-2.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-neutral-400">
              <Calendar className="h-3.5 w-3.5 text-[#ff5500]" /> Konser &amp; Sahne Takvimi
            </span>
            <button
            type="button"
            onClick={() => {
              const bioUrl = `https://ozsound.com/?artist=${encodeURIComponent(artist)}`;
              navigator.clipboard?.writeText(bioUrl).catch(() => {});
              setCopiedBioLink(true);
              window.setTimeout(() => setCopiedBioLink(false), 2200);
            }}
            title="Instagram biyografisi için sanatçı profil linkini kopyala"
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${pillCls}`}
          >
            {copiedBioLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" /> Link Kopyalandı
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5 text-[#ff5500]" /> Profil Linki
              </>
            )}
          </button>
          {canEdit && (
              <button
                type="button"
                onClick={() => setAddingEvent((v) => !v)}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${pillCls}`}
              >
                <Plus className="h-3 w-3" /> Tarih Ekle
              </button>
            )}
          </div>

          {canEdit && addingEvent && (
            <div
              className={`mb-3 grid grid-cols-1 gap-2 rounded-2xl border p-3 sm:grid-cols-4 ${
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
                placeholder="Şehir (örn: İstanbul)"
                className={inputCls}
              />
              <input
                type="text"
                value={eventVenue}
                onChange={(e) => setEventVenue(e.target.value)}
                placeholder="Mekan (örn: Kadıköy Sahne)"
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
                Ekle
              </button>
            </div>
          )}

          {events.length === 0 ? (
            <p className="text-xs text-neutral-400">Yaklaşan konser veya sahne tarihi eklenmemiş.</p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className={`flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-xs ${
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
                  <button
            type="button"
            onClick={() => {
              const bioUrl = `https://ozsound.com/?artist=${encodeURIComponent(artist)}`;
              navigator.clipboard?.writeText(bioUrl).catch(() => {});
              setCopiedBioLink(true);
              window.setTimeout(() => setCopiedBioLink(false), 2200);
            }}
            title="Instagram biyografisi için sanatçı profil linkini kopyala"
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${pillCls}`}
          >
            {copiedBioLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" /> Link Kopyalandı
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5 text-[#ff5500]" /> Profil Linki
              </>
            )}
          </button>
          {canEdit && (
                    <button
                      type="button"
                      onClick={() => onSaveProfile({ events: events.filter((e) => e.id !== ev.id) })}
                      title="Etkinliği sil"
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

      {artistTracks.length > 0 && (
        <div className={`mt-5 border-t pt-4 ${borderCls}`}>
          <div className="mb-2.5 text-[10px] font-bold uppercase tracking-widest text-neutral-400">
            Popüler Parçalar
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {artistTracks.slice(0, 4).map((t, idx) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onPlayTrack(t)}
                className={`flex cursor-pointer items-center justify-between rounded-2xl border px-4 py-2.5 text-left text-xs transition ${
                  darkMode
                    ? 'border-white/10 bg-white/[0.04] hover:border-[#ff5500]/60 hover:bg-white/[0.08]'
                    : 'border-neutral-200 bg-neutral-50 hover:border-[#ff5500]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="w-5 font-mono font-bold tabular-nums text-[#ff5500]">
                    #{idx + 1}
                  </span>
                  <span className="truncate font-semibold">{t.title}</span>
                </div>
                <span className="ml-2 shrink-0 font-mono text-[11px] tabular-nums text-neutral-400">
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
