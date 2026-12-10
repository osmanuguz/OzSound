import React, { useEffect, useMemo, useState } from 'react';
import { Check, Download, Instagram, Share2, X } from 'lucide-react';
import type { Track } from '../types/music';

type StoryTheme = 'dark' | 'light' | 'accent';

const THEMES: Record<
  StoryTheme,
  { label: string; bg: string; cardBg: string; fg: string; muted: string; accent: string }
> = {
  dark: {
    label: 'Koyu',
    bg: '#0c0c0c',
    cardBg: '#161616',
    fg: '#f5f5f5',
    muted: '#9a9a9a',
    accent: '#ff5500',
  },
  light: {
    label: 'Açık',
    bg: '#f5f5f5',
    cardBg: '#ffffff',
    fg: '#141414',
    muted: '#666666',
    accent: '#ff5500',
  },
  accent: {
    label: 'Turuncu',
    bg: '#ff5500',
    cardBg: '#141414',
    fg: '#ffffff',
    muted: '#ffe3d4',
    accent: '#ffffff',
  },
};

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

  useEffect(() => {
    if (lyricLines.length > 0) {
      setSelectedIndices(lyricLines.slice(0, 4).map((_, i) => i));
    } else {
      setSelectedIndices([]);
    }
    setDoneMsg(null);
  }, [track?.id, lyricLines]);

  if (!track) return null;

  const palette = THEMES[theme];
  const chosenLines =
    selectedIndices.length > 0
      ? selectedIndices
          .slice()
          .sort((a, b) => a - b)
          .map((i) => lyricLines[i])
          .filter(Boolean)
      : [];

  const toggleLine = (idx: number) => {
    setSelectedIndices((prev) => {
      if (prev.includes(idx)) return prev.filter((i) => i !== idx);
      if (prev.length >= 4) return [...prev.slice(1), idx];
      return [...prev, idx];
    });
  };

  const renderStoryBlob = async (): Promise<Blob | null> => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Arka plan
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, 1080, 1920);

    // Üst marka işareti
    ctx.fillStyle = palette.accent;
    ctx.beginPath();
    ctx.arc(104, 150, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.fg;
    ctx.font = '700 40px Inter, system-ui, sans-serif';
    ctx.fillText('OzSound', 136, 164);

    // Kapak + Başlık satırı
    const cardX = 88;
    const cardY = 260;
    ctx.fillStyle = palette.cardBg;
    ctx.fillRect(cardX, cardY, 156, 156);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 54px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(track.artist.slice(0, 2).toUpperCase(), cardX + 78, cardY + 98);
    ctx.textAlign = 'left';

    ctx.fillStyle = palette.fg;
    ctx.font = '700 48px Inter, system-ui, sans-serif';
    ctx.fillText(track.title.slice(0, 28), cardX + 188, cardY + 70);

    ctx.fillStyle = palette.muted;
    ctx.font = '500 34px Inter, system-ui, sans-serif';
    ctx.fillText(`${track.artist} · ${track.genre}`, cardX + 188, cardY + 124);

    // Şarkı Sözleri (veya enstrümantal açıklaması)
    const displayLines =
      chosenLines.length > 0
        ? chosenLines
        : [track.description || `${track.artist} — ${track.title}`];

    ctx.fillStyle = palette.fg;
    ctx.font = '700 62px Inter, system-ui, sans-serif';
    let y = 620;
    for (const raw of displayLines) {
      const wrapped = wrapCanvasText(ctx, raw, 900);
      for (const wLine of wrapped) {
        ctx.fillText(wLine, 88, y);
        y += 86;
      }
      y += 28;
    }

    // Minimal dalga formu
    const bars = track.waveform.slice(0, 42);
    const barW = 14;
    const gap = 8;
    const baseY = 1660;
    bars.forEach((p, idx) => {
      const h = Math.max(24, Math.round(p * 120));
      ctx.fillStyle = idx < 18 ? palette.accent : palette.muted;
      ctx.globalAlpha = idx < 18 ? 1 : 0.35;
      ctx.fillRect(88 + idx * (barW + gap), baseY - h, barW, h);
    });
    ctx.globalAlpha = 1;

    // Alt bilgi
    ctx.fillStyle = palette.muted;
    ctx.font = '500 30px Inter, system-ui, sans-serif';
    ctx.fillText('osmanuguz.github.io/OzSound', 88, 1780);

    return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  };

  const handleShareOrDownload = async (preferNativeShare: boolean) => {
    setBusy(true);
    try {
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
          text: chosenLines.join('\n') || `${track.title} — OzSound`,
          files: [file],
        });
        setDoneMsg('Paylaşım ekranı açıldı');
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = safeName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.setTimeout(() => URL.revokeObjectURL(url), 2000);
        setDoneMsg('1080×1920 Story PNG indirildi — Instagram Story’de paylaşabilirsin');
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
          {/* Canlı 9:16 Story Önizleme */}
          <div className="flex justify-center">
            <div
              className="flex aspect-[9/16] w-full max-w-[260px] flex-col justify-between rounded-lg border border-neutral-800 p-5"
              style={{ backgroundColor: palette.bg, color: palette.fg }}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: palette.accent }}
                />
                OzSound
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded text-xs font-bold text-white"
                    style={{ backgroundColor: palette.cardBg }}
                  >
                    {track.artist.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold">{track.title}</div>
                    <div className="truncate text-[10px]" style={{ color: palette.muted }}>
                      {track.artist}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 text-sm font-bold leading-snug">
                  {(chosenLines.length > 0
                    ? chosenLines
                    : [track.description || `${track.artist} — ${track.title}`]
                  ).map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex h-6 items-end gap-[2px]">
                  {track.waveform.slice(0, 28).map((p, idx) => (
                    <span
                      key={idx}
                      className="flex-1 rounded-[1px]"
                      style={{
                        height: `${Math.max(20, Math.round(p * 100))}%`,
                        backgroundColor: idx < 12 ? palette.accent : palette.muted,
                        opacity: idx < 12 ? 1 : 0.35,
                      }}
                    />
                  ))}
                </div>
                <div className="text-[9px]" style={{ color: palette.muted }}>
                  osmanuguz.github.io/OzSound
                </div>
              </div>
            </div>
          </div>

          {/* Tema & Söz Seçimi */}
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
                  Story’de Görünecek Sözler (En fazla 4 satır)
                </div>
                {lyricLines.length === 0 ? (
                  <p className="text-xs text-neutral-500">
                    Bu parçada şarkı sözü bulunmuyor; Story kartı parça bilgisi ve dalga formuyla hazırlanacak.
                  </p>
                ) : (
                  <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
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
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleShareOrDownload(true)}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded bg-[#ff5500] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                <Share2 className="h-4 w-4" /> Instagram Story’de Paylaş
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
                <div className="flex items-center gap-1.5 text-xs text-emerald-500">
                  <Check className="h-3.5 w-3.5 shrink-0" />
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
