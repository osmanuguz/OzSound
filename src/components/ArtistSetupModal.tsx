import React, { useEffect, useState } from 'react';
import { Mic2 } from 'lucide-react';

interface ArtistSetupModalProps {
  isOpen: boolean;
  darkMode: boolean;
  defaultName: string;
  onSave: (artistName: string, bio: string) => void;
  onClose?: () => void;
}

export function ArtistSetupModal({
  isOpen,
  darkMode,
  defaultName,
  onSave,
  onClose,
}: ArtistSetupModalProps) {
  const [name, setName] = useState(defaultName);
  const [bio, setBio] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName(defaultName);
      setErr('');
    }
  }, [isOpen, defaultName]);

  if (!isOpen) return null;

  const inputCls = darkMode
    ? 'w-full rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-[#ff5500]/70 focus:outline-none transition'
    : 'w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#ff5500] focus:outline-none transition';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (cleaned.length < 2) {
      setErr('Sanatçı adı en az 2 karakter olmalıdır.');
      return;
    }
    onSave(
      cleaned,
      bio.trim() || 'OzSound üzerinde bağımsız olarak müziklerini yayınlayan sanatçı.'
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sanatçı Hesabı Oluştur"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
    >
      <div
        className={`w-full max-w-md rounded-3xl border p-6 shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-2xl ${
          darkMode
            ? 'border-white/12 bg-[#121216]/92 text-neutral-100'
            : 'border-neutral-200 bg-white/95 text-neutral-900'
        }`}
      >
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#ff5500]/35 bg-[#ff5500]/15 text-[#ff5500]">
            <Mic2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold tracking-tight">Sanatçı Hesabını Oluştur</h2>
            <p className="text-xs text-neutral-400">
              Yüklediğin tüm şarkılar otomatik bu sanatçı adıyla yayınlanır.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-neutral-400">
              Sanatçı / Sahne Adı *
            </label>
            <input
              type="text"
              required
              autoFocus
              maxLength={50}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErr('');
              }}
              placeholder="Örn: Osman Uğuz"
              className={inputCls}
            />
            {err && <p className="mt-1 text-xs text-red-400">{err}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-neutral-400">
              Kısa Biyografi (İsteğe bağlı)
            </label>
            <textarea
              rows={2}
              maxLength={200}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Kendinden veya tarzından kısaca bahset..."
              className={inputCls}
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-full border border-white/12 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-neutral-300 hover:bg-white/[0.1] hover:text-white"
              >
                Sonra
              </button>
            )}
            <button
              type="submit"
              className="cursor-pointer rounded-full bg-[#ff5500] px-5 py-2 text-xs font-bold text-white shadow-[0_4px_18px_rgba(255,85,0,0.45)] hover:brightness-110"
            >
              Sanatçı Hesabını Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
