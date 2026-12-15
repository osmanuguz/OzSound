import React, { useState } from 'react';
import { Upload, X, Image as ImageIcon, Check } from 'lucide-react';
import { publishTrackSchema } from '../schemas/trackSchema';
import { COVER_GRADIENTS } from '../store/useMusicStore';
import { saveAudioBlob } from '../lib/audioDb';
import { generateWaveform } from '../lib/audioEngine';
import { TRACK_GENRE_LIST, type Track } from '../types/music';

interface UploadTrackModalProps {
  isOpen: boolean;
  darkMode: boolean;
  artistName: string;
  onClose: () => void;
  onPublished: (track: Track, onStatus: (status: string) => void) => Promise<void> | void;
}

const GENRES = TRACK_GENRE_LIST;

export function UploadTrackModal({
  isOpen,
  darkMode,
  artistName,
  onClose,
  onPublished,
}: UploadTrackModalProps) {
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

  if (!isOpen) return null;

  const inputCls = darkMode
    ? 'w-full rounded border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 focus:border-neutral-500 focus:outline-none'
    : 'w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-600 focus:outline-none';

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
    const effectiveArtist = artistName.trim() || 'Bağımsız Sanatçı';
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
    setPrepStatus('Hazırlık başlatılıyor...');
    try {
      const id = `usr-${Date.now()}`;
      if (audioFile) await saveAudioBlob(id, audioFile);

      await onPublished(
        {
          id,
          title: parsed.data.title,
          artist: parsed.data.artist,
          genre: parsed.data.genre,
          description: parsed.data.description,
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
        },
        (msg) => setPrepStatus(msg)
      );

      setTitle('');
      setDescription('');
      setLyrics('');
      setAudioFile(null);
      setCoverDataUrl('');
      setPrepStatus('');
      onClose();
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : 'Hazırlık sırasında bir hata oluştu. Tekrar deneyin.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className={`max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border p-6 ${
          darkMode
            ? 'border-neutral-800 bg-neutral-900 text-neutral-100'
            : 'border-neutral-200 bg-white text-neutral-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between border-b border-neutral-800/50 pb-3">
          <div>
            <h2 id="upload-title" className="text-base font-semibold">
              Şarkı Yükle
            </h2>
            <p className="text-xs text-neutral-500">MP3, WAV veya OGG — ücretsiz yayınla.</p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Kapat"
            className="cursor-pointer rounded p-1 text-neutral-500 hover:text-current disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label
            className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded border border-dashed p-5 text-center transition ${
              darkMode
                ? 'border-neutral-700 hover:border-neutral-500'
                : 'border-neutral-300 hover:border-neutral-500'
            }`}
          >
            <input type="file" accept="audio/*" onChange={handleAudioChange} className="hidden" />
            {audioFile ? (
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-500">
                <Check className="h-4 w-4" />
                <span>
                  {audioFile.name} ({Math.round(audioFile.size / 1024)} KB)
                </span>
              </div>
            ) : (
              <>
                <Upload className="h-5 w-5 text-neutral-500" />
                <span className="text-xs font-medium">Ses dosyası seç</span>
                <span className="text-[11px] text-neutral-500">
                  Boş bırakılırsa demo ses ile yayınlanır
                </span>
              </>
            )}
          </label>

          <div
            className={`flex items-center justify-between rounded border px-3 py-2 text-xs ${
              darkMode
                ? 'border-neutral-800 bg-neutral-950 text-neutral-300'
                : 'border-neutral-200 bg-neutral-50 text-neutral-700'
            }`}
          >
            <span className="text-neutral-500">Sanatçı Hesabı</span>
            <span className="font-semibold text-[#ff5500]">{artistName || 'Bağımsız Sanatçı'}</span>
          </div>

          <div>
            <label className="mb-1 block text-xs text-neutral-500">Şarkı Adı</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: İstanbul Yağmuru"
              className={inputCls}
            />
            {errors.title && <p className="mt-1 text-xs text-red-500">{errors.title}</p>}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-neutral-500">Tür</label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value as (typeof GENRES)[number])}
                className={inputCls}
              >
                {GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs text-neutral-500">Kapak Görseli</label>
              <label
                className={`flex cursor-pointer items-center gap-2 rounded border px-3 py-2 text-xs ${
                  darkMode
                    ? 'border-neutral-800 bg-neutral-950 text-neutral-400'
                    : 'border-neutral-300 bg-white text-neutral-600'
                }`}
              >
                <input type="file" accept="image/*" onChange={handleCoverChange} className="hidden" />
                <ImageIcon className="h-4 w-4" />
                <span>{coverDataUrl ? 'Kapak seçildi' : 'Görsel seç'}</span>
              </label>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-neutral-500">Açıklama</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Kısa not..."
              className={inputCls}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-neutral-500">
              Şarkı Sözleri (Boş bırakırsan Yapay Zeka otomatik çıkarır)
            </label>
            <textarea
              rows={3}
              value={lyrics}
              onChange={(e) => setLyrics(e.target.value)}
              placeholder="İsteğe bağlı — boş bırakırsan Whisper AI şarkıyı dinleyip sözleri kendisi çıkarır ve zamanlar..."
              className={inputCls}
            />
          </div>

          {submitting && prepStatus && (
            <div className="rounded-lg border border-[#ff5500]/40 bg-[#ff5500]/10 px-3.5 py-2.5 text-xs font-medium text-[#ff5500]">
              {prepStatus}
            </div>
          )}
          {errors.form && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2 text-xs text-red-400">
              {errors.form}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="cursor-pointer rounded border border-neutral-700 px-4 py-2 text-xs font-medium text-neutral-400 hover:text-current disabled:opacity-40"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="cursor-pointer rounded bg-[#ff5500] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              {submitting ? 'Hazırlanıyor...' : 'Yayınla'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
