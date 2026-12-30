import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Headphones,
  MessageCircle,
  Music,
  Play,
  Radio,
  Search,
  Send,
  Users,
  X,
} from 'lucide-react';
import type { Track } from '../types/music';
import type { AppLang } from '../lib/i18n';
import {
  buildDirectChatId,
  markDirectChatRead,
  sendDirectMessage,
  subscribeDirectChatMessages,
  type DirectChatMessage,
  type DirectChatThread,
  type PublicAccountProfile,
} from '../lib/cloudSync';
import { computeTasteMatch, type TasteProfile } from '../lib/tasteMatch';

interface DirectMessagesModalProps {
  isOpen: boolean;
  asPage?: boolean;
  darkMode: boolean;
  lang?: AppLang;
  currentUserUid?: string;
  currentUserName: string;
  currentUserAvatar?: string;
  myTasteProfile?: TasteProfile;
  mutualProfiles: PublicAccountProfile[];
  allProfiles: PublicAccountProfile[];
  threads: DirectChatThread[];
  tracks: Track[];
  activeTrack: Track | null;
  initialPeerUid?: string | null;
  onPlayTrack: (trackId: string) => void;
  onStartListenTogether: (peerName: string) => Promise<{
    roomCode: string;
    trackTitle: string;
    trackArtist: string;
  } | null>;
  onJoinListeningRoom: (roomCode: string) => Promise<boolean>;
  onClose: () => void;
}

function formatClock(ms: number): string {
  if (!ms) return '';
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function DirectMessagesModal({
  isOpen,
  asPage = false,
  darkMode,
  lang = 'tr',
  currentUserUid,
  currentUserName,
  currentUserAvatar,
  myTasteProfile,
  mutualProfiles,
  allProfiles,
  threads,
  tracks,
  activeTrack,
  initialPeerUid,
  onPlayTrack,
  onStartListenTogether,
  onJoinListeningRoom,
  onClose,
}: DirectMessagesModalProps) {
  const isEn = lang === 'en';
  const [selectedPeerUid, setSelectedPeerUid] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');
  const [messages, setMessages] = useState<DirectChatMessage[]>([]);
  const [draftText, setDraftText] = useState('');
  const [sending, setSending] = useState(false);
  const [trackPickerOpen, setTrackPickerOpen] = useState(false);
  const [trackSearch, setTrackSearch] = useState('');
  const [trackNote, setTrackNote] = useState('');
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const mutualUidSet = useMemo(
    () => new Set(mutualProfiles.map((p) => p.uid)),
    [mutualProfiles]
  );

  const profileByUid = useMemo(() => {
    const map = new Map<string, PublicAccountProfile>();
    for (const p of allProfiles) map.set(p.uid, p);
    for (const p of mutualProfiles) map.set(p.uid, p);
    return map;
  }, [allProfiles, mutualProfiles]);

  useEffect(() => {
    if (!isOpen) return;
    if (initialPeerUid && initialPeerUid !== currentUserUid) {
      setSelectedPeerUid(initialPeerUid);
    }
  }, [isOpen, initialPeerUid, currentUserUid]);

  const activeChatId = useMemo(() => {
    if (!currentUserUid || !selectedPeerUid) return null;
    return buildDirectChatId(currentUserUid, selectedPeerUid);
  }, [currentUserUid, selectedPeerUid]);

  useEffect(() => {
    if (!isOpen || !activeChatId || !currentUserUid) {
      setMessages([]);
      return;
    }
    const unsub = subscribeDirectChatMessages(activeChatId, (list) => {
      setMessages(list);
      markDirectChatRead(activeChatId, currentUserUid);
    });
    markDirectChatRead(activeChatId, currentUserUid);
    return () => unsub();
  }, [isOpen, activeChatId, currentUserUid]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, selectedPeerUid]);

  const contactItems = useMemo(() => {
    if (!currentUserUid) return [];
    const byPeer = new Map<
      string,
      {
        uid: string;
        displayName: string;
        avatarDataUrl?: string;
        accountRole?: 'artist' | 'listener';
        isMutual: boolean;
        thread?: DirectChatThread;
      }
    >();

    for (const t of threads) {
      const peerUid = t.participants.find((u) => u !== currentUserUid);
      if (!peerUid) continue;
      const prof = profileByUid.get(peerUid);
      byPeer.set(peerUid, {
        uid: peerUid,
        displayName: prof?.displayName || t.participantNames[peerUid] || 'Dinleyici',
        avatarDataUrl: prof?.avatarDataUrl || t.participantAvatars[peerUid] || undefined,
        accountRole: prof?.accountRole,
        isMutual: mutualUidSet.has(peerUid),
        thread: t,
      });
    }

    for (const p of mutualProfiles) {
      if (p.uid === currentUserUid) continue;
      if (!byPeer.has(p.uid)) {
        byPeer.set(p.uid, {
          uid: p.uid,
          displayName: p.displayName,
          avatarDataUrl: p.avatarDataUrl,
          accountRole: p.accountRole,
          isMutual: true,
        });
      }
    }

    const q = searchText.trim().toLowerCase();
    return Array.from(byPeer.values())
      .filter((item) => !q || item.displayName.toLowerCase().includes(q))
      .sort((a, b) => {
        const aMs = a.thread?.lastMessageAtMs || 0;
        const bMs = b.thread?.lastMessageAtMs || 0;
        if (aMs !== bMs) return bMs - aMs;
        return a.displayName.localeCompare(b.displayName, 'tr');
      });
  }, [currentUserUid, threads, mutualProfiles, profileByUid, mutualUidSet, searchText]);

  const selectedPeer = useMemo(() => {
    if (!selectedPeerUid) return null;
    const found = contactItems.find((c) => c.uid === selectedPeerUid);
    const prof = profileByUid.get(selectedPeerUid);
    if (found) {
      return {
        ...found,
        tasteMatch: computeTasteMatch(myTasteProfile, prof?.tasteProfile, lang),
      };
    }
    return {
      uid: selectedPeerUid,
      displayName: prof?.displayName || 'Dinleyici',
      avatarDataUrl: prof?.avatarDataUrl,
      accountRole: prof?.accountRole,
      isMutual: mutualUidSet.has(selectedPeerUid),
      tasteMatch: computeTasteMatch(myTasteProfile, prof?.tasteProfile, lang),
    };
  }, [selectedPeerUid, contactItems, profileByUid, mutualUidSet, myTasteProfile, lang]);

  const filteredTracks = useMemo(() => {
    const q = trackSearch.trim().toLowerCase();
    const list = tracks.filter(
      (tr) =>
        !q ||
        tr.title.toLowerCase().includes(q) ||
        tr.artist.toLowerCase().includes(q)
    );
    if (activeTrack && !q) {
      return [activeTrack, ...list.filter((t) => t.id !== activeTrack.id)].slice(0, 25);
    }
    return list.slice(0, 25);
  }, [tracks, trackSearch, activeTrack]);

  if (!isOpen) return null;

  const borderCls = darkMode ? 'border-white/10' : 'border-neutral-200';
  const inputCls = darkMode
    ? 'border-white/10 bg-white/[0.05] text-neutral-100 placeholder-neutral-500'
    : 'border-neutral-300 bg-neutral-50 text-neutral-900 placeholder-neutral-400';

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserUid || !selectedPeer || !selectedPeer.isMutual) return;
    const msg = draftText.trim();
    if (!msg || sending) return;
    setSending(true);
    setDraftText('');
    try {
      await sendDirectMessage({
        myUid: currentUserUid,
        myName: currentUserName,
        myAvatar: currentUserAvatar,
        peerUid: selectedPeer.uid,
        peerName: selectedPeer.displayName,
        peerAvatar: selectedPeer.avatarDataUrl,
        type: 'text',
        text: msg,
      });
    } finally {
      setSending(false);
    }
  };

  const handleSendTrack = async (track: Track) => {
    if (!currentUserUid || !selectedPeer || !selectedPeer.isMutual || sending) return;
    setSending(true);
    try {
      await sendDirectMessage({
        myUid: currentUserUid,
        myName: currentUserName,
        myAvatar: currentUserAvatar,
        peerUid: selectedPeer.uid,
        peerName: selectedPeer.displayName,
        peerAvatar: selectedPeer.avatarDataUrl,
        type: 'track',
        text: trackNote.trim(),
        trackId: track.id,
        trackTitle: track.title,
        trackArtist: track.artist,
        trackCoverUrl: track.coverImageUrl,
      });
      setTrackNote('');
      setTrackSearch('');
      setTrackPickerOpen(false);
    } finally {
      setSending(false);
    }
  };

  const handleInviteListenTogether = async () => {
    if (!currentUserUid || !selectedPeer || !selectedPeer.isMutual || sending) return;
    setSending(true);
    setStatusNote(null);
    try {
      const roomInfo = await onStartListenTogether(selectedPeer.displayName);
      if (!roomInfo) {
        setStatusNote(
          isEn
            ? 'Select a track first to start listening together.'
            : 'Beraber dinlemek için önce bir parça seçin.'
        );
        return;
      }
      await sendDirectMessage({
        myUid: currentUserUid,
        myName: currentUserName,
        myAvatar: currentUserAvatar,
        peerUid: selectedPeer.uid,
        peerName: selectedPeer.displayName,
        peerAvatar: selectedPeer.avatarDataUrl,
        type: 'room_invite',
        text: isEn
          ? 'Join my live listening room!'
          : 'Canlı dinleme odama katıl, beraber dinleyelim!',
        roomCode: roomInfo.roomCode,
        trackTitle: roomInfo.trackTitle,
        trackArtist: roomInfo.trackArtist,
      });
      setStatusNote(
        isEn
          ? `Listening room ${roomInfo.roomCode} invite sent!`
          : `${roomInfo.roomCode} oda daveti gönderildi!`
      );
    } finally {
      setSending(false);
    }
  };

  const handleJoinInvite = async (code?: string) => {
    if (!code) return;
    const ok = await onJoinListeningRoom(code);
    if (!ok) {
      setStatusNote(
        isEn
          ? `Room ${code} is no longer active.`
          : `${code} odası artık aktif değil.`
      );
    } else {
      onClose();
    }
  };

  const panelContent = (
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex flex-col overflow-hidden rounded-2xl border ${
          asPage
            ? 'min-h-[calc(100dvh-185px)] h-[calc(100dvh-185px)] w-full'
            : 'h-[86vh] w-full max-w-4xl shadow-2xl'
        } ${
          darkMode
            ? 'border-[#242429] bg-[#0B0B0D] text-neutral-100'
            : 'border-neutral-200 bg-white text-neutral-900'
        }`}
      >
        {/* Header */}
        <div className={`flex items-center justify-between border-b px-5 py-3.5 ${darkMode ? 'border-[#1E1E22]' : 'border-neutral-200'}`}>
          <div className="flex items-center gap-2.5">
            {asPage && (
              <button
                type="button"
                onClick={onClose}
                aria-label={isEn ? 'Back' : 'Geri'}
                className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition ${
                  darkMode
                    ? 'border-[#242429] bg-[#131316] text-neutral-300 hover:border-[#ff5500] hover:text-white'
                    : 'border-neutral-200 bg-neutral-100 text-neutral-700 hover:text-neutral-950'
                }`}
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#242429] bg-[#131316] text-[#ff5500]">
              <MessageCircle className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold tracking-tight">
                {isEn ? 'Listener Messages' : 'Mesajlar & Beraber Dinle'}
              </h2>
              <p className="text-[11px] text-neutral-400">
                {isEn
                  ? 'Chat, share tracks & listen together with mutual followers'
                  : 'Karşılıklı takipleştiğin arkadaşlarınla sohbet et, şarkı öner ve beraber dinle'}
              </p>
            </div>
          </div>
          {!asPage && (
            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? 'Close' : 'Kapat'}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#242429] bg-[#131316] text-neutral-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {!currentUserUid ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
            <Users className="h-10 w-10 text-[#ff5500]/70" />
            <p className="text-sm font-semibold">
              {isEn ? 'Sign in to message friends' : 'Mesajlaşmak için giriş yapın'}
            </p>
            <p className="max-w-xs text-xs text-neutral-400">
              {isEn
                ? 'Sign in with Google and mutually follow friends to chat, recommend songs, and listen together.'
                : 'Google ile giriş yapıp arkadaşlarınızla karşılıklı takipleştikten sonra sohbet edebilir ve beraber müzik dinleyebilirsiniz.'}
            </p>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 gap-3 p-3 sm:gap-4 sm:p-4">
            {/* Sol Editoryal Kart: Karşılıklı Takipleşenler & Sohbetler */}
            <aside
              className={`${
                selectedPeer ? 'hidden sm:flex' : 'flex'
              } w-full shrink-0 flex-col overflow-hidden rounded-xl border sm:w-72 ${
                darkMode ? 'border-[#242429] bg-[#131316]' : 'border-neutral-200 bg-neutral-50'
              }`}
            >
              <div className={`border-b p-3 ${darkMode ? 'border-[#1E1E22]' : 'border-neutral-200'}`}>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
                  <input
                    type="text"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder={isEn ? 'Search mutual friends...' : 'Arkadaş ara...'}
                    className={`w-full rounded-lg border py-1.5 pl-8 pr-3 text-xs focus:border-[#3F3F46] focus:outline-none ${
                      darkMode ? 'border-[#242429] bg-[#0B0B0D] text-neutral-100 placeholder:text-neutral-500' : inputCls
                    }`}
                  />
                </div>
              </div>

              <div className="flex-1 space-y-1 overflow-y-auto p-2">
                {contactItems.length === 0 ? (
                  <div className="space-y-2 px-3 py-8 text-center text-xs text-neutral-400">
                    <Users className="mx-auto h-7 w-7 text-neutral-500" />
                    <p className="font-semibold text-neutral-300">
                      {isEn ? 'No mutual followers yet' : 'Henüz karşılıklı takip yok'}
                    </p>
                    <p className="text-[11px] leading-relaxed text-neutral-500">
                      {isEn
                        ? 'Follow a friend and have them follow you back to unlock messaging, track sharing, and live listening.'
                        : 'Mesajlaşmak için karşılıklı takipleşmeniz gerekir. Arama çubuğundan arkadaşlarını bulup takip et!'}
                    </p>
                  </div>
                ) : (
                  contactItems.map((c) => {
                    const isSelected = selectedPeerUid === c.uid;
                    const hasUnread = Boolean(c.thread?.unreadBy.includes(currentUserUid));
                    return (
                      <button
                        key={c.uid}
                        type="button"
                        onClick={() => {
                          setSelectedPeerUid(c.uid);
                          setTrackPickerOpen(false);
                          setStatusNote(null);
                        }}
                        className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-left transition ${
                          isSelected
                            ? darkMode
                              ? 'bg-[#1D1D22] text-white'
                              : 'bg-neutral-200 text-neutral-950'
                            : darkMode
                              ? 'hover:bg-[#18181C]'
                              : 'hover:bg-neutral-100'
                        }`}
                      >
                        {c.avatarDataUrl ? (
                          <img
                            src={c.avatarDataUrl}
                            alt={c.displayName}
                            className="h-9 w-9 shrink-0 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#242429] text-xs font-bold text-white">
                            {c.displayName.slice(0, 1).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate text-xs font-bold">
                              {c.displayName}
                            </span>
                            {c.thread?.lastMessageAtMs ? (
                              <span className="shrink-0 text-[10px] text-neutral-500">
                                {formatClock(c.thread.lastMessageAtMs)}
                              </span>
                            ) : null}
                          </div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate text-[11px] text-neutral-400">
                              {c.thread?.lastMessageText ||
                                (isEn ? 'Mutual follower · Start chatting' : 'Karşılıklı takip · Sohbet başlat')}
                            </span>
                            {hasUnread && (
                              <span className="h-2 w-2 shrink-0 rounded-full bg-[#ff5500]" />
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </aside>

            {/* Sağ Editoryal Kart: Aktif Sohbet */}
            <section
              className={`${
                selectedPeer ? 'flex' : 'hidden sm:flex'
              } min-w-0 flex-1 flex-col overflow-hidden rounded-xl border ${
                darkMode ? 'border-[#242429] bg-[#131316]' : 'border-neutral-200 bg-white'
              }`}
            >
              {!selectedPeer ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center text-neutral-400">
                  <Headphones className="h-10 w-10 text-[#ff5500]/60" />
                  <p className="text-sm font-semibold text-neutral-200">
                    {isEn ? 'Select a friend to chat' : 'Sohbet için bir arkadaş seç'}
                  </p>
                  <p className="max-w-xs text-xs text-neutral-500">
                    {isEn
                      ? 'Recommend tracks with 1 click or invite them to listen together in real time.'
                      : 'Tek tıkla şarkı önerebilir veya canlı dinleme odasına davet edip aynı saniyede beraber dinleyebilirsin.'}
                  </p>
                </div>
              ) : (
                <>
                  {/* Sohbet Üst Bar */}
                  <div className={`flex items-center justify-between gap-2 border-b px-4 py-3 ${borderCls}`}>
                    <div className="flex min-w-0 items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setSelectedPeerUid(null)}
                        className="cursor-pointer rounded-full p-1 text-neutral-400 hover:text-current sm:hidden"
                      >
                        <ArrowLeft className="h-4 w-4" />
                      </button>
                      {selectedPeer.avatarDataUrl ? (
                        <img
                          src={selectedPeer.avatarDataUrl}
                          alt={selectedPeer.displayName}
                          className="h-8 w-8 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ff5500]/20 text-xs font-bold text-[#ff5500]">
                          {selectedPeer.displayName.slice(0, 1).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-bold">
                            {selectedPeer.displayName}
                          </span>
                          {selectedPeer.tasteMatch && (
                            <span
                              title={selectedPeer.tasteMatch.label}
                              className="shrink-0 rounded-full bg-[#ff5500]/18 px-2 py-0.5 text-[10px] font-extrabold text-[#ff6a1a]"
                            >
                              %{selectedPeer.tasteMatch.score} {isEn ? 'Match' : 'Uyum'}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-neutral-400">
                          {selectedPeer.accountRole === 'listener'
                            ? isEn
                              ? 'Listener'
                              : 'Dinleyici'
                            : isEn
                              ? 'Artist'
                              : 'Sanatçı'}
                          {selectedPeer.isMutual
                            ? isEn
                              ? ' · Mutual'
                              : ' · Karşılıklı Takip'
                            : ''}
                        </div>
                      </div>
                    </div>

                    {selectedPeer.isMutual && (
                      <button
                        type="button"
                        disabled={sending}
                        onClick={handleInviteListenTogether}
                        className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition hover:brightness-105 disabled:opacity-50 ${
                          darkMode ? 'bg-white text-neutral-950' : 'bg-neutral-900 text-white'
                        }`}
                      >
                        <Radio className="h-3.5 w-3.5" />
                        <span>{isEn ? 'Listen Together' : 'Beraber Dinle'}</span>
                      </button>
                    )}
                  </div>

                  {statusNote && (
                    <div className="border-b border-[#ff5500]/30 bg-[#ff5500]/10 px-4 py-1.5 text-[11px] font-medium text-[#ff7a33]">
                      {statusNote}
                    </div>
                  )}

                  {/* Mesaj Akışı */}
                  <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
                    {messages.length === 0 ? (
                      <p className="py-10 text-center text-xs text-neutral-500">
                        {isEn
                          ? 'No messages yet. Say hi or recommend a track!'
                          : 'Henüz mesaj yok. Merhaba de veya bir şarkı öner!'}
                      </p>
                    ) : (
                      messages.map((m) => {
                        const mine = m.senderUid === currentUserUid;
                        return (
                          <div
                            key={m.id}
                            className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                          >
                            <div
                              className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs ${
                                mine
                                  ? 'bg-[#ff5500] text-white'
                                  : darkMode
                                    ? 'border border-white/10 bg-white/[0.06] text-neutral-100'
                                    : 'border border-neutral-200 bg-neutral-100 text-neutral-900'
                              }`}
                            >
                              {m.type === 'track' && (
                                <div
                                  className={`mb-1.5 flex items-center gap-2.5 rounded-xl p-2 ${
                                    mine ? 'bg-black/20' : darkMode ? 'bg-black/30' : 'bg-white'
                                  }`}
                                >
                                  {m.trackCoverUrl ? (
                                    <img
                                      src={m.trackCoverUrl}
                                      alt={m.trackTitle || ''}
                                      className="h-10 w-10 shrink-0 rounded-lg object-cover"
                                    />
                                  ) : (
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#ff5500]/20 text-[#ff5500]">
                                      <Music className="h-4 w-4" />
                                    </div>
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <div className="truncate text-xs font-bold">
                                      {m.trackTitle || 'Şarkı'}
                                    </div>
                                    <div
                                      className={`truncate text-[10px] ${
                                        mine ? 'text-white/80' : 'text-neutral-400'
                                      }`}
                                    >
                                      {m.trackArtist || ''}
                                    </div>
                                  </div>
                                  {m.trackId && (
                                    <button
                                      type="button"
                                      onClick={() => onPlayTrack(m.trackId!)}
                                      className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                                        mine
                                          ? 'bg-white text-[#ff5500]'
                                          : 'bg-[#ff5500] text-white'
                                      }`}
                                    >
                                      <Play className="h-3 w-3 fill-current" />
                                      {isEn ? 'Play' : 'Dinle'}
                                    </button>
                                  )}
                                </div>
                              )}

                              {m.type === 'room_invite' && (
                                <div
                                  className={`mb-1.5 rounded-xl p-2.5 ${
                                    mine ? 'bg-black/20' : darkMode ? 'bg-black/35' : 'bg-white'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                                      <Radio className="h-3 w-3" />
                                      {isEn ? 'Live Listening Room' : 'Canlı Dinleme Odası'}
                                    </span>
                                    <span className="rounded bg-black/25 px-1.5 py-0.5 text-[10px] font-mono font-bold">
                                      {m.roomCode}
                                    </span>
                                  </div>
                                  <div className="mt-1 truncate text-xs font-bold">
                                    {m.trackTitle || 'OzSound'}
                                  </div>
                                  {m.trackArtist && (
                                    <div
                                      className={`truncate text-[10px] ${
                                        mine ? 'text-white/80' : 'text-neutral-400'
                                      }`}
                                    >
                                      {m.trackArtist}
                                    </div>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleJoinInvite(m.roomCode)}
                                    className={`mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full py-1.5 text-[11px] font-bold ${
                                      mine
                                        ? 'bg-white text-[#ff5500]'
                                        : 'bg-[#ff5500] text-white'
                                    }`}
                                  >
                                    <Headphones className="h-3.5 w-3.5" />
                                    {isEn ? 'Join & Listen Together' : 'Katıl ve Beraber Dinle'}
                                  </button>
                                </div>
                              )}

                              {m.text && (
                                <p className="whitespace-pre-wrap break-words leading-relaxed">
                                  {m.text}
                                </p>
                              )}
                              <div
                                className={`mt-1 text-right text-[9px] ${
                                  mine ? 'text-white/75' : 'text-neutral-500'
                                }`}
                              >
                                {formatClock(m.createdAtMs)}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={endRef} />
                  </div>

                  {/* Şarkı Önerme Seçici */}
                  {trackPickerOpen && selectedPeer.isMutual && (
                    <div className={`border-t p-3 space-y-2 ${borderCls} ${darkMode ? 'bg-black/35' : 'bg-neutral-50'}`}>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-[#ff5500]">
                          {isEn ? 'Recommend a Track' : 'Şarkı Öner'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setTrackPickerOpen(false)}
                          className="cursor-pointer text-neutral-500 hover:text-current"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        <input
                          type="text"
                          value={trackSearch}
                          onChange={(e) => setTrackSearch(e.target.value)}
                          placeholder={isEn ? 'Search track or artist...' : 'Şarkı veya sanatçı ara...'}
                          className={`rounded-xl border px-2.5 py-1.5 text-xs focus:border-[#ff5500] focus:outline-none ${inputCls}`}
                        />
                        <input
                          type="text"
                          value={trackNote}
                          onChange={(e) => setTrackNote(e.target.value)}
                          placeholder={isEn ? 'Optional note...' : 'Kısa not (isteğe bağlı)...'}
                          maxLength={140}
                          className={`rounded-xl border px-2.5 py-1.5 text-xs focus:border-[#ff5500] focus:outline-none ${inputCls}`}
                        />
                      </div>
                      <div className="max-h-36 space-y-1 overflow-y-auto">
                        {filteredTracks.map((tr) => (
                          <button
                            key={tr.id}
                            type="button"
                            disabled={sending}
                            onClick={() => handleSendTrack(tr)}
                            className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition ${
                              darkMode ? 'hover:bg-white/[0.07]' : 'hover:bg-neutral-200/70'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="truncate font-semibold">
                                {tr.title}
                                {activeTrack?.id === tr.id && (
                                  <span className="ml-1.5 rounded bg-[#ff5500]/20 px-1.5 py-0.5 text-[9px] font-bold text-[#ff5500]">
                                    {isEn ? 'Now Playing' : 'Çalıyor'}
                                  </span>
                                )}
                              </div>
                              <div className="truncate text-[10px] text-neutral-400">
                                {tr.artist}
                              </div>
                            </div>
                            <span className="shrink-0 rounded-full bg-[#ff5500]/15 px-2.5 py-1 text-[10px] font-bold text-[#ff5500]">
                              {isEn ? 'Send' : 'Öner'}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Mesaj Yazma Barı */}
                  {!selectedPeer.isMutual ? (
                    <div className={`border-t px-4 py-3 text-center text-xs text-neutral-400 ${borderCls}`}>
                      {isEn
                        ? 'You can only send messages when you follow each other.'
                        : 'Mesaj gönderebilmek için birbirinizi karşılıklı takip etmeniz gerekir.'}
                    </div>
                  ) : (
                    <form
                      onSubmit={handleSendText}
                      className={`flex items-center gap-2 border-t p-3 ${borderCls}`}
                    >
                      <button
                        type="button"
                        onClick={() => setTrackPickerOpen((v) => !v)}
                        title={isEn ? 'Recommend a track' : 'Şarkı Öner'}
                        className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border transition ${
                          trackPickerOpen
                            ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]'
                            : `${borderCls} text-neutral-400 hover:border-[#ff5500] hover:text-[#ff5500]`
                        }`}
                      >
                        <Music className="h-4 w-4" />
                      </button>
                      <input
                        type="text"
                        value={draftText}
                        onChange={(e) => setDraftText(e.target.value)}
                        placeholder={isEn ? 'Write a message...' : 'Mesaj yaz...'}
                        maxLength={1000}
                        className={`flex-1 rounded-full border px-4 py-2 text-xs focus:border-[#ff5500] focus:outline-none ${inputCls}`}
                      />
                      <button
                        type="submit"
                        disabled={sending || !draftText.trim()}
                        className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white hover:brightness-110 disabled:opacity-45"
                      >
                        <Send className="h-4 w-4" />
                      </button>
                    </form>
                  )}
                </>
              )}
            </section>
          </div>
        )}
      </div>
  );

  if (asPage) {
    return <section aria-label={isEn ? 'Direct Messages' : 'Mesajlar'}>{panelContent}</section>;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Direct Messages' : 'Mesajlar'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4"
      onClick={onClose}
    >
      {panelContent}
    </div>
  );
}
