import React, { useState } from 'react';
import { ArrowRight, ChevronLeft, Headphones, Radio, Sparkles, X } from 'lucide-react';

interface WelcomeIntroModalProps {
  isOpen: boolean;
  darkMode: boolean;
  onFinish: () => void;
}

const SLIDES = [
  {
    badge: '01 / 03',
    icon: Sparkles,
    title: 'Bağımsız Müziğin Özgür Sahnesi',
    description:
      'Kendi şarkılarını ücretsiz yayınla, albüm ve EP oluştur, #etiketlerle dinleyicilere ulaş ve stüdyo analizleriyle dinlenme verilerini anlık takip et.',
    highlights: ['Ücretsiz MP3 / WAV Yayınlama', 'Albüm & EP Gruplama', 'Sanatçı Rozetleri & Konser Takvimi'],
  },
  {
    badge: '02 / 03',
    icon: Headphones,
    title: '3D Atmos, 5-Bant EQ ve Sürüş Modu',
    description:
      'Stüdyo kalitesinde 3D Atmos (HRTF), 5 bant manuel ekolayzer, satıra tıklayıp sarılabilen zamanlı şarkı sözleri ve dev butonlu Sürüş Modu ile dinle.',
    highlights: ['3D Atmos & Konser Salonu', 'Zamanlı Şarkı Sözleri', 'A-B Bölüm Tekrarı & Sürüş Modu'],
  },
  {
    badge: '03 / 03',
    icon: Radio,
    title: 'Canlı Dinleme Odası ve İş Birliği',
    description:
      'Arkadaşlarınla aynı saniyede şarkı dinleyip sohbet et, Collab panosunda vokal veya prodüktör bul, Instagram Story, QR ve Embed ile her yerde paylaş.',
    highlights: ['Canlı Dinleme Odası (Listening Party)', 'Müzisyen İş Birliği Panosu', 'Instagram Story & Embed Oynatıcı'],
  },
];

export function WelcomeIntroModal({ isOpen, darkMode, onFinish }: WelcomeIntroModalProps) {
  const [step, setStep] = useState(0);

  if (!isOpen) return null;

  const slide = SLIDES[step];
  const Icon = slide.icon;
  const isLast = step === SLIDES.length - 1;
  const borderCls = darkMode ? 'border-white/10' : 'border-neutral-200';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="OzSound Tanıtım"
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
            <span className="text-sm font-extrabold tracking-tight">OzSound’a Hoş Geldin</span>
          </div>
          <button
            type="button"
            onClick={onFinish}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs text-neutral-300 hover:border-[#ff5500]/60 hover:text-white"
          >
            Atla <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Slayt İçeriği */}
        <div className="space-y-5 p-6">
          <div className="flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#ff5500]/35 bg-[#ff5500]/15 text-[#ff5500]">
              <Icon className="h-5 w-5" />
            </div>
            <span className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-neutral-400">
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
            {SLIDES.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Adım ${idx + 1}`}
                onClick={() => setStep(idx)}
                className={`h-1.5 cursor-pointer rounded-full transition-all ${
                  idx === step ? 'w-6 bg-[#ff5500]' : 'w-2 bg-white/20'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/12 bg-white/[0.05] px-3.5 py-1.5 text-xs font-semibold text-neutral-300 hover:bg-white/[0.1] hover:text-white"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Geri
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
              {isLast ? 'Keşfetmeye Başla' : 'İleri'}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
