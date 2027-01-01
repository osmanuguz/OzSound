import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  ChevronLeft,
  ChevronRight,
  Clock,
  Disc3,
  Download,
  Heart,
  Play,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import type { EarlyDiscovererBadge, Playlist, Track } from '../types/music';
import type { AppLang } from '../lib/i18n';

interface MusicDnaPageProps {
  userName: string;
  tracks: Track[];
  recentlyPlayedIds: string[];
  followedArtists: string[];
  playlists: Playlist[];
  earlyBadges: EarlyDiscovererBadge[];
  darkMode: boolean;
  lang: AppLang;
  onPlayTrack: (track: Track) => void;
  onSelectArtist: (artist: string) => void;
  onBack?: () => void;
}

export const MusicDnaPage: React.FC<MusicDnaPageProps> = ({
  userName,
  tracks,
  recentlyPlayedIds,
  followedArtists,
  playlists,
  earlyBadges,
  darkMode,
  lang,
  onPlayTrack,
  onSelectArtist,
  onBack,
}) => {
  const isEn = lang === 'en';
  const [slideIdx, setSlideIdx] = useState(0);
  const [exporting, setExporting] = useState(false);

  const dna = useMemo(() => {
    const liked = tracks.filter((t) => t.likedByMe);
    const recent = recentlyPlayedIds
      .map((id) => tracks.find((t) => t.id === id))
      .filter((t): t is Track => Boolean(t));
    const sample = recent.length > 0 ? [...recent, ...liked] : liked.length > 0 ? liked : tracks.slice(0, 6);

    const genreMap = new Map<string, number>();
    const artistMap = new Map<string, number>();
    let totalSec = 0;

    for (const tr of sample) {
      genreMap.set(tr.genre, (genreMap.get(tr.genre) || 0) + 1);
      artistMap.set(tr.artist, (artistMap.get(tr.artist) || 0) + 1);
      totalSec += tr.durationSec || 180;
    }

    const totalHits = Math.max(1, sample.length);
    const topGenres = Array.from(genreMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([genre, count]) => ({
        genre,
        count,
        pct: Math.max(8, Math.round((count / totalHits) * 100)),
      }));

    const topArtistEntry = Array.from(artistMap.entries()).sort((a, b) => b[1] - a[1])[0];
    const topArtist = topArtistEntry?.[0] || tracks[0]?.artist || 'OzSound';
    const favoriteTrack = liked[0] || recent[0] || tracks[0] || null;
    const listeningMinutes = Math.max(12, Math.round((totalSec * 1.4) / 60));

    // Dinleyici karakteri
    const primaryGenre = topGenres[0]?.genre || 'Indie / Alternatif';
    let personaTitle = isEn ? 'Independent Curator' : 'Bağımsız Küratör';
    let personaDesc = isEn
      ? 'You dig past mainstream charts to find raw, original artists.'
      : 'Ana akımın ötesine geçip özgün bağımsız sanatçıları keşfediyorsun.';

    if (earlyBadges.length >= 2) {
      personaTitle = isEn ? 'Early Trendsetter' : 'Erken Keşifçi';
      personaDesc = isEn
        ? `You discovered ${earlyBadges.length} tracks before they passed 50 plays.`
        : `${earlyBadges.length} parçayı daha ilk 50 dinlenmede yakaladın.`;
    } else if (/Lo-Fi|Elektronik|Indie|R&B/i.test(primaryGenre)) {
      personaTitle = isEn ? 'Midnight Cruiser' : 'Gece Sürüşçüsü';
      personaDesc = isEn
        ? 'Atmospheric synths, late-night beats and deep focus vibes define your sound.'
        : 'Atmosferik tınılar, gece beatleri ve derin odaklanma ritimleri senin imzan.';
    } else if (/Akustik|Halk|Anadolu|Caz|Klasik/i.test(primaryGenre)) {
      personaTitle = isEn ? 'Acoustic Soul' : 'Akustik Ruh';
      personaDesc = isEn
        ? 'Warm instruments, honest vocals and timeless melodies lead your playlists.'
        : 'Sıcak enstrümanlar, samimi vokaller ve zamansız melodiler listene yön veriyor.';
    } else if (/Rap|Pop|Rock/i.test(primaryGenre)) {
      personaTitle = isEn ? 'High-Voltage Listener' : 'Enerji Kaynağı';
      personaDesc = isEn
        ? 'Bold rhythms, sharp hooks and high-energy anthems keep your queue moving.'
        : 'Güçlü ritimler, akılda kalan nakaratlar ve yüksek enerji kuyruğunu hiç düşürmüyor.';
    }

    return {
      likedCount: liked.length,
      recentCount: recent.length,
      listeningMinutes,
      topGenres,
      topArtist,
      favoriteTrack,
      personaTitle,
      personaDesc,
    };
  }, [tracks, recentlyPlayedIds, earlyBadges.length, isEn]);

  const handleDownloadStoryCard = () => {
    setExporting(true);
    try {
      const w = 1080;
      const h = 1920;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Mat koyu zemin + stüdyo turuncu parıltı
      ctx.fillStyle = '#0B0B0D';
      ctx.fillRect(0, 0, w, h);

      const glow = ctx.createRadialGradient(240, 280, 30, 240, 280, 820);
      glow.addColorStop(0, 'rgba(255, 85, 0, 0.34)');
      glow.addColorStop(1, 'rgba(11, 11, 13, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Çerçeve
      ctx.strokeStyle = '#242429';
      ctx.lineWidth = 3;
      ctx.strokeRect(56, 56, w - 112, h - 112);

      // Üst etiket
      ctx.fillStyle = '#FF5500';
      ctx.font = '800 34px system-ui, -apple-system, sans-serif';
      ctx.fillText('OZSOUND · MÜZİK DNA', 104, 152);

      ctx.fillStyle = '#A1A1AA';
      ctx.font = '600 32px system-ui, -apple-system, sans-serif';
      ctx.fillText(userName || 'OzSound Dinleyicisi', 104, 210);

      // Karakter başlığı
      ctx.fillStyle = '#F5F5F5';
      ctx.font = '900 84px system-ui, -apple-system, sans-serif';
      ctx.fillText(dna.personaTitle, 104, 340);

      // İstatistik kutuları
      const stats = [
        { k: isEn ? 'MINUTES' : 'DAKİKA', v: `${dna.listeningMinutes}` },
        { k: isEn ? 'LIKES' : 'BEĞENİ', v: `${dna.likedCount}` },
        { k: isEn ? 'EARLY 50' : 'İLK 50 ROZET', v: `${earlyBadges.length}` },
      ];
      stats.forEach((st, idx) => {
        const bx = 104 + idx * 298;
        const by = 430;
        ctx.fillStyle = '#131316';
        ctx.fillRect(bx, by, 274, 180);
        ctx.strokeStyle = '#242429';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, 274, 180);

        ctx.fillStyle = '#FF5500';
        ctx.font = '900 62px system-ui, -apple-system, sans-serif';
        ctx.fillText(st.v, bx + 28, by + 98);

        ctx.fillStyle = '#A1A1AA';
        ctx.font = '700 22px system-ui, -apple-system, sans-serif';
        ctx.fillText(st.k, bx + 28, by + 146);
      });

      // En çok dinlenen türler
      ctx.fillStyle = '#A1A1AA';
      ctx.font = '800 26px system-ui, -apple-system, sans-serif';
      ctx.fillText(isEn ? 'TOP GENRES' : 'EN ÇOK DİNLENEN TÜRLER', 104, 710);

      dna.topGenres.forEach((g, idx) => {
        const gy = 760 + idx * 125;
        ctx.fillStyle = '#F5F5F5';
        ctx.font = '700 34px system-ui, -apple-system, sans-serif';
        ctx.fillText(g.genre, 104, gy + 32);

        ctx.fillStyle = '#FF5500';
        ctx.font = '800 32px system-ui, -apple-system, sans-serif';
        ctx.fillText(`%${g.pct}`, w - 190, gy + 32);

        ctx.fillStyle = '#1E1E22';
        ctx.fillRect(104, gy + 54, w - 208, 20);
        ctx.fillStyle = '#FF5500';
        ctx.fillRect(104, gy + 54, ((w - 208) * Math.min(100, g.pct)) / 100, 20);
      });

      // Favori sanatçı & şarkı kartı
      ctx.fillStyle = '#131316';
      ctx.fillRect(104, 1310, w - 208, 320);
      ctx.strokeStyle = '#242429';
      ctx.strokeRect(104, 1310, w - 208, 320);

      ctx.fillStyle = '#FF5500';
      ctx.font = '800 24px system-ui, -apple-system, sans-serif';
      ctx.fillText(isEn ? 'TOP ARTIST' : 'FAVORİ SANATÇIN', 148, 1378);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 50px system-ui, -apple-system, sans-serif';
      ctx.fillText(dna.topArtist.slice(0, 26), 148, 1444);

      if (dna.favoriteTrack) {
        ctx.fillStyle = '#A1A1AA';
        ctx.font = '700 24px system-ui, -apple-system, sans-serif';
        ctx.fillText(isEn ? 'SIGNATURE TRACK' : 'İMZA PARÇAN', 148, 1524);
        ctx.fillStyle = '#F5F5F5';
        ctx.font = '800 40px system-ui, -apple-system, sans-serif';
        ctx.fillText(dna.favoriteTrack.title.slice(0, 30), 148, 1580);
      }

      // Alt bilgi
      ctx.fillStyle = '#71717A';
      ctx.font = '700 28px system-ui, -apple-system, sans-serif';
      ctx.fillText('ozsound.com · Bağımsız Müziğin Açık Sahnesi', 104, h - 104);

      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `ozsound-muzik-dna-${new Date().toISOString().slice(0, 10)}.png`;
      a.click();
    } finally {
      setExporting(false);
    }
  };

  const cardCls = darkMode
    ? 'border-[#242429] bg-[#131316] text-neutral-100'
    : 'border-neutral-200 bg-white text-neutral-900';
  const subCls = darkMode
    ? 'border-[#242429] bg-[#0B0B0D]'
    : 'border-neutral-200 bg-neutral-50';
  const mutedCls = darkMode ? 'text-neutral-400' : 'text-neutral-500';

  const slides = [
    {
      eyebrow: isEn ? 'YOUR LISTENER PERSONA' : 'DİNLEYİCİ KARAKTERİN',
      title: dna.personaTitle,
      body: dna.personaDesc,
    },
    {
      eyebrow: isEn ? 'TOP GENRE DNA' : 'EN BASKIN TÜR DNA',
      title: dna.topGenres[0]?.genre || 'Indie / Alternatif',
      body: isEn
        ? `${dna.topGenres[0]?.pct || 100}% of your listening revolves around this sound.`
        : `Dinleme alışkanlığının %${dna.topGenres[0]?.pct || 100}'ı bu tını etrafında şekilleniyor.`,
    },
    {
      eyebrow: isEn ? 'MOST LOYAL ARTIST' : 'EN SADIK OLDUĞUN SANATÇI',
      title: dna.topArtist,
      body: isEn
        ? `Following ${followedArtists.length} artists across ${playlists.length} playlists.`
        : `${followedArtists.length} sanatçıyı takip ediyor, ${playlists.length} çalma listesi yönetiyorsun.`,
    },
    {
      eyebrow: isEn ? 'EARLY DISCOVERER SCORE' : 'ERKEN KEŞİF SKORUN',
      title: `${earlyBadges.length} ${isEn ? 'Early 50 Badges' : 'İlk 50 Rozeti'}`,
      body: isEn
        ? `${dna.listeningMinutes} estimated listening minutes and ${dna.likedCount} liked tracks on OzSound.`
        : `OzSound'da tahmini ${dna.listeningMinutes} dakika dinleme ve ${dna.likedCount} beğeni biriktirdin.`,
    },
  ];

  const activeSlide = slides[slideIdx];

  return (
    <section className="mx-auto max-w-4xl space-y-6 pb-8">
      {/* Başlık */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label={isEn ? 'Back' : 'Geri'}
              className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition ${
                darkMode
                  ? 'border-[#242429] bg-[#131316] text-neutral-300 hover:border-[#ff5500] hover:text-white'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:text-neutral-950'
              }`}
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#ff5500]/40 bg-[#ff5500]/15 text-[#ff5500]">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">
              {isEn ? 'Your OzSound Music DNA' : "OzSound Müzik DNA'n"}
            </h1>
            <p className={`text-xs ${mutedCls}`}>
              {isEn
                ? 'Instant listening recap & downloadable matte Story card'
                : 'Anlık dinleme özetin ve indirilebilir mat stüdyo Story kartın'}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={exporting}
          onClick={handleDownloadStoryCard}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#ff5500] px-4 py-2 text-xs font-bold text-white transition hover:brightness-110 disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          {exporting
            ? isEn
              ? 'Generating...'
              : 'Hazırlanıyor...'
            : isEn
              ? 'Download Story Card (PNG)'
              : 'Story Kartı İndir (PNG)'}
        </button>
      </div>

      {/* İnteraktif Slayt Kartı */}
      <div
        className={`relative overflow-hidden rounded-3xl border p-6 sm:p-8 ${cardCls}`}
        style={{
          background: darkMode
            ? 'radial-gradient(circle at 18% 18%, rgba(255,85,0,0.22), transparent 55%), #131316'
            : 'radial-gradient(circle at 18% 18%, rgba(255,85,0,0.12), transparent 55%), #FFFFFF',
        }}
      >
        <div className="mb-6 flex items-center justify-between gap-2">
          <div className="flex flex-1 gap-1.5">
            {slides.map((_, i) => (
              <button
                key={`dna-bar-${i}`}
                type="button"
                onClick={() => setSlideIdx(i)}
                aria-label={`Slide ${i + 1}`}
                className={`h-1.5 flex-1 cursor-pointer rounded-full transition ${
                  i === slideIdx
                    ? 'bg-[#ff5500]'
                    : darkMode
                      ? 'bg-[#242429] hover:bg-[#3F3F46]'
                      : 'bg-neutral-200 hover:bg-neutral-300'
                }`}
              />
            ))}
          </div>
          <div className="ml-3 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSlideIdx((i) => (i - 1 + slides.length) % slides.length)}
              aria-label="Önceki"
              className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border ${subCls}`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setSlideIdx((i) => (i + 1) % slides.length)}
              aria-label="Sonraki"
              className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border ${subCls}`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-2 py-4">
          <div className="text-[11px] font-extrabold uppercase tracking-widest text-[#ff5500]">
            {activeSlide.eyebrow}
          </div>
          <h2 className="text-3xl font-black tracking-tight sm:text-4xl">
            {activeSlide.title}
          </h2>
          <p className={`max-w-xl text-sm leading-relaxed ${mutedCls}`}>{activeSlide.body}</p>
        </div>
      </div>

      {/* İstatistik Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { icon: Clock, label: isEn ? 'Minutes' : 'Tahmini Dakika', val: dna.listeningMinutes },
          { icon: Heart, label: isEn ? 'Liked Tracks' : 'Beğenilen', val: dna.likedCount },
          { icon: UserCheck, label: isEn ? 'Following' : 'Takip Edilen', val: followedArtists.length },
          { icon: Award, label: isEn ? 'Early 50 Badges' : 'İlk 50 Rozet', val: earlyBadges.length },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className={`rounded-2xl border p-4 ${cardCls}`}>
              <Icon className="h-4 w-4 text-[#ff5500]" />
              <div className="mt-2 text-2xl font-black tabular-nums">{item.val}</div>
              <div className={`text-xs ${mutedCls}`}>{item.label}</div>
            </div>
          );
        })}
      </div>

      {/* Tür Dağılımı & Favori Parça */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className={`space-y-3 rounded-2xl border p-5 ${cardCls}`}>
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#ff5500]">
            {isEn ? 'Genre Breakdown' : 'Tür Dağılımın'}
          </div>
          {dna.topGenres.map((g) => (
            <div key={g.genre} className="space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>{g.genre}</span>
                <span className="tabular-nums text-[#ff5500]">%{g.pct}</span>
              </div>
              <div
                className={`h-2 w-full overflow-hidden rounded-full ${
                  darkMode ? 'bg-[#1E1E22]' : 'bg-neutral-200'
                }`}
              >
                <div
                  className="h-full rounded-full bg-[#ff5500]"
                  style={{ width: `${Math.min(100, g.pct)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 ${cardCls}`}>
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#ff5500]">
              {isEn ? 'Signature Artist & Track' : 'Favori Sanatçı & İmza Parça'}
            </div>
            <button
              type="button"
              onClick={() => onSelectArtist(dna.topArtist)}
              className="mt-2 block cursor-pointer text-left text-xl font-black hover:text-[#ff5500]"
            >
              {dna.topArtist}
            </button>
          </div>
          {dna.favoriteTrack && (
            <div className={`flex items-center gap-3 rounded-xl border p-3 ${subCls}`}>
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#242429] bg-[#131316]">
                {dna.favoriteTrack.coverImageUrl ? (
                  <img
                    src={dna.favoriteTrack.coverImageUrl}
                    alt={dna.favoriteTrack.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#ff5500]">
                    <Disc3 className="h-5 w-5" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold">{dna.favoriteTrack.title}</div>
                <div className={`truncate text-xs ${mutedCls}`}>{dna.favoriteTrack.artist}</div>
              </div>
              <button
                type="button"
                onClick={() => onPlayTrack(dna.favoriteTrack!)}
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white hover:brightness-110"
              >
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
