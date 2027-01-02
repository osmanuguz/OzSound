import React, { useState } from 'react';
import { Clock, Lock, Play, Plus, Trash2, Unlock, X } from 'lucide-react';
import type { TimeCapsuleEntry, Track } from '../types/music';
import type { AppLang } from '../lib/i18n';

interface TimeCapsuleModalProps {
  isOpen: boolean;
  activeTrack: Track | null;
  capsules: TimeCapsuleEntry[];
  darkMode: boolean;
  lang: AppLang;
  onAddCapsule: (entry: TimeCapsuleEntry) => void;
  onDeleteCapsule: (id: string) => void;
  onPlayTrackById: (trackId: string) => void;
  onClose: () => void;
}

export const TimeCapsuleModal: React.FC<TimeCapsuleModalProps> = ({
  isOpen,
  activeTrack,
  capsules,
  darkMode,
  lang,
  onAddCapsule,
  onDeleteCapsule,
  onPlayTrackById,
  onClose,
}) => {
  const isEn = lang === 'en';
  const [note, setNote] = useState('');
  const [presetDays, setPresetDays] = useState<number>(30);
  const nowMs = Date.now();

  if (!isOpen) return null;

  const handleSeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrack || !note.trim()) return;
    const unlockAtMs = Date.now() + presetDays * 24 * 60 * 60 * 1000;
    onAddCapsule({
      id: `cap-${Date.now()}`,
      trackId: activeTrack.id,
      trackTitle: activeTrack.title,
      trackArtist: activeTrack.artist,
      note: note.trim().slice(0, 260),
      createdAtMs: Date.now(),
      unlockAtMs,
    });
    setNote('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Music Time Capsule' : 'Müzik Zaman Kapsülü'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border shadow-2xl ${
          darkMode ? 'border-[#242429] bg-[#131316] text-neutral-100' : 'border-neutral-200 bg-white text-neutral-900'
        }`}
      >
        <div className={`flex items-center justify-between border-b px-5 py-4 ${darkMode ? 'border-[#242429]' : 'border-neutral-200'}`}>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ff5500]/15 text-[#ff5500]">
              <Clock className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold">{isEn ? 'Music Time Capsule' : 'Müzik Zaman Kapsülü'}</h2>
              <p className="text-[11px] text-neutral-400">
                {isEn ? 'Seal a memory on a song for your future self' : 'Bir şarkıya geleceğe tarihli anı notu mühürle'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/10 text-neutral-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5">
          {activeTrack && (
            <form onSubmit={handleSeal} className="space-y-3 rounded-2xl border border-white/10 bg-[#0b0b0d] p-4">
              <div className="text-xs font-bold text-[#ff7a33]">
                {isEn ? 'Sealing on:' : 'Mühürlenecek Şarkı:'}{' '}
                <span className="text-white">{activeTrack.title}</span> — {activeTrack.artist}
              </div>
              <textarea
                rows={2}
                maxLength={260}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  isEn
                    ? 'Write a note to your future self about this moment...'
                    : 'Gelecekteki kendine bu anla ilgili bir not bırak...'
                }
                className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs text-white placeholder:text-neutral-500 focus:border-[#ff5500] focus:outline-none"
              />
              <div className="flex flex-wrap gap-1.5">
                {[
                  { d: 7, tr: '1 Hafta', en: '1 Week' },
                  { d: 30, tr: '1 Ay', en: '1 Month' },
                  { d: 180, tr: '6 Ay', en: '6 Months' },
                  { d: 365, tr: '1 Yıl', en: '1 Year' },
                ].map((opt) => (
                  <button
                    key={opt.d}
                    type="button"
                    onClick={() => setPresetDays(opt.d)}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-bold ${
                      presetDays === opt.d
                        ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff7a33]'
                        : 'border-white/10 bg-white/[0.04] text-neutral-400'
                    }`}
                  >
                    {isEn ? opt.en : opt.tr}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                disabled={!note.trim()}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#ff5500] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#ff6a1a] disabled:opacity-45"
              >
                <Plus className="h-4 w-4" />
                {isEn ? 'Seal Time Capsule' : 'Zaman Kapsülünü Mühürle'}
              </button>
            </form>
          )}

          <div className="space-y-2">
            <div className="text-[11px] font-bold tracking-wider text-neutral-400 uppercase">
              {isEn ? `Your Capsules (${capsules.length})` : `Kapsüllerin (${capsules.length})`}
            </div>
            {capsules.length === 0 ? (
              <p className="rounded-xl border border-white/8 bg-white/[0.02] p-4 text-center text-xs text-neutral-500">
                {isEn ? 'No capsules sealed yet.' : 'Henüz mühürlenmiş zaman kapsülü yok.'}
              </p>
            ) : (
              capsules.map((cap) => {
                const unlocked = cap.unlockAtMs <= nowMs;
                const unlockDate = new Date(cap.unlockAtMs).toLocaleDateString(isEn ? 'en-US' : 'tr-TR');
                return (
                  <div
                    key={cap.id}
                    className={`rounded-2xl border p-3.5 ${
                      unlocked
                        ? 'border-emerald-500/35 bg-emerald-500/10'
                        : 'border-white/10 bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-bold">
                          {unlocked ? (
                            <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Lock className="h-3.5 w-3.5 text-[#ff5500]" />
                          )}
                          <span className="truncate">{cap.trackTitle}</span>
                          <span className="text-neutral-400">· {cap.trackArtist}</span>
                        </div>
                        <p className="mt-1.5 text-xs text-neutral-300">
                          {unlocked
                            ? cap.note
                            : isEn
                              ? `Locked until ${unlockDate}`
                              : `${unlockDate} tarihinde açılacak — mühürlü anı`}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onPlayTrackById(cap.trackId)}
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#ff5500]/20 text-[#ff5500] hover:bg-[#ff5500] hover:text-white"
                        >
                          <Play className="h-3 w-3 fill-current" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCapsule(cap.id)}
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/5 text-neutral-400 hover:text-red-400"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
