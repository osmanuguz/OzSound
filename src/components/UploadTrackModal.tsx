import React, { useState } from 'react';
import { Music, Upload, X, Image as ImageIcon, CheckCircle2 } from 'lucide-react';
import { publishTrackSchema } from '../schemas/trackSchema';
import { COVER_GRADIENTS } from '../store/useMusicStore';
import { saveAudioBlob } from '../lib/audioDb';
import { generateWaveform } from '../lib/audioEngine';
import type { Track } from '../types/music';

interface UploadTrackModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPublished: (track: Track) => void;
}

const GENRES = [
  'Türkçe Pop',
  'Indie / Alternatif',
  'Rap / Hip-Hop',
  'Anadolu Rock',
  'Lo-Fi / Beat',
  'Akustik',
] as const;

export function UploadTrackModal({ isOpen, onClose, onPublished }: UploadTrackModalProps) {
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [genre, setGenre] = useState<(typeof GENRES)[number]>('Indie / Alternatif');
  const [description, setDescription] = useState('');
  const [lyrics, setLyrics] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioDuration, setAudioDuration] = useState<number>(180);
  const [coverDataUrl, setCoverDataUrl] = useState<string>('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleAudioChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAudioFile(file);
    if (!title) {
      setTitle(file.name.replace(/\.[^.]+$/, ''));
    }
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
      if (typeof reader.result === 'string') setCoverDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = publishTrackSchema.safeParse({
      title,
      artist,
      genre,
      description,
      lyrics,
    });

    if (!parsed.success) {
      const nextErr: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form');
        nextErr[key] = issue.message;
      }
      setErrors(nextErr);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const id = `usr-${Date.now()}`;
      if (audioFile) {
        await saveAudioBlob(id, audioFile);
      }

      const newTrack: Track = {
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
      };

      onPublished(newTrack);
      setTitle('');
      setArtist('');
      setDescription('');
      setLyrics('');
      setAudioFile(null);
      setCoverDataUrl('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 id="upload-title" className="text-lg font-bold text-white">
              🎙️ Şarkını Ücretsiz Yayınla
            </h2>
            <p className="text-xs text-zinc-400">
              Komisyon yok, abonelik yok. MP3 / WAV dosyanı yükle ve anında dinlet.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="cursor-pointer rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Ses Dosyası Yükleme */}
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-zinc-700 bg-zinc-950/60 p-5 text-center transition hover:border-orange-500">
            <input
              type="file"
              accept="audio/*"
              onChange={handleAudioChange}
              className="hidden"
            />
            {audioFile ? (
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-400">
                <CheckCircle2 className="h-5 w-5" />
                <span>{audioFile.name} ({Math.round(audioFile.size / 1024)} KB)</span>
              </div>
            ) : (
              <>
                <Upload className="h-6 w-6 text-orange-400" />
                <span className="text-sm font-semibold text-zinc-200">
                  MP3 / WAV / OGG Ses Dosyası Seç
                </span>
                <span className="text-xs text-zinc-500">
                  (İsteğe bağlı — dosya seçmezsen demo synth önizleme ile yayınlanır)
                </span>
              </>
            )}
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Şarkı Adı *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Örn: İstanbul Yağmuru"
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
              />
              {errors.title && <p className="mt-1 text-xs text-rose-400">{errors.title}</p>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Sanatçı / Grup *</label>
              <input
                type="text"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="Örn: Osman Uğuz"
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
              />
              {errors.artist && <p className="mt-1 text-xs text-rose-400">{errors.artist}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Tür</label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value as (typeof GENRES)[number])}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
              >
                {GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Kapak Görseli</label>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-zinc-300 hover:border-orange-500">
                <input type="file" accept="image/*" onChange={handleCoverChange} className="hidden" />
                <ImageIcon className="h-4 w-4 text-orange-400" />
                <span>{coverDataUrl ? 'Kapak seçildi ✓' : 'Kapak Fotoğrafı Yükle'}</span>
              </label>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Hikaye / Açıklama</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Şarkının hikayesini kısaca anlat..."
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Şarkı Sözleri (Opsiyonel)</label>
            <textarea
              rows={3}
              value={lyrics}
              onChange={(e) => setLyrics(e.target.value)}
              placeholder="Dinleyicilerin eşlik edebilmesi için sözleri yaz..."
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-300 hover:bg-zinc-800"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 px-5 py-2 text-sm font-bold text-white shadow-lg shadow-orange-500/20 hover:opacity-95 disabled:opacity-50"
            >
              <Music className="h-4 w-4" />
              {submitting ? 'Yayınlanıyor...' : 'Ücretsiz Yayınla'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
