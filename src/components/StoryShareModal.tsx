import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, Instagram, Link2, Share2, X } from 'lucide-react';
import type { Track } from '../types/music';

type StoryTheme = 'glass' | 'ember' | 'light';

const THEMES: Record<
  StoryTheme,
  {
    label: string;
    bg: string;
    glow1: string;
    glow2: string;
    cardFill: string;
    cardBorder: string;
    fg: string;
    muted: string;
    accent: string;
    pillBg: string;
    pillBorder: string;
    pillFg: string;
  }
> = {
  glass: {
    label: 'Sahne Işığı Cam',
    bg: '#08080a',
    glow1: 'rgba(255, 85, 0, 0.34)',
    glow2: 'rgba(255, 115, 29, 0.24)',
    cardFill: 'rgba(255, 255, 255, 0.045)',
    cardBorder: 'rgba(255, 255, 255, 0.14)',
    fg: '#ffffff',
    muted: '#a1a1aa',
    accent: '#ff5500',
    pillBg: 'rgba(255, 255, 255, 0.08)',
    pillBorder: 'rgba(255, 255, 255, 0.16)',
    pillFg: '#ffffff',
  },
  ember: {
    label: 'Kor Turuncu',
    bg: '#160904',
    glow1: 'rgba(255, 85, 0, 0.5)',
    glow2: 'rgba(255, 130, 40, 0.3)',
    cardFill: 'rgba(255, 255, 255, 0.06)',
    cardBorder: 'rgba(255, 120, 50, 0.25)',
    fg: '#ffffff',
    muted: '#e6b8a2',
    accent: '#ff6a1a',
    pillBg: '#ff5500',
    pillBorder: 'rgba(255, 255, 255, 0.2)',
    pillFg: '#ffffff',
  },
  light: {
    label: 'Açık Cam',
    bg: '#f4f4f6',
    glow1: 'rgba(255, 85, 0, 0.16)',
    glow2: 'rgba(255, 130, 50, 0.12)',
    cardFill: 'rgba(255, 255, 255, 0.82)',
    cardBorder: 'rgba(0, 0, 0, 0.09)',
    fg: '#141416',
    muted: '#52525b',
    accent: '#ff5500',
    pillBg: '#141416',
    pillBorder: 'rgba(0, 0, 0, 0.12)',
    pillFg: '#ffffff',
  },
};

const SITE_BASE = 'https://ozsound.com/';

interface StoryShareModalProps {
  track: Track | null;
  darkMode: boolean;
  onClose: () => void;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export const StoryShareModal: React.FC<StoryShareModalProps> = ({
  track,
  darkMode,
  onClose,
}) => {
  const lyricLines = useMemo(() => {
    if (!track?.lyrics) return [];
    return track.lyrics
      .split(/\r?\n/)
      .map((l) => l.replace(/\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]/g, '').trim())
      .filter(Boolean);
  }, [track]);

  const [theme, setTheme] = useState<StoryTheme>('glass');
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);

  useEffect(() => {
    if (lyricLines.length > 0) {
      setSelectedIndices(lyricLines.slice(0, 3).map((_, i) => i));
    } else {
      setSelectedIndices([]);
    }
    setDoneMsg(null);
    setLinkCopied(false);
  }, [track?.id, lyricLines]);

  if (!track) return null;

  const palette = THEMES[theme];
  const trackUrl = `${SITE_BASE}?track=${encodeURIComponent(track.id)}`;

  const chosenLines =
    selectedIndices.length > 0
      ? selectedIndices
          .slice()
          .sort((a, b) => a - b)
          .map((i) => lyricLines[i])
          .filter(Boolean)
      : [];

  const openingLyricPreview =
    chosenLines.length > 0
      ? chosenLines
      : [track.description || 'OzSound üzerinde dinle'];

  const toggleLine = (idx: number) => {
    setSelectedIndices((prev) => {
      if (prev.includes(idx)) return prev.filter((i) => i !== idx);
      if (prev.length >= 4) return [...prev.slice(1), idx];
      return [...prev, idx];
    });
  };

  const copyTrackLink = async () => {
    try {
      await navigator.clipboard?.writeText(trackUrl);
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2500);
    } catch {
      // ignore
    }
  };

  const renderStoryBlob = async (): Promise<Blob | null> => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // 1. Koyu Obsidyen Arka Plan + Sıcak Turuncu Sahne Işıkları (Seçenek 1)
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, 1080, 1920);

    const topGlow = ctx.createRadialGradient(540, 120, 40, 540, 260, 760);
    topGlow.addColorStop(0, palette.glow1);
    topGlow.addColorStop(1, 'rgba(255, 85, 0, 0)');
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, 1080, 1920);

    const bottomGlow = ctx.createRadialGradient(180, 1780, 30, 240, 1700, 680);
    bottomGlow.addColorStop(0, palette.glow2);
    bottomGlow.addColorStop(1, 'rgba(255, 85, 0, 0)');
    ctx.fillStyle = bottomGlow;
    ctx.fillRect(0, 0, 1080, 1920);

    // 2. Yüzen Buzlu Cam Kart Çerçevesi
    const cardX = 76;
    const cardY = 128;
    const cardW = 928;
    const cardH = 1664;
    ctx.save();
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 52);
    ctx.fillStyle = palette.cardFill;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = palette.cardBorder;
    ctx.stroke();
    ctx.restore();

    // 3. Ortada Büyük Albüm Kapağı (540×540) + Turuncu Ambiyans Halesi
    const coverSize = 540;
    const coverX = (1080 - coverSize) / 2;
    const coverY = 230;

    const halo = ctx.createRadialGradient(540, coverY + coverSize / 2, 120, 540, coverY + coverSize / 2, 420);
    halo.addColorStop(0, 'rgba(255, 85, 0, 0.38)');
    halo.addColorStop(1, 'rgba(255, 85, 0, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, coverY - 140, 1080, coverSize + 280);

    ctx.save();
    drawRoundedRect(ctx, coverX, coverY, coverSize, coverSize, 38);
    ctx.clip();

    const coverImg = track.coverImageUrl ? await loadImage(track.coverImageUrl) : null;
    if (coverImg) {
      const minSide = Math.min(coverImg.width, coverImg.height);
      const sx = (coverImg.width - minSide) / 2;
      const sy = (coverImg.height - minSide) / 2;
      ctx.drawImage(coverImg, sx, sy, minSide, minSide, coverX, coverY, coverSize, coverSize);
    } else {
      const coverGrad = ctx.createLinearGradient(coverX, coverY, coverX + coverSize, coverY + coverSize);
      coverGrad.addColorStop(0, '#ff5500');
      coverGrad.addColorStop(0.5, '#3a1608');
      coverGrad.addColorStop(1, '#0e0e12');
      ctx.fillStyle = coverGrad;
      ctx.fillRect(coverX, coverY, coverSize, coverSize);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 148px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(track.title.slice(0, 2).toUpperCase(), 540, coverY + coverSize / 2 + 52);
    }
    ctx.restore();

    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, coverX, coverY, coverSize, coverSize, 38);
    ctx.stroke();

    // 4. Şarkı Adı & Sanatçı
    ctx.textAlign = 'center';
    ctx.fillStyle = palette.fg;
    ctx.font = '800 58px Inter, system-ui, sans-serif';
    const titleLines = wrapCanvasText(ctx, track.title, 800).slice(0, 2);
    let y = coverY + coverSize + 96;
    for (const tl of titleLines) {
      ctx.fillText(tl, 540, y);
      y += 68;
    }

    ctx.fillStyle = palette.muted;
    ctx.font = '500 36px Inter, system-ui, sans-serif';
    ctx.fillText(track.artist, 540, y + 6);
    y += 72;

    // 5. Ortadan Aynalı İnce Turuncu Dalga Formu (Seçenek 1 imzası)
    const bars = track.waveform.slice(0, 48);
    const barW = 7;
    const gap = 8;
    const totalWaveW = bars.length * (barW + gap) - gap;
    const waveStartX = (1080 - totalWaveW) / 2;
    const waveCenterY = y + 36;
    bars.forEach((p, idx) => {
      const halfH = Math.max(8, Math.round(p * 46));
      ctx.fillStyle = palette.accent;
      ctx.globalAlpha = idx < 28 ? 0.95 : 0.32;
      drawRoundedRect(ctx, waveStartX + idx * (barW + gap), waveCenterY - halfH, barW, halfH * 2, 4);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    y = waveCenterY + 104;

    // 6. Seçili Şarkı Sözleri
    ctx.fillStyle = palette.fg;
    ctx.font = '600 38px Inter, system-ui, sans-serif';
    for (const raw of openingLyricPreview.slice(0, 3)) {
      const wrapped = wrapCanvasText(ctx, raw, 780);
      for (const wLine of wrapped) {
        if (y > 1545) break;
        ctx.fillText(wLine, 540, y);
        y += 54;
      }
      y += 12;
    }

    // 7. Alt Buzlu Cam "OzSound'da Dinle" Hap Rozeti
    const pillW = 460;
    const pillH = 84;
    const pillX = (1080 - pillW) / 2;
    const pillY = 1628;
    ctx.save();
    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 42);
    ctx.fillStyle = palette.pillBg;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = palette.pillBorder;
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = palette.accent;
    ctx.beginPath();
    ctx.arc(pillX + 54, pillY + pillH / 2, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.pillFg;
    ctx.font = '700 32px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText("OzSound'da Dinle", 540 + 18, pillY + 53);

    return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  };

  const handleShareOrDownload = async (preferNativeShare: boolean) => {
    setBusy(true);
    try {
      await copyTrackLink();
      const blob = await renderStoryBlob();
      if (!blob) return;
      const safeName = `${track.title.replace(/[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ_-]/g, '_')}_story.png`;
      const file = new File([blob], safeName, { type: 'image/png' });

      if (
        preferNativeShare &&
        typeof navigator.share === 'function' &&
        navigator.canShare?.({ files: [file] })
      ) {
        await navigator.share({
          title: `${track.title} — ${track.artist}`,
          text: `${track.title} — ${track.artist}\n${trackUrl}`,
          files: [file],
        });
        setDoneMsg(
          'Şarkı linki panoya kopyalandı! Story ekranında "Bağlantı (Link)" çıkartmasına yapıştırınca doğrudan bu şarkı açılır.'
        );
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = safeName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.setTimeout(() => URL.revokeObjectURL(url), 2000);
        setDoneMsg(
          '1080×1920 Story PNG indirildi ve şarkı linki panoya kopyalandı — Instagram Story’de Bağlantı çıkartmasına yapıştırabilirsin.'
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const borderCls = darkMode ? 'border-white/10' : 'border-neutral-200';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Instagram Story Kartı"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-2xl ${
          darkMode
            ? 'border-white/12 bg-[#121216]/92 text-neutral-100 shadow-[0_24px_70px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.08)]'
            : 'border-neutral-200 bg-white/95 text-neutral-900'
        }`}
      >
        <div className={`flex items-center justify-between border-b px-6 py-4 ${borderCls}`}>
          <div className="flex items-center gap-2.5 text-sm font-bold tracking-tight">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ff5500]/15 text-[#ff5500]">
              <Instagram className="h-4 w-4" />
            </span>
            Instagram Story Kartı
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

        <div className="grid grid-cols-1 gap-6 overflow-y-auto p-6 md:grid-cols-2">
          {/* Canlı 9:16 Story Önizleme — Seçenek 1: Sahne Işığı & Buzlu Cam */}
          <div className="flex justify-center">
            <div
              className="relative flex aspect-[9/16] w-full max-w-[270px] items-center justify-center overflow-hidden rounded-3xl border p-3.5 shadow-2xl"
              style={{
                backgroundColor: palette.bg,
                backgroundImage: `radial-gradient(ellipse 80% 45% at 50% 4%, ${palette.glow1}, transparent 65%), radial-gradient(ellipse 65% 40% at 12% 94%, ${palette.glow2}, transparent 65%)`,
                borderColor: palette.cardBorder,
              }}
            >
              <div
                className="flex h-full w-full flex-col items-center justify-between rounded-2xl border px-4 py-5 text-center backdrop-blur-xl"
                style={{
                  backgroundColor: palette.cardFill,
                  borderColor: palette.cardBorder,
                  color: palette.fg,
                }}
              >
                {/* Ortada Büyük Ambiyanslı Kapak + Başlık */}
                <div className="flex w-full flex-col items-center">
                  <div className="relative mb-3.5">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-3 rounded-2xl opacity-55 blur-xl"
                      style={{
                        background:
                          'radial-gradient(circle, rgba(255,85,0,0.6), transparent 70%)',
                      }}
                    />
                    <div className="relative flex h-32 w-32 items-center justify-center overflow-hidden rounded-2xl border border-white/15 shadow-xl">
                      {track.coverImageUrl ? (
                        <img
                          src={track.coverImageUrl}
                          alt={track.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#ff5500]/90 via-[#3a1608] to-[#0e0e12] text-3xl font-extrabold text-white">
                          {track.title.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="line-clamp-1 text-sm font-extrabold tracking-tight">
                    {track.title}
                  </div>
                  <div className="mt-0.5 text-[11px]" style={{ color: palette.muted }}>
                    {track.artist}
                  </div>

                  {/* Ortadan Aynalı İnce Turuncu Dalga Formu */}
                  <div className="my-3.5 flex h-7 w-full items-center justify-center gap-[2px]">
                    {track.waveform.slice(0, 32).map((p, idx) => (
                      <span
                        key={idx}
                        className="w-[2.5px] rounded-full"
                        style={{
                          height: `${Math.max(18, Math.round(p * 100))}%`,
                          backgroundColor: palette.accent,
                          opacity: idx < 19 ? 0.95 : 0.32,
                        }}
                      />
                    ))}
                  </div>

                  <div className="space-y-1 px-1 text-[11px] font-medium leading-snug">
                    {openingLyricPreview.slice(0, 3).map((line, i) => (
                      <p key={i} className="line-clamp-2">
                        {line}
                      </p>
                    ))}
                  </div>
                </div>

                {/* Alt Cam "OzSound'da Dinle" Rozeti */}
                <div
                  className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[10px] font-bold backdrop-blur-md"
                  style={{
                    backgroundColor: palette.pillBg,
                    borderColor: palette.pillBorder,
                    color: palette.pillFg,
                  }}
                >
                  <span className="h-2 w-2 rounded-full bg-[#ff5500] shadow-[0_0_8px_rgba(255,85,0,0.9)]" />
                  OzSound’da Dinle
                </div>
              </div>
            </div>
          </div>

          {/* Tema, Söz Seçimi & Link */}
          <div className="flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div>
                <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-neutral-400">
                  Kart Teması
                </div>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(THEMES) as StoryTheme[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setTheme(key)}
                      className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                        theme === key
                          ? 'border-[#ff5500] bg-[#ff5500] text-white shadow-[0_2px_12px_rgba(255,85,0,0.4)]'
                          : darkMode
                            ? 'border-white/10 bg-white/[0.04] text-neutral-300 hover:border-[#ff5500]/50 hover:text-white'
                            : 'border-neutral-200 bg-neutral-100 text-neutral-700'
                      }`}
                    >
                      {THEMES[key].label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-neutral-400">
                  Şarkı Sözleri (en fazla 3–4 satır)
                </div>
                {lyricLines.length === 0 ? (
                  <p className="text-xs text-neutral-400">
                    Bu parça enstrümantal; kapak altında parça açıklaması gösterilecek.
                  </p>
                ) : (
                  <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                    {lyricLines.map((line, i) => {
                      const active = selectedIndices.includes(i);
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => toggleLine(i)}
                          className={`w-full cursor-pointer rounded-xl border px-3 py-2 text-left text-xs transition ${
                            active
                              ? 'border-[#ff5500]/60 bg-[#ff5500]/15 font-semibold text-[#ff5500]'
                              : darkMode
                                ? 'border-white/10 bg-white/[0.03] text-neutral-400 hover:border-white/20 hover:text-white'
                                : 'border-neutral-200 bg-neutral-50 text-neutral-600'
                          }`}
                        >
                          {line}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Doğrudan Şarkı Yönlendirme Linki */}
              <div
                className={`rounded-2xl border p-3 ${
                  darkMode ? 'border-white/10 bg-white/[0.03]' : 'border-neutral-200 bg-neutral-50'
                }`}
              >
                <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                  <Link2 className="h-3 w-3 text-[#ff5500]" /> Story Bağlantı Linki
                </div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 truncate text-[11px] text-neutral-400">{trackUrl}</code>
                  <button
                    type="button"
                    onClick={copyTrackLink}
                    className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                      darkMode
                        ? 'border-white/10 bg-white/[0.05] text-neutral-200 hover:border-[#ff5500]'
                        : 'border-neutral-300 bg-white text-neutral-700'
                    }`}
                  >
                    {linkCopied ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" /> Kopyalandı
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Kopyala
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleShareOrDownload(true)}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#ff5500] px-4 py-2.5 text-xs font-bold text-white shadow-[0_4px_20px_rgba(255,85,0,0.45)] transition hover:brightness-110 disabled:opacity-50"
              >
                <Share2 className="h-4 w-4" /> Instagram Story’de Paylaş
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleShareOrDownload(false)}
                className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold transition ${
                  darkMode
                    ? 'border-white/12 bg-white/[0.05] text-neutral-200 hover:border-[#ff5500]/60 hover:text-white'
                    : 'border-neutral-300 bg-neutral-100 text-neutral-700'
                }`}
              >
                <Download className="h-3.5 w-3.5" /> PNG İndir (1080×1920)
              </button>
              {doneMsg && (
                <div className="flex items-start gap-1.5 text-xs text-emerald-400">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{doneMsg}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
