import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, ExternalLink, FileText, Heart, Play, Sparkles, X } from 'lucide-react';
import type { Track } from '../types/music';
import type { ArtistProfileCustomization } from '../store/useMusicStore';
import type { AppLang } from '../lib/i18n';
import { VerifiedBadge } from './VerifiedBadge';

interface ArtistEpkModalProps {
  isOpen: boolean;
  artist: string;
  tracks: Track[];
  followerCount: number;
  isVerified: boolean;
  customProfile?: ArtistProfileCustomization;
  darkMode: boolean;
  lang: AppLang;
  onPlayTrack: (track: Track) => void;
  onClose: () => void;
}

export const ArtistEpkModal: React.FC<ArtistEpkModalProps> = ({
  isOpen,
  artist,
  tracks,
  followerCount,
  isVerified,
  customProfile,
  darkMode,
  lang,
  onPlayTrack,
  onClose,
}) => {
  const isEn = lang === 'en';
  const [copiedBio, setCopiedBio] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const artistTracks = useMemo(
    () =>
      tracks
        .filter((t) => t.artist.toLowerCase() === artist.toLowerCase() && !t.isUnlistedDemo)
        .sort((a, b) => b.plays - a.plays),
    [tracks, artist]
  );

  const top3 = artistTracks.slice(0, 3);
  const totalPlays = artistTracks.reduce((sum, t) => sum + (t.plays || 0), 0);
  const totalLikes = artistTracks.reduce((sum, t) => sum + (t.likes || 0), 0);
  const linkInBioUrl = `https://ozsound.com/#/artist/${encodeURIComponent(artist)}`;
  const bioText =
    customProfile?.bio?.trim() ||
    (isEn
      ? `${artist} is an independent artist publishing original music on OzSound.`
      : `${artist}, OzSound açık müzik sahnesinde bağımsız eserlerini dinleyicilerle buluşturan sanatçıdır.`);

  const supportItems = useMemo(() => {
    const s = customProfile?.supportLinks;
    if (!s) return [];
    const list: { label: string; url: string }[] = [];
    if (s.shopier) list.push({ label: 'Shopier', url: s.shopier });
    if (s.buyMeACoffee) list.push({ label: 'Buy Me a Coffee', url: s.buyMeACoffee });
    if (s.patreon) list.push({ label: 'Patreon', url: s.patreon });
    if (s.tickets) list.push({ label: isEn ? 'Concerts & Tickets' : 'Konser & Bilet', url: s.tickets });
    if (s.spotify) list.push({ label: 'Spotify', url: s.spotify });
    if (s.customUrl) list.push({ label: s.customLabel || (isEn ? 'Support Link' : 'Destek Linki'), url: s.customUrl });
    return list
      .map((item) => {
        const cleaned = /^https?:\/\//i.test(item.url.trim()) ? item.url.trim() : `https://${item.url.trim()}`;
        try {
          const parsed = new URL(cleaned);
          return parsed.protocol === 'https:' ? { label: item.label, url: parsed.toString() } : null;
        } catch {
          return null;
        }
      })
      .filter((x): x is { label: string; url: string } => Boolean(x));
  }, [customProfile?.supportLinks, isEn]);

  if (!isOpen) return null;

  const copyPressKitText = async () => {
    const text = [
      `${artist} — OzSound ${isEn ? 'Digital Press Kit (EPK)' : 'Dijital Basın Kiti (EPK)'}`,
      bioText,
      '',
      `${isEn ? 'Stats' : 'İstatistikler'}: ${artistTracks.length} ${isEn ? 'tracks' : 'parça'} · ${totalPlays.toLocaleString()} ${isEn ? 'plays' : 'dinlenme'} · ${followerCount} ${isEn ? 'followers' : 'takipçi'}`,
      top3.length > 0
        ? `${isEn ? 'Top Tracks' : 'Öne Çıkan Parçalar'}: ${top3.map((t) => t.title).join(', ')}`
        : '',
      `OzSound Link-in-Bio: ${linkInBioUrl}`,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBio(true);
      window.setTimeout(() => setCopiedBio(false), 2000);
    } catch {
      // ignore
    }
  };

  const copyLinkInBio = async () => {
    try {
      await navigator.clipboard.writeText(linkInBioUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  };

  const downloadEpkCard = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0B0B0D';
    ctx.fillRect(0, 0, 1080, 1350);
    const glow = ctx.createRadialGradient(540, 220, 40, 540, 220, 620);
    glow.addColorStop(0, 'rgba(255,85,0,0.28)');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1080, 1350);

    ctx.fillStyle = '#FF5500';
    ctx.font = '800 24px "Segoe UI", sans-serif';
    ctx.fillText('OZSOUND · DIGITAL PRESS KIT (EPK)', 80, 105);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 72px "Segoe UI", sans-serif';
    ctx.fillText(artist.slice(0, 24), 80, 200);

    ctx.fillStyle = '#B4B4C2';
    ctx.font = '500 28px "Segoe UI", sans-serif';
    const words = bioText.split(/\s+/);
    let line = '';
    let y = 270;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 920 && line) {
        ctx.fillText(line, 80, y);
        line = w;
        y += 40;
        if (y > 430) break;
      } else {
        line = test;
      }
    }
    if (line && y <= 430) ctx.fillText(line, 80, y);

    // Stats boxes
    const stats = [
      { label: isEn ? 'TRACKS' : 'PARÇA', val: String(artistTracks.length) },
      { label: isEn ? 'PLAYS' : 'DİNLENME', val: totalPlays.toLocaleString() },
      { label: isEn ? 'FOLLOWERS' : 'TAKİPÇİ', val: followerCount.toLocaleString() },
    ];
    stats.forEach((st, i) => {
      const bx = 80 + i * 315;
      ctx.fillStyle = '#151519';
      ctx.fillRect(bx, 495, 290, 145);
      ctx.strokeStyle = '#26262D';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, 495, 290, 145);
      ctx.fillStyle = '#FF5500';
      ctx.font = '900 48px "Segoe UI", sans-serif';
      ctx.fillText(st.val, bx + 28, 575);
      ctx.fillStyle = '#9A9AA8';
      ctx.font = '700 20px "Segoe UI", sans-serif';
      ctx.fillText(st.label, bx + 28, 616);
    });

    // Top 3 tracks
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 30px "Segoe UI", sans-serif';
    ctx.fillText(isEn ? 'FEATURED TRACKS' : 'ÖNE ÇIKAN PARÇALAR', 80, 725);
    top3.forEach((t, idx) => {
      const ty = 765 + idx * 112;
      ctx.fillStyle = '#151519';
      ctx.fillRect(80, ty, 920, 92);
      ctx.strokeStyle = '#242429';
      ctx.strokeRect(80, ty, 920, 92);
      ctx.fillStyle = '#FF5500';
      ctx.font = '900 28px "Segoe UI", sans-serif';
      ctx.fillText(`0${idx + 1}`, 110, ty + 56);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 30px "Segoe UI", sans-serif';
      ctx.fillText(t.title.slice(0, 34), 175, ty + 46);
      ctx.fillStyle = '#9A9AA8';
      ctx.font = '600 21px "Segoe UI", sans-serif';
      ctx.fillText(`${t.genre} · ${t.plays.toLocaleString()} ${isEn ? 'plays' : 'dinlenme'}`, 175, ty + 76);
    });

    // Footer Link-in-Bio
    ctx.fillStyle = '#FF5500';
    ctx.fillRect(80, 1170, 920, 88);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 30px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(linkInBioUrl.replace(/^https:\/\//, ''), 540, 1225);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `ozsound-epk-${artist.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}.png`;
    a.click();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Link-in-Bio & EPK"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border shadow-2xl ${
          darkMode ? 'border-[#242429] bg-[#131316] text-neutral-100' : 'border-neutral-200 bg-white text-neutral-900'
        }`}
      >
        <div className={`flex items-center justify-between border-b px-5 py-4 ${darkMode ? 'border-[#242429]' : 'border-neutral-200'}`}>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ff5500]/15 text-[#ff5500]">
              <FileText className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold">{isEn ? 'Link-in-Bio & Press Kit (EPK)' : 'Link-in-Bio & Dijital Basın Kiti (EPK)'}</h2>
              <p className="text-[11px] text-neutral-400">{isEn ? 'Share on Instagram bio or send to venues & media' : 'Instagram biyografine ekle veya organizatörlere gönder'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/10 text-neutral-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5">
          {/* Header Card */}
          <div className="rounded-2xl border border-white/10 bg-[#0b0b0d] p-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#ff5500]/20 text-xl font-black text-[#ff5500]">
                {customProfile?.avatarDataUrl ? (
                  <img src={customProfile.avatarDataUrl} alt={artist} className="h-full w-full object-cover" />
                ) : (
                  artist.slice(0, 2).toUpperCase()
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h3 className="truncate text-lg font-extrabold text-white">{artist}</h3>
                  {isVerified && <VerifiedBadge />}
                </div>
                <p className="mt-1 line-clamp-3 text-xs text-neutral-400">{bioText}</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-white/8 bg-white/[0.03] py-2">
                <div className="text-base font-extrabold text-white">{artistTracks.length}</div>
                <div className="text-[10px] text-neutral-400">{isEn ? 'Tracks' : 'Parça'}</div>
              </div>
              <div className="rounded-xl border border-white/8 bg-white/[0.03] py-2">
                <div className="text-base font-extrabold text-[#ff5500]">{totalPlays.toLocaleString()}</div>
                <div className="text-[10px] text-neutral-400">{isEn ? 'Plays' : 'Dinlenme'}</div>
              </div>
              <div className="rounded-xl border border-white/8 bg-white/[0.03] py-2">
                <div className="text-base font-extrabold text-white">{totalLikes.toLocaleString()}</div>
                <div className="text-[10px] text-neutral-400">{isEn ? 'Likes' : 'Beğeni'}</div>
              </div>
            </div>
          </div>

          {/* Top 3 Showcase */}
          {top3.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-bold tracking-wider text-neutral-400 uppercase">
                {isEn ? 'Top 3 Tracks' : 'En Çok Dinlenen 3 Parça'}
              </div>
              {top3.map((tr) => (
                <div
                  key={tr.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold">{tr.title}</div>
                    <div className="text-[11px] text-neutral-400">{tr.genre} · {tr.plays.toLocaleString()} {isEn ? 'plays' : 'dinlenme'}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPlayTrack(tr)}
                    className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Support Links (%0 commission) */}
          {supportItems.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-emerald-400 uppercase">
                <Heart className="h-3.5 w-3.5" />
                {isEn ? 'Direct Artist Support (0% Commission)' : 'Sanatçıyı Doğrudan Destekle (%0 Komisyon)'}
              </div>
              <div className="flex flex-wrap gap-2">
                {supportItems.map((s) => (
                  <a
                    key={s.label + s.url}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                  >
                    {s.label}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button
              type="button"
              onClick={copyLinkInBio}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#ff5500] px-3 py-2.5 text-xs font-bold text-white hover:bg-[#ff6a1a]"
            >
              {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedLink ? (isEn ? 'Copied!' : 'Kopyalandı!') : 'Link-in-Bio'}
            </button>
            <button
              type="button"
              onClick={copyPressKitText}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-3 py-2.5 text-xs font-semibold hover:bg-white/10"
            >
              {copiedBio ? <Check className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
              {copiedBio ? (isEn ? 'Copied!' : 'Kopyalandı!') : (isEn ? 'Copy Press Bio' : 'Basın Metni')}
            </button>
            <button
              type="button"
              onClick={downloadEpkCard}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-3 py-2.5 text-xs font-semibold hover:bg-white/10"
            >
              <Download className="h-3.5 w-3.5" />
              {isEn ? 'EPK Card PNG' : 'EPK Kartı PNG'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
