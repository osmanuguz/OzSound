import React, { useState } from 'react';
import { ArrowRight, ChevronLeft, Headphones, Radio, Sparkles, X } from 'lucide-react';
import type { AppLang } from '../lib/i18n';

interface WelcomeIntroModalProps {
  isOpen: boolean;
  darkMode: boolean;
  lang?: AppLang;
  onFinish: () => void;
}

const SLIDES_TR = [
  {
    badge: '01 / 03',
    icon: Sparkles,
    title: 'Yeni Başlayan Sanatçılara Açık Sahne',
    description:
      'OzSound; sesini duyurmak isteyen genç, bağımsız ve yeni başlayan sanatçıların önünü açmak için kuruldu. İlk şarkını ücretsiz yayınla, profilini oluştur ve gerçek dinleyicilere ulaş.',
    highlights: [
      'Ücretsiz MP3 / WAV Yayınlama & Keşfedilme',
      '10 Onaylı Şarkıda Gümüş Doğrulanmış Rozet',
      'Takipçi Kazanma, Tekrar Paylaşım & Konser Takvimi',
    ],
  },
  {
    badge: '02 / 03',
    icon: Headphones,
    title: 'Stüdyo Kalitesinde Dinleme & Üretim',
    description:
      'Tarayıcı içindeki OzSound DAW ile beat ve vokal kaydet, zamanlı şarkı sözleri ekle; dinleyicilerin 3D Atmos, 5-Bant EQ ve Sürüş Modu ile parçanı en net haliyle dinlesin.',
    highlights: [
      'Ücretsiz Web Stüdyo (Channel Rack, Piano Roll, Mikser)',
      'Senkronize Şarkı Sözleri & Söz Kartı Paylaşımı',
      '3D Atmos, 5-Bant Manuel EQ & Sürüş Modu',
    ],
  },
  {
    badge: '03 / 03',
    icon: Radio,
    title: 'Birlikte Üret, Birlikte Büyü',
    description:
      'Collab panosunda yeni vokalist ve prodüktörlerle tanış, Canlı Dinleme Odalarında ilk dinletini yap ve Instagram Story / QR kartlarıyla müziğini her yerde duyur.',
    highlights: [
      'Sanatçı İş Birliği Panosu (Collab)',
      'Canlı Dinleme Odası (Listening Party)',
      'Instagram Story, QR & Profil Linki Paylaşımı',
    ],
  },
];

const SLIDES_EN = [
  {
    badge: '01 / 03',
    icon: Sparkles,
    title: 'An Open Stage for Emerging Artists',
    description:
      'OzSound is built to empower new and independent artists who want their voice to be heard. Publish your first track for free, build your artist profile, and reach real listeners.',
    highlights: [
      'Free MP3 / WAV Publishing & Discovery',
      'Silver Verified Badge at 10 Approved Tracks',
      'Followers, Track Reposts & Live Show Calendar',
    ],
  },
  {
    badge: '02 / 03',
    icon: Headphones,
    title: 'Studio-Grade Creation & Listening',
    description:
      'Produce beats and record vocals right inside the built-in OzSound DAW, add synced lyrics, and let listeners enjoy your music in 3D Atmos, 5-Band EQ, and Car Mode.',
    highlights: [
      'Built-in Web DAW (Channel Rack, Piano Roll, Mixer)',
      'Synced Lyrics & Lyric Quote Cards',
      '3D Atmos, 5-Band Manual EQ & Car Mode',
    ],
  },
  {
    badge: '03 / 03',
    icon: Radio,
    title: 'Create Together, Grow Together',
    description:
      'Meet fellow vocalists and producers on the Collab Board, host your release party in Live Listening Rooms, and share Instagram Story & QR cards everywhere.',
    highlights: [
      'Emerging Artists Collab Board',
      'Live Listening Rooms (Listening Party)',
      'Instagram Story, QR & Link-in-Bio Sharing',
    ],
  },
];

export function WelcomeIntroModal({
  isOpen,
  darkMode,
  lang = 'tr',
  onFinish,
}: WelcomeIntroModalProps) {
  const [step, setStep] = useState(0);

  if (!isOpen) return null;

  const isEn = lang === 'en';
  const slides = isEn ? SLIDES_EN : SLIDES_TR;
  const slide = slides[step];
  const Icon = slide.icon;
  const isLast = step === slides.length - 1;
  const borderCls = darkMode ? 'border-white/10' : 'border-neutral-200';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Welcome to OzSound' : 'OzSound Tanıtım'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
    >
      <div
        className={`w-full max-w-lg overflow-hidden rounded-3xl border shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-2xl ${
          darkMode
            ? 'border-white/12 bg-[#121216]/92 text-neutral-100'
            : 'border-neutral-200 bg-white/95 text-neutral-900'
        }`}
      >
        {/* Üst Bar */}
        <div className={`flex items-center justify-between border-b px-6 py-4 ${borderCls}`}>
          <div className="flex items-center gap-2.5">
            <img
              src="./ozsound-icon.png"
              alt="OzSound"
              className="h-6 w-6 rounded-lg object-cover shadow-[0_0_12px_rgba(255,85,0,0.4)]"
            />
            <span className="text-sm font-extrabold tracking-tight">
              {isEn ? 'Welcome to OzSound' : 'OzSound’a Hoş Geldin'}
            </span>
          </div>
          <button
            type="button"
            onClick={onFinish}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1 text-xs transition ${
              darkMode
                ? 'border-white/10 bg-white/[0.05] text-neutral-300 hover:border-[#ff5500]/60 hover:text-white'
                : 'border-neutral-200 bg-neutral-100 text-neutral-700 hover:border-[#ff5500]'
            }`}
          >
            {isEn ? 'Skip' : 'Atla'} <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Slayt İçeriği */}
        <div className="space-y-5 p-6">
          <div className="flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#ff5500]/35 bg-[#ff5500]/15 text-[#ff5500]">
              <Icon className="h-5 w-5" />
            </div>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wider tabular-nums ${
                darkMode
                  ? 'border-white/10 bg-white/[0.05] text-neutral-400'
                  : 'border-neutral-200 bg-neutral-100 text-neutral-600'
              }`}
            >
              {slide.badge}
            </span>
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-extrabold tracking-tight">{slide.title}</h2>
            <p className="text-xs leading-relaxed text-neutral-400">{slide.description}</p>
          </div>

          <div className="space-y-2">
            {slide.highlights.map((item) => (
              <div
                key={item}
                className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs font-medium ${
                  darkMode ? 'border-white/10 bg-white/[0.04]' : 'border-neutral-200 bg-neutral-50'
                }`}
              >
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#ff5500] shadow-[0_0_8px_rgba(255,85,0,0.8)]" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Alt Kontroller */}
        <div className={`flex items-center justify-between border-t px-6 py-4 ${borderCls}`}>
          <div className="flex items-center gap-1.5">
            {slides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={isEn ? `Step ${idx + 1}` : `Adım ${idx + 1}`}
                onClick={() => setStep(idx)}
                className={`h-1.5 cursor-pointer rounded-full transition-all ${
                  idx === step ? 'w-6 bg-[#ff5500]' : darkMode ? 'w-2 bg-white/20' : 'w-2 bg-neutral-300'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  darkMode
                    ? 'border-white/12 bg-white/[0.05] text-neutral-300 hover:bg-white/[0.1] hover:text-white'
                    : 'border-neutral-300 bg-neutral-100 text-neutral-700'
                }`}
              >
                <ChevronLeft className="h-3.5 w-3.5" /> {isEn ? 'Back' : 'Geri'}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  setStep(0);
                  onFinish();
                } else {
                  setStep((s) => s + 1);
                }
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#ff5500] px-5 py-1.5 text-xs font-bold text-white shadow-[0_4px_18px_rgba(255,85,0,0.45)] hover:brightness-110"
            >
              {isLast ? (isEn ? 'Start Exploring' : 'Keşfetmeye Başla') : isEn ? 'Next' : 'İleri'}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
