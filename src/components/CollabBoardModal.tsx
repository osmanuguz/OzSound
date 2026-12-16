import React, { useState } from 'react';
import { Handshake, Plus, Trash2, X } from 'lucide-react';
import { TRACK_GENRE_LIST } from '../types/music';

export type CollabRole = 'Vokal' | 'Beat / Prodüksiyon' | 'Söz Yazarı' | 'Enstrüman';

export interface CollabPost {
  id: string;
  title: string;
  role: CollabRole;
  genre: string;
  description: string;
  contact: string;
  authorName: string;
  uid: string;
  createdAt: string;
}

const ROLES: CollabRole[] = ['Vokal', 'Beat / Prodüksiyon', 'Söz Yazarı', 'Enstrüman'];

interface CollabBoardModalProps {
  isOpen: boolean;
  darkMode: boolean;
  posts: CollabPost[];
  currentUserUid?: string;
  currentUserName?: string;
  onCreatePost: (post: Omit<CollabPost, 'id' | 'uid' | 'createdAt'>) => Promise<void>;
  onDeletePost: (id: string) => Promise<void>;
  onClose: () => void;
}

export function CollabBoardModal({
  isOpen,
  darkMode,
  posts,
  currentUserUid,
  currentUserName,
  onCreatePost,
  onDeletePost,
  onClose,
}: CollabBoardModalProps) {
  const [filterRole, setFilterRole] = useState<string>('Tümü');
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [role, setRole] = useState<CollabRole>('Vokal');
  const [genre, setGenre] = useState<string>('Indie / Alternatif');
  const [description, setDescription] = useState('');
  const [contact, setContact] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const filtered = filterRole === 'Tümü' ? posts : posts.filter((p) => p.role === filterRole);
  const borderCls = darkMode ? 'border-neutral-800' : 'border-neutral-200';
  const inputCls = darkMode
    ? 'border-neutral-800 bg-neutral-950 text-neutral-100 placeholder-neutral-500'
    : 'border-neutral-300 bg-neutral-50 text-neutral-900 placeholder-neutral-400';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !currentUserUid) return;
    setSubmitting(true);
    try {
      await onCreatePost({
        title: title.trim(),
        role,
        genre,
        description: description.trim(),
        contact: contact.trim() || currentUserName || 'OzSound',
        authorName: currentUserName || 'Bağımsız Sanatçı',
      });
      setTitle('');
      setDescription('');
      setContact('');
      setShowForm(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Müzisyen İş Birliği Panosu"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-2xl ${
          darkMode
            ? 'border-white/12 bg-[#121216]/92 text-neutral-100'
            : 'border-neutral-200 bg-white/95 text-neutral-900'
        }`}
      >
        {/* Başlık */}
        <div className={`flex items-center justify-between border-b px-6 py-4 ${darkMode ? 'border-white/10' : borderCls}`}>
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ff5500]/15 text-[#ff5500]">
              <Handshake className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold tracking-tight">Müzisyen İş Birliği Panosu (Collab)</h2>
              <p className="text-[11px] text-neutral-400">
                Düet, beat, söz yazarı veya enstrümanist arayan sanatçılarla buluşun
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#ff5500] px-3.5 py-1.5 text-xs font-bold text-white shadow-[0_4px_16px_rgba(255,85,0,0.4)] hover:brightness-110"
            >
              <Plus className="h-3.5 w-3.5" /> İlan Aç
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Kapat"
              className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition ${
                darkMode
                  ? 'border-white/10 bg-white/[0.05] text-neutral-300 hover:border-[#ff5500]/60'
                  : 'border-neutral-200 bg-neutral-100 text-neutral-600'
              }`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Rol Filtreleri */}
        <div className={`flex flex-wrap gap-1.5 border-b px-6 py-3 ${darkMode ? 'border-white/10' : borderCls}`}>
          {['Tümü', ...ROLES].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setFilterRole(r)}
              className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition ${
                filterRole === r
                  ? 'border-[#ff5500] bg-[#ff5500] text-white'
                  : darkMode
                    ? 'border-white/10 bg-white/[0.04] text-neutral-300 hover:border-[#ff5500]/50'
                    : 'border-neutral-200 bg-neutral-100 text-neutral-600'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        {/* İçerik */}
        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {showForm && (
            <form onSubmit={handleSubmit} className={`space-y-3 rounded-lg border p-4 ${borderCls}`}>
              {!currentUserUid ? (
                <p className="text-xs text-[#ff5500]">
                  İlan paylaşmak için önce sağ üstten Google ile giriş yapmalısınız.
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="İlan başlığı (örn: Lo-Fi EP için kadın vokal aranıyor)"
                      className={`rounded border px-3 py-2 text-xs focus:border-[#ff5500] focus:outline-none ${inputCls}`}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value as CollabRole)}
                        className={`rounded border px-2.5 py-2 text-xs focus:border-[#ff5500] focus:outline-none ${inputCls}`}
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      <select
                        value={genre}
                        onChange={(e) => setGenre(e.target.value)}
                        className={`rounded border px-2.5 py-2 text-xs focus:border-[#ff5500] focus:outline-none ${inputCls}`}
                      >
                        {TRACK_GENRE_LIST.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <textarea
                    required
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Proje detayı, BPM, referans tarz veya beklentiniz..."
                    className={`w-full rounded border px-3 py-2 text-xs focus:border-[#ff5500] focus:outline-none ${inputCls}`}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <input
                      type="text"
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      placeholder="İletişim (@instagram veya e-posta)"
                      className={`flex-1 rounded border px-3 py-1.5 text-xs focus:border-[#ff5500] focus:outline-none ${inputCls}`}
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="cursor-pointer rounded bg-[#ff5500] px-4 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                    >
                      {submitting ? 'Yayınlanıyor...' : 'İlanı Yayınla'}
                    </button>
                  </div>
                </>
              )}
            </form>
          )}

          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-neutral-500">
              Bu kategoride henüz iş birliği ilanı yok. İlk ilanı siz açabilirsiniz.
            </div>
          ) : (
            filtered.map((post) => (
              <div key={post.id} className={`rounded-lg border p-4 ${borderCls}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#ff5500]/15 px-2 py-0.5 text-[10px] font-semibold text-[#ff5500]">
                        {post.role}
                      </span>
                      <span className={`rounded border px-2 py-0.5 text-[10px] text-neutral-500 ${borderCls}`}>
                        {post.genre}
                      </span>
                      <span className="text-[11px] text-neutral-500">{post.createdAt}</span>
                    </div>
                    <h3 className="text-sm font-semibold">{post.title}</h3>
                    <p className="text-xs leading-relaxed text-neutral-400">{post.description}</p>
                    <div className="pt-1 text-[11px] text-neutral-500">
                      <strong className={darkMode ? 'text-neutral-200' : 'text-neutral-800'}>
                        {post.authorName}
                      </strong>{' '}
                      · İletişim: <span className="text-[#ff5500]">{post.contact}</span>
                    </div>
                  </div>
                  {currentUserUid && post.uid === currentUserUid && (
                    <button
                      type="button"
                      onClick={() => onDeletePost(post.id)}
                      title="İlanı sil"
                      className="cursor-pointer p-1 text-neutral-500 hover:text-red-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
