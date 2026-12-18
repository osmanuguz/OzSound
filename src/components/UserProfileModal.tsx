import React, { useEffect, useState } from 'react';
import { Camera, Check, Download, Headphones, Mic2, Share2, User as UserIcon, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AccountRole, UserProfileData } from '../store/useMusicStore';
import type { AppLang } from '../lib/i18n';

function compressAvatar(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Okunamadı'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Görsel hatası'));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

interface UserProfileModalProps {
  isOpen: boolean;
  darkMode: boolean;
  lang?: AppLang;
  user: User | null;
  profile: UserProfileData;
  stats: {
    uploadedCount: number;
    likedCount: number;
    followingCount: number;
    playlistCount: number;
    topGenre: string;
    topArtist: string;
    listeningMinutes: number;
  };
  onSave: (patch: Partial<UserProfileData>) => void;
  onClose: () => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  darkMode,
  lang = 'tr',
  user,
  profile,
  stats,
  onSave,
  onClose,
}) => {
  const isEn = lang === 'en';
  const initialRole: AccountRole = profile.accountRole === 'listener' ? 'listener' : 'artist';
  const [role, setRole] = useState<AccountRole>(initialRole);
  const isListenerRole = role === 'listener';
  const defaultName =
    profile.displayName.trim() ||
    user?.displayName ||
    (isListenerRole ? (isEn ? 'Listener' : 'Dinleyici') : isEn ? 'Artist' : 'Sanatçı');
  const [name, setName] = useState(defaultName);
  const [bio, setBio] = useState(profile.bio || '');
  const [instagram, setInstagram] = useState(profile.instagram || '');
  const [youtube, setYoutube] = useState(profile.youtube || '');
  const [website, setWebsite] = useState(profile.website || '');
  const [avatar, setAvatar] = useState<string | undefined>(
    profile.avatarDataUrl || user?.photoURL || undefined
  );
  const [saved, setSaved] = useState(false);
  const [wrappedCopied, setWrappedCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const r: AccountRole = profile.accountRole === 'listener' ? 'listener' : 'artist';
    setRole(r);
    setName(profile.displayName.trim() || user?.displayName || (r === 'listener' ? 'Dinleyici' : 'Sanatçı'));
    setBio(profile.bio || '');
    setInstagram(profile.instagram || '');
    setYoutube(profile.youtube || '');
    setWebsite(profile.website || '');
    setAvatar(profile.avatarDataUrl || user?.photoURL || undefined);
    setSaved(false);
  }, [isOpen, profile, user]);

  if (!isOpen || !user) return null;

  const borderCls = darkMode ? 'border-neutral-800' : 'border-neutral-200';
  const inputCls = darkMode
    ? 'w-full rounded border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-neutral-100 focus:border-[#ff5500] focus:outline-none'
    : 'w-full rounded border border-neutral-300 bg-neutral-50 px-3 py-2 text-xs text-neutral-900 focus:border-[#ff5500] focus:outline-none';

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressAvatar(file);
      setAvatar(dataUrl);
    } catch {
      // ignore
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      displayName: name.trim() || user.displayName || (role === 'listener' ? 'Dinleyici' : 'Sanatçı'),
      bio: bio.trim(),
      accountRole: role,
      instagram: role === 'artist' ? instagram.trim() || undefined : undefined,
      youtube: role === 'artist' ? youtube.trim() || undefined : undefined,
      website: role === 'artist' ? website.trim() || undefined : undefined,
      avatarDataUrl: avatar,
    });
    setSaved(true);
    window.setTimeout(() => {
      setSaved(false);
      onClose();
    }, 650);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-2xl ${
          darkMode
            ? 'border-white/12 bg-[#121216]/92 text-neutral-100'
            : 'border-neutral-200 bg-white/95 text-neutral-900'
        }`}
      >
        <div className={`flex items-center justify-between border-b px-6 py-4 ${darkMode ? 'border-white/10' : borderCls}`}>
          <div className="flex items-center gap-2.5 text-sm font-bold tracking-tight">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ff5500]/15 text-[#ff5500]">
              <UserIcon className="h-3.5 w-3.5" />
            </span>
            {isEn ? 'My Profile' : 'Profilim'}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'Kapat'}
            className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition ${
              darkMode
                ? 'border-white/10 bg-white/[0.05] text-neutral-300 hover:border-[#ff5500]/60'
                : 'border-neutral-200 bg-neutral-100 text-neutral-600'
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {/* Avatar + Hesap Bilgisi */}
          <div className="flex items-center gap-4">
            {avatar ? (
              <img
                src={avatar}
                alt={name}
                className="h-16 w-16 rounded-full border border-neutral-700 object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-neutral-800 text-lg font-bold text-white">
                {name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="truncate text-xs text-neutral-500">{user.email}</div>
              <div className="flex flex-wrap items-center gap-2">
                <label
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-medium ${borderCls} hover:border-[#ff5500]`}
                >
                  <Camera className="h-3.5 w-3.5" /> {isEn ? 'Change Photo' : 'Fotoğraf Değiştir'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoChange}
                  />
                </label>
                {avatar && (
                  <button
                    type="button"
                    onClick={() => setAvatar(undefined)}
                    className="cursor-pointer text-xs text-neutral-500 hover:text-red-500"
                  >
                    {isEn ? 'Remove' : 'Kaldır'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Hesap Türü Seçici (Dinleyici / Sanatçı) */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setRole('listener')}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                role === 'listener'
                  ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]'
                  : darkMode
                    ? 'border-white/10 bg-white/[0.03] text-neutral-400 hover:text-white'
                    : 'border-neutral-200 bg-neutral-50 text-neutral-600'
              }`}
            >
              <Headphones className="h-3.5 w-3.5" />
              {isEn ? 'Listener' : 'Dinleyici'}
            </button>
            <button
              type="button"
              onClick={() => setRole('artist')}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                role === 'artist'
                  ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]'
                  : darkMode
                    ? 'border-white/10 bg-white/[0.03] text-neutral-400 hover:text-white'
                    : 'border-neutral-200 bg-neutral-50 text-neutral-600'
              }`}
            >
              <Mic2 className="h-3.5 w-3.5" />
              {isEn ? 'Artist' : 'Sanatçı'}
            </button>
          </div>

          {/* İstatistikler */}
          <div className={`grid ${isListenerRole ? 'grid-cols-3' : 'grid-cols-4'} gap-2 rounded border p-2.5 text-center ${borderCls}`}>
            {!isListenerRole && (
              <div>
                <div className="text-sm font-bold tabular-nums">{stats.uploadedCount}</div>
                <div className="text-[10px] text-neutral-500">{isEn ? 'Tracks' : 'Parça'}</div>
              </div>
            )}
            <div>
              <div className="text-sm font-bold tabular-nums">{stats.likedCount}</div>
              <div className="text-[10px] text-neutral-500">{isEn ? 'Likes' : 'Beğeni'}</div>
            </div>
            <div>
              <div className="text-sm font-bold tabular-nums">{stats.followingCount}</div>
              <div className="text-[10px] text-neutral-500">{isEn ? 'Following' : 'Takip'}</div>
            </div>
            <div>
              <div className="text-sm font-bold tabular-nums">{stats.playlistCount}</div>
              <div className="text-[10px] text-neutral-500">{isEn ? 'Playlists' : 'Liste'}</div>
            </div>
          </div>

          {/* OzSound Dinleme Özeti (Wrapped) */}
          <div className={`rounded-lg border p-3.5 ${borderCls} ${darkMode ? 'bg-neutral-900/60' : 'bg-neutral-50'}`}>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#ff5500]">
                {isEn ? 'OzSound Listening Summary' : 'OzSound Dinleme Özeti'}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const canvas = document.createElement('canvas');
                    canvas.width = 1080;
                    canvas.height = 1350;
                    const ctx = canvas.getContext('2d');
                    if (!ctx) return;

                    // Arka plan
                    ctx.fillStyle = '#0c0c0c';
                    ctx.fillRect(0, 0, 1080, 1350);

                    // Çerçeve
                    ctx.strokeStyle = '#262626';
                    ctx.lineWidth = 3;
                    ctx.strokeRect(48, 48, 984, 1254);

                    // Üst turuncu çizgi
                    ctx.fillStyle = '#ff5500';
                    ctx.fillRect(96, 112, 96, 8);

                    // Başlık
                    ctx.fillStyle = '#ff5500';
                    ctx.font = '700 28px system-ui, -apple-system, sans-serif';
                    ctx.fillText('OZSOUND DİNLEME ÖZETİ', 96, 175);

                    ctx.fillStyle = '#fafafa';
                    ctx.font = '800 68px system-ui, -apple-system, sans-serif';
                    ctx.fillText((name || 'OzSound Dinleyici').slice(0, 22), 96, 265);

                    ctx.fillStyle = '#8a8a8a';
                    ctx.font = '400 28px system-ui, -apple-system, sans-serif';
                    ctx.fillText('Bağımsız Müzik Yolculuğum', 96, 318);

                    // Ana 2 kart: Favori Tür & Top Sanatçı
                    const drawCard = (x: number, y: number, w: number, h: number, label: string, value: string) => {
                      ctx.fillStyle = '#141414';
                      ctx.fillRect(x, y, w, h);
                      ctx.strokeStyle = '#262626';
                      ctx.lineWidth = 2;
                      ctx.strokeRect(x, y, w, h);
                      ctx.fillStyle = '#8a8a8a';
                      ctx.font = '600 22px system-ui, -apple-system, sans-serif';
                      ctx.fillText(label.toUpperCase(), x + 32, y + 54);
                      ctx.fillStyle = '#fafafa';
                      ctx.font = '700 42px system-ui, -apple-system, sans-serif';
                      ctx.fillText(value.slice(0, 24), x + 32, y + 118);
                    };

                    drawCard(96, 390, 888, 160, 'Favori Tür', stats.topGenre);
                    drawCard(96, 580, 888, 160, 'En Çok Dinlenen Sanatçı', stats.topArtist);

                    // 4 küçük istatistik
                    const miniStats = [
                      { label: 'DİNLEME', value: `${stats.listeningMinutes} dk` },
                      { label: 'BEĞENİ', value: `${stats.likedCount}` },
                      isListenerRole
                        ? { label: 'LİSTE', value: `${stats.playlistCount}` }
                        : { label: 'PARÇA', value: `${stats.uploadedCount}` },
                      { label: 'TAKİP', value: `${stats.followingCount}` },
                    ];
                    miniStats.forEach((item, idx) => {
                      const col = idx % 2;
                      const row = Math.floor(idx / 2);
                      const x = 96 + col * 456;
                      const y = 780 + row * 176;
                      ctx.fillStyle = '#141414';
                      ctx.fillRect(x, y, 432, 152);
                      ctx.strokeStyle = '#262626';
                      ctx.strokeRect(x, y, 432, 152);
                      ctx.fillStyle = '#8a8a8a';
                      ctx.font = '600 20px system-ui, -apple-system, sans-serif';
                      ctx.fillText(item.label, x + 28, y + 52);
                      ctx.fillStyle = idx === 0 ? '#ff5500' : '#fafafa';
                      ctx.font = '800 50px system-ui, -apple-system, sans-serif';
                      ctx.fillText(item.value, x + 28, y + 118);
                    });

                    // Alt bilgi
                    ctx.fillStyle = '#ff5500';
                    ctx.font = '700 32px system-ui, -apple-system, sans-serif';
                    ctx.fillText('OzSound', 96, 1235);
                    ctx.fillStyle = '#737373';
                    ctx.font = '400 24px system-ui, -apple-system, sans-serif';
                    ctx.fillText('ozsound.com', 250, 1235);

                    const a = document.createElement('a');
                    a.download = `ozsound-ozet-${(name || 'profil').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
                    a.href = canvas.toDataURL('image/png');
                    a.click();
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[#ff5500] hover:underline"
                >
                  <Download className="h-3 w-3" /> {isEn ? 'PNG Card' : 'PNG Kart'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const summary = isEn
                      ? `My OzSound Summary — ${name}\nTop Genre: ${stats.topGenre}\nTop Artist: ${stats.topArtist}\nListening Time: ~${stats.listeningMinutes} min · ${stats.likedCount} likes\nhttps://ozsound.com/`
                      : `OzSound Dinleme Özetim — ${name}\nFavori Tür: ${stats.topGenre}\nEn Çok Dinlenen Sanatçı: ${stats.topArtist}\nDinleme Süresi: ~${stats.listeningMinutes} dk · ${stats.likedCount} beğeni\nhttps://ozsound.com/`;
                    navigator.clipboard?.writeText(summary).catch(() => {});
                    setWrappedCopied(true);
                    window.setTimeout(() => setWrappedCopied(false), 2000);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-neutral-400 hover:text-[#ff5500]"
                >
                  {wrappedCopied ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-500" /> {isEn ? 'Copied' : 'Kopyalandı'}
                    </>
                  ) : (
                    <>
                      <Share2 className="h-3 w-3" /> {isEn ? 'Share Summary' : 'Özeti Paylaş'}
                    </>
                  )}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <div className="text-[10px] text-neutral-500">{isEn ? 'Top Genre' : 'Favori Tür'}</div>
                <div className="truncate font-semibold">{stats.topGenre}</div>
              </div>
              <div>
                <div className="text-[10px] text-neutral-500">{isEn ? 'Top Artist' : 'Top Sanatçı'}</div>
                <div className="truncate font-semibold">{stats.topArtist}</div>
              </div>
              <div>
                <div className="text-[10px] text-neutral-500">{isEn ? 'Est. Time' : 'Tahmini Süre'}</div>
                <div className="font-semibold tabular-nums">
                  {stats.listeningMinutes} {isEn ? 'min' : 'dk'}
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-neutral-500">
              {isListenerRole
                ? isEn
                  ? 'Display Name'
                  : 'Görünen Ad'
                : isEn
                  ? 'Display Name / Artist Name'
                  : 'Görünen Ad / Sanatçı Adı'}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              className={inputCls}
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-neutral-500">
              {isEn ? 'Bio' : 'Biyografi'}
            </label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={240}
              placeholder={
                isListenerRole
                  ? isEn
                    ? 'Tell others about your music taste...'
                    : 'Müzik zevkinden kısaca bahset...'
                  : isEn
                    ? 'Tell listeners about yourself and your music...'
                    : 'Kendinden veya müziğinden bahset...'
              }
              className={inputCls}
            />
          </div>

          {!isListenerRole && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[10px] font-medium text-neutral-500">
                  Instagram
                </label>
                <input
                  type="text"
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value)}
                  placeholder={isEn ? '@username' : '@kullanici'}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-medium text-neutral-500">
                  YouTube
                </label>
                <input
                  type="text"
                  value={youtube}
                  onChange={(e) => setYoutube(e.target.value)}
                  placeholder="youtube.com/@..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-medium text-neutral-500">
                  {isEn ? 'Website' : 'Web Sitesi'}
                </label>
                <input
                  type="text"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://..."
                  className={inputCls}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-neutral-500">
              {isEn
                ? 'Only your account can edit this profile.'
                : 'Profilini yalnızca kendi hesabın düzenleyebilir.'}
            </span>
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-[#ff5500] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              {saved ? (
                <>
                  <Check className="h-3.5 w-3.5" /> {isEn ? 'Saved' : 'Kaydedildi'}
                </>
              ) : isEn ? (
                'Save'
              ) : (
                'Kaydet'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
