import React, { useEffect, useState } from 'react';
import { Headphones, Mic2 } from 'lucide-react';
import type { AccountRole } from '../store/useMusicStore';
import type { AppLang } from '../lib/i18n';

interface ArtistSetupModalProps {
  isOpen: boolean;
  darkMode: boolean;
  lang?: AppLang;
  defaultName: string;
  initialRole?: AccountRole;
  onSave: (displayName: string, bio: string, accountRole: AccountRole) => void;
  onClose?: () => void;
}

export function ArtistSetupModal({
  isOpen,
  darkMode,
  lang = 'tr',
  defaultName,
  initialRole,
  onSave,
  onClose,
}: ArtistSetupModalProps) {
  const isEn = lang === 'en';
  const [role, setRole] = useState<AccountRole>(initialRole || 'listener');
  const [name, setName] = useState(defaultName);
  const [bio, setBio] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (isOpen) {
      setRole(initialRole || 'listener');
      setName(defaultName);
      setErr('');
    }
  }, [isOpen, defaultName, initialRole]);

  if (!isOpen) return null;

  const isArtist = role === 'artist';

  const inputCls = darkMode
    ? 'w-full rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-[#ff5500]/70 focus:outline-none transition'
    : 'w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#ff5500] focus:outline-none transition';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (cleaned.length < 2) {
      setErr(
        isEn
          ? isArtist
            ? 'Artist name must be at least 2 characters.'
            : 'Display name must be at least 2 characters.'
          : isArtist
            ? 'Sanatçı adı en az 2 karakter olmalıdır.'
            : 'Görünen ad en az 2 karakter olmalıdır.'
      );
      return;
    }
    const defaultBio = isArtist
      ? isEn
        ? 'Independent artist sharing original music on OzSound.'
        : 'OzSound üzerinde bağımsız olarak müziklerini yayınlayan sanatçı.'
      : isEn
        ? 'Music listener discovering emerging artists on OzSound.'
        : 'OzSound üzerinde yeni sanatçıları keşfeden müzik dinleyicisi.';
    onSave(cleaned, bio.trim() || defaultBio, role);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Choose Account Type' : 'Hesap Türünü Seç'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
    >
      <div
        className={`w-full max-w-md rounded-3xl border p-6 shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-2xl ${
          darkMode
            ? 'border-white/12 bg-[#121216]/94 text-neutral-100'
            : 'border-neutral-200 bg-white/95 text-neutral-900'
        }`}
      >
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#ff5500]/35 bg-[#ff5500]/15 text-[#ff5500]">
            {isArtist ? <Mic2 className="h-5 w-5" /> : <Headphones className="h-5 w-5" />}
          </div>
          <div>
            <h2 className="text-base font-extrabold tracking-tight">
              {isEn ? 'How will you use OzSound?' : "OzSound'u nasıl kullanacaksın?"}
            </h2>
            <p className="text-xs text-neutral-400">
              {isEn
                ? 'Choose Listener or Artist — you can change this anytime in your profile.'
                : 'Dinleyici veya Sanatçı seç — istersen profilinden istediğin zaman değiştirebilirsin.'}
            </p>
          </div>
        </div>

        {/* Rol Seçim Kartları */}
        <div className="mb-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              setRole('listener');
              setErr('');
            }}
            className={`flex cursor-pointer flex-col items-start gap-1.5 rounded-2xl border p-3.5 text-left transition ${
              role === 'listener'
                ? 'border-[#ff5500] bg-[#ff5500]/14 shadow-[0_6px_20px_rgba(255,85,0,0.18)]'
                : darkMode
                  ? 'border-white/10 bg-white/[0.03] hover:border-white/25'
                  : 'border-neutral-200 bg-neutral-50 hover:border-neutral-300'
            }`}
          >
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                role === 'listener'
                  ? 'bg-[#ff5500] text-white'
                  : darkMode
                    ? 'bg-white/10 text-neutral-300'
                    : 'bg-neutral-200 text-neutral-700'
              }`}
            >
              <Headphones className="h-4 w-4" />
            </span>
            <span className="text-xs font-extrabold">{isEn ? 'Listener' : 'Dinleyici'}</span>
            <span className="text-[11px] leading-snug text-neutral-400">
              {isEn
                ? 'Discover artists, like tracks, make playlists & join live rooms.'
                : 'Keşfet, beğen, çalma listesi oluştur ve canlı odalara katıl.'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRole('artist');
              setErr('');
            }}
            className={`flex cursor-pointer flex-col items-start gap-1.5 rounded-2xl border p-3.5 text-left transition ${
              role === 'artist'
                ? 'border-[#ff5500] bg-[#ff5500]/14 shadow-[0_6px_20px_rgba(255,85,0,0.18)]'
                : darkMode
                  ? 'border-white/10 bg-white/[0.03] hover:border-white/25'
                  : 'border-neutral-200 bg-neutral-50 hover:border-neutral-300'
            }`}
          >
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                role === 'artist'
                  ? 'bg-[#ff5500] text-white'
                  : darkMode
                    ? 'bg-white/10 text-neutral-300'
                    : 'bg-neutral-200 text-neutral-700'
              }`}
            >
              <Mic2 className="h-4 w-4" />
            </span>
            <span className="text-xs font-extrabold">{isEn ? 'Artist' : 'Sanatçı'}</span>
            <span className="text-[11px] leading-snug text-neutral-400">
              {isEn
                ? 'Upload tracks for free, use Studio & Collab, manage your stage.'
                : 'Ücretsiz şarkı yayınla, Stüdyo & Collab kullan, sahneni yönet.'}
            </span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-neutral-400">
              {isArtist
                ? isEn
                  ? 'Artist / Stage Name *'
                  : 'Sanatçı / Sahne Adı *'
                : isEn
                  ? 'Display Name *'
                  : 'Görünen Adın *'}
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
              placeholder={isArtist ? 'Örn: Osman Uğuz' : 'Örn: Osman'}
              className={inputCls}
            />
            {err && <p className="mt-1 text-xs text-red-400">{err}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-neutral-400">
              {isEn ? 'Short Bio (Optional)' : 'Kısa Biyografi (İsteğe bağlı)'}
            </label>
            <textarea
              rows={2}
              maxLength={200}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={
                isArtist
                  ? isEn
                    ? 'Tell listeners about your music style...'
                    : 'Kendinden veya müzik tarzından kısaca bahset...'
                  : isEn
                    ? 'What kind of music do you enjoy?'
                    : 'Sevdiğin müzik türlerinden kısaca bahset...'
              }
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
                {isEn ? 'Later' : 'Sonra'}
              </button>
            )}
            <button
              type="submit"
              className="cursor-pointer rounded-full bg-[#ff5500] px-5 py-2 text-xs font-bold text-white shadow-[0_4px_18px_rgba(255,85,0,0.45)] hover:brightness-110"
            >
              {isArtist
                ? isEn
                  ? 'Create Artist Account'
                  : 'Sanatçı Hesabını Oluştur'
                : isEn
                  ? 'Continue as Listener'
                  : 'Dinleyici Olarak Başla'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
