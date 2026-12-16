import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Mic,
  Pause,
  Play,
  Square,
  Timer,
  Trash2,
} from 'lucide-react';
import type { AppLang } from '../lib/i18n';

interface StudioToolsProps {
  darkMode: boolean;
  lang?: AppLang;
}

const NOTEPAD_KEY = 'ozsound-studio-lyrics-draft-v1';

export function StudioTools({ darkMode, lang = 'tr' }: StudioToolsProps) {
  const isEn = lang === 'en';
  const borderCls = darkMode ? 'border-neutral-800' : 'border-neutral-200';
  const cardCls = darkMode ? 'border-neutral-800 bg-neutral-900/50' : 'border-neutral-200 bg-white';
  const inputCls = darkMode
    ? 'w-full rounded border border-neutral-800 bg-neutral-950 px-3 py-2 text-xs text-neutral-100 placeholder:text-neutral-600 focus:border-[#ff5500] focus:outline-none'
    : 'w-full rounded border border-neutral-300 bg-neutral-50 px-3 py-2 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-[#ff5500] focus:outline-none';

  // --- 1. Mikrofon Demo Kaydedici ---
  const [recording, setRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [recError, setRecError] = useState<string | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => setRecordSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [recording]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    };
  }, [recordedUrl]);

  const startRecording = async () => {
    setRecError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setRecError(
        isEn
          ? 'Microphone recording is not supported in this browser.'
          : 'Bu tarayıcıda mikrofon kaydı desteklenmiyor.'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const mr = new MediaRecorder(stream);
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
        if (recordedUrl) URL.revokeObjectURL(recordedUrl);
        setRecordedUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setRecordSec(0);
      setRecording(true);
    } catch {
      setRecError(
        isEn
          ? 'Microphone permission denied.'
          : 'Mikrofon izni verilmedi veya mikrofon bulunamadı.'
      );
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  // --- 2. Web Audio Metronom & Tap Tempo ---
  const [bpm, setBpm] = useState(110);
  const [metroRunning, setMetroRunning] = useState(false);
  const [beat, setBeat] = useState(0);
  const metroCtxRef = useRef<AudioContext | null>(null);
  const tapTimesRef = useRef<number[]>([]);

  useEffect(() => {
    if (!metroRunning) {
      setBeat(0);
      return;
    }
    const playClick = (accent: boolean) => {
      try {
        if (!metroCtxRef.current) {
          const Ctx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          metroCtxRef.current = new Ctx();
        }
        const ctx = metroCtxRef.current;
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = accent ? 1100 : 760;
        gain.gain.setValueAtTime(accent ? 0.25 : 0.14, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.065);
      } catch {
        // Ses bağlamı engellenirse sessizce geç
      }
    };

    let current = 0;
    playClick(true);
    setBeat(1);
    const intervalMs = Math.max(250, Math.round(60000 / bpm));
    const id = window.setInterval(() => {
      current = (current + 1) % 4;
      playClick(current === 0);
      setBeat(current + 1);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [metroRunning, bpm]);

  const handleTapTempo = () => {
    const now = Date.now();
    const recent = tapTimesRef.current.filter((t) => now - t < 2500);
    recent.push(now);
    tapTimesRef.current = recent.slice(-6);
    if (recent.length >= 2) {
      let sum = 0;
      for (let i = 1; i < recent.length; i++) sum += recent[i] - recent[i - 1];
      const avg = sum / (recent.length - 1);
      const computed = Math.round(60000 / avg);
      if (computed >= 40 && computed <= 220) setBpm(computed);
    }
  };

  // --- 3. Şarkı Sözü Taslak Defteri ---
  const [draft, setDraft] = useState<string>(() => {
    try {
      return window.localStorage.getItem(NOTEPAD_KEY) || '';
    } catch {
      return '';
    }
  });
  const [copiedDraft, setCopiedDraft] = useState(false);

  const handleDraftChange = (val: string) => {
    setDraft(val);
    try {
      window.localStorage.setItem(NOTEPAD_KEY, val);
    } catch {
      // Sessizce geç
    }
  };

  const wordCount = draft.trim() ? draft.trim().split(/\s+/).length : 0;
  const lineCount = draft.trim() ? draft.split(/\r?\n/).filter((l) => l.trim()).length : 0;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Sol Kolon: Demo Kaydedici + Metronom */}
      <div className="space-y-4">
        {/* 1. Mikrofon Demo Kaydedici */}
        <div className={`rounded-lg border p-4 space-y-3 ${cardCls}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Mic className="h-4 w-4 text-[#ff5500]" />
              {isEn ? 'Demo Voice Recorder' : 'Hızlı Demo Kaydedici'}
            </div>
            <span className="text-xs tabular-nums text-neutral-500">
              {Math.floor(recordSec / 60)}:{String(recordSec % 60).padStart(2, '0')}
            </span>
          </div>
          <p className="text-xs text-neutral-500">
            {isEn
              ? 'Record a vocal idea or acoustic demo directly from your mic and download it.'
              : 'Vokal veya akustik fikrini doğrudan mikrofondan kaydet, dinle ve indir.'}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            {!recording ? (
              <button
                type="button"
                onClick={startRecording}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-[#ff5500] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
              >
                <Mic className="h-3.5 w-3.5" />
                {isEn ? 'Start Recording' : 'Kayda Başla'}
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
              >
                <Square className="h-3 w-3 fill-current" />
                {isEn ? 'Stop' : 'Kaydı Durdur'}
              </button>
            )}

            {recordedUrl && !recording && (
              <>
                <a
                  href={recordedUrl}
                  download={`ozsound-demo-${Date.now()}.webm`}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-medium hover:border-[#ff5500] hover:text-[#ff5500] ${borderCls}`}
                >
                  <Download className="h-3.5 w-3.5" />
                  {isEn ? 'Download' : 'İndir'}
                </a>
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(recordedUrl);
                    setRecordedUrl(null);
                    setRecordSec(0);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 px-2 py-1.5 text-xs text-neutral-500 hover:text-red-500"
                >
                  <Trash2 className="h-3.5 w-3.5" /> {isEn ? 'Clear' : 'Temizle'}
                </button>
              </>
            )}
          </div>

          {recError && <p className="text-xs text-red-500">{recError}</p>}

          {recordedUrl && !recording && (
            <audio controls src={recordedUrl} className="mt-1 h-9 w-full" />
          )}
        </div>

        {/* 2. Metronom & Tap Tempo */}
        <div className={`rounded-lg border p-4 space-y-3 ${cardCls}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Timer className="h-4 w-4 text-[#ff5500]" />
              {isEn ? 'Metronome & Tap Tempo' : 'Metronom & BPM Bulucu'}
            </div>
            <span className="text-sm font-bold tabular-nums text-[#ff5500]">{bpm} BPM</span>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="range"
              min={40}
              max={220}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              aria-label="BPM"
              className="h-1.5 flex-1 cursor-pointer accent-[#ff5500]"
            />
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4].map((n) => (
                <span
                  key={n}
                  className={`h-2.5 w-2.5 rounded-full transition-transform ${
                    beat === n
                      ? n === 1
                        ? 'scale-125 bg-[#ff5500]'
                        : 'scale-110 bg-neutral-200'
                      : darkMode
                        ? 'bg-neutral-800'
                        : 'bg-neutral-300'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMetroRunning((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold ${
                metroRunning
                  ? 'bg-[#ff5500] text-white'
                  : `border ${borderCls} hover:border-[#ff5500] hover:text-[#ff5500]`
              }`}
            >
              {metroRunning ? (
                <>
                  <Pause className="h-3.5 w-3.5" /> {isEn ? 'Stop' : 'Durdur'}
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" /> {isEn ? 'Start' : 'Başlat'}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleTapTempo}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-medium hover:border-[#ff5500] hover:text-[#ff5500] active:scale-95 ${borderCls}`}
            >
              Tap Tempo
            </button>
          </div>
        </div>
      </div>

      {/* Sağ Kolon: Şarkı Sözü Taslak Defteri */}
      <div className={`flex flex-col rounded-lg border p-4 space-y-2.5 ${cardCls}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <FileText className="h-4 w-4 text-[#ff5500]" />
            {isEn ? 'Lyric Draft Notepad' : 'Şarkı Sözü Taslak Defteri'}
          </div>
          <div className="flex items-center gap-2 text-[11px] text-neutral-500">
            <span className="tabular-nums">
              {lineCount} {isEn ? 'lines' : 'satır'} · {wordCount} {isEn ? 'words' : 'kelime'}
            </span>
            {draft.trim() && (
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(draft).catch(() => {});
                  setCopiedDraft(true);
                  window.setTimeout(() => setCopiedDraft(false), 1800);
                }}
                className="inline-flex cursor-pointer items-center gap-1 text-[#ff5500] hover:underline"
              >
                {copiedDraft ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-500" /> {isEn ? 'Copied' : 'Kopyalandı'}
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" /> {isEn ? 'Copy' : 'Kopyala'}
                  </>
                )}
              </button>
            )}
          </div>
        </div>
        <textarea
          rows={9}
          value={draft}
          onChange={(e) => handleDraftChange(e.target.value)}
          placeholder={
            isEn
              ? 'Write your lyrics, chord ideas or song notes here (auto-saved)...'
              : 'Yeni şarkı sözlerini, nakarat fikirlerini veya akor notlarını buraya yaz (otomatik kaydedilir)...'
          }
          className={`${inputCls} flex-1 resize-y leading-relaxed`}
        />
      </div>
    </div>
  );
}
