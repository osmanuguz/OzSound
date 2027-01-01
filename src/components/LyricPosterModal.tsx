import React, { useEffect, useMemo, useState } from 'react';
import { Check, Download, Quote, X } from 'lucide-react';
import type { Track } from '../types/music';
import type { AppLang } from '../lib/i18n';

interface LyricPosterModalProps {
  track: Track | null;
  darkMode: boolean;
  lang?: AppLang;
  onClose: () => void;
}

const POSTER_THEMES = [
  { id: 'obsidian', label: 'Obsidyen', bg1: '#141418', bg2: '#09090B', fg: '#F5F5F5', muted: '#A1A1AA', accent: '#FF5500' },
  { id: 'ember', label: 'Stüdyo Turuncu', bg1: '#351508', bg2: '#0E0907', fg: '#FFFFFF', muted: '#D6B1A0', accent: '#FF5500' },
  { id: 'paper', label: 'Kağıt', bg1: '#FAFAFA', bg2: '#E5E5E5', fg: '#171717', muted: '#52525B', accent: '#FF5500' },
  { id: 'midnight', label: 'Gece', bg1: '#111827', bg2: '#070A12', fg: '#F8FAFC', muted: '#94A3B8', accent: '#FF5500' },
] as const;

function parseCleanLines(raw?: string): string[] {
  if (!raw || !raw.trim()) return [];
  return raw
    .split(/\r?\n/)
    .map((line) => line.replace(/\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]/g, '').trim())
    .filter((line) => line.length > 0 && line !== '...');
}

export const LyricPosterModal: React.FC<LyricPosterModalProps> = ({
  track,
  darkMode,
  lang = 'tr',
  onClose,
}) => {
  const isEn = lang === 'en';
  const lines = useMemo(() => parseCleanLines(track?.lyrics), [track?.lyrics]);
  const [selectedIdx, setSelectedIdx] = useState<number[]>([]);
  const [themeId, setThemeId] = useState<(typeof POSTER_THEMES)[number]['id']>('obsidian');
  const [format, setFormat] = useState<'post' | 'story'>('post');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (lines.length >= 2) setSelectedIdx([0, 1]);
    else if (lines.length === 1) setSelectedIdx([0]);
    else setSelectedIdx([]);
  }, [track?.id, lines.length]);

  if (!track) return null;

  const theme = POSTER_THEMES.find((t) => t.id === themeId) || POSTER_THEMES[0];
  const chosenLines =
    selectedIdx.length > 0
      ? selectedIdx.map((i) => lines[i]).filter(Boolean)
      : [track.description || track.title];

  const toggleLine = (idx: number) => {
    setSelectedIdx((prev) => {
      if (prev.includes(idx)) {
        return prev.length > 1 ? prev.filter((x) => x !== idx) : prev;
      }
      const next = prev.length >= 4 ? [...prev.slice(1), idx] : [...prev, idx];
      return next.sort((a, b) => a - b);
    });
  };

  const handleDownloadPng = async () => {
    setDownloading(true);
    try {
      const w = 1080;
      const h = format === 'story' ? 1920 : 1350;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, theme.bg1);
      grad.addColorStop(1, theme.bg2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = theme.id === 'paper' ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.09)';
      ctx.lineWidth = 3;
      ctx.strokeRect(56, 56, w - 112, h - 112);

      // Üst şarkı başlığı
      const topY = format === 'story' ? 220 : 140;
      if (track.coverImageUrl) {
        try {
          const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new Image();
            el.crossOrigin = 'anonymous';
            el.onload = () => resolve(el);
            el.onerror = reject;
            el.src = track.coverImageUrl!;
          });
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(108, topY, 128, 128, 22);
          ctx.clip();
          ctx.drawImage(img, 108, topY, 128, 128);
          ctx.restore();
        } catch {
          ctx.fillStyle = theme.accent;
          ctx.fillRect(108, topY, 128, 128);
        }
      } else {
        ctx.fillStyle = '#242429';
        ctx.fillRect(108, topY, 128, 128);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 44px system-ui, sans-serif';
        ctx.fillText(track.title.slice(0, 2).toUpperCase(), 140, topY + 80);
      }

      ctx.fillStyle = theme.fg;
      ctx.font = '800 42px system-ui, -apple-system, sans-serif';
      ctx.fillText(track.title.slice(0, 28), 268, topY + 56);

      ctx.fillStyle = theme.muted;
      ctx.font = '600 32px system-ui, -apple-system, sans-serif';
      ctx.fillText(track.artist.slice(0, 32), 268, topY + 104);

      // Alıntı işareti
      const quoteStartY = format === 'story' ? 540 : 420;
      ctx.fillStyle = theme.accent;
      ctx.font = '900 112px Georgia, serif';
      ctx.fillText('“', 102, quoteStartY);

      // Satır sarma + çizim
      ctx.fillStyle = theme.fg;
      ctx.font = '800 58px system-ui, -apple-system, sans-serif';
      const maxWidth = w - 216;
      let cursorY = quoteStartY + 84;
      for (const rawLine of chosenLines) {
        const words = rawLine.split(/\s+/);
        let current = '';
        for (const word of words) {
          const test = current ? `${current} ${word}` : word;
          if (ctx.measureText(test).width > maxWidth && current) {
            ctx.fillText(current, 108, cursorY);
            cursorY += 76;
            current = word;
          } else {
            current = test;
          }
        }
        if (current) {
          ctx.fillText(current, 108, cursorY);
          cursorY += 96;
        }
      }

      // Alt ozsound.com damgası + stilize QR kutusu
      const footY = h - 140;
      ctx.fillStyle = theme.accent;
      ctx.beginPath();
      ctx.arc(124, footY - 12, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = theme.fg;
      ctx.font = '800 34px system-ui, sans-serif';
      ctx.fillText('OzSound', 154, footY);

      ctx.fillStyle = theme.muted;
      ctx.font = '600 26px system-ui, sans-serif';
      ctx.fillText('ozsound.com', 330, footY);

      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `ozsound-soz-${track.title.replace(/[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ_-]/g, '') || 'poster'}.png`;
      a.click();
    } finally {
      setDownloading(false);
    }
  };

  const modalCls = darkMode
    ? 'border-[#242429] bg-[#131316] text-neutral-100'
    : 'border-neutral-200 bg-white text-neutral-900';
  const borderCls = darkMode ? 'border-[#242429]' : 'border-neutral-200';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Lyric Poster Studio' : 'Şarkı Sözü Poster Stüdyosu'}
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border shadow-2xl ${modalCls}`}
      >
        <div className={`flex items-center justify-between border-b px-5 py-4 ${borderCls}`}>
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#ff5500]/15 text-[#ff5500]">
              <Quote className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-extrabold tracking-tight">
                {isEn ? 'Lyric Poster Studio' : 'Şarkı Sözü Poster Stüdyosu'}
              </h3>
              <p className="text-[11px] text-neutral-400">
                {isEn
                  ? 'Pick 1–4 lyric lines & download a high-res poster'
                  : '1–4 satır seç, yüksek çözünürlüklü PNG poster indir'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="cursor-pointer rounded-full p-1.5 text-neutral-400 hover:text-current"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 md:grid-cols-12">
          {/* Canlı Önizleme */}
          <div className="flex flex-col items-center gap-3 md:col-span-6">
            <div
              className={`flex w-full max-w-[300px] flex-col justify-between rounded-2xl border p-6 shadow-xl transition-all ${
                format === 'story' ? 'aspect-[9/16]' : 'aspect-[4/5]'
              }`}
              style={{
                background: `linear-gradient(145deg, ${theme.bg1}, ${theme.bg2})`,
                borderColor:
                  theme.id === 'paper' ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.1)',
                color: theme.fg,
              }}
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-[#242429]">
                  {track.coverImageUrl ? (
                    <img
                      src={track.coverImageUrl}
                      alt={track.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs font-black text-white">
                      {track.title.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs font-extrabold">{track.title}</div>
                  <div className="truncate text-[11px]" style={{ color: theme.muted }}>
                    {track.artist}
                  </div>
                </div>
              </div>

              <div className="my-auto space-y-2 py-4">
                <div className="text-3xl font-black leading-none text-[#ff5500]">“</div>
                {chosenLines.map((line, i) => (
                  <p key={`prev-${i}`} className="text-base font-extrabold leading-snug">
                    {line}
                  </p>
                ))}
              </div>

              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#ff5500]" />
                  OzSound
                </span>
                <span style={{ color: theme.muted }}>ozsound.com</span>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-1.5">
              {POSTER_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setThemeId(t.id)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                    themeId === t.id
                      ? 'border-[#ff5500] bg-[#ff5500] text-white'
                      : `${borderCls} text-neutral-400 hover:text-current`
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFormat('post')}
                className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold ${
                  format === 'post'
                    ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]'
                    : borderCls
                }`}
              >
                4:5 Post
              </button>
              <button
                type="button"
                onClick={() => setFormat('story')}
                className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold ${
                  format === 'story'
                    ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]'
                    : borderCls
                }`}
              >
                9:16 Story
              </button>
            </div>
          </div>

          {/* Satır Seçici */}
          <div className="flex flex-col gap-3 md:col-span-6">
            <div className="text-xs font-bold text-neutral-400">
              {isEn ? 'Select up to 4 lines' : 'En fazla 4 satır seç'} ({selectedIdx.length}/4)
            </div>
            <div className="max-h-72 flex-1 space-y-1.5 overflow-y-auto pr-1">
              {lines.length === 0 ? (
                <p className="py-8 text-center text-xs text-neutral-500">
                  {isEn
                    ? 'No lyrics added for this track yet — card uses track title.'
                    : 'Bu parçada henüz şarkı sözü yok — kart parça başlığıyla oluşturulur.'}
                </p>
              ) : (
                lines.map((line, i) => {
                  const picked = selectedIdx.includes(i);
                  return (
                    <button
                      key={`ln-${i}`}
                      type="button"
                      onClick={() => toggleLine(i)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition ${
                        picked
                          ? 'border-[#ff5500] bg-[#ff5500]/14 font-bold text-[#ff5500]'
                          : `${borderCls} hover:border-[#ff5500]/50`
                      }`}
                    >
                      <span className="flex-1">{line}</span>
                      {picked && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>

            <button
              type="button"
              disabled={downloading}
              onClick={handleDownloadPng}
              className="mt-auto inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#ff5500] py-2.5 text-xs font-bold text-white transition hover:brightness-110 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {downloading
                ? isEn
                  ? 'Rendering PNG...'
                  : 'PNG Hazırlanıyor...'
                : isEn
                  ? 'Download High-Res Poster (PNG)'
                  : 'Yüksek Çözünürlüklü Poster İndir (PNG)'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
