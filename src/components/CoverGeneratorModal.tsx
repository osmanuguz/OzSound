import React, { useEffect, useRef, useState } from 'react';
import { Check, Palette, RefreshCw, Sparkles, X } from 'lucide-react';
import type { AppLang } from '../lib/i18n';

interface CoverGeneratorModalProps {
  isOpen: boolean;
  darkMode: boolean;
  lang?: AppLang;
  defaultTitle: string;
  artistName: string;
  genre: string;
  onApply: (jpegDataUrl: string) => void;
  onClose: () => void;
}

type CoverTemplate = 'studio_grid' | 'vinyl_ring' | 'wave_bars' | 'editorial';

const PALETTES = [
  { id: 'ozsound', name: 'OzSound', bg: '#0B0B0D', bg2: '#1C100B', accent: '#FF5500' },
  { id: 'amber', name: 'Amber', bg: '#0D0B09', bg2: '#241809', accent: '#F59E0B' },
  { id: 'crimson', name: 'Kızıl', bg: '#0E090B', bg2: '#260C14', accent: '#EF4444' },
  { id: 'emerald', name: 'Zümrüt', bg: '#080D0B', bg2: '#0B2219', accent: '#10B981' },
  { id: 'cyan', name: 'Gece', bg: '#080B0F', bg2: '#0C1C29', accent: '#06B6D4' },
  { id: 'mono', name: 'Monokrom', bg: '#0B0B0D', bg2: '#1F1F24', accent: '#F5F5F5' },
] as const;

export function CoverGeneratorModal({
  isOpen,
  darkMode,
  lang = 'tr',
  defaultTitle,
  artistName,
  genre,
  onApply,
  onClose,
}: CoverGeneratorModalProps) {
  const isEn = lang === 'en';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [template, setTemplate] = useState<CoverTemplate>('studio_grid');
  const [paletteId, setPaletteId] = useState<(typeof PALETTES)[number]['id']>('ozsound');
  const [seed, setSeed] = useState<number>(17);

  const palette = PALETTES.find((p) => p.id === paletteId) ?? PALETTES[0];
  const safeTitle = (defaultTitle || (isEn ? 'Untitled Track' : 'İsimsiz Parça')).trim().slice(0, 34);
  const safeArtist = (artistName || 'OzSound').trim().slice(0, 28);

  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const S = 512;
    canvas.width = S;
    canvas.height = S;

    // Zemin degrade
    const grad = ctx.createLinearGradient(0, 0, S, S);
    grad.addColorStop(0, palette.bg2);
    grad.addColorStop(0.55, palette.bg);
    grad.addColorStop(1, '#050507');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);

    // İnce dış çerçeve
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 16, S - 32, S - 32);

    // Şablon çizimi
    if (template === 'studio_grid') {
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1;
      for (let x = 48; x < S - 32; x += 44) {
        ctx.beginPath();
        ctx.moveTo(x, 24);
        ctx.lineTo(x, S - 24);
        ctx.stroke();
      }
      for (let y = 48; y < S - 32; y += 44) {
        ctx.beginPath();
        ctx.moveTo(24, y);
        ctx.lineTo(S - 24, y);
        ctx.stroke();
      }
      // Geometrik vurgu blokları
      ctx.fillStyle = palette.accent;
      ctx.globalAlpha = 0.9;
      ctx.fillRect(42, 42, 86, 10);
      ctx.globalAlpha = 0.16;
      ctx.beginPath();
      ctx.arc(S * 0.72, S * 0.36, 118, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(S * 0.72, S * 0.36, 78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (template === 'vinyl_ring') {
      const cx = S / 2;
      const cy = S * 0.44;
      for (let r = 148; r >= 54; r -= 10) {
        ctx.strokeStyle = r % 20 === 0 ? 'rgba(255,255,255,0.11)' : 'rgba(255,255,255,0.04)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = palette.accent;
      ctx.beginPath();
      ctx.arc(cx, cy, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = palette.bg;
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.fill();
    } else if (template === 'wave_bars') {
      const barCount = 28;
      const barW = 9;
      const gap = 6;
      const totalW = barCount * barW + (barCount - 1) * gap;
      const startX = (S - totalW) / 2;
      const centerY = S * 0.43;
      for (let i = 0; i < barCount; i++) {
        const n = Math.abs(Math.sin((i + seed) * 0.72) * Math.cos((i + 3) * 0.35));
        const h = 28 + n * 165;
        ctx.fillStyle = i % 3 === 0 ? palette.accent : 'rgba(255,255,255,0.22)';
        ctx.fillRect(startX + i * (barW + gap), centerY - h / 2, barW, h);
      }
    } else {
      // Editorial büyük tipografi
      ctx.fillStyle = palette.accent;
      ctx.globalAlpha = 0.14;
      ctx.font = '900 220px system-ui, -apple-system, sans-serif';
      ctx.fillText(safeTitle.slice(0, 2).toUpperCase(), 34, 245);
      ctx.globalAlpha = 1;
      ctx.fillStyle = palette.accent;
      ctx.fillRect(42, 275, 110, 6);
    }

    // Üst sağ tür etiketi
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '700 15px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText((genre || 'OZSOUND').toUpperCase(), S - 40, 56);

    // Alt başlık ve sanatçı
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 36px system-ui, -apple-system, sans-serif';
    ctx.fillText(safeTitle, 42, S - 88, S - 84);

    ctx.fillStyle = palette.accent;
    ctx.font = '700 20px system-ui, -apple-system, sans-serif';
    ctx.fillText(safeArtist, 42, S - 50, S - 84);
  }, [isOpen, template, palette, seed, safeTitle, safeArtist, genre]);

  if (!isOpen) return null;

  const handleApply = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    onApply(dataUrl);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Cover Art Studio' : 'Kapak Oluşturucu'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-xl rounded-2xl border p-5 space-y-4 ${
          darkMode
            ? 'border-[#242429] bg-[#131316] text-neutral-100'
            : 'border-neutral-200 bg-white text-neutral-900'
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-[#ff5500]" />
            <h3 className="text-sm font-extrabold">
              {isEn ? 'Free Cover Art Generator' : 'Ücretsiz Albüm Kapağı Oluşturucu'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full p-1 text-neutral-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 items-center">
          <div className="sm:col-span-6 flex justify-center">
            <canvas
              ref={canvasRef}
              className="aspect-square w-full max-w-[240px] rounded-xl border border-[#242429] shadow-lg"
            />
          </div>

          <div className="sm:col-span-6 space-y-3.5">
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                {isEn ? 'Style' : 'Tasarım Stili'}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ['studio_grid', isEn ? 'Studio Grid' : 'Stüdyo Grid'],
                    ['vinyl_ring', isEn ? 'Vinyl Ring' : 'Vinil Plak'],
                    ['wave_bars', isEn ? 'Waveform' : 'Dalga Formu'],
                    ['editorial', isEn ? 'Editorial' : 'Tipografi'],
                  ] as [CoverTemplate, string][]
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setTemplate(k)}
                    className={`cursor-pointer rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                      template === k
                        ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]'
                        : darkMode
                          ? 'border-[#242429] bg-[#0B0B0D] text-neutral-300'
                          : 'border-neutral-200 bg-neutral-50 text-neutral-700'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                {isEn ? 'Accent Color' : 'Renk Paleti'}
              </div>
              <div className="flex flex-wrap gap-2">
                {PALETTES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPaletteId(p.id)}
                    title={p.name}
                    className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-2 transition ${
                      paletteId === p.id ? 'border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: p.accent }}
                  >
                    {paletteId === p.id && <Check className="h-3.5 w-3.5 text-black" />}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSeed((s) => s + 5)}
              className={`inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                darkMode
                  ? 'border-[#242429] bg-[#0B0B0D] text-neutral-300 hover:text-white'
                  : 'border-neutral-200 bg-neutral-50 text-neutral-800'
              }`}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {isEn ? 'Shuffle Pattern' : 'Deseni Karıştır'}
            </button>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full border border-[#242429] px-4 py-2 text-xs font-semibold text-neutral-400 hover:text-white"
          >
            {isEn ? 'Cancel' : 'İptal'}
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#ff5500] px-5 py-2 text-xs font-bold text-white hover:brightness-110"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {isEn ? 'Use This Cover' : 'Bu Kapağı Kullan'}
          </button>
        </div>
      </div>
    </div>
  );
}
