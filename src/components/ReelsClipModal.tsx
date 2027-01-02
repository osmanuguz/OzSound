import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Film, Image as ImageIcon, Play, Square, X } from 'lucide-react';
import type { Track } from '../types/music';
import type { AppLang } from '../lib/i18n';
import { formatTime } from '../store/useMusicStore';
import { parseRawTimedLyrics } from '../lib/timedLyrics';

interface ReelsClipModalProps {
  track: Track | null;
  darkMode: boolean;
  lang: AppLang;
  onClose: () => void;
}

type ClipTheme = 'obsidian' | 'orange' | 'crimson' | 'gold';

const THEME_PALETTES: Record<ClipTheme, { labelTr: string; labelEn: string; bg1: string; bg2: string; accent: string }> = {
  obsidian: { labelTr: 'Obsidyen', labelEn: 'Obsidian', bg1: '#09090C', bg2: '#18181E', accent: '#FF5500' },
  orange: { labelTr: 'Turuncu Stüdyo', labelEn: 'Orange Studio', bg1: '#1A0B05', bg2: '#0B0B0D', accent: '#FF6B1A' },
  crimson: { labelTr: 'Sahne Kızılı', labelEn: 'Stage Crimson', bg1: '#1B070E', bg2: '#0B0B0D', accent: '#E11D48' },
  gold: { labelTr: 'Altın Plak', labelEn: 'Gold Vinyl', bg1: '#171206', bg2: '#0B0B0D', accent: '#EAB308' },
};

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export const ReelsClipModal: React.FC<ReelsClipModalProps> = ({
  track,
  darkMode,
  lang,
  onClose,
}) => {
  const isEn = lang === 'en';
  const maxStart = Math.max(0, (track?.durationSec || 60) - 15);
  const [startSec, setStartSec] = useState<number>(() =>
    Math.min(maxStart, track?.hookStartSec ?? Math.min(25, Math.floor((track?.durationSec || 60) * 0.25)))
  );
  const [clipLen, setClipLen] = useState<15 | 30>(15);
  const [theme, setTheme] = useState<ClipTheme>('obsidian');
  const [tagline, setTagline] = useState<string>('');
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportPct, setExportPct] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const coverImgRef = useRef<HTMLImageElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const previewStartRef = useRef<number>(0);

  const parsedLyrics = useMemo(() => {
    if (!track?.lyrics) return [];
    const synced = parseRawTimedLyrics(track.lyrics, track.durationSec || 180);
    if (synced.length > 0) return synced.map((s) => ({ timeSec: s.timeSec, text: s.text }));
    return track.lyrics
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((text, idx) => ({ timeSec: startSec + idx * 3.2, text }));
  }, [track?.lyrics, startSec]);

  useEffect(() => {
    if (!track) return;
    setStartSec(
      Math.min(
        Math.max(0, track.durationSec - 15),
        track.hookStartSec ?? Math.min(25, Math.floor(track.durationSec * 0.25))
      )
    );
    coverImgRef.current = null;
    if (track.coverImageUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        coverImgRef.current = img;
      };
      img.src = track.coverImageUrl;
    }
  }, [track]);

  const drawReelFrame = (ctx: CanvasRenderingContext2D, W: number, H: number, elapsedSec: number) => {
    if (!track) return;
    const pal = THEME_PALETTES[theme];
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, pal.bg1);
    grad.addColorStop(1, pal.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle radial studio aura
    const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * ((track.bpm || 112) / 60) * Math.PI * 2);
    const aura = ctx.createRadialGradient(W / 2, H * 0.34, 40, W / 2, H * 0.34, W * (0.58 + pulse * 0.05));
    aura.addColorStop(0, `${pal.accent}44`);
    aura.addColorStop(0.6, `${pal.accent}10`);
    aura.addColorStop(1, 'transparent');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, W, H);

    // Top OzSound badge
    ctx.save();
    drawRoundedRect(ctx, W / 2 - 170, H * 0.085, 340, 56, 28);
    ctx.fillStyle = 'rgba(20,20,26,0.9)';
    ctx.fill();
    ctx.strokeStyle = `${pal.accent}88`;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(W / 2 - 132, H * 0.085 + 28, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${Math.round(W * 0.025)}px "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText("OZSOUND'DA DİNLE", W / 2 + 12, H * 0.085 + 37);
    ctx.restore();

    // Cover card
    const coverSize = Math.round(W * 0.62);
    const cx = (W - coverSize) / 2;
    const cy = Math.round(H * 0.165);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = 48;
    ctx.shadowOffsetY = 20;
    drawRoundedRect(ctx, cx, cy, coverSize, coverSize, 38);
    ctx.fillStyle = '#141418';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.clip();
    if (coverImgRef.current) {
      ctx.drawImage(coverImgRef.current, cx, cy, coverSize, coverSize);
    } else {
      const cg = ctx.createLinearGradient(cx, cy, cx + coverSize, cy + coverSize);
      cg.addColorStop(0, `${pal.accent}55`);
      cg.addColorStop(1, '#101015');
      ctx.fillStyle = cg;
      ctx.fillRect(cx, cy, coverSize, coverSize);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 ${Math.round(coverSize * 0.34)}px "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText((track.title[0] || 'O').toUpperCase(), W / 2, cy + coverSize * 0.61);
    }
    ctx.restore();

    // Cover border
    ctx.save();
    drawRoundedRect(ctx, cx, cy, coverSize, coverSize, 38);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();

    // Track title & artist
    const textY = cy + coverSize + Math.round(H * 0.055);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${Math.round(W * 0.058)}px "Segoe UI", sans-serif`;
    const clippedTitle = track.title.length > 26 ? `${track.title.slice(0, 25)}…` : track.title;
    ctx.fillText(clippedTitle, W / 2, textY);

    ctx.fillStyle = '#B4B4C2';
    ctx.font = `600 ${Math.round(W * 0.034)}px "Segoe UI", sans-serif`;
    ctx.fillText(`${track.artist}  ·  ${track.genre}`, W / 2, textY + Math.round(H * 0.032));

    // Active synced lyric or tagline box
    const playTime = startSec + (elapsedSec % clipLen);
    let activeLine = tagline.trim();
    if (!activeLine && parsedLyrics.length > 0) {
      let best = parsedLyrics[0].text;
      for (const ln of parsedLyrics) {
        if (ln.timeSec <= playTime + 0.3) best = ln.text;
      }
      activeLine = best;
    }
    if (!activeLine) {
      activeLine = isEn ? 'Discover independent voices on OzSound' : 'Bağımsız sesleri OzSound ile keşfet';
    }

    const boxY = textY + Math.round(H * 0.065);
    const boxW = Math.round(W * 0.84);
    const boxH = Math.round(H * 0.115);
    drawRoundedRect(ctx, (W - boxW) / 2, boxY, boxW, boxH, 28);
    ctx.fillStyle = 'rgba(255,255,255,0.055)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(W * 0.034)}px "Segoe UI", sans-serif`;
    const words = activeLine.split(/\s+/);
    const lines: string[] = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(test).width > boxW - 64 && cur) {
        lines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    const shownLines = lines.slice(0, 2);
    shownLines.forEach((ln, idx) => {
      const ly = boxY + boxH / 2 + (idx - (shownLines.length - 1) / 2) * Math.round(W * 0.046) + 10;
      ctx.fillText(ln, W / 2, ly);
    });

    // Animated waveform equalizer bars
    const waveY = boxY + boxH + Math.round(H * 0.088);
    const bars = 32;
    const barW = Math.round(W * 0.013);
    const gap = Math.round(W * 0.012);
    const totalW = bars * (barW + gap) - gap;
    const startX = (W - totalW) / 2;
    for (let i = 0; i < bars; i++) {
      const wfVal = track.waveform[i % Math.max(1, track.waveform.length)] || 0.4;
      const anim = 0.35 + 0.65 * Math.abs(Math.sin(elapsedSec * 5.2 + i * 0.48));
      const bh = Math.round((24 + wfVal * 78) * anim * (0.85 + 0.2 * pulse));
      const bx = startX + i * (barW + gap);
      const prog = (elapsedSec % clipLen) / clipLen;
      ctx.fillStyle = i / bars <= prog ? pal.accent : 'rgba(255,255,255,0.22)';
      drawRoundedRect(ctx, bx, waveY - bh / 2, barW, bh, barW / 2);
      ctx.fill();
    }

    // Progress & footer watermark
    const footY = Math.round(H * 0.89);
    ctx.fillStyle = pal.accent;
    drawRoundedRect(ctx, W * 0.22, footY - 46, W * 0.56, 74, 37);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${Math.round(W * 0.035)}px "Segoe UI", sans-serif`;
    ctx.fillText('ozsound.com', W / 2, footY + 4);

    ctx.fillStyle = '#8F8FA0';
    ctx.font = `600 ${Math.round(W * 0.022)}px "Segoe UI", sans-serif`;
    ctx.fillText(
      `${formatTime(Math.floor(playTime))} / ${formatTime(track.durationSec)}  ·  OzSound Reels Klip`,
      W / 2,
      footY + 62
    );
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !track) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!previewPlaying) {
      drawReelFrame(ctx, canvas.width, canvas.height, 2.4);
      return;
    }

    previewStartRef.current = performance.now();
    const loop = () => {
      const elapsed = (performance.now() - previewStartRef.current) / 1000;
      drawReelFrame(ctx, canvas.width, canvas.height, elapsed);
      if (elapsed < clipLen) {
        rafRef.current = requestAnimationFrame(loop);
      } else {
        setPreviewPlaying(false);
      }
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  });

  if (!track) return null;

  const handleDownloadPng = () => {
    const off = document.createElement('canvas');
    off.width = 1080;
    off.height = 1920;
    const ctx = off.getContext('2d');
    if (!ctx) return;
    drawReelFrame(ctx, 1080, 1920, 3.0);
    const a = document.createElement('a');
    a.href = off.toDataURL('image/png');
    a.download = `ozsound-reels-${track.title.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}.png`;
    a.click();
    setStatusMsg(isEn ? '1080×1920 Reels cover PNG downloaded.' : '1080×1920 Reels kapak PNG indirildi.');
  };

  const handleExportVideo = async () => {
    if (exporting) return;
    if (typeof MediaRecorder === 'undefined') {
      setStatusMsg(isEn ? 'Video export not supported on this browser; use PNG.' : 'Bu tarayıcı video kaydını desteklemiyor; PNG indirebilirsin.');
      return;
    }
    setExporting(true);
    setExportPct(0);
    setStatusMsg(isEn ? `Recording ${clipLen}s vertical clip...` : `${clipLen} saniyelik dikey Reels klibi kaydediliyor...`);

    const off = document.createElement('canvas');
    off.width = 720;
    off.height = 1280;
    const ctx = off.getContext('2d');
    if (!ctx) {
      setExporting(false);
      return;
    }

    const mimeCandidates = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
    const stream = off.captureStream(30);

    // Try attaching track audio if same-origin/blob; otherwise record clean video clip
    let audioEl: HTMLAudioElement | null = null;
    let audioCtx: AudioContext | null = null;
    try {
      if (track.audioUrl) {
        audioEl = new Audio(track.audioUrl);
        audioEl.crossOrigin = 'anonymous';
        audioEl.currentTime = startSec;
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtx = new Ctx();
        const src = audioCtx.createMediaElementSource(audioEl);
        const dest = audioCtx.createMediaStreamDestination();
        src.connect(dest);
        dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
        await audioEl.play().catch(() => {});
      }
    } catch {
      // Fallback to silent visual reel if CORS restricts capture
    }

    const chunks: BlobPart[] = [];
    const rec = new MediaRecorder(stream, {
      mimeType: mimeType || undefined,
      videoBitsPerSecond: 3800000,
    });
    rec.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const done = new Promise<void>((resolve) => {
      rec.onstop = () => {
        const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
        const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ozsound-reels-${track.title.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}-${clipLen}s.${ext}`;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 5000);
        setStatusMsg(
          isEn
            ? `Vertical ${clipLen}s Reels clip (.${ext}) exported!`
            : `${clipLen} saniyelik dikey Reels klibi (.${ext}) indirildi!`
        );
        resolve();
      };
    });

    rec.start(250);
    const startTs = performance.now();
    await new Promise<void>((resolve) => {
      const tick = () => {
        const elapsed = (performance.now() - startTs) / 1000;
        drawReelFrame(ctx, off.width, off.height, elapsed);
        setExportPct(Math.min(100, Math.round((elapsed / clipLen) * 100)));
        if (elapsed >= clipLen) {
          rec.stop();
          if (audioEl) {
            audioEl.pause();
            audioEl.src = '';
          }
          if (audioCtx) {
            audioCtx.close().catch(() => {});
          }
          resolve();
        } else {
          requestAnimationFrame(tick);
        }
      };
      requestAnimationFrame(tick);
    });
    await done;
    setExporting(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Reels / TikTok Clip Studio' : 'Reels / TikTok Klip Oluşturucu'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border shadow-2xl ${
          darkMode ? 'border-[#242429] bg-[#131316] text-neutral-100' : 'border-neutral-200 bg-white text-neutral-900'
        }`}
      >
        <div className={`flex items-center justify-between border-b px-5 py-4 ${darkMode ? 'border-[#242429]' : 'border-neutral-200'}`}>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ff5500]/15 text-[#ff5500]">
              <Film className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold">{isEn ? '15–30s Reels / TikTok Clip Exporter' : '15–30 sn Reels / TikTok Klip Oluşturucu'}</h2>
              <p className="text-[11px] text-neutral-400">{track.title} · {track.artist}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/10 text-neutral-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-5 overflow-y-auto p-5 md:grid-cols-[240px_1fr]">
          {/* Live 9:16 Preview */}
          <div className="flex flex-col items-center gap-3">
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#08080a] shadow-xl">
              <canvas ref={canvasRef} width={360} height={640} className="h-[410px] w-[230px] object-contain" />
            </div>
            <button
              type="button"
              onClick={() => setPreviewPlaying((v) => !v)}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs font-semibold hover:bg-white/10"
            >
              {previewPlaying ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {previewPlaying ? (isEn ? 'Stop Preview' : 'Önizlemeyi Durdur') : (isEn ? 'Animate Preview' : 'Animasyonu Önizle')}
            </button>
          </div>

          {/* Controls */}
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-neutral-400">
                {isEn ? `Hook Start Time (${formatTime(startSec)})` : `Nakarat Başlangıç Saniyesi (${formatTime(startSec)})`}
              </label>
              <input
                type="range"
                min={0}
                max={Math.max(0, track.durationSec - clipLen)}
                value={Math.min(startSec, Math.max(0, track.durationSec - clipLen))}
                onChange={(e) => setStartSec(Number(e.target.value))}
                className="w-full accent-[#ff5500]"
              />
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-neutral-400">
                {isEn ? 'Clip Duration' : 'Klip Süresi'}
              </span>
              <div className="flex gap-2">
                {([15, 30] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setClipLen(sec)}
                    className={`flex-1 cursor-pointer rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      clipLen === sec
                        ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]'
                        : 'border-white/10 bg-white/[0.04] text-neutral-300'
                    }`}
                  >
                    {sec} {isEn ? 'sec' : 'saniye'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-neutral-400">
                {isEn ? 'Matte Studio Theme' : 'Mat Stüdyo Teması'}
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(THEME_PALETTES) as ClipTheme[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setTheme(k)}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      theme === k
                        ? 'border-[#ff5500] bg-[#ff5500]/15 text-white'
                        : 'border-white/10 bg-white/[0.04] text-neutral-300'
                    }`}
                  >
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: THEME_PALETTES[k].accent }} />
                    {isEn ? THEME_PALETTES[k].labelEn : THEME_PALETTES[k].labelTr}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-neutral-400">
                {isEn ? 'Custom Caption (optional — overrides auto lyrics)' : 'Özel Vurgu Metni (opsiyonel — boşsa akan sözler kullanılır)'}
              </label>
              <input
                type="text"
                maxLength={90}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder={isEn ? 'Out now on OzSound...' : 'Yeni teklime kulak ver...'}
                className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs text-white placeholder:text-neutral-500 focus:border-[#ff5500] focus:outline-none"
              />
            </div>

            {exporting && (
              <div className="space-y-1.5 rounded-xl border border-[#ff5500]/30 bg-[#ff5500]/10 p-3">
                <div className="flex justify-between text-xs font-semibold text-[#ff7a33]">
                  <span>{isEn ? 'Rendering 9:16 Reels clip...' : '9:16 Reels videosu işleniyor...'}</span>
                  <span>%{exportPct}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full bg-[#ff5500] transition-all" style={{ width: `${exportPct}%` }} />
                </div>
              </div>
            )}

            {statusMsg && !exporting && (
              <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                {statusMsg}
              </p>
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                disabled={exporting}
                onClick={handleExportVideo}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#ff5500] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#ff6a1a] disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                {exporting
                  ? `${exportPct}%`
                  : isEn
                    ? `Export ${clipLen}s Reels Video`
                    : `${clipLen} sn Reels Videosu İndir`}
              </button>
              <button
                type="button"
                onClick={handleDownloadPng}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-neutral-200 hover:bg-white/10"
              >
                <ImageIcon className="h-4 w-4" />
                {isEn ? '9:16 Cover PNG' : '9:16 Kapak PNG'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
