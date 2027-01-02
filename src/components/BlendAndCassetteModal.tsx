import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Disc,
  Download,
  Gift,
  ListPlus,
  Play,
  RefreshCw,
  Sparkles,
  Users,
} from 'lucide-react';
import type { DigitalCassette, Track } from '../types/music';
import type { AppLang } from '../lib/i18n';

interface BlendProfileLite {
  uid: string;
  displayName: string;
  tasteProfile?: { topGenres?: string[] };
}

interface BlendAndCassetteModalProps {
  tracks: Track[];
  publicProfiles: BlendProfileLite[];
  myDisplayName: string;
  myLikedTrackIds: string[];
  darkMode: boolean;
  lang: AppLang;
  initialCassette?: DigitalCassette | null;
  onPlayTrack: (track: Track) => void;
  onPlayList: (tracks: Track[]) => void;
  onSaveAsPlaylist: (name: string, trackIds: string[]) => void;
  onBack: () => void;
}

const SHELL_COLORS: Record<DigitalCassette['shellColor'], { label: string; bg: string; stripe: string }> = {
  obsidian: { label: 'Obsidyen', bg: '#16161B', stripe: '#FF5500' },
  orange: { label: 'Turuncu', bg: '#3A1808', stripe: '#FF6B1A' },
  crimson: { label: 'Kızıl', bg: '#2F0C16', stripe: '#E11D48' },
  emerald: { label: 'Zümrüt', bg: '#0A261D', stripe: '#10B981' },
  gold: { label: 'Altın', bg: '#292008', stripe: '#EAB308' },
};

export const BlendAndCassetteModal: React.FC<BlendAndCassetteModalProps> = ({
  tracks,
  publicProfiles,
  myDisplayName,
  myLikedTrackIds,
  darkMode,
  lang,
  initialCassette = null,
  onPlayTrack,
  onPlayList,
  onSaveAsPlaylist,
  onBack,
}) => {
  const isEn = lang === 'en';
  const [subTab, setSubTab] = useState<'blend' | 'cassette'>(initialCassette ? 'cassette' : 'blend');

  // --- BLEND STATE ---
  const friendCandidates = useMemo(() => {
    const cleaned = publicProfiles.filter(
      (p) => p.displayName && p.displayName.toLowerCase() !== myDisplayName.toLowerCase()
    );
    return cleaned.slice(0, 12);
  }, [publicProfiles, myDisplayName]);

  const [selectedFriendUid, setSelectedFriendUid] = useState<string>(friendCandidates[0]?.uid || '');
  const [savedBlend, setSavedBlend] = useState(false);

  const selectedFriend = friendCandidates.find((f) => f.uid === selectedFriendUid) || friendCandidates[0] || null;

  const blendTracks = useMemo(() => {
    const eligible = tracks.filter((t) => !t.isUnlistedDemo);
    const myFavs = eligible.filter((t) => myLikedTrackIds.includes(t.id));
    const friendGenres = new Set(
      (selectedFriend?.tasteProfile?.topGenres || []).map((g: string) => g.toLowerCase())
    );
    const friendFavs = eligible.filter((t) => friendGenres.has(t.genre.toLowerCase()));

    const poolA = myFavs.length >= 3 ? myFavs : eligible.slice(0, 6);
    const poolB = friendFavs.length >= 3 ? friendFavs : eligible.slice(6, 12);

    const out: { track: Track; owner: 'me' | 'friend' | 'both' }[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < 6; i++) {
      const a = poolA[i];
      if (a && !seen.has(a.id)) {
        seen.add(a.id);
        const both = poolB.some((x) => x.id === a.id);
        out.push({ track: a, owner: both ? 'both' : 'me' });
      }
      const b = poolB[i];
      if (b && !seen.has(b.id)) {
        seen.add(b.id);
        out.push({ track: b, owner: 'friend' });
      }
    }
    return out.slice(0, 12);
  }, [tracks, myLikedTrackIds, selectedFriend]);

  // --- CASSETTE STATE ---
  const [tapeTitle, setTapeTitle] = useState(initialCassette?.title || (isEn ? 'Late Night Indie Tape' : 'Gece Sürüşü Kaseti'));
  const [tapeNote, setTapeNote] = useState(initialCassette?.note || (isEn ? 'Handpicked tracks for you.' : 'Senin için özenle seçilmiş parçalar.'));
  const [shellColor, setShellColor] = useState<DigitalCassette['shellColor']>(initialCassette?.shellColor || 'obsidian');
  const [selectedIds, setSelectedIds] = useState<string[]>(
    initialCassette?.trackIds || tracks.filter((t) => !t.isUnlistedDemo).slice(0, 6).map((t) => t.id)
  );
  const [tapeSide, setTapeSide] = useState<'A' | 'B'>('A');
  const [copiedTape, setCopiedTape] = useState(false);

  const selectedTapeTracks = useMemo(
    () => selectedIds.map((id) => tracks.find((t) => t.id === id)).filter((t): t is Track => Boolean(t)),
    [selectedIds, tracks]
  );
  const mid = Math.ceil(selectedTapeTracks.length / 2);
  const sideATracks = selectedTapeTracks.slice(0, mid);
  const sideBTracks = selectedTapeTracks.slice(mid);
  const shownSideTracks = tapeSide === 'A' ? sideATracks : sideBTracks;

  const toggleTapeTrack = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 10 ? [...prev, id] : prev
    );
  };

  const handleCopyTapeLink = async () => {
    const payload = {
      t: tapeTitle.slice(0, 50),
      f: (myDisplayName || 'OzSound').slice(0, 40),
      n: tapeNote.slice(0, 120),
      c: shellColor,
      ids: selectedIds.slice(0, 10),
    };
    try {
      const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
      const url = `${window.location.origin}${window.location.pathname}?mixtape=${encodeURIComponent(encoded)}`;
      await navigator.clipboard.writeText(url);
      setCopiedTape(true);
      window.setTimeout(() => setCopiedTape(false), 2200);
    } catch {
      // ignore
    }
  };

  const handleDownloadCassettePng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const sh = SHELL_COLORS[shellColor];

    ctx.fillStyle = '#0B0B0D';
    ctx.fillRect(0, 0, 1080, 1080);

    // Cassette shell
    ctx.fillStyle = sh.bg;
    ctx.fillRect(90, 180, 900, 560);
    ctx.strokeStyle = sh.stripe;
    ctx.lineWidth = 4;
    ctx.strokeRect(90, 180, 900, 560);

    // Inner label
    ctx.fillStyle = '#EFECE6';
    ctx.fillRect(150, 235, 780, 240);
    ctx.fillStyle = sh.stripe;
    ctx.fillRect(150, 235, 780, 32);

    ctx.fillStyle = '#111114';
    ctx.font = '900 44px "Segoe UI", sans-serif';
    ctx.fillText(tapeTitle.slice(0, 28), 185, 330);
    ctx.fillStyle = '#44444E';
    ctx.font = '600 24px "Segoe UI", sans-serif';
    ctx.fillText(`${tapeNote.slice(0, 52)}`, 185, 385);
    ctx.fillStyle = sh.stripe;
    ctx.font = '800 22px "Segoe UI", sans-serif';
    ctx.fillText(`SIDE A (${sideATracks.length}) · SIDE B (${sideBTracks.length}) · OZSOUND MIXTAPE`, 185, 445);

    // Reels
    [350, 730].forEach((rx) => {
      ctx.beginPath();
      ctx.arc(rx, 585, 68, 0, Math.PI * 2);
      ctx.fillStyle = '#0B0B0D';
      ctx.fill();
      ctx.strokeStyle = '#383842';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rx, 585, 22, 0, Math.PI * 2);
      ctx.fillStyle = sh.stripe;
      ctx.fill();
    });

    // Tracklist footer
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 24px "Segoe UI", sans-serif';
    ctx.fillText(
      selectedTapeTracks
        .slice(0, 4)
        .map((t, i) => `${i + 1}. ${t.title}`)
        .join('   ·   '),
      90,
      835
    );
    ctx.fillStyle = '#9A9AA8';
    ctx.font = '600 22px "Segoe UI", sans-serif';
    ctx.fillText(`ozsound.com  ·  ${myDisplayName || 'OzSound'}`, 90, 910);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `ozsound-mixtape-${tapeTitle.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}.png`;
    a.click();
  };

  const cardCls = darkMode
    ? 'border-[#242429] bg-[#131316] text-neutral-100'
    : 'border-neutral-200 bg-white text-neutral-900 shadow-sm';

  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/[0.04] hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-lg font-extrabold">
              {isEn ? 'Friend Blend & Digital Gift Cassette' : 'Ortak Mix (Blend) & Dijital Hediye Kaset'}
            </h1>
            <p className="text-xs text-neutral-400">
              {isEn
                ? 'Blend tastes with a friend or craft a custom A/B-side gift tape.'
                : 'Arkadaşınla ortak çalma listesi oluştur veya A/B yüzlü dijital kaset hediye et.'}
            </p>
          </div>
        </div>
        <div className="flex rounded-full border border-white/10 bg-white/[0.04] p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setSubTab('blend')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 transition ${
              subTab === 'blend' ? 'bg-[#ff5500] text-white' : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            {isEn ? 'Friend Blend' : 'Ortak Mix'}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('cassette')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 transition ${
              subTab === 'cassette' ? 'bg-[#ff5500] text-white' : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Gift className="h-3.5 w-3.5" />
            {isEn ? 'Gift Cassette' : 'Dijital Kaset'}
          </button>
        </div>
      </div>

      {subTab === 'blend' ? (
        <div className={`space-y-4 rounded-3xl border p-5 ${cardCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold tracking-wider text-[#ff5500] uppercase">
                {isEn ? 'SHARED TASTE MIX' : 'ORTAK MÜZİK ZEVKİ'}
              </div>
              <h2 className="text-base font-extrabold">
                {myDisplayName || (isEn ? 'You' : 'Sen')} × {selectedFriend?.displayName || 'OzSound Topluluğu'}
              </h2>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onPlayList(blendTracks.map((x) => x.track))}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#ff5500] px-4 py-2 text-xs font-bold text-white hover:bg-[#ff6a1a]"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                {isEn ? 'Play Blend' : "Blend'i Oynat"}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveAsPlaylist(
                    `Blend: ${myDisplayName || 'Ben'} × ${selectedFriend?.displayName || 'OzSound'}`,
                    blendTracks.map((x) => x.track.id)
                  );
                  setSavedBlend(true);
                  window.setTimeout(() => setSavedBlend(false), 2200);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold hover:bg-white/10"
              >
                {savedBlend ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <ListPlus className="h-3.5 w-3.5" />}
                {savedBlend ? (isEn ? 'Saved!' : 'Kaydedildi!') : (isEn ? 'Save Playlist' : 'Listeye Kaydet')}
              </button>
            </div>
          </div>

          {friendCandidates.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {friendCandidates.map((f) => (
                <button
                  key={f.uid}
                  type="button"
                  onClick={() => setSelectedFriendUid(f.uid)}
                  className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    selectedFriend?.uid === f.uid
                      ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff7a33]'
                      : 'border-white/10 bg-white/[0.04] text-neutral-300'
                  }`}
                >
                  {f.displayName}
                </button>
              ))}
            </div>
          )}

          {blendTracks[0] && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#ff5500]/30 bg-[#ff5500]/10 p-3.5">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#ff7a33]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {isEn ? 'SHARED TRACK OF THE WEEK' : 'HAFTANIN ORTAK ŞARKISI'}
                </div>
                <div className="truncate text-sm font-extrabold">{blendTracks[0].track.title}</div>
                <div className="text-xs text-neutral-400">{blendTracks[0].track.artist}</div>
              </div>
              <button
                type="button"
                onClick={() => onPlayTrack(blendTracks[0].track)}
                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white"
              >
                <Play className="h-4 w-4 fill-current" />
              </button>
            </div>
          )}

          <div className="space-y-1.5">
            {blendTracks.map((item, idx) => (
              <div
                key={item.track.id}
                onClick={() => onPlayTrack(item.track)}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/[0.025] px-3.5 py-2.5 transition hover:bg-white/[0.06]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="w-5 text-xs font-bold text-neutral-500">{idx + 1}</span>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold">{item.track.title}</div>
                    <div className="truncate text-[11px] text-neutral-400">{item.track.artist}</div>
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 text-[10px] font-bold text-neutral-300">
                  {item.owner === 'both'
                    ? isEn
                      ? 'Both'
                      : 'Ortak'
                    : item.owner === 'me'
                      ? myDisplayName || (isEn ? 'You' : 'Sen')
                      : selectedFriend?.displayName || 'OzSound'}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className={`space-y-5 rounded-3xl border p-5 ${cardCls}`}>
          {/* Animated Matte Cassette Visual */}
          <div
            className="relative mx-auto max-w-md rounded-3xl border-2 p-5 shadow-2xl transition"
            style={{
              backgroundColor: SHELL_COLORS[shellColor].bg,
              borderColor: SHELL_COLORS[shellColor].stripe,
            }}
          >
            <div className="rounded-xl bg-[#efece6] p-3.5 text-neutral-900">
              <div
                className="mb-2 h-2 w-full rounded-full"
                style={{ backgroundColor: SHELL_COLORS[shellColor].stripe }}
              />
              <div className="flex items-center justify-between gap-2">
                <div className="truncate text-base font-black">{tapeTitle || 'OzSound Mixtape'}</div>
                <span className="rounded bg-neutral-900 px-2 py-0.5 text-[10px] font-black text-white">
                  {tapeSide} {isEn ? 'SIDE' : 'YÜZÜ'}
                </span>
              </div>
              <p className="mt-0.5 truncate text-[11px] font-medium text-neutral-600">{tapeNote}</p>
            </div>

            <div className="mt-4 flex items-center justify-around rounded-2xl bg-black/50 py-3">
              <Disc className="h-11 w-11 animate-spin text-neutral-400" style={{ animationDuration: '4s' }} />
              <button
                type="button"
                onClick={() => setTapeSide((s) => (s === 'A' ? 'B' : 'A'))}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold text-white hover:bg-white/20"
              >
                <RefreshCw className="h-3 w-3" />
                {isEn ? `Flip to Side ${tapeSide === 'A' ? 'B' : 'A'}` : `${tapeSide === 'A' ? 'B' : 'A'} Yüzünü Çevir`}
              </button>
              <Disc className="h-11 w-11 animate-spin text-neutral-400" style={{ animationDuration: '4s' }} />
            </div>
          </div>

          {/* Shell color + inputs */}
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={tapeTitle}
              maxLength={45}
              onChange={(e) => setTapeTitle(e.target.value)}
              placeholder={isEn ? 'Cassette title...' : 'Kaset başlığı...'}
              className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs text-white focus:border-[#ff5500] focus:outline-none"
            />
            <input
              type="text"
              value={tapeNote}
              maxLength={100}
              onChange={(e) => setTapeNote(e.target.value)}
              placeholder={isEn ? 'Personal gift note...' : 'Hediye notun...'}
              className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs text-white focus:border-[#ff5500] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(Object.keys(SHELL_COLORS) as DigitalCassette['shellColor'][]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setShellColor(c)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                  shellColor === c ? 'border-white text-white' : 'border-white/10 text-neutral-400'
                }`}
              >
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: SHELL_COLORS[c].stripe }} />
                {SHELL_COLORS[c].label}
              </button>
            ))}
          </div>

          {/* Active Side Tracks */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-neutral-400">
              <span>{tapeSide === 'A' ? (isEn ? 'SIDE A TRACKS' : 'A YÜZÜ PARÇALARI') : (isEn ? 'SIDE B TRACKS' : 'B YÜZÜ PARÇALARI')}</span>
              <button
                type="button"
                onClick={() => onPlayList(shownSideTracks)}
                className="cursor-pointer text-[#ff5500] hover:underline"
              >
                {isEn ? 'Play Side' : 'Bu Yüzü Çal'}
              </button>
            </div>
            {shownSideTracks.map((tr, i) => (
              <div
                key={tr.id}
                onClick={() => onPlayTrack(tr)}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2 text-xs hover:bg-white/[0.07]"
              >
                <span className="truncate font-semibold">{i + 1}. {tr.title} — <span className="text-neutral-400">{tr.artist}</span></span>
                <Play className="h-3.5 w-3.5 shrink-0 text-[#ff5500]" />
              </div>
            ))}
          </div>

          {/* Quick Track Picker */}
          <details className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
            <summary className="cursor-pointer text-xs font-bold text-neutral-300">
              {isEn ? `Select Tracks (${selectedIds.length}/10)` : `Kaset Parçalarını Seç (${selectedIds.length}/10)`}
            </summary>
            <div className="mt-2.5 grid max-h-44 gap-1.5 overflow-y-auto sm:grid-cols-2">
              {tracks
                .filter((t) => !t.isUnlistedDemo)
                .slice(0, 24)
                .map((tr) => {
                  const active = selectedIds.includes(tr.id);
                  return (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() => toggleTapeTrack(tr.id)}
                      className={`flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-[11px] ${
                        active
                          ? 'border-[#ff5500] bg-[#ff5500]/15 text-white'
                          : 'border-white/8 bg-white/[0.03] text-neutral-400'
                      }`}
                    >
                      <span className="truncate">{tr.title}</span>
                      {active && <Check className="h-3 w-3 shrink-0 text-[#ff5500]" />}
                    </button>
                  );
                })}
            </div>
          </details>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopyTapeLink}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#ff5500] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#ff6a1a]"
            >
              {copiedTape ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copiedTape ? (isEn ? 'Gift Link Copied!' : 'Hediye Linki Kopyalandı!') : (isEn ? 'Copy Gift Tape Link' : 'Hediye Kaset Linkini Kopyala')}
            </button>
            <button
              type="button"
              onClick={handleDownloadCassettePng}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-4 py-2.5 text-xs font-semibold hover:bg-white/10"
            >
              <Download className="h-4 w-4" />
              {isEn ? 'Cassette PNG' : 'Kaset Kartı PNG'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
