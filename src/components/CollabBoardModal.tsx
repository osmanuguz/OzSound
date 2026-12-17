import React, { useState } from 'react';
import { ArrowLeft, Check, Copy, Handshake, Plus, Trash2, X } from 'lucide-react';
import { TRACK_GENRE_LIST } from '../types/music';
import type { AppLang } from '../lib/i18n';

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

const ROLE_EN: Record<CollabRole, string> = {
  Vokal: 'Vocals',
  'Beat / Prodüksiyon': 'Beat / Production',
  'Söz Yazarı': 'Songwriter',
  Enstrüman: 'Instrumentalist',
};

interface CollabBoardModalProps {
  isOpen: boolean;
  darkMode: boolean;
  lang?: AppLang;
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
  lang = 'tr',
  posts,
  currentUserUid,
  currentUserName,
  onCreatePost,
  onDeletePost,
  onClose,
}: CollabBoardModalProps) {
  const isEn = lang === 'en';
  const [filterRole, setFilterRole] = useState<string>('Tümü');
  const [showForm, setShowForm] = useState(false);
  const [selectedPost, setSelectedPost] = useState<CollabPost | null>(null);
  const [copiedContact, setCopiedContact] = useState(false);
  const [title, setTitle] = useState('');
  const [role, setRole] = useState<CollabRole>('Vokal');
  const [genre, setGenre] = useState<string>('Indie / Alternatif');
  const [description, setDescription] = useState('');
  const [contact, setContact] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const filtered = filterRole === 'Tümü' ? posts : posts.filter((p) => p.role === filterRole);
  const borderCls = darkMode ? 'border-white/10' : 'border-neutral-200';
  const inputCls = darkMode
    ? 'border-white/10 bg-white/[0.04] text-neutral-100 placeholder-neutral-500'
    : 'border-neutral-300 bg-neutral-50 text-neutral-900 placeholder-neutral-400';

  const roleLabel = (r: string) => {
    if (r === 'Tümü') return isEn ? 'All' : 'Tümü';
    return isEn ? ROLE_EN[r as CollabRole] || r : r;
  };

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
        authorName: currentUserName || (isEn ? 'Independent Artist' : 'Bağımsız Sanatçı'),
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
      aria-label={isEn ? 'Artist Collaboration Board' : 'Müzisyen İş Birliği Panosu'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-2xl ${
          darkMode
            ? 'border-white/12 bg-[#121216]/94 text-neutral-100'
            : 'border-neutral-200 bg-white/95 text-neutral-900'
        }`}
      >
        {/* Başlık */}
        <div className={`flex items-center justify-between border-b px-6 py-4 ${borderCls}`}>
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ff5500]/15 text-[#ff5500]">
              <Handshake className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold tracking-tight">
                {isEn ? 'Emerging Artists Collab Board' : 'Sanatçı İş Birliği Panosu (Collab)'}
              </h2>
              <p className="text-[11px] text-neutral-400">
                {isEn
                  ? 'Connect with new vocalists, beatmakers, songwriters, and instrumentalists'
                  : 'Yeni başlayan ve sesini duyurmak isteyen müzisyenlerle ortak projeler üret'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!selectedPost && (
              <button
                type="button"
                onClick={() => setShowForm((v) => !v)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#ff5500] px-3.5 py-1.5 text-xs font-bold text-white shadow-[0_4px_16px_rgba(255,85,0,0.4)] hover:brightness-110"
              >
                <Plus className="h-3.5 w-3.5" /> {isEn ? 'Post Listing' : 'İlan Aç'}
              </button>
            )}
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
        </div>

        {/* İlan Detay Görünümü */}
        {selectedPost ? (
          <div className="flex-1 space-y-4 overflow-y-auto p-6">
            <button
              type="button"
              onClick={() => {
                setSelectedPost(null);
                setCopiedContact(false);
              }}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                darkMode
                  ? 'border-white/12 bg-white/[0.05] text-neutral-200 hover:border-[#ff5500]/60'
                  : 'border-neutral-200 bg-neutral-100 text-neutral-700 hover:border-[#ff5500]'
              }`}
            >
              <ArrowLeft className="h-3.5 w-3.5" /> {isEn ? 'Back to all listings' : 'Tüm ilanlara dön'}
            </button>

            <div
              className={`space-y-4 rounded-2xl border p-5 ${
                darkMode ? 'border-white/10 bg-white/[0.03]' : 'border-neutral-200 bg-neutral-50'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#ff5500]/15 px-3 py-1 text-[11px] font-bold text-[#ff5500]">
                    {roleLabel(selectedPost.role)}
                  </span>
                  <span className={`rounded-full border px-3 py-1 text-[11px] text-neutral-400 ${borderCls}`}>
                    {selectedPost.genre}
                  </span>
                  <span className="text-[11px] text-neutral-500">{selectedPost.createdAt}</span>
                </div>
                {currentUserUid && selectedPost.uid === currentUserUid && (
                  <button
                    type="button"
                    onClick={async () => {
                      await onDeletePost(selectedPost.id);
                      setSelectedPost(null);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-400 hover:bg-red-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> {isEn ? 'Delete Listing' : 'İlanı Sil'}
                  </button>
                )}
              </div>

              <h3 className="text-lg font-extrabold tracking-tight">{selectedPost.title}</h3>

              <div className={`rounded-xl border p-4 text-xs leading-relaxed whitespace-pre-wrap ${borderCls} ${darkMode ? 'bg-black/25 text-neutral-200' : 'bg-white text-neutral-700'}`}>
                {selectedPost.description}
              </div>

              <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${borderCls} ${darkMode ? 'bg-white/[0.03]' : 'bg-white'}`}>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">
                    {isEn ? 'Posted by' : 'İlan Sahibi'}
                  </div>
                  <div className="text-sm font-bold">{selectedPost.authorName}</div>
                  <div className="mt-0.5 text-xs text-[#ff5500]">
                    {isEn ? 'Contact:' : 'İletişim:'} {selectedPost.contact}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(selectedPost.contact).catch(() => {});
                    setCopiedContact(true);
                    window.setTimeout(() => setCopiedContact(false), 2000);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#ff5500] px-4 py-2 text-xs font-bold text-white shadow-[0_4px_16px_rgba(255,85,0,0.4)] hover:brightness-110"
                >
                  {copiedContact ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> {isEn ? 'Copied!' : 'Kopyalandı!'}
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> {isEn ? 'Copy Contact' : 'İletişimi Kopyala'}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Rol Filtreleri */}
            <div className={`flex flex-wrap gap-1.5 border-b px-6 py-3 ${borderCls}`}>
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
                  {roleLabel(r)}
                </button>
              ))}
            </div>

            {/* İçerik */}
            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {showForm && (
                <form onSubmit={handleSubmit} className={`space-y-3 rounded-2xl border p-4 ${borderCls}`}>
                  {!currentUserUid ? (
                    <p className="text-xs text-[#ff5500]">
                      {isEn
                        ? 'Please sign in with Google at the top right to post a collaboration listing.'
                        : 'İlan paylaşmak için önce sağ üstten Google ile giriş yapmalısınız.'}
                    </p>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <input
                          type="text"
                          required
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          placeholder={
                            isEn
                              ? 'Listing title (e.g. Looking for female vocalist for Lo-Fi EP)'
                              : 'İlan başlığı (örn: Lo-Fi EP için kadın vokal aranıyor)'
                          }
                          className={`rounded-xl border px-3 py-2 text-xs focus:border-[#ff5500] focus:outline-none ${inputCls}`}
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={role}
                            onChange={(e) => setRole(e.target.value as CollabRole)}
                            className={`rounded-xl border px-2.5 py-2 text-xs focus:border-[#ff5500] focus:outline-none ${inputCls}`}
                          >
                            {ROLES.map((r) => (
                              <option key={r} value={r}>
                                {roleLabel(r)}
                              </option>
                            ))}
                          </select>
                          <select
                            value={genre}
                            onChange={(e) => setGenre(e.target.value)}
                            className={`rounded-xl border px-2.5 py-2 text-xs focus:border-[#ff5500] focus:outline-none ${inputCls}`}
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
                        rows={3}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder={
                          isEn
                            ? 'Project details, BPM, reference vibe, or what you are looking for...'
                            : 'Proje detayı, BPM, referans tarz veya beklentiniz...'
                        }
                        className={`w-full rounded-xl border px-3 py-2 text-xs focus:border-[#ff5500] focus:outline-none ${inputCls}`}
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <input
                          type="text"
                          value={contact}
                          onChange={(e) => setContact(e.target.value)}
                          placeholder={isEn ? 'Contact (@instagram or email)' : 'İletişim (@instagram veya e-posta)'}
                          className={`flex-1 rounded-xl border px-3 py-1.5 text-xs focus:border-[#ff5500] focus:outline-none ${inputCls}`}
                        />
                        <button
                          type="submit"
                          disabled={submitting}
                          className="cursor-pointer rounded-full bg-[#ff5500] px-4 py-1.5 text-xs font-bold text-white hover:brightness-110 disabled:opacity-50"
                        >
                          {submitting
                            ? isEn
                              ? 'Publishing...'
                              : 'Yayınlanıyor...'
                            : isEn
                              ? 'Publish Listing'
                              : 'İlanı Yayınla'}
                        </button>
                      </div>
                    </>
                  )}
                </form>
              )}

              {filtered.length === 0 ? (
                <div className="py-10 text-center text-xs text-neutral-500">
                  {isEn
                    ? 'No collaboration listings in this category yet. Be the first to post!'
                    : 'Bu kategoride henüz iş birliği ilanı yok. İlk ilanı siz açabilirsiniz.'}
                </div>
              ) : (
                filtered.map((post) => (
                  <div
                    key={post.id}
                    onClick={() => setSelectedPost(post)}
                    className={`cursor-pointer rounded-2xl border p-4 transition hover:border-[#ff5500]/60 ${
                      darkMode ? 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]' : 'border-neutral-200 bg-neutral-50 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#ff5500]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#ff5500]">
                            {roleLabel(post.role)}
                          </span>
                          <span className={`rounded-full border px-2.5 py-0.5 text-[10px] text-neutral-400 ${borderCls}`}>
                            {post.genre}
                          </span>
                          <span className="text-[11px] text-neutral-500">{post.createdAt}</span>
                        </div>
                        <h3 className="text-sm font-bold">{post.title}</h3>
                        <p className="line-clamp-2 text-xs leading-relaxed text-neutral-400">
                          {post.description}
                        </p>
                        <div className="flex items-center justify-between pt-1 text-[11px] text-neutral-500">
                          <span>
                            <strong className={darkMode ? 'text-neutral-200' : 'text-neutral-800'}>
                              {post.authorName}
                            </strong>{' '}
                            · {isEn ? 'Contact:' : 'İletişim:'}{' '}
                            <span className="text-[#ff5500]">{post.contact}</span>
                          </span>
                          <span className="font-semibold text-[#ff5500]">
                            {isEn ? 'View details →' : 'Detayı gör →'}
                          </span>
                        </div>
                      </div>
                      {currentUserUid && post.uid === currentUserUid && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeletePost(post.id);
                          }}
                          title={isEn ? 'Delete listing' : 'İlanı sil'}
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
          </>
        )}
      </div>
    </div>
  );
}
