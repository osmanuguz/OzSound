import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, Instagram, Link2, Share2, X } from 'lucide-react';
import type { Track } from '../types/music';

type StoryTheme = 'dark' | 'light' | 'accent';

const THEMES: Record<
  StoryTheme,
  {
    label: string;
    bg: string;
    cardBg: string;
    coverBg: string;
    border: string;
    fg: string;
    muted: string;
    accent: string;
    pillBg: string;
    pillFg: string;
  }
> = {
  dark: {
    label: 'Koyu',
    bg: '#0c0c0c',
    cardBg: '#141414',
    coverBg: '#1c1c1c',
    border: '#262626',
    fg: '#f5f5f5',
    muted: '#9a9a9a',
    accent: '#ff5500',
    pillBg: '#ff5500',
    pillFg: '#ffffff',
  },
  light: {
    label: 'Açık',
    bg: '#f5f5f5',
    cardBg: '#ffffff',
    coverBg: '#1a1a1a',
    border: '#e5e5e5',
    fg: '#141414',
    muted: '#666666',
    accent: '#ff5500',
    pillBg: '#141414',
    pillFg: '#ffffff',
  },
  accent: {
    label: 'Turuncu',
    bg: '#ff5500',
    cardBg: '#e64d00',
    coverBg: '#141414',
    border: '#ff7733',
    fg: '#ffffff',
    muted: '#ffe3d4',
    accent: '#ffffff',
    pillBg: '#141414',
    pillFg: '#ffffff',
  },
};

const SITE_BASE = 'https://osmanuguz.github.io/OzSound/';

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
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
  }, [track]);

  const [theme, setTheme] = useState<StoryTheme>('dark');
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

    // 1. Arka plan
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, 1080, 1920);

    // Üst marka barı (ortalanmış)
    ctx.fillStyle = palette.accent;
    ctx.beginPath();
    ctx.arc(432, 134, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.fg;
    ctx.font = '700 36px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('OzSound', 458, 146);

    // 2. Ortada Büyük Albüm Kapağı (580×580)
    const coverSize = 580;
    const coverX = (1080 - coverSize) / 2;
    const coverY = 230;

    ctx.save();
    drawRoundedRect(ctx, coverX, coverY, coverSize, coverSize, 32);
    ctx.clip();

    const coverImg = track.coverImageUrl ? await loadImage(track.coverImageUrl) : null;
    if (coverImg) {
      const minSide = Math.min(coverImg.width, coverImg.height);
      const sx = (coverImg.width - minSide) / 2;
      const sy = (coverImg.height - minSide) / 2;
      ctx.drawImage(coverImg, sx, sy, minSide, minSide, coverX, coverY, coverSize, coverSize);
    } else {
      ctx.fillStyle = palette.coverBg;
      ctx.fillRect(coverX, coverY, coverSize, coverSize);

      // Minimal plak halkaları
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 3;
      for (const r of [220, 175, 130]) {
        ctx.beginPath();
        ctx.arc(540, coverY + coverSize / 2, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = palette.accent;
      ctx.beginPath();
      ctx.arc(540, coverY + coverSize / 2, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 120px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(track.artist.slice(0, 2).toUpperCase(), 540, coverY + coverSize / 2 + 42);
    }
    ctx.restore();

    // Kapak çerçevesi
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, coverX, coverY, coverSize, coverSize, 32);
    ctx.stroke();

    // 3. Kapağın Hemen Altında Şarkı Adı
    ctx.textAlign = 'center';
    ctx.fillStyle = palette.fg;
    ctx.font = '700 54px Inter, system-ui, sans-serif';
    const titleLines = wrapCanvasText(ctx, track.title, 860).slice(0, 2);
    let y = coverY + coverSize + 92;
    for (const tl of titleLines) {
      ctx.fillText(tl, 540, y);
      y += 66;
    }

    // 4. Onun Altında Sanatçı Adı
    ctx.fillStyle = palette.muted;
    ctx.font = '500 36px Inter, system-ui, sans-serif';
    ctx.fillText(track.artist, 540, y + 6);
    y += 58;

    // İnce vurgu çizgisi
    ctx.fillStyle = palette.accent;
    drawRoundedRect(ctx, 504, y, 72, 6, 3);
    ctx.fill();
    y += 64;

    // 5. Onun Altında Şarkı Sözlerinin Başından Bir Kısım
    ctx.fillStyle = palette.fg;
    ctx.font = '600 40px Inter, system-ui, sans-serif';
    for (const raw of openingLyricPreview.slice(0, 4)) {
      const wrapped = wrapCanvasText(ctx, raw, 840);
      for (const wLine of wrapped) {
        if (y > 1540) break;
        ctx.fillText(wLine, 540, y);
        y += 58;
      }
      y += 12;
    }

    // 6. Alt Dalga Formu
    const bars = track.waveform.slice(0, 36);
    const barW = 12;
    const gap = 8;
    const totalWaveW = bars.length * (barW + gap) - gap;
    const waveStartX = (1080 - totalWaveW) / 2;
    const waveBaseY = 1680;
    bars.forEach((p, idx) => {
      const h = Math.max(18, Math.round(p * 74));
      ctx.fillStyle = idx < 15 ? palette.accent : palette.muted;
      ctx.globalAlpha = idx < 15 ? 1 : 0.35;
      ctx.fillRect(waveStartX + idx * (barW + gap), waveBaseY - h, barW, h);
    });
    ctx.globalAlpha = 1;

    // 7. Alt "OzSound'da Dinle" yönlendirme etiketi
    const pillW = 360;
    const pillH = 66;
    const pillX = (1080 - pillW) / 2;
    const pillY = 1728;
    ctx.fillStyle = palette.pillBg;
    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 33);
    ctx.fill();

    ctx.fillStyle = palette.pillFg;
    ctx.font = '700 28px Inter, system-ui, sans-serif';
    ctx.fillText("OzSound'da Dinle", 540, pillY + 43);

    ctx.fillStyle = palette.muted;
    ctx.font = '500 24px Inter, system-ui, sans-serif';
    ctx.fillText(`osmanuguz.github.io/OzSound/?track=${track.id}`, 540, 1846);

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

  const borderCls = darkMode ? 'border-neutral-800' : 'border-neutral-200';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div
        className={`flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border ${borderCls} ${
          darkMode ? 'bg-neutral-950 text-neutral-100' : 'bg-white text-neutral-900'
        }`}
      >
        <div className={`flex items-center justify-between border-b px-5 py-3.5 ${borderCls}`}>
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Instagram className="h-4 w-4 text-[#ff5500]" />
            Instagram Story Kartı
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="cursor-pointer p-1 text-neutral-500 hover:text-current"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 overflow-y-auto p-5 md:grid-cols-2">
          {/* Canlı 9:16 Story Önizleme — Ortada Büyük Kapak → Şarkı → Sanatçı → Sözler */}
          <div className="flex justify-center">
            <div
              className="flex aspect-[9/16] w-full max-w-[260px] flex-col items-center justify-between rounded-xl border p-4 text-center"
              style={{
                backgroundColor: palette.bg,
                color: palette.fg,
                borderColor: palette.border,
              }}
            >
              {/* Üst Marka */}
              <div className="flex items-center gap-1.5 text-[11px] font-bold">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: palette.accent }}
                />
                OzSound
              </div>

              {/* Ortada Büyük Kapak + Şarkı + Sanatçı + Sözler */}
              <div className="flex w-full flex-col items-center">
                <div
                  className="mb-3 flex h-32 w-32 items-center justify-center overflow-hidden rounded-xl border"
                  style={{
                    backgroundColor: palette.coverBg,
                    borderColor: palette.border,
                  }}
                >
                  {track.coverImageUrl ? (
                    <img
                      src={track.coverImageUrl}
                      alt={track.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-3xl font-bold tracking-wider text-white">
                      {track.artist.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>

                <div className="line-clamp-1 text-sm font-bold">{track.title}</div>
                <div className="mt-0.5 text-[11px]" style={{ color: palette.muted }}>
                  {track.artist}
                </div>

                <div
                  className="my-2.5 h-[2px] w-7 rounded-full"
                  style={{ backgroundColor: palette.accent }}
                />

                <div className="space-y-1 px-1 text-[11px] font-medium leading-snug">
                  {openingLyricPreview.slice(0, 4).map((line, i) => (
                    <p key={i} className="line-clamp-2">
                      {line}
                    </p>
                  ))}
                </div>
              </div>

              {/* Alt Dalga Formu & Yönlendirme Etiketi */}
              <div className="w-full space-y-2">
                <div className="mx-auto flex h-4 w-4/5 items-end gap-[2px]">
                  {track.waveform.slice(0, 26).map((p, idx) => (
                    <span
                      key={idx}
                      className="flex-1 rounded-[1px]"
                      style={{
                        height: `${Math.max(20, Math.round(p * 100))}%`,
                        backgroundColor: idx < 11 ? palette.accent : palette.muted,
                        opacity: idx < 11 ? 1 : 0.35,
                      }}
                    />
                  ))}
                </div>
                <div
                  className="mx-auto inline-flex items-center gap-1 rounded-full px-3 py-1 text-[9px] font-bold"
                  style={{ backgroundColor: palette.pillBg, color: palette.pillFg }}
                >
                  <Link2 className="h-2.5 w-2.5" /> OzSound’da Dinle
                </div>
              </div>
            </div>
          </div>

          {/* Tema, Söz Seçimi & Link */}
          <div className="flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div>
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  Kart Teması
                </div>
                <div className="flex gap-2">
                  {(Object.keys(THEMES) as StoryTheme[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setTheme(key)}
                      className={`cursor-pointer rounded border px-3 py-1.5 text-xs font-medium ${
                        theme === key
                          ? 'border-[#ff5500] bg-[#ff5500] text-white'
                          : `${borderCls} text-neutral-400 hover:text-current`
                      }`}
                    >
                      {THEMES[key].label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  Şarkı Sözleri (Başlangıç satırları seçili · en fazla 4 satır)
                </div>
                {lyricLines.length === 0 ? (
                  <p className="text-xs text-neutral-500">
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
                          className={`w-full cursor-pointer rounded border px-2.5 py-1.5 text-left text-xs transition ${
                            active
                              ? 'border-[#ff5500] bg-[#ff5500]/10 font-medium'
                              : `${borderCls} text-neutral-500 hover:text-current`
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
              <div className={`rounded border p-2.5 ${borderCls}`}>
                <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                  Story Bağlantı Etiketi (Tıklanınca bu şarkıyı açar)
                </div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 truncate text-[11px] text-neutral-400">{trackUrl}</code>
                  <button
                    type="button"
                    onClick={copyTrackLink}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded border border-neutral-700 px-2 py-1 text-[11px] hover:border-[#ff5500]"
                  >
                    {linkCopied ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-500" /> Kopyalandı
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
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded bg-[#ff5500] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                <Share2 className="h-4 w-4" /> Instagram Story’de Paylaş (Link Kopyalanır)
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleShareOrDownload(false)}
                className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded border px-4 py-2 text-xs font-medium ${borderCls} hover:border-[#ff5500]`}
              >
                <Download className="h-3.5 w-3.5" /> PNG İndir (1080×1920)
              </button>
              {doneMsg && (
                <div className="flex items-start gap-1.5 text-xs text-emerald-500">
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
