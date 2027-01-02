import React, { useEffect, useState } from 'react';
import { ArrowLeft, CalendarClock, Upload, X, Image as ImageIcon, Check, Lock, Palette, Repeat2, Sparkles } from 'lucide-react';
import { publishTrackSchema } from '../schemas/trackSchema';
import { COVER_GRADIENTS } from '../store/useMusicStore';
import { saveAudioBlob } from '../lib/audioDb';
import { generateWaveform } from '../lib/audioEngine';
import { TRACK_GENRE_LIST, type Track } from '../types/music';
import type { AppLang } from '../lib/i18n';
import { CoverGeneratorModal } from './CoverGeneratorModal';

interface UploadTrackModalProps {
  isOpen: boolean;
  asPage?: boolean;
  darkMode: boolean;
  lang?: AppLang;
  artistName: string;
  initialLyrics?: string;
  remixSourceTrack?: Track | null;
  onClose: () => void;
  onPublished: (
    track: Track,
    onStatus: (status: string) => void,
    options?: { useAiSync: boolean }
  ) => Promise<void> | void;
}

const GENRES = TRACK_GENRE_LIST;

export function UploadTrackModal({
  isOpen,
  asPage = false,
  darkMode,
  lang = 'tr',
  artistName,
  initialLyrics,
  remixSourceTrack = null,
  onClose,
  onPublished,
}: UploadTrackModalProps) {
  const isEn = lang === 'en';
  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState<(typeof GENRES)[number]>('Indie / Alternatif');
  const [description, setDescription] = useState('');
  const [lyrics, setLyrics] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioDuration, setAudioDuration] = useState<number>(180);
  const [coverDataUrl, setCoverDataUrl] = useState<string>('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [prepStatus, setPrepStatus] = useState<string>('');
  const [useAiSync, setUseAiSync] = useState<boolean>(true);
  const [isUnlistedDemo, setIsUnlistedDemo] = useState<boolean>(false);
  const [isScheduledRelease, setIsScheduledRelease] = useState<boolean>(false);
  const [releaseDateTime, setReleaseDateTime] = useState<string>('');
  const [hookStartSec, setHookStartSec] = useState<number>(0);
  const [openForRemix, setOpenForRemix] = useState<boolean>(false);
  const [coverGenOpen, setCoverGenOpen] = useState<boolean>(false);

  useEffect(() => {
    if (initialLyrics && initialLyrics.trim()) {
      setLyrics(initialLyrics);
    }
  }, [initialLyrics]);

  useEffect(() => {
    if (remixSourceTrack) {
      setTitle(`${remixSourceTrack.title} (Remix)`);
      setGenre(remixSourceTrack.genre);
    }
  }, [remixSourceTrack]);

  if (!isOpen) return null;

  const hasTypedLyrics = lyrics.trim().length > 0;
  const alreadyHasLrc = /^\s*\[\d{1,2}:\d{2}/m.test(lyrics);

  const handleLrcFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLyrics(reader.result);
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const inputCls = darkMode
    ? 'w-full rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-[#ff5500]/70 focus:bg-white/[0.07] focus:outline-none transition'
    : 'w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#ff5500] focus:outline-none transition';

  const handleAudioChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAudioFile(file);
    if (!title) setTitle(file.name.replace(/\.[^.]+$/, ''));
    const url = URL.createObjectURL(file);
    const tempAudio = new Audio(url);
    tempAudio.onloadedmetadata = () => {
      if (Number.isFinite(tempAudio.duration) && tempAudio.duration > 0) {
        setAudioDuration(Math.round(tempAudio.duration));
      }
      URL.revokeObjectURL(url);
    };
  };

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === 'string' ? reader.result : '';
      if (!raw) return;
      const img = new Image();
      img.onload = () => {
        const size = 512;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setCoverDataUrl(raw);
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        setCoverDataUrl(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => setCoverDataUrl(raw);
      img.src = raw;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveArtist = artistName.trim() || (isEn ? 'Independent Artist' : 'Bağımsız Sanatçı');
    const parsed = publishTrackSchema.safeParse({
      title,
      artist: effectiveArtist,
      genre,
      description,
      lyrics,
    });
    if (!parsed.success) {
      const nextErr: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        nextErr[String(issue.path[0] || 'form')] = issue.message;
      }
      setErrors(nextErr);
      return;
    }

    setErrors({});
    setSubmitting(true);
    setPrepStatus(isEn ? 'Preparing upload...' : 'Hazırlık başlatılıyor...');
    try {
      const id = `usr-${Date.now()}`;
      if (audioFile) await saveAudioBlob(id, audioFile);

      const demoToken = isUnlistedDemo
        ? `${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`
        : undefined;
      const parsedReleaseMs =
        !isUnlistedDemo && isScheduledRelease && releaseDateTime
          ? new Date(releaseDateTime).getTime()
          : 0;
      const validReleaseAtMs =
        Number.isFinite(parsedReleaseMs) && parsedReleaseMs > Date.now() + 60_000
          ? parsedReleaseMs
          : undefined;

      await onPublished(
        {
          id,
          title: parsed.data.title,
          artist: parsed.data.artist,
          genre: parsed.data.genre,
          description:
            parsed.data.description ||
            (isUnlistedDemo ? 'Gizli Demo — Saniyeli geri bildirim' : undefined),
          lyrics: parsed.data.lyrics,
          coverGradient: COVER_GRADIENTS[Math.floor(Math.random() * COVER_GRADIENTS.length)],
          coverImageUrl: coverDataUrl || undefined,
          durationSec: audioFile ? audioDuration : 165,
          plays: 1,
          likes: 0,
          audioType: audioFile ? 'uploaded' : 'synth',
          synthPreset: audioFile ? undefined : 'indie',
          waveform: generateWaveform(parsed.data.title + id),
          comments: [],
          createdAt: new Date().toISOString().slice(0, 10),
          isUserUploaded: true,
          isUnlistedDemo,
          demoToken,
          releaseAtMs: validReleaseAtMs,
          hookStartSec: hookStartSec > 0 ? hookStartSec : undefined,
          openForRemix,
          remixOfTrackId: remixSourceTrack?.id,
          remixOfTitle: remixSourceTrack?.title,
          remixOfArtist: remixSourceTrack?.artist,
        },
        (msg) => setPrepStatus(msg),
        { useAiSync: hasTypedLyrics && !alreadyHasLrc && useAiSync }
      );

      setTitle('');
      setDescription('');
      setLyrics('');
      setAudioFile(null);
      setCoverDataUrl('');
      setIsUnlistedDemo(false);
      setIsScheduledRelease(false);
      setReleaseDateTime('');
      setHookStartSec(0);
      setOpenForRemix(false);
      setPrepStatus('');
      onClose();
    } catch (err) {
      setErrors({
        form:
          err instanceof Error
            ? err.message
            : isEn
              ? 'An error occurred while preparing your track. Please try again.'
              : 'Hazırlık sırasında bir hata oluştu. Tekrar deneyin.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const cardContent = (
      <div
        className={`relative w-full overflow-y-auto rounded-3xl border p-6 ${
          asPage
            ? 'mx-auto max-w-2xl'
            : 'max-h-[90vh] max-w-lg shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-2xl'
        } ${
          darkMode
            ? asPage
              ? 'border-[#242429] bg-[#131316] text-neutral-100'
              : 'border-white/12 bg-[#121216]/90 text-neutral-100 shadow-[0_24px_70px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.08)]'
            : 'border-neutral-200 bg-white text-neutral-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`mb-5 flex items-center justify-between border-b pb-3.5 ${
            darkMode ? 'border-white/10' : 'border-neutral-200'
          }`}
        >
          <div className="flex items-center gap-3">
            {asPage && (
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                aria-label={isEn ? 'Back' : 'Geri'}
                className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition disabled:opacity-40 ${
                  darkMode
                    ? 'border-[#242429] bg-[#0B0B0D] text-neutral-300 hover:border-[#ff5500] hover:text-white'
                    : 'border-neutral-200 bg-neutral-100 text-neutral-700 hover:text-neutral-950'
                }`}
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div>
              <h2 id="upload-title" className="text-lg font-extrabold tracking-tight">
                {isEn ? 'Upload Track' : 'Şarkı Yükle'}
              </h2>
              <p className="text-xs text-neutral-400">
                {isEn
                  ? 'MP3, WAV or OGG — publish your music for free.'
                  : 'MP3, WAV veya OGG — ücretsiz yayınla.'}
              </p>
            </div>
          </div>
          {!asPage && (
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              aria-label={isEn ? 'Close' : 'Kapat'}
              className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition disabled:opacity-40 ${
                darkMode
                  ? 'border-white/10 bg-white/[0.05] text-neutral-300 hover:border-[#ff5500]/60 hover:text-white'
                  : 'border-neutral-200 bg-neutral-100 text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label
            className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed p-5 text-center transition ${
              darkMode
                ? 'border-white/15 bg-white/[0.03] hover:border-[#ff5500]/60 hover:bg-[#ff5500]/[0.05]'
                : 'border-neutral-300 bg-neutral-50 hover:border-[#ff5500]'
            }`}
          >
            <input type="file" accept="audio/*" onChange={handleAudioChange} className="hidden" />
            {audioFile ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                <Check className="h-4 w-4" />
                <span>
                  {audioFile.name} ({Math.round(audioFile.size / 1024)} KB)
                </span>
              </div>
            ) : (
              <>
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#ff5500]/15 text-[#ff5500]">
                  <Upload className="h-5 w-5" />
                </span>
                <span className="text-xs font-semibold">
                  {isEn ? 'Choose audio file' : 'Ses dosyası seç'}
                </span>
                <span className="text-[11px] text-neutral-400">
                  {isEn
                    ? 'If left empty, a demo synth track will be used'
                    : 'Boş bırakılırsa demo ses ile yayınlanır'}
                </span>
              </>
            )}
          </label>

          <div
            className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs ${
              darkMode
                ? 'border-white/10 bg-white/[0.04] text-neutral-300'
                : 'border-neutral-200 bg-neutral-50 text-neutral-700'
            }`}
          >
            <span className="text-neutral-400">
              {isEn ? 'Artist Account' : 'Sanatçı Hesabı'}
            </span>
            <span className="font-bold text-[#ff5500]">
              {artistName || (isEn ? 'Independent Artist' : 'Bağımsız Sanatçı')}
            </span>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-neutral-400">
              {isEn ? 'Track Title' : 'Şarkı Adı'}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isEn ? 'e.g. Midnight Rain' : 'Örn: İstanbul Yağmuru'}
              className={inputCls}
            />
            {errors.title && <p className="mt-1 text-xs text-red-400">{errors.title}</p>}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-400">
                {isEn ? 'Genre' : 'Tür'}
              </label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value as (typeof GENRES)[number])}
                className={`${inputCls} ${darkMode ? '[&>option]:bg-[#141418]' : ''}`}
              >
                {GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-400">
                {isEn ? 'Cover Artwork' : 'Kapak Görseli'}
              </label>
              <div className="flex items-center gap-2">
                <label
                  className={`flex flex-1 cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-xs transition ${
                    darkMode
                      ? 'border-white/10 bg-white/[0.05] text-neutral-300 hover:border-[#ff5500]/60'
                      : 'border-neutral-300 bg-white text-neutral-600 hover:border-[#ff5500]'
                  }`}
                >
                  <input type="file" accept="image/*" onChange={handleCoverChange} className="hidden" />
                  <ImageIcon className="h-4 w-4 shrink-0 text-[#ff5500]" />
                  <span className="truncate">
                    {coverDataUrl
                      ? isEn
                        ? 'Selected'
                        : 'Seçildi'
                      : isEn
                        ? 'Choose'
                        : 'Seç'}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => setCoverGenOpen(true)}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#ff5500]/45 bg-[#ff5500]/12 px-3 py-2.5 text-xs font-bold text-[#ff5500] hover:bg-[#ff5500]/20"
                >
                  <Palette className="h-3.5 w-3.5" />
                  <span>{isEn ? 'Create' : 'Oluştur'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Gizli Demo & Saniyeli Geri Bildirim Modu */}
          <label
            className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${
              isUnlistedDemo
                ? 'border-[#ff5500] bg-[#ff5500]/10'
                : darkMode
                  ? 'border-white/10 bg-white/[0.04]'
                  : 'border-neutral-200 bg-neutral-50'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <Lock className={`mt-0.5 h-4 w-4 shrink-0 ${isUnlistedDemo ? 'text-[#ff5500]' : 'text-neutral-400'}`} />
              <div>
                <div className={`font-bold ${darkMode ? 'text-neutral-100' : 'text-neutral-900'}`}>
                  {isEn ? 'Private Demo Mode (Link Only)' : 'Gizli Demo Modu (Sadece Linki Olanlar)'}
                </div>
                <div className="text-[11px] text-neutral-400">
                  {isEn
                    ? 'Hidden from Discover; share the private link for timestamped mix feedback.'
                    : 'Keşfet’te gizlenir; özel davet linkini paylaştığın kişiler saniyeli not bırakabilir.'}
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={isUnlistedDemo}
              onChange={(e) => {
                setIsUnlistedDemo(e.target.checked);
                if (e.target.checked) setIsScheduledRelease(false);
              }}
              className="h-4 w-4 accent-[#ff5500]"
            />
          </label>

          {/* İleri Tarihli Yayın (Pre-Save & Geri Sayım) */}
          {!isUnlistedDemo && (
            <div
              className={`space-y-2.5 rounded-xl border px-3.5 py-2.5 text-xs ${
                isScheduledRelease
                  ? 'border-[#ff5500] bg-[#ff5500]/10'
                  : darkMode
                    ? 'border-white/10 bg-white/[0.04]'
                    : 'border-neutral-200 bg-neutral-50'
              }`}
            >
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <CalendarClock
                    className={`mt-0.5 h-4 w-4 shrink-0 ${isScheduledRelease ? 'text-[#ff5500]' : 'text-neutral-400'}`}
                  />
                  <div>
                    <div className={`font-bold ${darkMode ? 'text-neutral-100' : 'text-neutral-900'}`}>
                      {isEn
                        ? 'Scheduled Release (Pre-Save & Countdown)'
                        : 'İleri Tarihli Yayın (Pre-Save & Geri Sayım)'}
                    </div>
                    <div className="text-[11px] text-neutral-400">
                      {isEn
                        ? 'Show a live countdown card so fans can Pre-Save before launch.'
                        : 'Çıkış saatine kadar canlı geri sayım ve Pre-Save kartı gösterilir.'}
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={isScheduledRelease}
                  onChange={(e) => setIsScheduledRelease(e.target.checked)}
                  className="h-4 w-4 accent-[#ff5500]"
                />
              </label>
              {isScheduledRelease && (
                <input
                  type="datetime-local"
                  value={releaseDateTime}
                  onChange={(e) => setReleaseDateTime(e.target.value)}
                  className={inputCls}
                />
              )}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-neutral-400">
              {isEn ? 'Description' : 'Açıklama'}
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={isEn ? 'Short note about your track...' : 'Kısa not...'}
              className={inputCls}
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="block text-xs font-medium text-neutral-400">
                {isEn
                  ? 'Lyrics (Timed [00:12] LRC or plain text)'
                  : 'Şarkı Sözleri (Saniyeli [00:12] veya düz metin)'}
              </label>
              <label
                className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition ${
                  darkMode
                    ? 'border-white/10 bg-white/[0.05] text-neutral-300 hover:border-[#ff5500]/60 hover:text-white'
                    : 'border-neutral-200 bg-neutral-100 text-neutral-700 hover:border-[#ff5500]'
                }`}
              >
                {isEn ? 'Upload .LRC' : '.LRC Yükle'}
                <input
                  type="file"
                  accept=".lrc,.txt,text/plain"
                  onChange={handleLrcFileChange}
                  className="hidden"
                />
              </label>
            </div>
            <textarea
              rows={4}
              value={lyrics}
              onChange={(e) => setLyrics(e.target.value)}
              placeholder={
                isEn
                  ? '[00:12] First line here...\n[00:18] Second line...\n(If you paste plain lyrics, you can align them with AI below or tap-to-sync after publishing)'
                  : '[00:12] İlk satır buraya...\n[00:18] İkinci satır...\n(Saniyesiz düz söz yazarsan aşağıdan AI ile saniyeleyebilir veya yayınladıktan sonra Elle İnce Ayar ile damgalayabilirsin)'
              }
              className={inputCls}
            />
            {hasTypedLyrics && !alreadyHasLrc && (
              <label
                className={`mt-2 flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                  darkMode
                    ? 'border-white/10 bg-white/[0.04]'
                    : 'border-neutral-200 bg-neutral-50'
                }`}
              >
                <div>
                  <div className={`font-semibold ${darkMode ? 'text-neutral-200' : 'text-neutral-800'}`}>
                    {isEn ? 'Sync Lyrics with AI (Optional)' : 'Yapay Zeka ile Saniyele (İsteğe Bağlı)'}
                  </div>
                  <div className="text-[11px] text-neutral-400">
                    {isEn
                      ? 'Aligns timestamps without changing your words; turn off to publish instantly.'
                      : 'Sözlerini değiştirmeden sadece saniyelerini hizalar; kapalıysa anında yayınlanır.'}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={useAiSync}
                  onChange={(e) => setUseAiSync(e.target.checked)}
                  className="h-4 w-4 accent-[#ff5500]"
                />
              </label>
            )}
            {alreadyHasLrc && (
              <div className="mt-1.5 text-[11px] font-medium text-emerald-400">
                {isEn
                  ? '✓ Timed LRC format detected — will publish with your exact timestamps.'
                  : '✓ Saniyeli LRC formatı algılandı — yapay zeka kullanılmadan birebir saniyeleriyle yayınlanacak.'}
              </div>
            )}
          </div>

          {/* Smart Hook (Nakarat Saniyesi) & Açık Remix / Düet Zinciri */}
          <div className={`space-y-3 rounded-2xl border p-3.5 ${darkMode ? 'border-white/10 bg-white/[0.03]' : 'border-neutral-200 bg-neutral-50'}`}>
            {remixSourceTrack && (
              <div className="rounded-xl border border-[#ff5500]/40 bg-[#ff5500]/10 px-3 py-2 text-xs font-semibold text-[#ff7a33]">
                <Repeat2 className="mr-1.5 inline h-3.5 w-3.5" />
                {isEn
                  ? `Official Remix / Duet linked to: "${remixSourceTrack.title}" by ${remixSourceTrack.artist}`
                  : `Resmi Remix / Düet Zinciri: "${remixSourceTrack.title}" — ${remixSourceTrack.artist}`}
              </div>
            )}
            <div>
              <div className="mb-1 flex items-center justify-between text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#ff5500]" />
                  {isEn ? 'Smart Hook / Chorus Start (sec)' : 'En Vurucu An / Nakarat Başlangıcı (sn)'}
                </span>
                <span className="font-mono text-[#ff5500]">{hookStartSec}s</span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(0, audioDuration - 15)}
                value={Math.min(hookStartSec, Math.max(0, audioDuration - 15))}
                onChange={(e) => setHookStartSec(Number(e.target.value))}
                className="w-full accent-[#ff5500]"
              />
              <p className="text-[11px] text-neutral-400">
                {isEn
                  ? 'Reels, 5s Quiz & Blind Discovery will jump straight to this hook.'
                  : 'Reels akışı, 5 Sn Quiz ve Kör Dinleme doğrudan bu saniyeden başlar.'}
              </p>
            </div>
            <label className="flex cursor-pointer items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-semibold">
                  {isEn ? 'Open for Remix & Duet Chain' : 'Remix & Düet Zincirine Açık'}
                </div>
                <div className="text-[11px] text-neutral-400">
                  {isEn
                    ? 'Allow other indie artists to publish linked remixes or duets under your track.'
                    : 'Diğer bağımsız sanatçılar parçana bağlı resmi remix/düet yayınlayabilsin.'}
                </div>
              </div>
              <input
                type="checkbox"
                checked={openForRemix}
                onChange={(e) => setOpenForRemix(e.target.checked)}
                className="h-4 w-4 accent-[#ff5500]"
              />
            </label>
          </div>

          {submitting && prepStatus && (
            <div className="rounded-xl border border-[#ff5500]/40 bg-[#ff5500]/15 px-3.5 py-2.5 text-xs font-medium text-[#ff5500]">
              {prepStatus}
            </div>
          )}
          {errors.form && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/15 px-3.5 py-2.5 text-xs text-red-400">
              {errors.form}
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className={`cursor-pointer rounded-full border px-5 py-2 text-xs font-semibold transition disabled:opacity-40 ${
                darkMode
                  ? 'border-white/12 bg-white/[0.05] text-neutral-300 hover:bg-white/[0.1] hover:text-white'
                  : 'border-neutral-300 bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              {isEn ? 'Cancel' : 'Vazgeç'}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="cursor-pointer rounded-full bg-[#ff5500] px-6 py-2 text-xs font-bold text-white transition hover:brightness-110 disabled:opacity-50"
            >
              {submitting
                ? isEn
                  ? 'Preparing...'
                  : 'Hazırlanıyor...'
                : isEn
                  ? 'Publish'
                  : 'Yayınla'}
            </button>
          </div>
        </form>
      </div>
  );

  if (asPage) {
    return (
      <section aria-labelledby="upload-title" className="py-2">
        {cardContent}
        <CoverGeneratorModal
          isOpen={coverGenOpen}
          darkMode={darkMode}
          lang={lang}
          defaultTitle={title}
          artistName={artistName}
          genre={genre}
          onApply={(dataUrl) => setCoverDataUrl(dataUrl)}
          onClose={() => setCoverGenOpen(false)}
        />
      </section>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      {cardContent}
      <CoverGeneratorModal
        isOpen={coverGenOpen}
        darkMode={darkMode}
        lang={lang}
        defaultTitle={title}
        artistName={artistName}
        genre={genre}
        onApply={(dataUrl) => setCoverDataUrl(dataUrl)}
        onClose={() => setCoverGenOpen(false)}
      />
    </div>
  );
}
