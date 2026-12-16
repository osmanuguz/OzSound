import React, { useEffect, useState } from 'react';
import { Image as ImageIcon, Pencil, X } from 'lucide-react';
import { TRACK_GENRE_LIST, type Track } from '../types/music';

interface EditTrackModalProps {
  track: Track | null;
  darkMode: boolean;
  onClose: () => void;
  onSave: (
    id: string,
    patch: Partial<
      Pick<
        Track,
        | 'title'
        | 'artist'
        | 'genre'
        | 'description'
        | 'lyrics'
        | 'coverImageUrl'
        | 'album'
        | 'tags'
        | 'story'
        | 'musicalKey'
        | 'bpm'
        | 'chords'
      >
    >
  ) => void;
}

export const EditTrackModal: React.FC<EditTrackModalProps> = ({
  track,
  darkMode,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [genre, setGenre] = useState<Track['genre']>('Indie / Alternatif');
  const [description, setDescription] = useState('');
  const [album, setAlbum] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [story, setStory] = useState('');
  const [musicalKey, setMusicalKey] = useState('');
  const [bpmText, setBpmText] = useState('');
  const [chords, setChords] = useState('');
  const [lyrics, setLyrics] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!track) return;
    setTitle(track.title);
    setArtist(track.artist);
    setGenre(track.genre);
    setDescription(track.description || '');
    setAlbum(track.album || '');
    setTagsText((track.tags || []).join(', '));
    setStory(track.story || '');
    setMusicalKey(track.musicalKey || '');
    setBpmText(track.bpm ? String(track.bpm) : '');
    setChords(track.chords || '');
    setLyrics(track.lyrics || '');
    setCoverImageUrl(track.coverImageUrl);
  }, [track]);

  if (!track) return null;

  const borderCls = darkMode ? 'border-white/10' : 'border-neutral-200';
  const inputCls = darkMode
    ? 'w-full rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2 text-xs text-neutral-100 placeholder:text-neutral-500 focus:border-[#ff5500]/70 focus:outline-none transition [&>option]:bg-[#141418]'
    : 'w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-[#ff5500] focus:outline-none transition';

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
          setCoverImageUrl(raw);
          return;
        }
        const minSide = Math.min(img.width, img.height);
        ctx.drawImage(
          img,
          (img.width - minSide) / 2,
          (img.height - minSide) / 2,
          minSide,
          minSide,
          0,
          0,
          size,
          size
        );
        setCoverImageUrl(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => setCoverImageUrl(raw);
      img.src = raw;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !artist.trim()) return;
    const parsedTags = tagsText
      .split(',')
      .map((s) => s.trim().replace(/^#/, ''))
      .filter(Boolean)
      .slice(0, 6);
    const parsedBpm = Number(bpmText);
    onSave(track.id, {
      title: title.trim(),
      artist: artist.trim(),
      genre,
      description: description.trim(),
      album: album.trim() || undefined,
      tags: parsedTags,
      story: story.trim() || undefined,
      musicalKey: musicalKey.trim() || undefined,
      bpm: Number.isFinite(parsedBpm) && parsedBpm > 0 ? Math.round(parsedBpm) : undefined,
      chords: chords.trim() || undefined,
      lyrics: lyrics.trim() || undefined,
      coverImageUrl,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-2xl ${
          darkMode
            ? 'border-white/12 bg-[#121216]/92 text-neutral-100'
            : 'border-neutral-200 bg-white/95 text-neutral-900'
        }`}
      >
        <div className={`flex items-center justify-between border-b px-6 py-4 ${borderCls}`}>
          <div className="flex items-center gap-2.5 text-sm font-bold tracking-tight">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ff5500]/15 text-[#ff5500]">
              <Pencil className="h-3.5 w-3.5" />
            </span>
            Parçayı Düzenle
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

        <form onSubmit={handleSubmit} className="space-y-3.5 p-5">
          <div className="flex items-center gap-4">
            <div
              className={`flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded border ${borderCls} bg-neutral-900`}
            >
              {coverImageUrl ? (
                <img src={coverImageUrl} alt={title} className="h-full w-full object-cover" />
              ) : (
                <ImageIcon className="h-5 w-5 text-neutral-600" />
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-medium ${borderCls} hover:border-[#ff5500]`}
              >
                <ImageIcon className="h-3.5 w-3.5" /> Kapak Değiştir
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleCoverChange}
                />
              </label>
              {coverImageUrl && (
                <button
                  type="button"
                  onClick={() => setCoverImageUrl(undefined)}
                  className="cursor-pointer text-xs text-neutral-500 hover:text-red-500"
                >
                  Kaldır
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                Parça Adı
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                Sanatçı Adı
              </label>
              <input
                type="text"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                required
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-neutral-500">Tür</label>
            <select
              value={genre}
              onChange={(e) => setGenre(e.target.value as Track['genre'])}
              className={inputCls}
            >
              {TRACK_GENRE_LIST.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-neutral-500">Açıklama</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={240}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                Albüm / EP (İsteğe bağlı)
              </label>
              <input
                type="text"
                value={album}
                onChange={(e) => setAlbum(e.target.value)}
                placeholder="Örn: Gece Kayıtları EP"
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                Etiketler (virgülle ayır)
              </label>
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="gece, demo, akustik"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                Ton (Key)
              </label>
              <input
                type="text"
                value={musicalKey}
                onChange={(e) => setMusicalKey(e.target.value)}
                placeholder="Örn: Am, F#m"
                maxLength={16}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-500">BPM</label>
              <input
                type="number"
                min={40}
                max={240}
                value={bpmText}
                onChange={(e) => setBpmText(e.target.value)}
                placeholder="Örn: 118"
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                Akorlar
              </label>
              <input
                type="text"
                value={chords}
                onChange={(e) => setChords(e.target.value)}
                placeholder="Am - F - C - G"
                maxLength={80}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-neutral-500">
              Şarkının Hikayesi (Behind the Track)
            </label>
            <textarea
              rows={2}
              value={story}
              onChange={(e) => setStory(e.target.value)}
              maxLength={400}
              placeholder="Bu şarkıyı nasıl yazdın veya kaydederken neler yaşandı?"
              className={inputCls}
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-neutral-500">
              Şarkı Sözleri
            </label>
            <textarea
              rows={5}
              value={lyrics}
              onChange={(e) => setLyrics(e.target.value)}
              placeholder="Her satırı alt alta yaz..."
              className={inputCls}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className={`cursor-pointer rounded border px-3 py-1.5 text-xs ${borderCls} text-neutral-400`}
            >
              İptal
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded bg-[#ff5500] px-4 py-1.5 text-xs font-semibold text-white hover:opacity-90"
            >
              Değişiklikleri Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
