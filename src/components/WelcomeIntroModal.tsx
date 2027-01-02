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
  const borderCls = darkMode ? 'border-[#1E1E22]' : 'border-neutral-200';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Welcome to OzSound' : 'OzSound Tanıtım'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div
        className={`grid max-h-[90dvh] w-full max-w-2xl grid-cols-1 overflow-y-auto rounded-2xl border shadow-2xl md:grid-cols-12 md:overflow-hidden ${
          darkMode
            ? 'border-[#1F1F24] bg-[#111114] text-neutral-100'
            : 'border-neutral-200 bg-white text-neutral-900'
        }`}
      >
        {/* Sol Editoryal Panel (Referans 2A-2) */}
        <div
          className={`flex flex-col justify-between gap-6 border-b p-6 sm:p-7 md:col-span-5 md:border-b-0 md:border-r ${
            darkMode ? 'border-[#1E1E22] bg-[#0B0B0D]' : 'border-neutral-200 bg-neutral-50'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <img
                src="./ozsound-icon.png"
                alt="OzSound"
                className="h-7 w-7 rounded-lg object-cover"
              />
              <span className="text-base font-extrabold tracking-tight">OzSound</span>
            </div>
            <button
              type="button"
              onClick={onFinish}
              aria-label={isEn ? 'Skip' : 'Atla'}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#242429] text-neutral-400 hover:text-white md:hidden"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            <div className="inline-flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#242429] bg-[#131316] text-[#ff5500]">
                <Icon className="h-4 w-4" />
              </span>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-neutral-500">
                {slide.badge}
              </span>
            </div>
            <h2 className="text-2xl font-extrabold leading-tight tracking-tight">{slide.title}</h2>
          </div>

          <div className="flex items-center justify-between text-[11px] text-neutral-500">
            <span>{isEn ? 'Web & Android synced' : 'Web & Android tam senkronize'}</span>
            <div className="flex items-center gap-1.5">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={isEn ? `Step ${idx + 1}` : `Adım ${idx + 1}`}
                  onClick={() => setStep(idx)}
                  className={`h-1.5 cursor-pointer rounded-full transition-all ${
                    idx === step ? 'w-5 bg-[#ff5500]' : darkMode ? 'w-1.5 bg-[#2A2A32]' : 'w-1.5 bg-neutral-300'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Sağ İçerik & Aksiyon Paneli */}
        <div className="flex flex-col justify-between gap-6 p-6 sm:p-7 md:col-span-7">
          <div className="space-y-4">
            <div className="hidden items-center justify-end md:flex">
              <button
                type="button"
                onClick={onFinish}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1 text-xs transition ${
                  darkMode
                    ? 'border-[#242429] bg-[#0B0B0D] text-neutral-400 hover:text-white'
                    : 'border-neutral-200 bg-neutral-100 text-neutral-700'
                }`}
              >
                {isEn ? 'Skip' : 'Atla'} <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-neutral-400">{slide.description}</p>

            <div className="space-y-2.5">
              {slide.highlights.map((item) => (
                <div
                  key={item}
                  className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                    darkMode
                      ? 'border-[#242429] bg-[#0B0B0D] text-neutral-200'
                      : 'border-neutral-200 bg-neutral-50 text-neutral-800'
                  }`}
                >
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5500]" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className={`flex items-center justify-end gap-2 border-t pt-4 ${borderCls}`}>
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                  darkMode
                    ? 'border-[#242429] bg-[#0B0B0D] text-neutral-300 hover:text-white'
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
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold transition hover:brightness-110 ${
                isLast
                  ? 'bg-[#ff5500] text-white'
                  : darkMode
                    ? 'bg-white text-neutral-950'
                    : 'bg-neutral-900 text-white'
              }`}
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
