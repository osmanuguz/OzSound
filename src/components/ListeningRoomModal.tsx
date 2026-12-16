import React, { useState } from 'react';
import { Check, Copy, Pause, Play, Radio, Send, Users, X } from 'lucide-react';
import type { Track } from '../types/music';
import { formatTime } from '../store/useMusicStore';

export interface RoomMessage {
  id: string;
  author: string;
  text: string;
  time: string;
}

export interface ListeningRoomState {
  code: string;
  hostUid: string;
  hostName: string;
  trackId: string;
  trackTitle: string;
  trackArtist: string;
  isPlaying: boolean;
  positionSec: number;
  updatedAtMs: number;
  messages: RoomMessage[];
}

interface ListeningRoomModalProps {
  isOpen: boolean;
  darkMode: boolean;
  room: ListeningRoomState | null;
  currentUserUid?: string;
  activeTrack: Track | null;
  currentTime: number;
  isPlaying: boolean;
  onCreateRoom: () => Promise<void>;
  onJoinRoom: (code: string) => Promise<boolean>;
  onLeaveRoom: () => void;
  onSyncNow: () => Promise<void>;
  onSendMessage: (text: string) => Promise<void>;
  onClose: () => void;
}

export function ListeningRoomModal({
  isOpen,
  darkMode,
  room,
  currentUserUid,
  activeTrack,
  currentTime,
  isPlaying,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onSyncNow,
  onSendMessage,
  onClose,
}: ListeningRoomModalProps) {
  const [joinCode, setJoinCode] = useState('');
  const [chatText, setChatText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  if (!isOpen) return null;

  const isHost = Boolean(room && currentUserUid && room.hostUid === currentUserUid);
  const borderCls = darkMode ? 'border-white/10' : 'border-neutral-200';
  const inputCls = darkMode
    ? 'border-white/10 bg-white/[0.05] text-neutral-100 placeholder-neutral-500'
    : 'border-neutral-300 bg-neutral-50 text-neutral-900 placeholder-neutral-400';

  const handleCreate = async () => {
    if (!currentUserUid) {
      setError('Oda kurmak için önce Google ile giriş yapın.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onCreateRoom();
    } catch {
      setError('Oda oluşturulamadı. Bağlantınızı kontrol edin.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (!cleaned) return;
    setError(null);
    setBusy(true);
    try {
      const ok = await onJoinRoom(cleaned);
      if (!ok) {
        setError(`"${cleaned}" kodlu oda bulunamadı.`);
      } else {
        setJoinCode('');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    const msg = chatText.trim();
    setChatText('');
    await onSendMessage(msg);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Canlı Dinleme Odası"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-2xl ${
          darkMode
            ? 'border-white/12 bg-[#121216]/92 text-neutral-100'
            : 'border-neutral-200 bg-white/95 text-neutral-900'
        }`}
      >
        {/* Başlık */}
        <div className={`flex items-center justify-between border-b px-6 py-4 ${borderCls}`}>
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ff5500]/15 text-[#ff5500]">
              <Radio className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold tracking-tight">Canlı Dinleme Odası</h2>
              <p className="text-[11px] text-neutral-400">
                Arkadaşlarınızla aynı şarkıyı aynı saniyede dinleyip sohbet edin
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="cursor-pointer p-1 text-neutral-500 hover:text-current"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {error && (
            <div className="rounded border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-400">
              {error}
            </div>
          )}

          {!room ? (
            <div className="space-y-4">
              {/* Oda Kur */}
              <div className={`rounded-lg border p-4 ${borderCls}`}>
                <div className="text-xs font-semibold">Yeni Dinleme Odası Kur</div>
                <p className="mt-1 text-xs text-neutral-500">
                  Şu an çalan parça ({activeTrack ? activeTrack.title : 'Seçili parça'}) ile oda
                  başlatın ve kodu arkadaşlarınızla paylaşın.
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCreate}
                  className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded bg-[#ff5500] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                >
                  <Users className="h-3.5 w-3.5" />
                  {busy ? 'Oluşturuluyor...' : 'Oda Kur'}
                </button>
              </div>

              {/* Odaya Katıl */}
              <form onSubmit={handleJoin} className={`rounded-lg border p-4 ${borderCls}`}>
                <div className="text-xs font-semibold">Mevcut Odaya Katıl</div>
                <p className="mt-1 text-xs text-neutral-500">
                  Arkadaşınızın paylaştığı oda kodunu girin (örn: OZ-4821).
                </p>
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="OZ-1234"
                    className={`flex-1 rounded border px-3 py-2 font-mono text-xs uppercase focus:border-[#ff5500] focus:outline-none ${inputCls}`}
                  />
                  <button
                    type="submit"
                    disabled={busy || !joinCode.trim()}
                    className="cursor-pointer rounded bg-[#ff5500] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                  >
                    Katıl
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Oda Bilgisi */}
              <div className={`rounded-lg border p-4 ${borderCls}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                      ODA KODU · KURUCU: {room.hostName}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2">
                      <span className="font-mono text-lg font-bold text-[#ff5500]">
                        {room.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(room.code).catch(() => {});
                          setCopiedCode(true);
                          window.setTimeout(() => setCopiedCode(false), 1800);
                        }}
                        className={`inline-flex cursor-pointer items-center gap-1 rounded border px-2 py-0.5 text-[11px] ${borderCls}`}
                      >
                        {copiedCode ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-500" /> Kopyalandı
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" /> Kodu Kopyala
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onLeaveRoom}
                    className="cursor-pointer rounded border border-red-500/40 px-2.5 py-1 text-xs text-red-400 hover:bg-red-500/10"
                  >
                    Odadan Ayrıl
                  </button>
                </div>

                <div className={`mt-3 flex items-center justify-between border-t pt-3 ${borderCls}`}>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      {room.isPlaying ? (
                        <Play className="h-3.5 w-3.5 fill-[#ff5500] text-[#ff5500]" />
                      ) : (
                        <Pause className="h-3.5 w-3.5 text-neutral-500" />
                      )}
                      <span className="truncate">{room.trackTitle}</span>
                    </div>
                    <div className="text-[11px] text-neutral-500">
                      {room.trackArtist} · {formatTime(isHost ? currentTime : room.positionSec)}
                    </div>
                  </div>
                  {isHost && (
                    <button
                      type="button"
                      onClick={() => onSyncNow()}
                      className="cursor-pointer rounded bg-[#ff5500] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                    >
                      Odayı Eşitle ({isPlaying ? 'Çalıyor' : 'Durdu'})
                    </button>
                  )}
                </div>
              </div>

              {/* Canlı Oda Sohbeti */}
              <div className={`flex flex-col rounded-lg border ${borderCls}`}>
                <div className={`border-b px-3 py-2 text-[11px] font-semibold text-neutral-500 ${borderCls}`}>
                  Canlı Oda Sohbeti ({room.messages.length})
                </div>
                <div className="max-h-52 space-y-2 overflow-y-auto p-3">
                  {room.messages.length === 0 ? (
                    <p className="py-4 text-center text-xs text-neutral-500">
                      Henüz mesaj yok. İlk mesajı siz yazın.
                    </p>
                  ) : (
                    room.messages.map((m) => (
                      <div key={m.id} className="text-xs">
                        <span className="font-semibold text-[#ff5500]">{m.author}</span>
                        <span className="ml-1.5 text-[10px] text-neutral-500">{m.time}</span>
                        <p className="mt-0.5 text-neutral-300">{m.text}</p>
                      </div>
                    ))
                  )}
                </div>
                <form onSubmit={handleSend} className={`flex gap-2 border-t p-2.5 ${borderCls}`}>
                  <input
                    type="text"
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    placeholder={
                      currentUserUid ? 'Odaya mesaj yaz...' : 'Mesaj için Google ile giriş yapın'
                    }
                    disabled={!currentUserUid}
                    className={`flex-1 rounded border px-2.5 py-1.5 text-xs focus:border-[#ff5500] focus:outline-none disabled:opacity-50 ${inputCls}`}
                  />
                  <button
                    type="submit"
                    disabled={!currentUserUid || !chatText.trim()}
                    className="inline-flex cursor-pointer items-center gap-1 rounded bg-[#ff5500] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
