import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Circle, Compass, Mic, Rocket, Sparkles } from 'lucide-react';
import type { AppLang } from '../lib/i18n';

interface ArtistRoadmapCardProps {
  darkMode: boolean;
  lang?: AppLang;
  hasProfile: boolean;
  uploadedCount: number;
  approvedCount: number;
  hasReposted: boolean;
  onOpenProfile: () => void;
  onOpenUpload: () => void;
  onOpenCollab: () => void;
  onOpenOpenMic: () => void;
}

export function ArtistRoadmapCard({
  darkMode,
  lang = 'tr',
  hasProfile,
  uploadedCount,
  approvedCount,
  hasReposted,
  onOpenProfile,
  onOpenUpload,
  onOpenCollab,
  onOpenOpenMic,
}: ArtistRoadmapCardProps) {
  const isEn = lang === 'en';
  const [tipsOpen, setTipsOpen] = useState(false);

  const steps = [
    {
      id: 'profile',
      done: hasProfile,
      title: isEn ? 'Complete your artist profile & bio' : 'Sanatçı profilini ve biyografini tamamla',
      cta: isEn ? 'Edit Profile' : 'Profili Aç',
      onClick: onOpenProfile,
    },
    {
      id: 'upload',
      done: uploadedCount >= 1,
      title: isEn ? 'Publish your first original track for free' : 'İlk şarkını ücretsiz yayınla',
      cta: isEn ? 'Upload Track' : 'Şarkı Yükle',
      onClick: onOpenUpload,
    },
    {
      id: 'community',
      done: hasReposted,
      title: isEn
        ? 'Support a fellow artist (Repost or join Collab / Open Mic)'
        : 'Bir sanatçıya destek ol (Tekrar Paylaş veya Collab / Açık Sahne)',
      cta: isEn ? 'Open Mic' : 'Açık Sahne',
      onClick: onOpenOpenMic,
    },
    {
      id: 'verified',
      done: approvedCount >= 10,
      title: isEn
        ? `Earn the Silver Verified Badge (${Math.min(approvedCount, 10)}/10 approved tracks)`
        : `Gümüş Doğrulanmış Rozet kazan (${Math.min(approvedCount, 10)}/10 onaylı şarkı)`,
      cta: isEn ? 'Collab Board' : 'Collab Panosu',
      onClick: onOpenCollab,
    },
  ];

  const completedCount = steps.filter((s) => s.done).length;
  const pct = Math.round((completedCount / steps.length) * 100);
  const borderCls = darkMode ? 'border-white/10' : 'border-neutral-200';
  const cardCls = darkMode
    ? 'oz-glass-card rounded-2xl text-neutral-100'
    : 'rounded-2xl border-neutral-200 bg-white text-neutral-900 shadow-sm';

  return (
    <div className={`border p-5 space-y-4 ${cardCls}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ff5500]/15 text-[#ff5500]">
            <Rocket className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-extrabold tracking-tight">
              {isEn ? 'Emerging Artist Launchpad' : 'Yeni Sanatçı Başlangıç Rehberi'}
            </h2>
            <p className="text-[11px] text-neutral-400">
              {isEn
                ? 'Step-by-step roadmap to get your music heard and build your first fanbase'
                : 'Sesini duyurmak ve ilk dinleyici kitleni kazanmak için adım adım yol haritası'}
            </p>
          </div>
        </div>
        <span className="rounded-full border border-[#ff5500]/40 bg-[#ff5500]/15 px-3 py-1 text-xs font-bold tabular-nums text-[#ff5500]">
          {isEn ? `${pct}%` : `%${pct}`} · {completedCount}/{steps.length}
        </span>
      </div>

      {/* İlerleme Çubuğu */}
      <div className={`h-2 w-full overflow-hidden rounded-full ${darkMode ? 'bg-white/10' : 'bg-neutral-200'}`}>
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#ff5500] to-[#ff8533] transition-all duration-500"
          style={{ width: `${Math.max(8, pct)}%` }}
        />
      </div>

      {/* Görev Listesi */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {steps.map((step) => (
          <div
            key={step.id}
            className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
              step.done
                ? darkMode
                  ? 'border-emerald-500/30 bg-emerald-500/[0.07]'
                  : 'border-emerald-200 bg-emerald-50/70'
                : darkMode
                  ? 'border-white/10 bg-white/[0.03]'
                  : 'border-neutral-200 bg-neutral-50'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2">
              {step.done ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <Circle className="h-4 w-4 shrink-0 text-neutral-500" />
              )}
              <span className={`truncate font-medium ${step.done ? 'line-through opacity-75' : ''}`}>
                {step.title}
              </span>
            </div>
            {!step.done && (
              <button
                type="button"
                onClick={step.onClick}
                className="shrink-0 cursor-pointer rounded-full border border-[#ff5500]/50 bg-[#ff5500]/10 px-2.5 py-1 text-[10px] font-bold text-[#ff5500] hover:bg-[#ff5500]/20"
              >
                {step.cta}
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Açılır/Kapanır Evde Kayıt & Büyüme İpuçları */}
      <div className={`border-t pt-3 ${borderCls}`}>
        <button
          type="button"
          onClick={() => setTipsOpen((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between text-xs font-bold text-[#ff5500]"
        >
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" />
            {isEn
              ? 'Home Recording & First 1,000 Plays Tips'
              : 'Evde Temiz Vokal Kaydı & İlk 1.000 Dinlenme İpuçları'}
          </span>
          {tipsOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {tipsOpen && (
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-xs">
            <div className={`rounded-xl border p-3 space-y-1 ${borderCls}`}>
              <div className="inline-flex items-center gap-1 font-bold text-[#ff5500]">
                <Mic className="h-3.5 w-3.5" /> {isEn ? 'Clean Home Vocals' : 'Temiz Ev Kaydı'}
              </div>
              <p className="text-[11px] leading-relaxed text-neutral-400">
                {isEn
                  ? 'Record facing a closet or curtains to reduce room echo, keep 15cm from the mic, and wear headphones while recording.'
                  : 'Oda yankısını azaltmak için perde veya gardırop önünde kayıt al, mikrofona 15 cm mesafe bırak ve mutlaka kulaklıkla oku.'}
              </p>
            </div>
            <div className={`rounded-xl border p-3 space-y-1 ${borderCls}`}>
              <div className="inline-flex items-center gap-1 font-bold text-[#ff5500]">
                <Compass className="h-3.5 w-3.5" /> {isEn ? 'Add Synced Lyrics' : 'Zamanlı Söz Ekle'}
              </div>
              <p className="text-[11px] leading-relaxed text-neutral-400">
                {isEn
                  ? 'Tracks with synced lyrics get shared 3x more via Lyric Quote & Instagram Story cards.'
                  : 'Zamanlı söz eklenen parçalar Söz Kartı ve Instagram Story ile 3 kat daha fazla paylaşılıyor.'}
              </p>
            </div>
            <div className={`rounded-xl border p-3 space-y-1 ${borderCls}`}>
              <div className="inline-flex items-center gap-1 font-bold text-[#ff5500]">
                <Rocket className="h-3.5 w-3.5" /> {isEn ? 'Link-in-Bio & Open Mic' : 'Profil Linki & Açık Sahne'}
              </div>
              <p className="text-[11px] leading-relaxed text-neutral-400">
                {isEn
                  ? 'Put your ozsound.com/?artist=... link in your Instagram bio and join the Weekly Open Mic to get featured.'
                  : 'Profil linkini Instagram biyografine ekle ve Haftalık Açık Sahne’ye katılarak yeni dinleyicilerin önüne çık.'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
