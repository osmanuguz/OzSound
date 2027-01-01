import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Flame,
  Heart,
  ListMusic,
  Music2,
  Pause,
  Play,
  Plus,
  Radio,
  Send,
  Sparkles,
  ThumbsUp,
  Users,
  X,
} from 'lucide-react';
import type { Track } from '../types/music';
import { formatTime } from '../store/useMusicStore';
import type { AppLang } from '../lib/i18n';
import type {
  CloudRoomReaction,
  CloudRoomReactionKind,
  CloudRoomSuggestion,
} from '../lib/cloudSync';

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
  queueSuggestions?: CloudRoomSuggestion[];
  reactions?: CloudRoomReaction[];
}

interface ListeningRoomModalProps {
  isOpen: boolean;
  darkMode: boolean;
  lang?: AppLang;
  room: ListeningRoomState | null;
  currentUserUid?: string;
  activeTrack: Track | null;
  tracks?: Track[];
  currentTime: number;
  isPlaying: boolean;
  onCreateRoom: () => Promise<void>;
  onJoinRoom: (code: string) => Promise<boolean>;
  onLeaveRoom: () => void;
  onSyncNow: () => Promise<void>;
  onSendMessage: (text: string) => Promise<void>;
  onSuggestTrack?: (track: Track) => Promise<void>;
  onVoteSuggestion?: (suggestionId: string) => Promise<void>;
  onPlaySuggestion?: (suggestion: CloudRoomSuggestion) => Promise<void>;
  onSendReaction?: (kind: CloudRoomReactionKind) => Promise<void>;
  onClose: () => void;
}

export function ListeningRoomModal({
  isOpen,
  darkMode,
  lang = 'tr',
  room,
  currentUserUid,
  activeTrack,
  tracks = [],
  currentTime,
  isPlaying,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onSyncNow,
  onSendMessage,
  onSuggestTrack,
  onVoteSuggestion,
  onPlaySuggestion,
  onSendReaction,
  onClose,
}: ListeningRoomModalProps) {
  const isEn = lang === 'en';
  const [joinCode, setJoinCode] = useState('');
  const [chatText, setChatText] = useState('');
  const [suggestTrackId, setSuggestTrackId] = useState('');
  const [roomTab, setRoomTab] = useState<'chat' | 'jukebox'>('chat');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const sortedSuggestions = useMemo(() => {
    const list = room?.queueSuggestions || [];
    return [...list].sort((a, b) => b.votes.length - a.votes.length);
  }, [room?.queueSuggestions]);

  const recentReactions = useMemo(() => {
    const list = room?.reactions || [];
    return list.slice(-6).reverse();
  }, [room?.reactions]);

  if (!isOpen) return null;

  const isHost = Boolean(room && currentUserUid && room.hostUid === currentUserUid);
  const borderCls = darkMode ? 'border-white/10' : 'border-neutral-200';
  const inputCls = darkMode
    ? 'border-white/10 bg-white/[0.05] text-neutral-100 placeholder-neutral-500'
    : 'border-neutral-300 bg-neutral-50 text-neutral-900 placeholder-neutral-400';

  const handleCreate = async () => {
    if (!currentUserUid) {
      setError(
        isEn
          ? 'Please sign in with Google first to create a room.'
          : 'Oda kurmak için önce Google ile giriş yapın.'
      );
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onCreateRoom();
    } catch {
      setError(
        isEn
          ? 'Could not create room. Please check your connection.'
          : 'Oda oluşturulamadı. Bağlantınızı kontrol edin.'
      );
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
        setError(
          isEn ? `Room "${cleaned}" not found.` : `"${cleaned}" kodlu oda bulunamadı.`
        );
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
      aria-label={isEn ? 'Live Listening Room' : 'Canlı Dinleme Odası'}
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
              <h2 className="text-sm font-extrabold tracking-tight">
                {isEn ? 'Live Listening Room' : 'Canlı Dinleme Odası'}
              </h2>
              <p className="text-[11px] text-neutral-400">
                {isEn
                  ? 'Listen to the same track in real time and chat with friends'
                  : 'Arkadaşlarınızla aynı şarkıyı aynı saniyede dinleyip sohbet edin'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'Kapat'}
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
              <div className={`rounded-2xl border p-4 ${borderCls}`}>
                <div className="text-xs font-semibold">
                  {isEn ? 'Create a New Listening Room' : 'Yeni Dinleme Odası Kur'}
                </div>
                <p className="mt-1 text-xs text-neutral-500">
                  {isEn
                    ? `Start a room with the current track (${activeTrack ? activeTrack.title : 'Selected track'}) and share the code with friends.`
                    : `Şu an çalan parça (${activeTrack ? activeTrack.title : 'Seçili parça'}) ile oda başlatın ve kodu arkadaşlarınızla paylaşın.`}
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCreate}
                  className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#ff5500] px-4 py-2 text-xs font-bold text-white hover:brightness-110 disabled:opacity-50"
                >
                  <Users className="h-3.5 w-3.5" />
                  {busy
                    ? isEn
                      ? 'Creating...'
                      : 'Oluşturuluyor...'
                    : isEn
                      ? 'Create Room'
                      : 'Oda Kur'}
                </button>
              </div>

              {/* Odaya Katıl */}
              <form onSubmit={handleJoin} className={`rounded-2xl border p-4 ${borderCls}`}>
                <div className="text-xs font-semibold">
                  {isEn ? 'Join an Existing Room' : 'Mevcut Odaya Katıl'}
                </div>
                <p className="mt-1 text-xs text-neutral-500">
                  {isEn
                    ? 'Enter the room code shared by your friend (e.g. OZ-4821).'
                    : 'Arkadaşınızın paylaştığı oda kodunu girin (örn: OZ-4821).'}
                </p>
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="OZ-1234"
                    className={`flex-1 rounded-xl border px-3 py-2 text-xs font-semibold uppercase tracking-wider focus:border-[#ff5500] focus:outline-none ${inputCls}`}
                  />
                  <button
                    type="submit"
                    disabled={busy || !joinCode.trim()}
                    className="cursor-pointer rounded-full bg-[#ff5500] px-4 py-2 text-xs font-bold text-white hover:brightness-110 disabled:opacity-50"
                  >
                    {isEn ? 'Join' : 'Katıl'}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Oda Bilgisi */}
              <div className={`rounded-2xl border p-4 ${borderCls}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                      {isEn
                        ? `ROOM CODE · HOST: ${room.hostName}`
                        : `ODA KODU · KURUCU: ${room.hostName}`}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2">
                      <span className="text-lg font-extrabold tracking-wide text-[#ff5500]">
                        {room.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(room.code).catch(() => {});
                          setCopiedCode(true);
                          window.setTimeout(() => setCopiedCode(false), 1800);
                        }}
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] ${borderCls}`}
                      >
                        {copiedCode ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-500" />{' '}
                            {isEn ? 'Copied' : 'Kopyalandı'}
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" /> {isEn ? 'Copy Code' : 'Kodu Kopyala'}
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onLeaveRoom}
                    className="cursor-pointer rounded-full border border-red-500/40 px-3 py-1 text-xs text-red-400 hover:bg-red-500/10"
                  >
                    {isEn ? 'Leave Room' : 'Odadan Ayrıl'}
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
                    <div className="text-[11px] text-neutral-500 tabular-nums">
                      {room.trackArtist} · {formatTime(isHost ? currentTime : room.positionSec)}
                    </div>
                  </div>
                  {isHost && (
                    <button
                      type="button"
                      onClick={() => onSyncNow()}
                      className="cursor-pointer rounded-full bg-[#ff5500] px-3 py-1.5 text-xs font-semibold text-white hover:brightness-110"
                    >
                      {isEn
                        ? `Sync Room (${isPlaying ? 'Playing' : 'Paused'})`
                        : `Odayı Eşitle (${isPlaying ? 'Çalıyor' : 'Durdu'})`}
                    </button>
                  )}
                </div>
              </div>

              {/* Canlı Oda Tepki Barı */}
              {onSendReaction && (
                <div className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 ${borderCls}`}>
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        ['fire', Flame, isEn ? 'Fire' : 'Alev'],
                        ['heart', Heart, isEn ? 'Love' : 'Kalp'],
                        ['music', Music2, isEn ? 'Vibe' : 'Ritim'],
                        ['clap', Sparkles, isEn ? 'Applause' : 'Alkış'],
                      ] as const
                    ).map(([kind, Icon, label]) => (
                      <button
                        key={kind}
                        type="button"
                        disabled={!currentUserUid}
                        onClick={() => onSendReaction(kind)}
                        title={label}
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition hover:border-[#ff5500] hover:text-[#ff5500] disabled:opacity-40 ${borderCls}`}
                      >
                        <Icon className="h-3.5 w-3.5 text-[#ff5500]" />
                        <span className="hidden sm:inline">{label}</span>
                      </button>
                    ))}
                  </div>
                  {recentReactions.length > 0 && (
                    <div className="flex items-center gap-1 text-[10.5px] text-neutral-400">
                      {recentReactions.slice(0, 3).map((r) => {
                        const RIcon =
                          r.kind === 'heart'
                            ? Heart
                            : r.kind === 'music'
                              ? Music2
                              : r.kind === 'clap'
                                ? Sparkles
                                : Flame;
                        return (
                          <span
                            key={r.id}
                            className="inline-flex items-center gap-0.5 rounded-full bg-[#ff5500]/12 px-2 py-0.5 text-[#ff5500]"
                          >
                            <RIcon className="h-3 w-3" />
                            <span>{r.author.split(' ')[0]}</span>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Sohbet / Ortak Sıra (Jukebox) Sekmeleri */}
              <div className={`grid grid-cols-2 gap-1 rounded-xl border p-1 ${borderCls}`}>
                <button
                  type="button"
                  onClick={() => setRoomTab('chat')}
                  className={`cursor-pointer rounded-lg py-1.5 text-xs font-bold transition ${
                    roomTab === 'chat'
                      ? 'bg-[#ff5500] text-white'
                      : 'text-neutral-400 hover:text-current'
                  }`}
                >
                  {isEn ? 'Live Chat' : 'Canlı Sohbet'} ({room.messages.length})
                </button>
                <button
                  type="button"
                  onClick={() => setRoomTab('jukebox')}
                  className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition ${
                    roomTab === 'jukebox'
                      ? 'bg-[#ff5500] text-white'
                      : 'text-neutral-400 hover:text-current'
                  }`}
                >
                  <ListMusic className="h-3.5 w-3.5" />
                  {isEn ? 'Jukebox Queue' : 'Ortak Sıra'} ({sortedSuggestions.length})
                </button>
              </div>

              {roomTab === 'chat' ? (
                <div className={`flex flex-col rounded-2xl border ${borderCls}`}>
                  <div className="max-h-52 space-y-2 overflow-y-auto p-3">
                    {room.messages.length === 0 ? (
                      <p className="py-4 text-center text-xs text-neutral-500">
                        {isEn
                          ? 'No messages yet. Say hello!'
                          : 'Henüz mesaj yok. İlk mesajı siz yazın.'}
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
                        currentUserUid
                          ? isEn
                            ? 'Write a message to the room...'
                            : 'Odaya mesaj yaz...'
                          : isEn
                            ? 'Sign in with Google to chat'
                            : 'Mesaj için Google ile giriş yapın'
                      }
                      disabled={!currentUserUid}
                      className={`flex-1 rounded-xl border px-2.5 py-1.5 text-xs focus:border-[#ff5500] focus:outline-none disabled:opacity-50 ${inputCls}`}
                    />
                    <button
                      type="submit"
                      disabled={!currentUserUid || !chatText.trim()}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#ff5500] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                    >
                      <Send className="h-3.5 w-3.5" />
                    </button>
                  </form>
                </div>
              ) : (
                <div className={`space-y-3 rounded-2xl border p-3.5 ${borderCls}`}>
                  {onSuggestTrack && tracks.length > 0 && (
                    <div className="flex gap-2">
                      <select
                        value={suggestTrackId}
                        onChange={(e) => setSuggestTrackId(e.target.value)}
                        className={`min-w-0 flex-1 rounded-xl border px-2.5 py-2 text-xs focus:border-[#ff5500] focus:outline-none ${inputCls} [&>option]:bg-[#131316]`}
                      >
                        <option value="">
                          {isEn ? 'Suggest a track for the queue...' : 'Sıraya parça öner...'}
                        </option>
                        {tracks.slice(0, 40).map((tr) => (
                          <option key={tr.id} value={tr.id}>
                            {tr.title} — {tr.artist}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={!currentUserUid || !suggestTrackId}
                        onClick={async () => {
                          const found = tracks.find((t) => t.id === suggestTrackId);
                          if (!found) return;
                          await onSuggestTrack(found);
                          setSuggestTrackId('');
                        }}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-[#ff5500] px-3.5 py-2 text-xs font-bold text-white disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {isEn ? 'Add' : 'Öner'}
                      </button>
                    </div>
                  )}

                  {sortedSuggestions.length === 0 ? (
                    <p className="py-5 text-center text-xs text-neutral-500">
                      {isEn
                        ? 'No queued suggestions yet. Suggest a track and vote!'
                        : 'Ortak sırada henüz öneri yok. İlk parçayı öner ve oyla!'}
                    </p>
                  ) : (
                    <div className="max-h-56 space-y-2 overflow-y-auto pr-0.5">
                      {sortedSuggestions.map((sug, idx) => {
                        const voted = Boolean(currentUserUid && sug.votes.includes(currentUserUid));
                        return (
                          <div
                            key={sug.id}
                            className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${borderCls}`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="truncate font-bold">
                                #{idx + 1} · {sug.title}
                              </div>
                              <div className="truncate text-[11px] text-neutral-400">
                                {sug.artist} · {isEn ? 'by' : 'öneren'}: {sug.addedBy}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              {onVoteSuggestion && (
                                <button
                                  type="button"
                                  disabled={!currentUserUid}
                                  onClick={() => onVoteSuggestion(sug.id)}
                                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                                    voted
                                      ? 'border-[#ff5500] bg-[#ff5500]/16 text-[#ff5500]'
                                      : `${borderCls} text-neutral-300 hover:border-[#ff5500]`
                                  }`}
                                >
                                  <ThumbsUp className="h-3 w-3" />
                                  {sug.votes.length}
                                </button>
                              )}
                              {isHost && onPlaySuggestion && (
                                <button
                                  type="button"
                                  onClick={() => onPlaySuggestion(sug)}
                                  title={isEn ? 'Play now in room' : 'Odada hemen çal'}
                                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white"
                                >
                                  <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
