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
  { id: 'obsidian', label: 'Koyu', bg1: '#141414', bg2: '#090909', text: '#ffffff', muted: '#a3a3a3', accent: '#ff5500' },
  { id: 'ember', label: 'Turuncu', bg1: '#2a1208', bg2: '#0e0907', text: '#ffffff', muted: '#d6a894', accent: '#ff5500' },
  { id: 'ivory', label: 'Açık', bg1: '#f5f5f4', bg2: '#e7e5e4', text: '#171717', muted: '#525252', accent: '#ff5500' },
] as const;

export function LyricQuoteModal({ isOpen, darkMode, track, onClose }: LyricQuoteModalProps) {
  const lines = useMemo(
    () => parseRawTimedLyrics(track?.lyrics, track?.durationSec || 180).map((l) => l.text),
    [track?.lyrics, track?.durationSec]
  );

  const [selectedIdx, setSelectedIdx] = useState<number[]>([0, 1]);
  const [themeId, setThemeId] = useState<(typeof CARD_THEMES)[number]['id']>('obsidian');
  const [statusMsg, setStatusMsg] = useState('');

  if (!isOpen || !track) return null;

  const validSelected = selectedIdx
    .filter((i) => i >= 0 && i < lines.length)
    .sort((a, b) => a - b);
  const activeLines =
    validSelected.length > 0 ? validSelected.map((i) => lines[i]) : lines.slice(0, 2);
  const theme = CARD_THEMES.find((t) => t.id === themeId) || CARD_THEMES[0];
  const borderCls = darkMode ? 'border-neutral-800' : 'border-neutral-200';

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

    // Arka plan
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, theme.bg1);
    grad.addColorStop(1, theme.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Ambiyans dairesi
    const glow = ctx.createRadialGradient(W * 0.25, H * 0.2, 40, W * 0.25, H * 0.2, 520);
    glow.addColorStop(0, 'rgba(255,85,0,0.22)');
    glow.addColorStop(1, 'rgba(255,85,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Üst kapak + başlık
    const pad = 88;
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
        ctx.roundRect(pad, pad, coverSize, coverSize, 16);
        ctx.clip();
        ctx.drawImage(img, pad, pad, coverSize, coverSize);
        ctx.restore();
      } catch {
        ctx.fillStyle = '#262626';
        ctx.beginPath();
        ctx.roundRect(pad, pad, coverSize, coverSize, 16);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#262626';
      ctx.beginPath();
      ctx.roundRect(pad, pad, coverSize, coverSize, 16);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 38px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(track.title.slice(0, 2).toUpperCase(), pad + coverSize / 2, pad + 70);
      ctx.textAlign = 'left';
    }

    ctx.fillStyle = theme.text;
    ctx.font = '700 40px Inter, system-ui, sans-serif';
    ctx.fillText(track.title.slice(0, 28), pad + coverSize + 28, pad + 52);
    ctx.fillStyle = theme.muted;
    ctx.font = '500 30px Inter, system-ui, sans-serif';
    ctx.fillText(track.artist.slice(0, 32), pad + coverSize + 28, pad + 94);

    // Tırnak işareti
    ctx.fillStyle = theme.accent;
    ctx.font = '700 110px Georgia, serif';
    ctx.fillText('“', pad - 6, pad + 270);

    // Seçili söz satırları (otomatik satır kırma)
    ctx.fillStyle = theme.text;
    ctx.font = '700 54px Inter, system-ui, sans-serif';
    let y = pad + 340;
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

    // Alt OzSound imzası
    ctx.fillStyle = theme.accent;
    ctx.beginPath();
    ctx.arc(pad + 12, H - pad - 12, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme.muted;
    ctx.font = '600 28px Inter, system-ui, sans-serif';
    ctx.fillText('OzSound · osmanuguz.github.io/OzSound', pad + 36, H - pad - 3);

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border ${
          darkMode
            ? 'border-neutral-800 bg-neutral-950 text-neutral-100'
            : 'border-neutral-200 bg-white text-neutral-900'
        }`}
      >
        <div className={`flex items-center justify-between border-b px-5 py-3.5 ${borderCls}`}>
          <div className="flex items-center gap-2">
            <Quote className="h-4 w-4 text-[#ff5500]" />
            <h2 className="text-sm font-bold">Şarkı Sözü Kartı Paylaş (1–4 satır seç)</h2>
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

        <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 md:grid-cols-2">
          {/* Sol: Satır Seçici */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-1.5">
              {CARD_THEMES.map((th) => (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => setThemeId(th.id)}
                  className={`cursor-pointer rounded border px-2.5 py-1 text-xs font-medium ${
                    themeId === th.id
                      ? 'border-[#ff5500] bg-[#ff5500] text-white'
                      : `${borderCls} text-neutral-400`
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
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded border px-3 py-2 text-left text-xs transition ${
                      picked
                        ? 'border-[#ff5500] bg-[#ff5500]/10 font-semibold text-[#ff5500]'
                        : `${borderCls} text-neutral-400 hover:text-current`
                    }`}
                  >
                    <span className="line-clamp-2">{line}</span>
                    {picked && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sağ: Canlı Önizleme Kartı */}
          <div className="flex flex-col items-center gap-4">
            <div
              className="flex aspect-[4/5] w-full max-w-[290px] flex-col justify-between rounded-2xl border border-white/10 p-6 shadow-2xl"
              style={{
                background: `linear-gradient(145deg, ${theme.bg1}, ${theme.bg2})`,
                color: theme.text,
              }}
            >
              <div className="flex items-center gap-3">
                {track.coverImageUrl ? (
                  <img
                    src={track.coverImageUrl}
                    alt={track.title}
                    className="h-10 w-10 rounded-md object-cover"
                  />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-md bg-neutral-800 text-xs font-bold text-white">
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
                <div className="font-serif text-3xl leading-none text-[#ff5500]">“</div>
                {activeLines.map((l, i) => (
                  <p key={i} className="text-base font-bold leading-snug tracking-tight">
                    {l}
                  </p>
                ))}
              </div>

              <div className="flex items-center gap-2 text-[10px] font-semibold" style={{ color: theme.muted }}>
                <span className="h-2 w-2 rounded-full bg-[#ff5500]" />
                OzSound
              </div>
            </div>

            <div className="flex w-full max-w-[290px] gap-2">
              <button
                type="button"
                onClick={handleDownload}
                className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded border px-3 py-2 text-xs font-semibold ${borderCls} hover:border-[#ff5500]`}
              >
                <Download className="h-3.5 w-3.5" /> PNG İndir
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded bg-[#ff5500] px-3 py-2 text-xs font-semibold text-white hover:opacity-90"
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
