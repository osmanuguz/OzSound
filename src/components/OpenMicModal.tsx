import React, { useRef, useState } from 'react';
import { Award, Flame, Pause, Play, Sparkles, Trophy, Upload, X } from 'lucide-react';
import type { Track } from '../types/music';
import { formatTime } from '../store/useMusicStore';
import type { AppLang } from '../lib/i18n';

interface OpenMicModalProps {
  isOpen: boolean;
  darkMode: boolean;
  lang?: AppLang;
  canSubmit?: boolean;
  tracks: Track[];
  repostCounts: Record<string, number>;
  onPlayTrack: (track: Track) => void;
  onJoinChallenge: () => void;
  onClose: () => void;
}

const WEEKLY_BEAT_URL = './audio/sehir_ritmi.mp3';

export function OpenMicModal({
  isOpen,
  darkMode,
  lang = 'tr',
  canSubmit = true,
  tracks,
  repostCounts,
  onPlayTrack,
  onJoinChallenge,
  onClose,
}: OpenMicModalProps) {
  const isEn = lang === 'en';
  const [beatPlaying, setBeatPlaying] = useState(false);
  const beatAudioRef = useRef<HTMLAudioElement | null>(null);

  if (!isOpen) return null;

  const stopBeat = () => {
    if (beatAudioRef.current) {
      beatAudioRef.current.pause();
      beatAudioRef.current.currentTime = 0;
    }
    setBeatPlaying(false);
  };

  const toggleBeat = () => {
    if (!beatAudioRef.current) {
      const a = new Audio(WEEKLY_BEAT_URL);
      a.onended = () => setBeatPlaying(false);
      beatAudioRef.current = a;
    }
    if (beatPlaying) {
      beatAudioRef.current.pause();
      setBeatPlaying(false);
    } else {
      beatAudioRef.current.play().then(() => setBeatPlaying(true)).catch(() => setBeatPlaying(false));
    }
  };

  const handleClose = () => {
    stopBeat();
    onClose();
  };

  // #aciksahne / #openmic etiketli veya açıklamalı katılımcılar; yoksa en çok etkileşim alan yeni parçalar vitrinde gösterilir
  const challengeEntries = tracks
    .filter((t) => {
      const text = `${t.title} ${t.description || ''} ${(t.tags || []).join(' ')}`.toLowerCase();
      return (
        text.includes('aciksahne') ||
        text.includes('açıksahne') ||
        text.includes('openmic') ||
        text.includes('challenge')
      );
    })
    .sort(
      (a, b) =>
        b.likes * 3 + (repostCounts[b.id] || 0) * 5 + b.plays -
        (a.likes * 3 + (repostCounts[a.id] || 0) * 5 + a.plays)
    );

  const borderCls = darkMode ? 'border-white/10' : 'border-neutral-200';
  const subCardCls = darkMode
    ? 'border-white/10 bg-white/[0.035]'
    : 'border-neutral-200 bg-neutral-50';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Weekly Open Mic Challenge' : 'Haftalık Açık Sahne Meydan Okuması'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-2xl ${
          darkMode
            ? 'border-white/12 bg-[#121216]/94 text-neutral-100'
            : 'border-neutral-200 bg-white/95 text-neutral-900'
        }`}
      >
        {/* Başlık */}
        <div className={`flex items-center justify-between border-b px-6 py-4 ${borderCls}`}>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ff5500]/15 text-[#ff5500]">
              <Flame className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold tracking-tight">
                {isEn ? 'Weekly Open Mic Challenge' : 'Haftalık Açık Sahne Meydan Okuması'}
              </h2>
              <p className="text-[11px] text-neutral-400">
                {isEn
                  ? 'Free weekly beat for emerging artists — record your verse & win the homepage spotlight!'
                  : 'Yeni başlayan sanatçılar için haftalık ücretsiz beat — kendi yorumunu yükle, ana sayfada öne çık!'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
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

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Haftanın Teması & Ücretsiz Beat Kartı */}
          <div
            className="relative overflow-hidden rounded-2xl border border-[#ff5500]/35 p-5"
            style={{
              background: darkMode
                ? 'radial-gradient(circle at 15% 20%, rgba(255,85,0,0.32), transparent 58%), rgba(20,18,22,0.9)'
                : 'radial-gradient(circle at 15% 20%, rgba(255,85,0,0.14), transparent 58%), #fff8f4',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#ff5500]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#ff5500]">
                  <Sparkles className="h-3 w-3" /> {isEn ? 'This Week’s Theme' : 'Bu Haftanın Teması'}
                </span>
                <h3 className="text-lg font-extrabold tracking-tight">
                  {isEn ? '“City Lights at Midnight” (Free Beat)' : '“Gece Şehrin Işıkları” (Ücretsiz Beat)'}
                </h3>
                <p className="max-w-md text-xs text-neutral-400">
                  {isEn
                    ? 'Listen to the free beat, record your vocals or remix, and include #openmic in your track description to enter.'
                    : 'Ücretsiz altyapıyı dinle, üzerine kendi vokalini/sözünü kaydet ve yüklerken açıklamaya #aciksahne yazarak yarışmaya katıl.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={toggleBeat}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition ${
                    darkMode
                      ? 'border-white/15 bg-black/40 text-white hover:border-[#ff5500]'
                      : 'border-neutral-300 bg-white text-neutral-900 hover:border-[#ff5500]'
                  }`}
                >
                  {beatPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5 fill-current text-[#ff5500]" />
                      {isEn ? 'Pause Beat' : 'Beati Durdur'}
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 fill-current text-[#ff5500]" />
                      {isEn ? 'Preview Beat' : 'Beati Dinle'}
                    </>
                  )}
                </button>
                {canSubmit && (
                  <>
                    <a
                      href={WEEKLY_BEAT_URL}
                      download="ozsound-acik-sahne-beat.mp3"
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                        darkMode
                          ? 'border-white/12 bg-white/[0.06] text-neutral-200 hover:border-[#ff5500]'
                          : 'border-neutral-300 bg-white text-neutral-700 hover:border-[#ff5500]'
                      }`}
                    >
                      {isEn ? 'Download MP3' : 'MP3 İndir'}
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        stopBeat();
                        onJoinChallenge();
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#ff5500] px-4 py-2 text-xs font-bold text-white shadow-[0_6px_20px_rgba(255,85,0,0.45)] hover:brightness-110"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      {isEn ? 'Submit Entry' : 'Yarışmaya Katıl'}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Katılımcılar & Liderlik Tablosu */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-400">
                <Trophy className="h-3.5 w-3.5 text-[#ff5500]" />
                {isEn
                  ? `Challenge Entries (${challengeEntries.length})`
                  : `Haftanın Katılımcıları (${challengeEntries.length})`}
              </span>
              <span className="text-[11px] text-neutral-500">
                {isEn ? 'Ranked by likes, reposts & plays' : 'Beğeni, tekrar paylaşım ve dinlenmeye göre'}
              </span>
            </div>

            {challengeEntries.length === 0 ? (
              <div className={`rounded-2xl border p-6 text-center text-xs text-neutral-400 ${subCardCls}`}>
                {isEn
                  ? 'No entries yet this week — be the first emerging artist to claim the #1 spotlight!'
                  : 'Bu hafta henüz katılım yok — açıklamaya #aciksahne yazıp ilk katılan ve 1. sırayı alan sen ol!'}
              </div>
            ) : (
              <div className="space-y-2">
                {challengeEntries.map((tr, idx) => (
                  <div
                    key={tr.id}
                    className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${subCardCls}`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                          idx === 0
                            ? 'bg-[#ff5500] text-white shadow-[0_0_12px_rgba(255,85,0,0.6)]'
                            : 'bg-white/[0.08] text-neutral-400'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-bold">{tr.title}</span>
                          {idx === 0 && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#ff5500]/15 px-2 py-0.5 text-[10px] font-bold text-[#ff5500]">
                              <Award className="h-3 w-3" /> {isEn ? 'Leader' : 'Lider'}
                            </span>
                          )}
                        </div>
                        <div className="truncate text-[11px] text-neutral-400">
                          {tr.artist} · {tr.likes} {isEn ? 'likes' : 'beğeni'} ·{' '}
                          {repostCounts[tr.id] || 0} {isEn ? 'reposts' : 'repost'} ·{' '}
                          {formatTime(tr.durationSec)}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        stopBeat();
                        onPlayTrack(tr);
                        onClose();
                      }}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-[#ff5500] px-3.5 py-1.5 text-xs font-bold text-white hover:brightness-110"
                    >
                      <Play className="h-3 w-3 fill-current" /> {isEn ? 'Listen' : 'Dinle'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
