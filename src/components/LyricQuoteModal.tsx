import React, { useMemo, useState } from 'react';
import { Check, Download, Quote, Share2, X } from 'lucide-react';
import type { Track } from '../types/music';
import { parseRawTimedLyrics } from '../lib/timedLyrics';

interface LyricQuoteModalProps {
  isOpen: boolean;
  darkMode: boolean;
  track: Track | null;
  onClose: () => void;
}

const CARD_THEMES = [
  {
    id: 'glass',
    label: 'Sahne Işığı Cam',
    bg: '#08080a',
    glow1: 'rgba(255, 85, 0, 0.34)',
    glow2: 'rgba(255, 115, 29, 0.22)',
    cardFill: 'rgba(255, 255, 255, 0.045)',
    cardBorder: 'rgba(255, 255, 255, 0.14)',
    text: '#ffffff',
    muted: '#a1a1aa',
    accent: '#ff5500',
  },
  {
    id: 'ember',
    label: 'Kor Turuncu',
    bg: '#160904',
    glow1: 'rgba(255, 85, 0, 0.5)',
    glow2: 'rgba(255, 130, 40, 0.28)',
    cardFill: 'rgba(255, 255, 255, 0.06)',
    cardBorder: 'rgba(255, 120, 50, 0.25)',
    text: '#ffffff',
    muted: '#e6b8a2',
    accent: '#ff6a1a',
  },
  {
    id: 'ivory',
    label: 'Açık Cam',
    bg: '#f4f4f6',
    glow1: 'rgba(255, 85, 0, 0.16)',
    glow2: 'rgba(255, 130, 50, 0.12)',
    cardFill: 'rgba(255, 255, 255, 0.85)',
    cardBorder: 'rgba(0, 0, 0, 0.09)',
    text: '#141416',
    muted: '#52525b',
    accent: '#ff5500',
  },
] as const;

export function LyricQuoteModal({ isOpen, darkMode, track, onClose }: LyricQuoteModalProps) {
  const lines = useMemo(
    () => parseRawTimedLyrics(track?.lyrics, track?.durationSec || 180).map((l) => l.text),
    [track?.lyrics, track?.durationSec]
  );

  const [selectedIdx, setSelectedIdx] = useState<number[]>([0, 1]);
  const [themeId, setThemeId] = useState<(typeof CARD_THEMES)[number]['id']>('glass');
  const [statusMsg, setStatusMsg] = useState('');

  if (!isOpen || !track) return null;

  const validSelected = selectedIdx
    .filter((i) => i >= 0 && i < lines.length)
    .sort((a, b) => a - b);
  const activeLines =
    validSelected.length > 0 ? validSelected.map((i) => lines[i]) : lines.slice(0, 2);
  const theme = CARD_THEMES.find((t) => t.id === themeId) || CARD_THEMES[0];
  const borderCls = darkMode ? 'border-white/10' : 'border-neutral-200';

  const toggleLine = (idx: number) => {
    setSelectedIdx((prev) => {
      if (prev.includes(idx)) {
        return prev.length > 1 ? prev.filter((i) => i !== idx) : prev;
      }
      if (prev.length >= 4) return [...prev.slice(1), idx];
      return [...prev, idx];
    });
  };

  const renderPngBlob = async (): Promise<Blob | null> => {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // 1. Arka plan + Sıcak Turuncu Sahne Işıkları (Seçenek 1)
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, W, H);

    const glowTop = ctx.createRadialGradient(W * 0.22, H * 0.14, 30, W * 0.22, H * 0.14, 620);
    glowTop.addColorStop(0, theme.glow1);
    glowTop.addColorStop(1, 'rgba(255, 85, 0, 0)');
    ctx.fillStyle = glowTop;
    ctx.fillRect(0, 0, W, H);

    const glowBottom = ctx.createRadialGradient(W * 0.84, H * 0.88, 30, W * 0.84, H * 0.88, 560);
    glowBottom.addColorStop(0, theme.glow2);
    glowBottom.addColorStop(1, 'rgba(255, 85, 0, 0)');
    ctx.fillStyle = glowBottom;
    ctx.fillRect(0, 0, W, H);

    // 2. Buzlu Cam Kart Çerçevesi
    const framePad = 64;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(framePad, framePad, W - framePad * 2, H - framePad * 2, 48);
    ctx.fillStyle = theme.cardFill;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = theme.cardBorder;
    ctx.stroke();
    ctx.restore();

    // 3. Üst Kapak + Başlık
    const pad = 128;
    const coverSize = 112;
    if (track.coverImageUrl) {
      try {
        const img = await new Promise<HTMLImageElement>((res, rej) => {
          const el = new Image();
          el.crossOrigin = 'anonymous';
          el.onload = () => res(el);
          el.onerror = rej;
          el.src = track.coverImageUrl!;
        });
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(pad, pad, coverSize, coverSize, 22);
        ctx.clip();
        ctx.drawImage(img, pad, pad, coverSize, coverSize);
        ctx.restore();
      } catch {
        const cg = ctx.createLinearGradient(pad, pad, pad + coverSize, pad + coverSize);
        cg.addColorStop(0, '#ff5500');
        cg.addColorStop(1, '#141418');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.roundRect(pad, pad, coverSize, coverSize, 22);
        ctx.fill();
      }
    } else {
      const cg = ctx.createLinearGradient(pad, pad, pad + coverSize, pad + coverSize);
      cg.addColorStop(0, '#ff5500');
      cg.addColorStop(0.55, '#3a1608');
      cg.addColorStop(1, '#0e0e12');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.roundRect(pad, pad, coverSize, coverSize, 22);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 40px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(track.title.slice(0, 2).toUpperCase(), pad + coverSize / 2, pad + 72);
      ctx.textAlign = 'left';
    }

    ctx.fillStyle = theme.text;
    ctx.font = '800 40px Inter, system-ui, sans-serif';
    ctx.fillText(track.title.slice(0, 26), pad + coverSize + 28, pad + 52);
    ctx.fillStyle = theme.muted;
    ctx.font = '500 30px Inter, system-ui, sans-serif';
    ctx.fillText(track.artist.slice(0, 32), pad + coverSize + 28, pad + 94);

    // 4. Parlayan Turuncu Tırnak İşareti
    ctx.fillStyle = theme.accent;
    ctx.font = '700 124px Georgia, serif';
    ctx.fillText('“', pad - 6, pad + 275);

    // 5. Seçili Söz Satırları
    ctx.fillStyle = theme.text;
    ctx.font = '700 54px Inter, system-ui, sans-serif';
    let y = pad + 350;
    const maxW = W - pad * 2;
    for (const line of activeLines) {
      const words = line.split(/\s+/);
      let current = '';
      for (const word of words) {
        const test = current ? `${current} ${word}` : word;
        if (ctx.measureText(test).width > maxW && current) {
          ctx.fillText(current, pad, y);
          y += 74;
          current = word;
        } else {
          current = test;
        }
      }
      if (current) {
        ctx.fillText(current, pad, y);
        y += 96;
      }
    }

    // 6. Alt Buzlu Cam OzSound Rozeti
    const pillW = 260;
    const pillH = 64;
    const pillX = pad;
    const pillY = H - pad - pillH + 10;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 32);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = theme.cardBorder;
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = theme.accent;
    ctx.beginPath();
    ctx.arc(pillX + 36, pillY + pillH / 2, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme.text;
    ctx.font = '700 28px Inter, system-ui, sans-serif';
    ctx.fillText('OzSound', pillX + 62, pillY + 42);

    return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
  };

  const handleDownload = async () => {
    const blob = await renderPngBlob();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${track.title.replace(/\s+/g, '_')}_soz_karti.png`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('PNG indirildi');
    window.setTimeout(() => setStatusMsg(''), 2000);
  };

  const handleShare = async () => {
    const blob = await renderPngBlob();
    if (!blob) return;
    const file = new File([blob], 'ozsound_soz_karti.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({
        title: `${track.title} — ${track.artist}`,
        text: activeLines.join('\n'),
        files: [file],
      }).catch(() => {});
    } else {
      await handleDownload();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Şarkı Sözü Kartı"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-2xl ${
          darkMode
            ? 'border-white/12 bg-[#121216]/92 text-neutral-100 shadow-[0_24px_70px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.08)]'
            : 'border-neutral-200 bg-white/95 text-neutral-900'
        }`}
      >
        <div className={`flex items-center justify-between border-b px-6 py-4 ${borderCls}`}>
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ff5500]/15 text-[#ff5500]">
              <Quote className="h-4 w-4" />
            </span>
            <h2 className="text-sm font-bold tracking-tight">Şarkı Sözü Kartı Paylaş (1–4 satır seç)</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition ${
              darkMode
                ? 'border-white/10 bg-white/[0.05] text-neutral-300 hover:border-[#ff5500]/60 hover:text-white'
                : 'border-neutral-200 bg-neutral-100 text-neutral-600'
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-6 overflow-y-auto p-6 md:grid-cols-2">
          {/* Sol: Satır Seçici */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {CARD_THEMES.map((th) => (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => setThemeId(th.id)}
                  className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    themeId === th.id
                      ? 'border-[#ff5500] bg-[#ff5500] text-white shadow-[0_2px_12px_rgba(255,85,0,0.4)]'
                      : darkMode
                        ? 'border-white/10 bg-white/[0.04] text-neutral-300 hover:border-[#ff5500]/50 hover:text-white'
                        : 'border-neutral-200 bg-neutral-100 text-neutral-700'
                  }`}
                >
                  {th.label}
                </button>
              ))}
            </div>
            <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
              {lines.map((line, idx) => {
                const picked = validSelected.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => toggleLine(idx)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition ${
                      picked
                        ? 'border-[#ff5500]/60 bg-[#ff5500]/15 font-semibold text-[#ff5500]'
                        : darkMode
                          ? 'border-white/10 bg-white/[0.03] text-neutral-400 hover:border-white/20 hover:text-white'
                          : 'border-neutral-200 bg-neutral-50 text-neutral-600'
                    }`}
                  >
                    <span className="line-clamp-2">{line}</span>
                    {picked && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sağ: Canlı Önizleme Kartı (Seçenek 1: Sahne Işığı & Buzlu Cam) */}
          <div className="flex flex-col items-center gap-4">
            <div
              className="flex aspect-[4/5] w-full max-w-[295px] items-center justify-center rounded-3xl border p-3.5 shadow-2xl"
              style={{
                backgroundColor: theme.bg,
                backgroundImage: `radial-gradient(ellipse 75% 45% at 20% 12%, ${theme.glow1}, transparent 65%), radial-gradient(ellipse 65% 40% at 85% 90%, ${theme.glow2}, transparent 65%)`,
                borderColor: theme.cardBorder,
              }}
            >
              <div
                className="flex h-full w-full flex-col justify-between rounded-2xl border p-5 backdrop-blur-xl"
                style={{
                  backgroundColor: theme.cardFill,
                  borderColor: theme.cardBorder,
                  color: theme.text,
                }}
              >
                <div className="flex items-center gap-3">
                  {track.coverImageUrl ? (
                    <img
                      src={track.coverImageUrl}
                      alt={track.title}
                      className="h-10 w-10 rounded-xl border border-white/15 object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#ff5500]/90 via-[#3a1608] to-[#0e0e12] text-xs font-extrabold text-white">
                      {track.title.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold">{track.title}</div>
                    <div className="truncate text-[11px]" style={{ color: theme.muted }}>
                      {track.artist}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 py-4">
                  <div className="font-serif text-4xl leading-none text-[#ff5500]">“</div>
                  {activeLines.map((l, i) => (
                    <p key={i} className="text-base font-bold leading-snug tracking-tight">
                      {l}
                    </p>
                  ))}
                </div>

                <div
                  className="inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-bold"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.07)',
                    borderColor: theme.cardBorder,
                  }}
                >
                  <span className="h-2 w-2 rounded-full bg-[#ff5500] shadow-[0_0_8px_rgba(255,85,0,0.9)]" />
                  OzSound
                </div>
              </div>
            </div>

            <div className="flex w-full max-w-[295px] gap-2">
              <button
                type="button"
                onClick={handleDownload}
                className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition ${
                  darkMode
                    ? 'border-white/12 bg-white/[0.05] text-neutral-200 hover:border-[#ff5500]/60 hover:text-white'
                    : 'border-neutral-300 bg-neutral-100 text-neutral-700'
                }`}
              >
                <Download className="h-3.5 w-3.5" /> PNG İndir
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#ff5500] px-3 py-2 text-xs font-bold text-white shadow-[0_4px_18px_rgba(255,85,0,0.45)] transition hover:brightness-110"
              >
                <Share2 className="h-3.5 w-3.5" /> {statusMsg || 'Paylaş'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
