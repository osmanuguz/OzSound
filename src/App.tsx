import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Bell,
  Check,
  Cloud,
  Code2,
  Compass,
  Download,
  ExternalLink,
  Flame,
  Handshake,
  Heart,
  HelpCircle,
  Instagram,
  ListMusic,
  ListOrdered,
  ListPlus,
  LogIn,
  LogOut,
  MessageCircle,
  MessageSquare,
  Moon,
  MoreHorizontal,
  Pause,
  Pencil,
  Pin,
  Play,
  Plus,
  QrCode,
  Radio,
  Repeat2,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  TrendingUp,
  Upload,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { formatTime, useMusicStore } from './store/useMusicStore';
import { UI_STRINGS, type AppLang } from './lib/i18n';
import { SynthTrackPlayer } from './lib/audioEngine';
import { deleteAudioBlob, getAudioBlob, saveAudioBlob } from './lib/audioDb';
import { hasTimedLyrics, requestGeminiLyricSync } from './lib/lyricSync';
import {
  checkListeningRoomExists,
  createCollabPost,
  createOrUpdateListeningRoom,
  deleteCollabPost,
  deleteCommunityRepost,
  deleteCommunityTrack,
  fetchCommunityAudio,
  fetchCommunityTrackById,
  getCurrentIdToken,
  incrementCommunityPlayCount,
  isAdminEmail,
  moderateCommunityTrack,
  normalizeArtistKey,
  publishCommunityComment,
  publishCommunityRepost,
  publishCommunityTrack,
  publishPublicProfile,
  publishVerifiedArtist,
  saveCloudLibrary,
  sendListeningRoomMessage,
  signInWithGoogle,
  signOutUser,
  subscribeAuth,
  subscribeCloudFollowerCounts,
  subscribeCloudLibrary,
  subscribeCollabPosts,
  subscribeCommunityComments,
  subscribeCommunityReposts,
  subscribeCommunityTracks,
  subscribeDirectChats,
  subscribeListeningRoom,
  subscribePublicProfiles,
  subscribeVerifiedArtists,
  toggleCloudArtistFollow,
  updateCommunityTrack,
  uploadCommunityAudioChunks,
  type CloudFollowEvent,
  type CloudRepost,
  type DirectChatThread,
  type PublicAccountProfile,
} from './lib/cloudSync';
import { WaveformBars } from './components/WaveformBars';
import { UploadTrackModal } from './components/UploadTrackModal';
import { NowPlayingModal } from './components/NowPlayingModal';
import { ArtistProfilePanel } from './components/ArtistProfilePanel';
import { StoryShareModal } from './components/StoryShareModal';
import { UserProfileModal } from './components/UserProfileModal';
import { EditTrackModal } from './components/EditTrackModal';
import { QrShareModal } from './components/QrShareModal';
import { CarModeModal } from './components/CarModeModal';
import { CollabBoardModal, type CollabPost } from './components/CollabBoardModal';
import { ListeningRoomModal, type ListeningRoomState } from './components/ListeningRoomModal';
import { DirectMessagesModal } from './components/DirectMessagesModal';
import { WelcomeIntroModal } from './components/WelcomeIntroModal';
import { ArtistSetupModal } from './components/ArtistSetupModal';
import { ChartsPanel } from './components/ChartsPanel';
import { StudioTools } from './components/StudioTools';
import { PlayerBar, type SpatialMode } from './components/PlayerBar';
import { VerifiedBadge } from './components/VerifiedBadge';
import { OpenMicModal } from './components/OpenMicModal';
import { TrackDetailView } from './components/TrackDetailView';
import { ArtistRoadmapCard } from './components/ArtistRoadmapCard';
import { type Track } from './types/music';

const EQ_FREQS = [60, 230, 910, 3600, 14000] as const;
const EQ_LABELS = ['60Hz', '230Hz', '910Hz', '3.6kHz', '14kHz'] as const;
const EQ_PRESETS: Record<string, number[]> = {
  Düz: [0, 0, 0, 0, 0],
  Pop: [-1, 2, 4, 2, -1],
  Rock: [4, 2, -1, 3, 4],
  Akustik: [2, 1, 2, 3, 2],
  Bas: [7, 4, 0, -1, 1],
  Vokal: [-2, 0, 4, 4, 1],
};

const MOOD_MIXES: { id: string; label: string; genres: string[] }[] = [
  { id: 'gece', label: 'Gece Sürüşü', genres: ['Indie / Alternatif', 'Elektronik / EDM', 'R&B / Soul'] },
  { id: 'odak', label: 'Odak & Kodlama', genres: ['Lo-Fi / Beat', 'Enstrümantal', 'Klasik'] },
  { id: 'enerji', label: 'Enerjik', genres: ['Türkçe Pop', 'Pop', 'Rap / Hip-Hop', 'Rock / Metal'] },
  { id: 'sakin', label: 'Sakin Akustik', genres: ['Akustik', 'Anadolu Rock', 'Caz / Blues', 'Türk Halk Müziği'] },
];

type NavTab = 'kesfet' | 'trendler' | 'kutuphane' | 'kuyruk' | 'listeler' | 'studyo';

export default function App() {
  const {
    tracks,
    playlists,
    followedArtists,
    recentlyPlayedIds,
    upNextIds,
    artistProfiles,
    myProfile,
    activeTrackId,
    isPlaying,
    shuffle,
    repeatOne,
    radioMode,
    selectedGenre,
    searchQuery,
    setSelectedGenre,
    setSearchQuery,
    playTrack,
    setIsPlaying,
    togglePlayPause,
    toggleShuffle,
    toggleRepeatOne,
    toggleRadioMode,
    playNext,
    playPrev,
    addToUpNext,
    removeFromUpNext,
    moveUpNext,
    clearUpNext,
    toggleLike,
    toggleFollowArtist,
    addComment,
    deleteComment,
    togglePinComment,
    addReaction,
    publishTrack,
    updateTrack,
    deleteTrack,
    createPlaylist,
    renamePlaylist,
    deletePlaylist,
    playPlaylist,
    toggleTrackInPlaylist,
    updateArtistProfile,
    updateMyProfile,
    hydrateFromCloud,
    mergeCommunityComments,
    mergeCommunityTracks,
    resetUserSession,
  } = useMusicStore();

  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [authBusy, setAuthBusy] = useState(false);
  const lastSyncedJsonRef = useRef<string>('');
  const cloudReadyRef = useRef(false);
  const cloudTrackIdsRef = useRef<Set<string>>(new Set());
  const backfilledTrackIdsRef = useRef<Set<string>>(new Set());
  const autoSyncedLyricIdsRef = useRef<Set<string>>(new Set());
  const [syncingLyricTrackId, setSyncingLyricTrackId] = useState<string | null>(null);
  const [cloudTracksLoaded, setCloudTracksLoaded] = useState(false);

  const [darkMode, setDarkMode] = useState(true);
  const [lang, setLang] = useState<AppLang>('tr');
  const t = UI_STRINGS[lang];
  const [crossfadeEnabled, setCrossfadeEnabled] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [eqGains, setEqGains] = useState<number[]>([0, 0, 0, 0, 0]);
  const [activeEqPreset, setActiveEqPreset] = useState<string>('Düz');
  const [notifOpen, setNotifOpen] = useState(false);
  const [seenNotifCount, setSeenNotifCount] = useState(0);
  const [tab, setTab] = useState<NavTab>('kesfet');
  const [libraryView, setLibraryView] = useState<'all' | 'liked'>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'plays' | 'likes'>('recent');
  const [onlyFollowing, setOnlyFollowing] = useState(false);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedArtist, setSelectedArtist] = useState<string | null>(null);
  const [selectedDetailTrackId, setSelectedDetailTrackId] = useState<string | null>(null);
  const [detailSubTab, setDetailSubTab] = useState<'lyrics' | 'comments' | 'tools'>('lyrics');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [artistSetupOpen, setArtistSetupOpen] = useState(false);
  const [pendingUploadAfterSetup, setPendingUploadAfterSetup] = useState(false);
  const [nowPlayingOpen, setNowPlayingOpen] = useState(false);
  const [karaokeMode, setKaraokeMode] = useState(false);
  const [carModeOpen, setCarModeOpen] = useState(false);
  const [collabOpen, setCollabOpen] = useState(false);
  const [openMicOpen, setOpenMicOpen] = useState(false);
  const [collabPosts, setCollabPosts] = useState<CollabPost[]>([]);
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [dmModalOpen, setDmModalOpen] = useState(false);
  const [dmInitialPeerUid, setDmInitialPeerUid] = useState<string | null>(null);
  const [directChats, setDirectChats] = useState<DirectChatThread[]>([]);
  const [introOpen, setIntroOpen] = useState<boolean>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('embed') === '1' || params.get('track')) return false;
      return window.localStorage.getItem('ozsound-intro-seen-v1') !== '1';
    } catch {
      return false;
    }
  });
  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null);
  const [activeRoom, setActiveRoom] = useState<ListeningRoomState | null>(null);
  const [pwaPrompt, setPwaPrompt] = useState<{ prompt: () => Promise<void> } | null>(null);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Track | null>(null);
  const [deletePlaylistTarget, setDeletePlaylistTarget] = useState<{ id: string; name: string } | null>(null);
  const [reposts, setReposts] = useState<CloudRepost[]>([]);
  const [repostTarget, setRepostTarget] = useState<Track | null>(null);
  const [repostNote, setRepostNote] = useState('');
  const [reposting, setReposting] = useState(false);

  const handleInstallAppClick = async () => {
    setSettingsOpen(false);
    if (pwaPrompt) {
      try {
        await pwaPrompt.prompt();
        setPwaPrompt(null);
        return;
      } catch {
        // Fallback to guide modal
      }
    }
    setInstallGuideOpen(true);
  };
  const [deletingTrack, setDeletingTrack] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3500);
  };
  const lastRoomSyncTrackRef = useRef<string | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [editingTrack, setEditingTrack] = useState<Track | null>(null);
  const [storyTrack, setStoryTrack] = useState<Track | null>(null);
  const [qrTarget, setQrTarget] = useState<{ title: string; subtitle: string; url: string } | null>(null);
  const [detailTrackId, setDetailTrackId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedEmbedId, setCopiedEmbedId] = useState<string | null>(null);
  const isEmbedMode = useMemo(() => {
    try {
      return new URLSearchParams(window.location.search).get('embed') === '1';
    } catch {
      return false;
    }
  }, []);
  const [downloadedIds, setDownloadedIds] = useState<string[]>([]);
  const [commentAuthor, setCommentAuthor] = useState('');
  const [commentText, setCommentText] = useState('');
  const [newPlaylistName, setNewPlaylistName] = useState('');

  const [currentTime, setCurrentTime] = useState(0);
  const [actualAudioDuration, setActualAudioDuration] = useState<number | null>(null);
  const [volume, setVolume] = useState(0.75);
  const [spatialMode, setSpatialMode] = useState<SpatialMode>('standard');
  const [playbackRate, setPlaybackRate] = useState(1);
  const [sleepMinutesLeft, setSleepMinutesLeft] = useState<number | null>(null);
  const [loopA, setLoopA] = useState<number | null>(null);
  const [loopB, setLoopB] = useState<number | null>(null);

  const synthRef = useRef<SynthTrackPlayer | null>(null);
  const htmlAudioRef = useRef<HTMLAudioElement | null>(null);
  const loadedAudioTrackIdRef = useRef<string | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const spatialNodesRef = useRef<{
    panner: PannerNode;
    bass: BiquadFilterNode;
    treble: BiquadFilterNode;
    eqNodes: BiquadFilterNode[];
    analyser: AnalyserNode;
    dryGain: GainNode;
    karaokeGain: GainNode;
  } | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const activeTrack = useMemo(
    () => tracks.find((t) => t.id === activeTrackId) || null,
    [tracks, activeTrackId]
  );

  const detailTrack = useMemo(
    () => tracks.find((t) => t.id === detailTrackId) || null,
    [tracks, detailTrackId]
  );

  const findMatchingLyricLine = (lyrics: string | undefined, rawQuery: string): string | null => {
    const q = rawQuery.trim().toLowerCase();
    if (!lyrics || q.length < 2) return null;
    const lines = lyrics.split(/\r?\n/);
    for (const rawLine of lines) {
      const clean = rawLine.replace(/\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]/g, '').trim();
      if (clean && clean.toLowerCase().includes(q)) {
        return clean;
      }
    }
    return null;
  };

  const isAdmin = isAdminEmail(cloudUser?.email);
  const isListener = Boolean(cloudUser) && !isAdmin && myProfile.accountRole === 'listener';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title =
      lang === 'en'
        ? 'OzSound — Open Music Stage for Emerging & Independent Artists'
        : 'OzSound — Yeni Başlayan ve Bağımsız Sanatçılar İçin Açık Müzik Sahnesi';
  }, [lang]);

  useEffect(() => {
    if (!settingsOpen && !notifOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSettingsOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen, notifOpen]);

  useEffect(() => {
    if (isListener) {
      if (tab === 'studyo') setTab('kesfet');
      if (uploadOpen) setUploadOpen(false);
      if (collabOpen) setCollabOpen(false);
    }
  }, [isListener, tab, uploadOpen, collabOpen]);
  const approvedTracks = useMemo(
    () => tracks.filter((t) => (t.moderationStatus ?? 'approved') === 'approved'),
    [tracks]
  );
  const pendingTracks = useMemo(
    () => tracks.filter((t) => t.moderationStatus === 'pending'),
    [tracks]
  );

  const [aiReports, setAiReports] = useState<
    Record<
      string,
      {
        copyrightRisk: 'low' | 'medium' | 'high';
        copyrightNote: string;
        explicit: boolean;
        explicitNote: string;
        spamOrNonsense: boolean;
        recommendation: string;
        summary: string;
      }
    >
  >({});
  const [aiScanningId, setAiScanningId] = useState<string | null>(null);
  const [cloudFollowerCounts, setCloudFollowerCounts] = useState<Record<string, number>>({});
  const [cloudFollowEvents, setCloudFollowEvents] = useState<CloudFollowEvent[]>([]);
  const [publicProfiles, setPublicProfiles] = useState<PublicAccountProfile[]>([]);
  const [verifiedArtistKeys, setVerifiedArtistKeys] = useState<Set<string>>(
    () => new Set(['ozsound', 'ozsound_official', 'ozsoundofficial'])
  );

  const isArtistVerified = (artistName?: string | null): boolean => {
    if (!artistName || !artistName.trim()) return false;
    const key = normalizeArtistKey(artistName);
    if (verifiedArtistKeys.has(key)) return true;
    const myAdminName = (myProfile.displayName || cloudUser?.displayName || '').trim();
    if (isAdmin && myAdminName && normalizeArtistKey(myAdminName) === key) return true;
    const approvedByArtist = tracks.filter(
      (t) =>
        (t.moderationStatus ?? 'approved') === 'approved' &&
        normalizeArtistKey(t.artist) === key
    ).length;
    return approvedByArtist >= 10;
  };

  const handleToggleFollow = (artistName: string) => {
    const willFollow = !followedArtists.includes(artistName);
    toggleFollowArtist(artistName);
    if (cloudUser) {
      toggleCloudArtistFollow(artistName, willFollow).catch(() => {});
    }
    showToast(
      'success',
      willFollow
        ? `${artistName} takip edilmeye başlandı!`
        : `${artistName} takipten çıkarıldı.`
    );
  };

  const handleScanWithAi = async (track: Track) => {
    setAiScanningId(track.id);
    try {
      const token = await getCurrentIdToken();
      if (!token) throw new Error('AI inceleme için yönetici oturumu gerekli.');
      const res = await fetch('https://ozsound-api.vercel.app/api/moderate-track', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: track.title,
          artist: track.artist,
          genre: track.genre,
          lyrics: track.lyrics || '',
          description: track.description || '',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'AI inceleme başarısız');
      setAiReports((prev) => ({ ...prev, [track.id]: data }));
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'AI taraması yapılamadı.');
    } finally {
      setAiScanningId(null);
    }
  };

  const handleModerateTrack = async (
    track: Track,
    status: 'approved' | 'rejected',
    reason = '',
    isExplicit = false
  ) => {
    try {
      if (status === 'rejected') {
        backfilledTrackIdsRef.current.add(track.id);
        await deleteCommunityTrack(track.id);
        await deleteAudioBlob(track.id).catch(() => {});
        if (activeTrackId === track.id && htmlAudioRef.current) {
          htmlAudioRef.current.pause();
          htmlAudioRef.current.removeAttribute('src');
          htmlAudioRef.current.load();
          loadedAudioTrackIdRef.current = null;
          setCurrentTime(0);
        }
        deleteTrack(track.id);
        showToast(
          'success',
          lang === 'en'
            ? `"${track.title}" was rejected and permanently deleted from Firebase.`
            : `"${track.title}" reddedildi ve Firebase'den kalıcı olarak silindi.`
        );
        return;
      }
      await moderateCommunityTrack(track.id, status, reason, isExplicit);
      updateTrack(track.id, {
        moderationStatus: status,
        moderationReason: reason || undefined,
        isExplicit,
      });
      showToast(
        'success',
        isExplicit
          ? lang === 'en'
            ? `"${track.title}" approved with [E] explicit tag!`
            : `"${track.title}" [E] argo uyarısıyla onaylandı ve yayınlandı!`
          : lang === 'en'
            ? `"${track.title}" approved and published!`
            : `"${track.title}" onaylandı ve herkese açık yayınlandı!`
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : lang === 'en' ? 'Moderation failed.' : 'Onay işlemi başarısız oldu.'
      );
    }
  };

  const foldSearch = (raw: string): string =>
    raw
      .toLocaleLowerCase('tr-TR')
      .replace(/ı/g, 'i')
      .replace(/İ/g, 'i')
      .replace(/\u0307/g, '')
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ş/g, 's')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c')
      .replace(/\s+/g, ' ')
      .trim();

  const handleNavigateTab = (nextTab: NavTab, nextLibraryView: 'all' | 'liked' = 'all') => {
    if (isListener && nextTab === 'studyo') return;
    setTab(nextTab);
    if (nextTab === 'kutuphane') {
      setLibraryView(nextLibraryView);
    }
    setSelectedArtist(null);
    setSettingsOpen(false);
    setNotifOpen(false);
    if (nextTab === 'kesfet') {
      setSearchQuery('');
      setSelectedTag(null);
      setOnlyFollowing(false);
      setSelectedGenre('Tümü');
      try {
        const url = new URL(window.location.href);
        if (url.searchParams.has('artist')) {
          url.searchParams.delete('artist');
          window.history.replaceState({}, '', url.pathname + url.search + url.hash);
        }
      } catch {
        // ignore
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openArtistProfile = (artistName: string) => {
    setSelectedArtist(artistName);
    setTab('kesfet');
    setSearchQuery('');
    setSelectedTag(null);
    setOnlyFollowing(false);
    setSelectedGenre('Tümü');
    setSettingsOpen(false);
    setNotifOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeArtistProfile = () => {
    setSelectedArtist(null);
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('artist')) {
        url.searchParams.delete('artist');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    } catch {
      // ignore
    }
  };

  const filteredTracks = useMemo(() => {
    const q = foldSearch(searchQuery);
    const list = approvedTracks.filter((t) => {
      if (onlyFollowing && !followedArtists.includes(t.artist)) return false;
      if (selectedTag && !(t.tags || []).includes(selectedTag)) return false;
      if (selectedArtist && normalizeArtistKey(t.artist) !== normalizeArtistKey(selectedArtist)) {
        return false;
      }
      if (selectedGenre !== 'Tümü' && t.genre !== selectedGenre) return false;
      if (q) {
        const cleanLyrics = foldSearch(
          (t.lyrics || '').replace(/\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]/g, ' ')
        );
        const matches =
          foldSearch(t.title).includes(q) ||
          foldSearch(t.artist).includes(q) ||
          foldSearch(t.genre).includes(q) ||
          (t.tags || []).some((tg) => foldSearch(tg).includes(q)) ||
          cleanLyrics.includes(q);
        if (!matches) return false;
      }
      return true;
    });
    if (sortBy === 'plays') return [...list].sort((a, b) => b.plays - a.plays);
    if (sortBy === 'likes') return [...list].sort((a, b) => b.likes - a.likes);
    return list;
  }, [approvedTracks, selectedGenre, searchQuery, selectedArtist, sortBy, onlyFollowing, followedArtists, selectedTag]);

  const matchingAccounts = useMemo(() => {
    const q = foldSearch(searchQuery);
    if (!q) return [];
    const byKey = new Map<
      string,
      {
        name: string;
        avatar?: string;
        bio?: string;
        trackCount: number;
        followerCount: number;
        verified: boolean;
      }
    >();

    for (const p of publicProfiles) {
      const key = normalizeArtistKey(p.displayName);
      if (!key) continue;
      byKey.set(key, {
        name: p.displayName,
        avatar: p.avatarDataUrl || artistProfiles[p.displayName]?.avatarDataUrl,
        bio: p.bio || artistProfiles[p.displayName]?.bio,
        trackCount: 0,
        followerCount: cloudFollowerCounts[key] ?? 0,
        verified: Boolean(p.isVerifiedAdmin) || isArtistVerified(p.displayName),
      });
    }

    // Giriş yapmış kullanıcının kendi profilini ve yerel sanatçı profillerini de ekle
    const selfName = (myProfile.displayName || cloudUser?.displayName || '').trim();
    if (selfName) {
      const selfKey = normalizeArtistKey(selfName);
      if (selfKey && !byKey.has(selfKey)) {
        byKey.set(selfKey, {
          name: selfName,
          avatar: myProfile.avatarDataUrl,
          bio: myProfile.bio,
          trackCount: 0,
          followerCount: cloudFollowerCounts[selfKey] ?? 0,
          verified: isAdmin || isArtistVerified(selfName),
        });
      }
    }

    for (const [aName, aProf] of Object.entries(artistProfiles)) {
      const key = normalizeArtistKey(aName);
      if (!key || byKey.has(key)) continue;
      byKey.set(key, {
        name: aName,
        avatar: aProf.avatarDataUrl,
        bio: aProf.bio,
        trackCount: 0,
        followerCount: cloudFollowerCounts[key] ?? 0,
        verified: isArtistVerified(aName),
      });
    }

    for (const t of approvedTracks) {
      const key = normalizeArtistKey(t.artist);
      if (!key) continue;
      const existing = byKey.get(key);
      if (existing) {
        existing.trackCount += 1;
        if (!existing.avatar && artistProfiles[t.artist]?.avatarDataUrl) {
          existing.avatar = artistProfiles[t.artist]?.avatarDataUrl;
        }
        if (isArtistVerified(t.artist)) existing.verified = true;
      } else {
        byKey.set(key, {
          name: t.artist,
          avatar: artistProfiles[t.artist]?.avatarDataUrl,
          bio: artistProfiles[t.artist]?.bio,
          trackCount: 1,
          followerCount: cloudFollowerCounts[key] ?? 0,
          verified: isArtistVerified(t.artist),
        });
      }
    }

    return Array.from(byKey.values())
      .filter((acc) => {
        const foldedName = foldSearch(acc.name);
        const compactName = foldedName.replace(/\s+/g, '');
        const compactQ = q.replace(/\s+/g, '');
        return foldedName.includes(q) || compactName.includes(compactQ);
      })
      .sort((a, b) => Number(b.verified) - Number(a.verified) || b.followerCount - a.followerCount)
      .slice(0, 6);
  }, [searchQuery, publicProfiles, approvedTracks, artistProfiles, cloudFollowerCounts, verifiedArtistKeys, myProfile.displayName, myProfile.avatarDataUrl, myProfile.bio, cloudUser?.displayName, isAdmin]);

  // URL'den doğrudan şarkı açma (?track=... veya #track=...) — Instagram Story yönlendirmesi
  const deepLinkHandledRef = useRef(false);
  const deepLinkFetchedRef = useRef(false);
  useEffect(() => {
    if (deepLinkHandledRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const hashMatch = window.location.hash.match(/track=([^&]+)/);
    const targetId = params.get('track') || (hashMatch ? decodeURIComponent(hashMatch[1]) : null);
    if (!targetId) return;

    const found = tracks.find((t) => t.id === targetId);
    const startSecParam = Number(params.get('t') || '0');
    const safeStart = Number.isFinite(startSecParam) && startSecParam > 0 ? Math.floor(startSecParam) : 0;
    if (found) {
      deepLinkHandledRef.current = true;
      setCurrentTime(safeStart);
      playTrack(found.id);
      setNowPlayingOpen(true);
      if (safeStart > 0) {
        window.setTimeout(() => handleSeek(safeStart), 600);
      }
      return;
    }

    if (!deepLinkFetchedRef.current) {
      deepLinkFetchedRef.current = true;
      fetchCommunityTrackById(targetId).then((cloudTrack) => {
        if (!cloudTrack || deepLinkHandledRef.current) return;
        mergeCommunityTracks([cloudTrack]);
        deepLinkHandledRef.current = true;
        setCurrentTime(0);
        playTrack(cloudTrack.id);
        setNowPlayingOpen(true);
      });
    }
  }, [tracks, playTrack, mergeCommunityTracks]);

  // Mobil tarayıcıda ekran kapanınca / arka plana geçince AudioContext'i canlı tut
  useEffect(() => {
    const onVisibilityChange = () => {
      if (isPlaying && audioCtxRef.current?.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [isPlaying]);

  // Klavye kısayolları: Space (oynat/duraklat), ←/→ (5 sn sar), M (sessiz)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlayPause();
      } else if (e.code === 'ArrowRight') {
        handleSeek(Math.min((activeTrack?.durationSec || 180) - 1, currentTime + 5));
      } else if (e.code === 'ArrowLeft') {
        handleSeek(Math.max(0, currentTime - 5));
      } else if (e.key.toLowerCase() === 'm') {
        setVolume((v) => (v > 0 ? 0 : 0.75));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlayPause, currentTime, activeTrack]);

  // Tarayıcı / İşletim Sistemi Medya Kontrolleri (Media Session API — Kilit Ekranı & Kulaklık)
  useEffect(() => {
    if (!('mediaSession' in navigator) || !activeTrack) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: activeTrack.title,
        artist: activeTrack.artist,
        album: `OzSound · ${activeTrack.genre}`,
      });
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
      navigator.mediaSession.setActionHandler('play', () => {
        if (!isPlaying) togglePlayPause();
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        if (isPlaying) togglePlayPause();
      });
      navigator.mediaSession.setActionHandler('previoustrack', () => {
        setCurrentTime(0);
        playPrev();
      });
      navigator.mediaSession.setActionHandler('nexttrack', () => {
        setCurrentTime(0);
        playNext();
      });
      navigator.mediaSession.setActionHandler('seekbackward', () => {
        handleSeek(Math.max(0, currentTime - 10));
      });
      navigator.mediaSession.setActionHandler('seekforward', () => {
        handleSeek(Math.min(activeTrack.durationSec, currentTime + 10));
      });
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') {
          handleSeek(details.seekTime);
        }
      });
      if (typeof navigator.mediaSession.setPositionState === 'function') {
        navigator.mediaSession.setPositionState({
          duration: Math.max(activeTrack.durationSec, 1),
          playbackRate,
          position: Math.min(currentTime, Math.max(activeTrack.durationSec, 1)),
        });
      }
    } catch {
      // Desteklenmeyen tarayıcılarda sessizce geç
    }
  }, [activeTrack, isPlaying, currentTime, playbackRate, togglePlayPause, playPrev, playNext]);

  // Ses seviyesi & çalma hızı
  useEffect(() => {
    if (!synthRef.current) synthRef.current = new SynthTrackPlayer();
    synthRef.current.setVolume(volume);
    if (htmlAudioRef.current) htmlAudioRef.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    synthRef.current?.setPlaybackRate(playbackRate);
    if (htmlAudioRef.current) {
      htmlAudioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  // Parça değişince A-B döngüsünü ve gerçek süreyi sıfırla
  useEffect(() => {
    setLoopA(null);
    setLoopB(null);
    setActualAudioDuration(null);
  }, [activeTrackId]);

  // A-B döngüsü kontrolü
  useEffect(() => {
    if (loopA !== null && loopB !== null && loopB > loopA && currentTime >= loopB) {
      handleSeek(loopA);
    }
  }, [currentTime, loopA, loopB]);

  // Uyku zamanlayıcısı (Sleep Timer)
  useEffect(() => {
    if (sleepMinutesLeft === null) return;
    const timer = window.setTimeout(() => {
      if (isPlaying) togglePlayPause();
      setSleepMinutesLeft(null);
    }, sleepMinutesLeft * 60 * 1000);
    return () => clearTimeout(timer);
  }, [sleepMinutesLeft, isPlaying, togglePlayPause]);

  // Google Auth + Firestore canlı bulut senkronizasyonu + Topluluk akışı
  useEffect(() => {
    const unsubAuth = subscribeAuth((user) => {
      setCloudUser(user);
      if (!user) {
        cloudReadyRef.current = false;
        lastSyncedJsonRef.current = '';
        setSyncStatus('idle');
      }
    });
    const unsubComments = subscribeCommunityComments((byTrack) => {
      mergeCommunityComments(byTrack);
    });
    const unsubTracks = subscribeCommunityTracks((communityTracks) => {
      cloudTrackIdsRef.current = new Set(communityTracks.map((t) => t.id));
      setCloudTracksLoaded(true);
      mergeCommunityTracks(communityTracks, true);
    });
    const unsubReposts = subscribeCommunityReposts((list) => {
      setReposts(list);
    });
    const unsubCollab = subscribeCollabPosts((posts) => {
      setCollabPosts(posts);
    });
    const unsubFollows = subscribeCloudFollowerCounts(
      (counts) => setCloudFollowerCounts(counts),
      (events) => setCloudFollowEvents(events)
    );
    const unsubVerified = subscribeVerifiedArtists((keys) => {
      setVerifiedArtistKeys(keys);
    });
    const unsubPublicProfiles = subscribePublicProfiles((profiles) => {
      setPublicProfiles(profiles);
    });
    return () => {
      unsubAuth();
      unsubComments();
      unsubTracks();
      unsubReposts();
      unsubCollab();
      unsubFollows();
      unsubVerified();
      unsubPublicProfiles();
    };
  }, [mergeCommunityComments, mergeCommunityTracks]);

  // Kullanıcının direkt mesaj (DM) sohbetlerini canlı dinle
  useEffect(() => {
    if (!cloudUser) {
      setDirectChats([]);
      return;
    }
    const unsub = subscribeDirectChats(cloudUser.uid, (threads) => {
      setDirectChats(threads);
    });
    return () => unsub();
  }, [cloudUser]);

  // Karşılıklı takipleşen kullanıcılar (sadece mutual followers mesajlaşabilir)
  const mutualProfiles = useMemo(() => {
    if (!cloudUser) return [] as PublicAccountProfile[];
    const myName = myProfile.displayName || cloudUser.displayName || '';
    const myKey = normalizeArtistKey(myName);
    if (!myKey) return [] as PublicAccountProfile[];
    const iFollowKeys = new Set<string>(followedArtists.map((a) => normalizeArtistKey(a)));
    const followsMeUids = new Set<string>();
    for (const fe of cloudFollowEvents) {
      if (fe.followerUid === cloudUser.uid && fe.artistKey) {
        iFollowKeys.add(fe.artistKey);
      }
      if (fe.artistKey === myKey && fe.followerUid) {
        followsMeUids.add(fe.followerUid);
      }
    }
    return publicProfiles.filter((p) => {
      if (p.uid === cloudUser.uid) return false;
      const peerKey = normalizeArtistKey(p.displayName);
      return Boolean(peerKey && iFollowKeys.has(peerKey) && followsMeUids.has(p.uid));
    });
  }, [cloudUser, myProfile.displayName, followedArtists, cloudFollowEvents, publicProfiles]);

  const unreadDmCount = useMemo(() => {
    if (!cloudUser) return 0;
    return directChats.filter((t) => t.unreadBy.includes(cloudUser.uid)).length;
  }, [directChats, cloudUser]);

  // Not: Silinen/reddedilen şarkıların geri yüklenmemesi için otomatik backfill kapalıdır.

  // Yapay zeka arka planda zorla çalıştırılmaz; yalnızca sanatçı yüklerken isterse saniyeleme yapar.

  // Giriş yapan kullanıcının herkese açık profilini arama dizinine kaydet (ve admin ise doğrula)
  useEffect(() => {
    if (!cloudUser) return;
    const displayName = (myProfile.displayName || cloudUser.displayName || '').trim();
    if (!displayName) return;
    publishPublicProfile({
      displayName,
      bio: myProfile.bio,
      accountRole: isAdmin ? 'artist' : myProfile.accountRole || 'artist',
      avatarDataUrl: myProfile.avatarDataUrl,
    }).catch(() => {});
    if (isAdmin) {
      publishVerifiedArtist(displayName).catch(() => {});
    }
  }, [cloudUser, isAdmin, myProfile.displayName, myProfile.bio, myProfile.accountRole, myProfile.avatarDataUrl]);

  // PWA Kurulum (beforeinstallprompt) ve ?artist= Link-in-Bio derin bağlantısı
  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setPwaPrompt(e as unknown as { prompt: () => Promise<void> });
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    try {
      const params = new URLSearchParams(window.location.search);
      const artistParam = params.get('artist');
      if (artistParam && artistParam.trim()) {
        setSelectedArtist(artistParam.trim());
        setTab('kesfet');
      }
    } catch {
      // ignore
    }

    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  // Canlı Dinleme Odası gerçek zamanlı senkronizasyonu
  useEffect(() => {
    if (!activeRoomCode) {
      setActiveRoom(null);
      lastRoomSyncTrackRef.current = null;
      return;
    }
    const unsub = subscribeListeningRoom(activeRoomCode, (room) => {
      setActiveRoom(room);
      if (!room) return;
      const isHost = Boolean(cloudUser && room.hostUid === cloudUser.uid);
      if (!isHost && room.trackId) {
        if (lastRoomSyncTrackRef.current !== room.trackId && tracks.some((t) => t.id === room.trackId)) {
          lastRoomSyncTrackRef.current = room.trackId;
          playTrack(room.trackId);
          setCurrentTime(room.positionSec);
          window.setTimeout(() => handleSeek(room.positionSec), 400);
          setIsPlaying(room.isPlaying);
        } else if (room.trackId === activeTrackId) {
          if (room.isPlaying !== isPlaying) {
            setIsPlaying(room.isPlaying);
          }
          if (Math.abs(currentTime - room.positionSec) > 4) {
            handleSeek(room.positionSec);
          }
        }
      }
    });
    return () => unsub();
  }, [activeRoomCode, cloudUser, tracks, activeTrackId, isPlaying, currentTime, playTrack, setIsPlaying]);

  useEffect(() => {
    if (!cloudUser) return;
    cloudReadyRef.current = false;
    const unsub = subscribeCloudLibrary(cloudUser.uid, (data) => {
      const serialized = JSON.stringify({
        likedTrackIds: data.likedTrackIds,
        followedArtists: data.followedArtists,
        recentlyPlayedIds: data.recentlyPlayedIds,
        playlists: data.playlists,
        artistProfiles: data.artistProfiles || {},
        myProfile: data.myProfile || {},
      });
      lastSyncedJsonRef.current = serialized;
      cloudReadyRef.current = true;
      hydrateFromCloud(data);
      setSyncStatus('synced');
    });
    const readyTimer = window.setTimeout(() => {
      cloudReadyRef.current = true;
      const alreadyDone = (() => {
        try {
          return window.localStorage.getItem('ozsound-artist-setup-done') === '1';
        } catch {
          return false;
        }
      })();
      const curProfile = useMusicStore.getState().myProfile;
      if (!alreadyDone && (!curProfile.displayName?.trim() || !curProfile.accountRole)) {
        setArtistSetupOpen(true);
      }
    }, 1500);
    return () => {
      window.clearTimeout(readyTimer);
      unsub();
    };
  }, [cloudUser, hydrateFromCloud]);

  const likedTrackIds = useMemo(
    () => tracks.filter((t) => t.likedByMe).map((t) => t.id),
    [tracks]
  );

  useEffect(() => {
    if (!cloudUser || !cloudReadyRef.current) return;
    const payload = {
      likedTrackIds,
      followedArtists,
      recentlyPlayedIds,
      playlists,
      artistProfiles,
      myProfile,
    };
    const serialized = JSON.stringify(payload);
    if (serialized === lastSyncedJsonRef.current) return;

    const timer = window.setTimeout(async () => {
      setSyncStatus('syncing');
      try {
        await saveCloudLibrary(cloudUser.uid, payload);
        lastSyncedJsonRef.current = serialized;
        setSyncStatus('synced');
      } catch {
        setSyncStatus('error');
      }
    }, 600);

    return () => window.clearTimeout(timer);
  }, [cloudUser, likedTrackIds, followedArtists, recentlyPlayedIds, playlists, artistProfiles, myProfile]);

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      console.warn('Google giriş hatası:', err);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      cloudReadyRef.current = false;
      lastSyncedJsonRef.current = '';
      if (htmlAudioRef.current) {
        htmlAudioRef.current.pause();
      }
      synthRef.current?.stop();
      await signOutUser();
      resetUserSession();
      setSelectedArtist(null);
      setOnlyFollowing(false);
      setProfileOpen(false);
      setCurrentTime(0);
      showToast(
        'success',
        lang === 'en'
          ? 'Signed out and session data cleared.'
          : 'Çıkış yapıldı ve hesap verilerin temizlendi.'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  // Web Audio 3D Uzamsal Ses (HRTF) + EQ
  useEffect(() => {
    const nodes = spatialNodesRef.current;
    if (!nodes || !audioCtxRef.current) return;
    const now = audioCtxRef.current.currentTime;
    if (spatialMode === 'atmos_hrtf') {
      nodes.panner.positionX.setTargetAtTime(0.4, now, 0.1);
      nodes.panner.positionZ.setTargetAtTime(-1.2, now, 0.1);
      nodes.bass.gain.setTargetAtTime(3.5, now, 0.1);
      nodes.treble.gain.setTargetAtTime(2.5, now, 0.1);
    } else if (spatialMode === 'concert') {
      nodes.panner.positionX.setTargetAtTime(0, now, 0.1);
      nodes.panner.positionZ.setTargetAtTime(-2.6, now, 0.1);
      nodes.bass.gain.setTargetAtTime(4.5, now, 0.1);
      nodes.treble.gain.setTargetAtTime(3.0, now, 0.1);
    } else if (spatialMode === 'bass_boost') {
      nodes.panner.positionX.setTargetAtTime(0, now, 0.1);
      nodes.panner.positionZ.setTargetAtTime(-0.5, now, 0.1);
      nodes.bass.gain.setTargetAtTime(7.5, now, 0.1);
      nodes.treble.gain.setTargetAtTime(1.0, now, 0.1);
    } else {
      nodes.panner.positionX.setTargetAtTime(0, now, 0.1);
      nodes.panner.positionZ.setTargetAtTime(0, now, 0.1);
      nodes.bass.gain.setTargetAtTime(0, now, 0.1);
      nodes.treble.gain.setTargetAtTime(0, now, 0.1);
    }
  }, [spatialMode]);

  // 5-Bant Manuel EQ canlı güncelleme
  useEffect(() => {
    const nodes = spatialNodesRef.current;
    if (!nodes || !audioCtxRef.current) return;
    const now = audioCtxRef.current.currentTime;
    nodes.eqNodes.forEach((filter, i) => {
      filter.gain.setTargetAtTime(eqGains[i] ?? 0, now, 0.08);
    });
  }, [eqGains]);

  // Karaoke (vokal azaltma) filtresi canlı geçiş
  useEffect(() => {
    const nodes = spatialNodesRef.current;
    if (!nodes || !audioCtxRef.current) return;
    const now = audioCtxRef.current.currentTime;
    nodes.dryGain.gain.setTargetAtTime(karaokeMode ? 0 : 1, now, 0.08);
    nodes.karaokeGain.gain.setTargetAtTime(karaokeMode ? 1 : 0, now, 0.08);
  }, [karaokeMode]);

  // Oynatma zamanlayıcısı + tekil bitiş/tekrar yöneticisi (Alt Bar + Tam Ekran)
  const handleTrackEndedRef = useRef<() => void>(() => {});
  handleTrackEndedRef.current = () => {
    const st = useMusicStore.getState();
    const playable = st.tracks.filter((t) => (t.moderationStatus ?? 'approved') === 'approved');
    const audio = htmlAudioRef.current;

    if (st.repeatOne) {
      if (audio) {
        audio.currentTime = 0;
        setCurrentTime(0);
        audio.play().catch(() => st.setIsPlaying(false));
      } else {
        setCurrentTime(0);
      }
      return;
    }

    const hasQueued = st.upNextIds.some((id) => playable.some((t) => t.id === id));
    const hasOtherTrack = playable.some((t) => t.id !== st.activeTrackId);

    if (hasQueued || hasOtherTrack) {
      setCurrentTime(0);
      st.playNext();
    } else {
      // Sırada başka parça yoksa oynatmayı temizce durdur (buton ▶ Oynat durumuna geçsin)
      st.setIsPlaying(false);
    }
  };

  const handlePrevTrack = () => {
    const st = useMusicStore.getState();
    const playable = st.tracks.filter((t) => (t.moderationStatus ?? 'approved') === 'approved');
    if (currentTime > 3 || playable.length <= 1) {
      handleSeek(0);
      return;
    }
    setCurrentTime(0);
    playPrev();
  };

  const handleNextTrack = () => {
    const st = useMusicStore.getState();
    const playable = st.tracks.filter((t) => (t.moderationStatus ?? 'approved') === 'approved');
    const hasQueued = st.upNextIds.some((id) => playable.some((t) => t.id === id));
    if (!hasQueued && playable.length <= 1) {
      handleSeek(0);
      if (htmlAudioRef.current && htmlAudioRef.current.paused && isPlaying) {
        htmlAudioRef.current.play().catch(() => setIsPlaying(false));
      }
      return;
    }
    setCurrentTime(0);
    playNext();
  };

  useEffect(() => {
    if (!isPlaying || !activeTrackId) return;
    const tickMs = nowPlayingOpen || carModeOpen ? 100 : 250;
    const id = window.setInterval(() => {
      const audio = htmlAudioRef.current;
      const track = useMusicStore.getState().tracks.find((t) => t.id === activeTrackId);
      if (!track) return;
      if ((track.audioType === 'uploaded' || track.audioType === 'static') && audio) {
        if (!Number.isNaN(audio.currentTime)) {
          setCurrentTime(audio.currentTime);
        }
        // Tarayıcı ended olayını kaçırdıysa güvenli yakalama (yalnızca tek sefer)
        if (audio.ended && useMusicStore.getState().isPlaying) {
          handleTrackEndedRef.current();
        }
      } else {
        setCurrentTime((prev) => {
          const next = prev + tickMs / 1000;
          if (next >= track.durationSec) {
            handleTrackEndedRef.current();
            return track.durationSec;
          }
          return next;
        });
      }
    }, tickMs);
    return () => window.clearInterval(id);
  }, [isPlaying, activeTrackId, nowPlayingOpen, carModeOpen]);

  // Oynatma motoru
  useEffect(() => {
    let cancelled = false;
    synthRef.current?.stop();
    if (htmlAudioRef.current) htmlAudioRef.current.pause();
    if (!activeTrack || !isPlaying) return;

    if (activeTrack.audioType === 'uploaded' || (activeTrack.audioType === 'static' && activeTrack.audioUrl)) {
      (async () => {
        let srcUrl = activeTrack.audioUrl || '';
        if (activeTrack.audioType === 'uploaded' || activeTrack.hasCloudAudio) {
          let blob = await getAudioBlob(activeTrack.id);
          if (!blob && activeTrack.hasCloudAudio) {
            blob = await fetchCommunityAudio(activeTrack.id);
            if (blob) {
              await saveAudioBlob(activeTrack.id, blob).catch(() => {});
            }
          }
          if (cancelled) return;
          if (!blob) {
            if (activeTrack.audioUrl) {
              srcUrl = activeTrack.audioUrl;
            } else {
              synthRef.current?.start('indie');
              return;
            }
          } else {
            if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
            srcUrl = URL.createObjectURL(blob);
            objectUrlRef.current = srcUrl;
          }
        }
        if (cancelled || !srcUrl) return;

        if (!htmlAudioRef.current) {
          const audio = new Audio();
          audio.crossOrigin = 'anonymous';
          audio.addEventListener('timeupdate', () => {
            if (!Number.isNaN(audio.currentTime)) {
              setCurrentTime(audio.currentTime);
            }
          });
          audio.addEventListener('loadedmetadata', () => {
            if (Number.isFinite(audio.duration) && audio.duration > 0) {
              setActualAudioDuration(Math.round(audio.duration));
            }
          });
          audio.addEventListener('durationchange', () => {
            if (Number.isFinite(audio.duration) && audio.duration > 0) {
              setActualAudioDuration(Math.round(audio.duration));
            }
          });
          audio.addEventListener('ended', () => {
            handleTrackEndedRef.current();
          });
          audio.addEventListener('error', () => {
            useMusicStore.getState().setIsPlaying(false);
          });
          htmlAudioRef.current = audio;
          try {
            const Ctx =
              window.AudioContext ||
              (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            const ctx = new Ctx();
            audioCtxRef.current = ctx;
            const src = ctx.createMediaElementSource(audio);
            const bass = ctx.createBiquadFilter();
            bass.type = 'lowshelf';
            bass.frequency.value = 180;
            const treble = ctx.createBiquadFilter();
            treble.type = 'highshelf';
            treble.frequency.value = 3500;
            const panner = ctx.createPanner();
            panner.panningModel = 'HRTF';
            panner.distanceModel = 'inverse';
            const eqNodes = EQ_FREQS.map((freq, idx) => {
              const f = ctx.createBiquadFilter();
              f.type = 'peaking';
              f.frequency.value = freq;
              f.Q.value = 1.1;
              f.gain.value = eqGains[idx] ?? 0;
              return f;
            });
            const dryGain = ctx.createGain();
            dryGain.gain.value = karaokeMode ? 0 : 1;
            const karaokeGain = ctx.createGain();
            karaokeGain.gain.value = karaokeMode ? 1 : 0;

            // Stereo orta kanal (vokal) azaltma + bas koruma
            const splitter = ctx.createChannelSplitter(2);
            const invertRight = ctx.createGain();
            invertRight.gain.value = -1;
            const bassKeep = ctx.createBiquadFilter();
            bassKeep.type = 'lowpass';
            bassKeep.frequency.value = 210;

            src.connect(dryGain);
            dryGain.connect(bass);

            src.connect(splitter);
            splitter.connect(karaokeGain, 0);
            splitter.connect(invertRight, 1);
            invertRight.connect(karaokeGain);
            src.connect(bassKeep);
            bassKeep.connect(karaokeGain);
            karaokeGain.connect(bass);

            bass.connect(treble);
            let prev: AudioNode = treble;
            for (const f of eqNodes) {
              prev.connect(f);
              prev = f;
            }
            prev.connect(panner);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            analyser.smoothingTimeConstant = 0.8;
            panner.connect(analyser);
            analyser.connect(ctx.destination);
            spatialNodesRef.current = { panner, bass, treble, eqNodes, analyser, dryGain, karaokeGain };
          } catch {}
        }

        const audio = htmlAudioRef.current;
        if (audioCtxRef.current?.state === 'suspended') {
          audioCtxRef.current.resume().catch(() => {});
        }
        const isSameTrackLoaded = loadedAudioTrackIdRef.current === activeTrack.id && audio.src;
        if (!isSameTrackLoaded) {
          audio.src = srcUrl;
          audio.currentTime = 0;
          setCurrentTime(0);
          loadedAudioTrackIdRef.current = activeTrack.id;
        } else if (
          audio.ended ||
          (Number.isFinite(audio.duration) &&
            audio.duration > 0 &&
            audio.currentTime >= audio.duration - 0.35)
        ) {
          // Şarkı bittikten sonra tekrar Oynat'a basılınca baştan başlasın
          audio.currentTime = 0;
          setCurrentTime(0);
        }
        audio.volume = crossfadeEnabled ? 0.05 : volume;
        audio.playbackRate = playbackRate;
        audio.play().then(() => {
          if (!crossfadeEnabled || cancelled) return;
          let step = 0;
          const totalSteps = 10;
          const fadeTimer = window.setInterval(() => {
            step += 1;
            if (cancelled || !htmlAudioRef.current) {
              window.clearInterval(fadeTimer);
              return;
            }
            htmlAudioRef.current.volume = Math.min(volume, (volume * step) / totalSteps);
            if (step >= totalSteps) window.clearInterval(fadeTimer);
          }, 65);
        }).catch(() => {
          // Tarayıcı otomatik oynatmayı engellerse duraklatılmış göster (tek dokunuşta başlasın)
          if (!cancelled) setIsPlaying(false);
        });
      })();
    } else {
      synthRef.current?.start(activeTrack.synthPreset || 'lofi');
    }

    return () => {
      cancelled = true;
      synthRef.current?.stop();
    };
  }, [activeTrack?.id, isPlaying]);

  const handleTrackPlayClick = (track: Track) => {
    if (activeTrackId === track.id) {
      togglePlayPause();
    } else {
      setCurrentTime(0);
      playTrack(track.id);
      if (track.isUserUploaded && cloudUser) {
        incrementCommunityPlayCount(track.id).catch(() => {});
      }
    }
  };

  const handleSeek = (sec: number) => {
    setCurrentTime(sec);
    if (
      (activeTrack?.audioType === 'uploaded' || activeTrack?.audioType === 'static') &&
      htmlAudioRef.current
    ) {
      htmlAudioRef.current.currentTime = sec;
    }
  };

  const handleShare = (trackId: string) => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?track=${trackId}`;
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopiedId(trackId);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const canManageTrack = (track: Track): boolean =>
    isAdmin || Boolean(cloudUser?.uid && track.ownerUid && track.ownerUid === cloudUser.uid);

  const handleDeleteTrack = (track: Track) => {
    if (!canManageTrack(track)) {
      showToast(
        'error',
        lang === 'en'
          ? 'Only the artist who uploaded this track can delete it.'
          : 'Bu parçayı yalnızca yükleyen sanatçı silebilir.'
      );
      return;
    }
    setDeleteTarget(track);
  };

  const confirmDeleteTrack = async () => {
    if (!deleteTarget || deletingTrack) return;
    const target = deleteTarget;
    setDeletingTrack(true);
    try {
      backfilledTrackIdsRef.current.add(target.id);
      if (cloudUser) {
        await deleteCommunityTrack(target.id);
      }
      await deleteAudioBlob(target.id).catch(() => {});
      if (activeTrackId === target.id && htmlAudioRef.current) {
        htmlAudioRef.current.pause();
        htmlAudioRef.current.removeAttribute('src');
        htmlAudioRef.current.load();
        loadedAudioTrackIdRef.current = null;
        setCurrentTime(0);
      }
      deleteTrack(target.id);
      if (detailTrackId === target.id) setDetailTrackId(null);
      setDeleteTarget(null);
      showToast(
        'success',
        lang === 'en'
          ? `"${target.title}" was deleted.`
          : `"${target.title}" başarıyla silindi.`
      );
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : lang === 'en'
            ? 'Could not delete track. Please try again.'
            : 'Parça silinemedi. Lütfen tekrar dene.';
      showToast('error', msg);
    } finally {
      setDeletingTrack(false);
    }
  };

  const handleDownloadTrack = async (track: Track) => {
    try {
      let href = '';
      let shouldRevoke = false;
      if (track.audioType === 'static' && track.audioUrl) {
        href = track.audioUrl;
      } else if (track.audioType === 'uploaded') {
        const blob = await getAudioBlob(track.id);
        if (!blob) return;
        href = URL.createObjectURL(blob);
        shouldRevoke = true;
      } else {
        return;
      }
      const a = document.createElement('a');
      a.href = href;
      a.download = `${track.title.replace(/[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ _-]/g, '')}.mp3`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      if (shouldRevoke) {
        window.setTimeout(() => URL.revokeObjectURL(href), 2000);
      }
      setDownloadedIds((prev) => (prev.includes(track.id) ? prev : [...prev, track.id]));
    } catch (err) {
      console.warn('İndirme hatası:', err);
    }
  };

  const studioStats = useMemo(() => {
    const myTracks = tracks.filter(
      (t) => Boolean(cloudUser?.uid && t.ownerUid && t.ownerUid === cloudUser.uid)
    );
    const totalPlays = myTracks.reduce((sum, t) => sum + t.plays, 0);
    const totalLikes = myTracks.reduce((sum, t) => sum + t.likes, 0);
    return { totalPlays, totalLikes, myTracks };
  }, [tracks, cloudUser?.uid]);

  // Giriş yapmış kullanıcının adını yorum kutusuna otomatik doldur
  useEffect(() => {
    const defaultName = (myProfile.displayName || cloudUser?.displayName || '').trim();
    if (defaultName && !commentAuthor.trim()) {
      setCommentAuthor(defaultName);
    }
  }, [myProfile.displayName, cloudUser?.displayName]);

  const notifications = useMemo(() => {
    const items: {
      id: string;
      kind: 'comment' | 'repost' | 'follow' | 'approved';
      trackId?: string;
      artistName?: string;
      trackTitle: string;
      author: string;
      text: string;
      createdAt: string;
    }[] = [];

    const myName = (myProfile.displayName || cloudUser?.displayName || '').trim();
    const myKey = myName ? normalizeArtistKey(myName) : '';

    // 1. Onaylanan kendi şarkılarım
    if (cloudUser) {
      for (const t of tracks) {
        if (t.ownerUid === cloudUser.uid && (t.moderationStatus ?? 'approved') === 'approved') {
          items.push({
            id: `approved-${t.id}`,
            kind: 'approved',
            trackId: t.id,
            trackTitle: t.title,
            author: 'OzSound',
            text:
              lang === 'en'
                ? 'Your track is approved and live on Discover!'
                : 'Parçan onaylandı ve Keşfet’te yayında!',
            createdAt: t.createdAt,
          });
        }
      }
    }

    // 2. Yeni takipçiler
    if (cloudUser && myKey) {
      for (const fe of cloudFollowEvents) {
        if (fe.artistKey === myKey && fe.followerUid !== cloudUser.uid) {
          const followerProf = publicProfiles.find((p) => p.uid === fe.followerUid);
          items.push({
            id: `follow-${fe.id}`,
            kind: 'follow',
            artistName: followerProf?.displayName,
            trackTitle: lang === 'en' ? 'New Follower' : 'Yeni Takipçi',
            author: followerProf?.displayName || (lang === 'en' ? 'A listener' : 'Bir dinleyici'),
            text:
              lang === 'en'
                ? 'started following your artist profile!'
                : 'sanatçı profilini takip etmeye başladı!',
            createdAt: fe.createdAtMs
              ? new Date(fe.createdAtMs).toLocaleTimeString('tr-TR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '',
          });
        }
      }
    }

    // 3. Tekrar paylaşımlar (Reposts)
    for (const rp of reposts) {
      const tr = tracks.find((t) => t.id === rp.trackId);
      if (!tr) continue;
      const isAboutMyTrack =
        Boolean(cloudUser && tr.ownerUid === cloudUser.uid) ||
        (myKey && normalizeArtistKey(tr.artist) === myKey);
      if (isAboutMyTrack && rp.uid !== cloudUser?.uid) {
        items.push({
          id: `repost-${rp.id}`,
          kind: 'repost',
          trackId: tr.id,
          trackTitle: tr.title,
          author: rp.authorName,
          text: rp.note
            ? `🔁 “${rp.note}”`
            : lang === 'en'
              ? '🔁 Reposted your track to their followers!'
              : '🔁 Parçanı takipçileriyle tekrar paylaştı!',
          createdAt: new Date(rp.createdAtMs).toLocaleTimeString('tr-TR', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        });
      }
    }

    // 4. Yorumlar & geri bildirimler (yalnızca onaylanmış parçalardan)
    for (const t of approvedTracks) {
      for (const c of t.comments) {
        items.push({
          id: `${t.id}-${c.id}`,
          kind: 'comment',
          trackId: t.id,
          trackTitle: t.title,
          author: c.author,
          text: c.text,
          createdAt: c.createdAt,
        });
      }
    }
    return items.slice(0, 15);
  }, [tracks, approvedTracks, reposts, cloudFollowEvents, publicProfiles, cloudUser, myProfile.displayName, lang]);
  const unreadNotifs = Math.max(0, notifications.length - seenNotifCount);

  const borderCls = darkMode ? 'border-white/10' : 'border-neutral-200';
  const surfaceCls = darkMode ? 'oz-ambient-dark text-neutral-100' : 'bg-[#fafafa] text-neutral-900';
  const cardCls = darkMode
    ? 'oz-glass-card hover:border-[#ff5500]/40 transition-colors'
    : 'border-neutral-200 bg-white shadow-xs';

  const handleCopyEmbed = (trackId: string) => {
    const code = `<iframe src="https://ozsound.com/?embed=1&track=${encodeURIComponent(trackId)}" width="100%" height="166" style="border:0;border-radius:8px;" loading="lazy"></iframe>`;
    setCopiedEmbedId(trackId);
    window.setTimeout(() => setCopiedEmbedId(null), 2200);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
  };

  if (isEmbedMode && activeTrack) {
    const embedProgress = currentTime / Math.max(activeTrack.durationSec, 1);
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0c0c0c] p-3 text-neutral-100">
        <div className="flex w-full max-w-2xl items-center gap-4 rounded-lg border border-neutral-800 bg-[#141414] p-3.5">
          {activeTrack.coverImageUrl ? (
            <img
              src={activeTrack.coverImageUrl}
              alt={activeTrack.title}
              className="h-24 w-24 shrink-0 rounded object-cover"
            />
          ) : (
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded bg-neutral-800 text-lg font-bold text-neutral-300">
              {activeTrack.title.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <button
                  type="button"
                  onClick={togglePlayPause}
                  aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
                  className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white hover:opacity-90"
                >
                  {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
                </button>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">{activeTrack.title}</div>
                  <div className="truncate text-xs text-neutral-400">
                    {activeTrack.artist} · {activeTrack.genre}
                  </div>
                </div>
              </div>
              <a
                href={`https://ozsound.com/?track=${encodeURIComponent(activeTrack.id)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 rounded border border-neutral-800 px-2 py-1 text-[11px] font-medium text-neutral-300 hover:border-[#ff5500] hover:text-[#ff5500]"
              >
                OzSound <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <WaveformBars
              bars={activeTrack.waveform}
              progressRatio={embedProgress}
              isActive={true}
              darkMode={true}
              durationSec={activeTrack.durationSec}
              comments={activeTrack.comments}
              height={34}
              onSeek={(ratio) => handleSeek(Math.round(ratio * activeTrack.durationSec))}
            />
            <div className="flex justify-between text-[11px] tabular-nums text-neutral-500">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(activeTrack.durationSec)}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-[100dvh] pb-36 md:pb-28 transition-colors ${surfaceCls}`}>
      {/* Seçenek A: Yüzen, Yuvarlatılmış Şeffaf Cam Üst Bar (Tüm iOS & Android çentik/Dynamic Island uyumlu) */}
      <header className="sticky top-0 z-30 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pt-[max(0.65rem,env(safe-area-inset-top))] sm:px-6 sm:pt-[max(0.875rem,env(safe-area-inset-top))]">
        <div
          className={`mx-auto flex max-w-7xl items-center justify-between gap-2 rounded-2xl border px-3 py-2 sm:gap-3 sm:px-5 sm:py-2.5 ${
            darkMode
              ? 'oz-glass-bar text-neutral-100'
              : 'border-neutral-200/80 bg-white/75 text-neutral-900 shadow-md backdrop-blur-2xl'
          }`}
        >
          <div className="flex shrink-0 items-center gap-3 xl:gap-5">
            <button
              type="button"
              onClick={() => handleNavigateTab('kesfet')}
              className={`flex shrink-0 cursor-pointer items-center gap-2 text-base font-bold tracking-tight sm:gap-2.5 sm:border-r sm:pr-4 ${
                darkMode ? 'sm:border-white/10' : 'sm:border-neutral-200'
              }`}
            >
              <img
                src="./ozsound-icon.png"
                alt="OzSound"
                className="h-7 w-7 rounded-lg object-cover shadow-[0_0_16px_rgba(255,85,0,0.35)]"
              />
              <span className="text-base font-extrabold tracking-tight sm:text-lg">OzSound</span>
            </button>

            <nav className="hidden items-center gap-3.5 text-sm lg:flex xl:gap-5">
              {(
                [
                  ['kesfet', t.discover],
                  ['trendler', lang === 'en' ? 'Charts' : 'Trendler'],
                  ['kutuphane', t.library],
                  ...(!isListener ? ([['studyo', t.studio]] as [NavTab, string][]) : []),
                ] as [NavTab, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleNavigateTab(key)}
                  className={`relative cursor-pointer py-1 whitespace-nowrap transition ${
                    tab === key
                      ? 'font-semibold text-[#ff5500]'
                      : darkMode
                        ? 'text-neutral-300/80 hover:text-white'
                        : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  {label}
                  {key === 'studyo' && isAdmin && pendingTracks.length > 0 && (
                    <span className="ml-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#ff5500] px-1 text-[10px] font-bold text-white">
                      {pendingTracks.length}
                    </span>
                  )}
                  {tab === key && (
                    <span className="absolute inset-x-0 -bottom-[11px] h-[2px] rounded-full bg-[#ff5500] shadow-[0_0_12px_rgba(255,85,0,0.9)]" />
                  )}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setRoomModalOpen(true)}
                className={`cursor-pointer whitespace-nowrap py-1 transition ${
                  activeRoom
                    ? 'font-semibold text-[#ff5500]'
                    : darkMode
                      ? 'text-neutral-400 hover:text-white'
                      : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                {activeRoom ? activeRoom.code : lang === 'en' ? 'Live Room' : 'Canlı Oda'}
              </button>
            </nav>
          </div>

          <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:gap-2.5">
            <div className="relative hidden min-w-0 flex-1 max-w-[16rem] md:block lg:max-w-[13.5rem] xl:max-w-[17.5rem]">
              <Search className="pointer-events-none absolute left-3.5 top-2.5 h-3.5 w-3.5 text-neutral-500" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  if (val.trim() && selectedArtist) setSelectedArtist(null);
                  if (tab !== 'kesfet') setTab('kesfet');
                }}
                placeholder={t.searchPlaceholder}
                className={`w-full rounded-full border py-2 pl-9 pr-4 text-xs focus:outline-none ${
                  darkMode
                    ? 'border-white/10 bg-white/[0.05] text-neutral-100 placeholder:text-neutral-500 focus:border-[#ff5500]/60'
                    : 'border-neutral-300 bg-neutral-100 text-neutral-900 placeholder:text-neutral-400 focus:border-[#ff5500]'
                }`}
              />
            </div>

            {!isListener && (
              <button
                type="button"
                onClick={() => {
                  if (!cloudUser) {
                    setPendingUploadAfterSetup(true);
                    handleGoogleSignIn();
                    return;
                  }
                  if (!myProfile.displayName?.trim() || !myProfile.accountRole) {
                    setPendingUploadAfterSetup(true);
                    setArtistSetupOpen(true);
                    return;
                  }
                  setUploadOpen(true);
                }}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-[#ff5500] px-4 py-1.5 text-xs font-bold text-white shadow-[0_4px_18px_rgba(255,85,0,0.4)] transition hover:brightness-110"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{t.upload}</span>
              </button>
            )}

            {cloudUser ? (
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setProfileOpen(true)}
                  title={lang === 'en' ? 'Open & edit my profile' : 'Profilimi aç ve düzenle'}
                  className="relative flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-white/15 bg-neutral-800 transition hover:border-[#ff5500]"
                >
                  {myProfile.avatarDataUrl ? (
                    <img
                      src={myProfile.avatarDataUrl}
                      alt="Profil"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-xs font-bold text-white">
                      {(myProfile.displayName || cloudUser.displayName || 'O').slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span
                    className={`absolute bottom-0 right-0 h-2 w-2 rounded-full ring-2 ring-neutral-950 ${
                      syncStatus === 'syncing'
                        ? 'bg-[#ff5500]'
                        : syncStatus === 'error'
                          ? 'bg-red-500'
                          : 'bg-emerald-500'
                    }`}
                  />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={authBusy}
                onClick={handleGoogleSignIn}
                aria-label={t.signIn}
                title={t.signIn}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium disabled:opacity-50 ${
                  darkMode
                    ? `${borderCls} text-neutral-300 hover:border-[#ff5500] hover:text-white`
                    : `${borderCls} text-neutral-700 hover:border-[#ff5500] hover:text-neutral-950`
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.signIn}</span>
              </button>
            )}

            {/* Mesajlar & Beraber Dinle (Karşılıklı Takip DM) */}
            <button
              type="button"
              onClick={() => {
                setDmInitialPeerUid(null);
                setDmModalOpen(true);
                setNotifOpen(false);
                setSettingsOpen(false);
              }}
              aria-label={lang === 'en' ? 'Messages' : 'Mesajlar'}
              title={lang === 'en' ? 'Messages & Listen Together' : 'Mesajlar & Beraber Dinle'}
              className={`relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition ${
                dmModalOpen
                  ? 'border-[#ff5500]/60 bg-[#ff5500]/15 text-[#ff5500]'
                  : darkMode
                    ? 'border-white/10 bg-white/[0.05] text-neutral-300 hover:border-white/20 hover:text-white'
                    : 'border-neutral-200 bg-neutral-100 text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <MessageCircle className="h-3.5 w-3.5" />
              {unreadDmCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#ff5500] px-1 text-[9px] font-extrabold text-white shadow-[0_0_8px_rgba(255,85,0,0.9)]">
                  {unreadDmCount > 9 ? '9+' : unreadDmCount}
                </span>
              )}
            </button>

            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setSettingsOpen(false);
                  setSeenNotifCount(notifications.length);
                }}
                aria-label={lang === 'en' ? 'Notifications' : 'Bildirimler'}
                title={lang === 'en' ? 'Notifications' : 'Bildirimler'}
                className={`relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition ${
                  notifOpen
                    ? 'border-[#ff5500]/60 bg-[#ff5500]/15 text-[#ff5500]'
                    : darkMode
                      ? 'border-white/10 bg-white/[0.05] text-neutral-300 hover:border-white/20 hover:text-white'
                      : 'border-neutral-200 bg-neutral-100 text-neutral-600 hover:text-neutral-900'
                }`}
              >
                <Bell className="h-3.5 w-3.5" />
                {unreadNotifs > 0 && (
                  <span className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-[#ff5500] shadow-[0_0_8px_rgba(255,85,0,0.9)]" />
                )}
              </button>
              {notifOpen && (
                <div
                  className={`absolute right-0 z-40 mt-2.5 w-80 rounded-2xl border p-4 shadow-[0_20px_50px_rgba(0,0,0,0.65)] backdrop-blur-2xl ${
                    darkMode
                      ? 'border-white/12 bg-[#111115]/92 text-neutral-100'
                      : 'border-neutral-200 bg-white/95 text-neutral-900'
                  }`}
                >
                  <div className={`mb-3 flex items-center justify-between border-b pb-2 text-xs font-bold ${borderCls}`}>
                    <span>{t.notifications}</span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                        darkMode
                          ? 'border-white/10 bg-white/[0.05] text-neutral-400'
                          : 'border-neutral-200 bg-neutral-100 text-neutral-600'
                      }`}
                    >
                      {notifications.length} {t.activities}
                    </span>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-neutral-500">{t.noNotifications}</p>
                  ) : (
                    <div className="max-h-64 space-y-2 overflow-y-auto pr-0.5">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            if (n.kind === 'follow' && n.artistName) {
                              openArtistProfile(n.artistName);
                              setNotifOpen(false);
                              return;
                            }
                            setSelectedArtist(null);
                            setSearchQuery('');
                            setSelectedTag(null);
                            setOnlyFollowing(false);
                            setSelectedGenre('Tümü');
                            setTab('kesfet');
                            if (n.trackId) setDetailTrackId(n.trackId);
                            setNotifOpen(false);
                          }}
                          className={`w-full cursor-pointer rounded-xl border p-2.5 text-left text-xs transition hover:border-[#ff5500]/60 ${
                            darkMode
                              ? 'border-white/10 bg-white/[0.04] hover:bg-white/[0.08]'
                              : 'border-neutral-200 bg-neutral-50 hover:bg-neutral-100'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-semibold">{n.author}</span>
                            <span className="shrink-0 text-[10px] text-neutral-500">
                              {n.createdAt}
                            </span>
                          </div>
                          <div className="truncate text-[11px] font-medium text-[#ff5500]">
                            {n.trackTitle}
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-[11px] text-neutral-400">
                            {n.text}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen((v) => !v);
                  setNotifOpen(false);
                }}
                aria-label={lang === 'en' ? 'Player settings' : 'Oynatıcı ayarları'}
                title={lang === 'en' ? 'Player settings' : 'Oynatıcı ayarları'}
                className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition ${
                  settingsOpen
                    ? 'border-[#ff5500]/60 bg-[#ff5500]/15 text-[#ff5500]'
                    : darkMode
                      ? 'border-white/10 bg-white/[0.05] text-neutral-300 hover:border-white/20 hover:text-white'
                      : 'border-neutral-200 bg-neutral-100 text-neutral-600 hover:text-neutral-900'
                }`}
              >
                <Settings className="h-3.5 w-3.5" />
              </button>
              {settingsOpen && (
                <div
                  className={`absolute right-0 z-40 mt-2.5 max-h-[80vh] w-72 overflow-y-auto rounded-2xl border p-4 shadow-2xl backdrop-blur-2xl ${
                    darkMode
                      ? 'border-white/12 bg-[#111115]/95 text-neutral-100'
                      : 'border-neutral-200 bg-white/95 text-neutral-900'
                  }`}
                >
                  {/* Telefon için Hızlı Araçlar (Canlı Oda, Collab, Tanıtım, Çıkış) */}
                  <div className={`mb-3 space-y-1.5 border-b pb-3 sm:hidden ${borderCls}`}>
                    <div className="mb-1 text-[10px] font-bold uppercase tracking-widest text-neutral-500">
                      {lang === 'en' ? 'Quick Menu' : 'Hızlı Menü'}
                    </div>
                    <div className={`grid ${isListener ? 'grid-cols-1' : 'grid-cols-2'} gap-1.5`}>
                      <button
                        type="button"
                        onClick={() => {
                          setRoomModalOpen(true);
                          setSettingsOpen(false);
                        }}
                        className={`flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium ${
                          activeRoom
                            ? 'border-[#ff5500] bg-[#ff5500]/10 text-[#ff5500]'
                            : darkMode
                              ? `${borderCls} bg-white/[0.03] text-neutral-200`
                              : 'border-neutral-200 bg-neutral-100 text-neutral-800'
                        }`}
                      >
                        <Radio className="h-3.5 w-3.5 text-[#ff5500]" />
                        <span className="truncate">
                          {activeRoom ? activeRoom.code : lang === 'en' ? 'Live Room' : 'Canlı Oda'}
                        </span>
                      </button>
                      {!isListener && (
                        <button
                          type="button"
                          onClick={() => {
                            setCollabOpen(true);
                            setSettingsOpen(false);
                          }}
                          className={`flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium ${
                            darkMode
                              ? `${borderCls} bg-white/[0.03] text-neutral-200`
                              : 'border-neutral-200 bg-neutral-100 text-neutral-800'
                          }`}
                        >
                          <Handshake className="h-3.5 w-3.5 text-[#ff5500]" />
                          <span>Collab</span>
                        </button>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setIntroOpen(true);
                          setSettingsOpen(false);
                        }}
                        className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] transition ${
                          darkMode
                            ? `${borderCls} text-neutral-400 hover:text-white`
                            : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:text-neutral-950'
                        }`}
                      >
                        <HelpCircle className="h-3.5 w-3.5" />
                        {lang === 'en' ? 'Intro' : 'Tanıtım'}
                      </button>
                      {cloudUser && (
                        <button
                          type="button"
                          disabled={authBusy}
                          onClick={() => {
                            setSettingsOpen(false);
                            handleSignOut();
                          }}
                          className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] text-red-400 hover:bg-red-500/10 ${borderCls}`}
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          {lang === 'en' ? 'Sign Out' : 'Çıkış'}
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                      <a
                        href="https://appgallery.huawei.com/app/C120347053"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/12 px-2 py-1.5 text-[11px] font-semibold text-rose-400 hover:bg-rose-500/20"
                      >
                        <Download className="h-3 w-3" /> AppGallery
                      </a>
                      <a
                        href="https://github.com/osmanuguz/OzSound_Mobile/releases/latest/download/OzSound-v1.5.0-release.apk"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-1 rounded-xl border border-[#ff5500]/35 bg-[#ff5500]/12 px-2 py-1.5 text-[11px] font-semibold text-[#ff5500] hover:bg-[#ff5500]/20"
                      >
                        <Smartphone className="h-3 w-3" /> Android APK
                      </a>
                    </div>
                  </div>
                  {/* Tüm cihazlar (iOS, Windows, Android) için Ana Ekrana Ekle butonu */}
                  <button
                    type="button"
                    onClick={handleInstallAppClick}
                    className="mb-3 flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#ff5500]/40 bg-[#ff5500]/15 px-3 py-2.5 text-left text-xs font-bold text-[#ff5500] transition hover:bg-[#ff5500]/25"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Download className="h-4 w-4 shrink-0" />
                      <span>{lang === 'en' ? 'Add to Home Screen' : 'Ana Ekrana Ekle'}</span>
                    </span>
                    <span className="text-[10px] font-medium opacity-80">iOS · PC · Android</span>
                  </button>

                  <div className="mb-2.5 text-[10px] font-bold uppercase tracking-widest text-neutral-500">
                    {t.playerSettings}
                  </div>
                  <label
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                      darkMode
                        ? 'border-white/10 bg-white/[0.03] text-neutral-100'
                        : 'border-neutral-200 bg-neutral-50 text-neutral-800'
                    }`}
                  >
                    <span>{t.fadeIn}</span>
                    <input
                      type="checkbox"
                      checked={crossfadeEnabled}
                      onChange={(e) => setCrossfadeEnabled(e.target.checked)}
                      className="accent-[#ff5500]"
                    />
                  </label>
                  <div className={`mt-3 border-t pt-3 ${darkMode ? 'border-white/10' : 'border-neutral-200'}`}>
                    <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-neutral-500">
                      {t.defaultAudioProfile}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          ['standard', t.stereo],
                          ['atmos_hrtf', t.atmos],
                          ['concert', t.concert],
                          ['bass_boost', t.bass],
                        ] as [SpatialMode, string][]
                      ).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setSpatialMode(mode)}
                          className={`cursor-pointer rounded-full border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                            spatialMode === mode
                              ? 'border-[#ff5500] bg-[#ff5500] text-white shadow-[0_2px_12px_rgba(255,85,0,0.4)]'
                              : darkMode
                                ? 'border-white/10 bg-white/[0.04] text-neutral-300 hover:border-[#ff5500]/50 hover:text-white'
                                : 'border-neutral-200 bg-neutral-100 text-neutral-800 hover:border-[#ff5500]/60 hover:bg-neutral-200/70'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className={`mt-3 border-t pt-3 ${darkMode ? 'border-white/10' : 'border-neutral-200'}`}>
                    <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-neutral-500">
                      {lang === 'en' ? '5-Band Manual EQ' : '5-Bant Manuel EQ'}
                    </div>
                    <div className="mb-2.5 flex flex-wrap gap-1">
                      {Object.entries(EQ_PRESETS).map(([presetName, values]) => {
                        const presetLabel =
                          lang === 'en'
                            ? ({ Düz: 'Flat', Pop: 'Pop', Rock: 'Rock', Akustik: 'Acoustic', Bas: 'Bass', Vokal: 'Vocal' }[presetName] || presetName)
                            : presetName;
                        return (
                        <button
                          key={presetName}
                          type="button"
                          onClick={() => {
                            setActiveEqPreset(presetName);
                            setEqGains([...values]);
                          }}
                          className={`cursor-pointer rounded-full border px-2 py-0.5 text-[10px] font-semibold transition ${
                            activeEqPreset === presetName
                              ? 'border-[#ff5500] bg-[#ff5500] text-white'
                              : darkMode
                                ? 'border-white/10 bg-white/[0.04] text-neutral-400 hover:border-[#ff5500]/50 hover:text-white'
                                : 'border-neutral-200 bg-neutral-100 text-neutral-700 hover:border-[#ff5500]/60 hover:text-neutral-950'
                          }`}
                        >
                          {presetLabel}
                        </button>
                        );
                      })}
                    </div>
                    <div className="space-y-1.5">
                      {EQ_LABELS.map((lbl, idx) => (
                        <div key={lbl} className="flex items-center gap-2 text-[10px]">
                          <span className={darkMode ? 'w-10 text-neutral-400' : 'w-10 text-neutral-600'}>{lbl}</span>
                          <input
                            type="range"
                            min={-12}
                            max={12}
                            step={1}
                            value={eqGains[idx]}
                            onChange={(e) => {
                              const next = [...eqGains];
                              next[idx] = Number(e.target.value);
                              setEqGains(next);
                              setActiveEqPreset('Özel');
                            }}
                            className="h-1 flex-1 accent-[#ff5500]"
                          />
                          <span className={`w-7 text-right font-mono tabular-nums ${darkMode ? 'text-neutral-400' : 'text-neutral-600'}`}>
                            {eqGains[idx] > 0 ? `+${eqGains[idx]}` : eqGains[idx]}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className={`mt-3 flex items-center justify-between gap-2 border-t pt-3 ${darkMode ? 'border-white/10' : 'border-neutral-200'}`}>
                    <button
                      type="button"
                      onClick={() => setLang((l) => (l === 'tr' ? 'en' : 'tr'))}
                      className={`flex-1 cursor-pointer rounded-full border px-3 py-1.5 text-[11px] font-semibold uppercase transition ${
                        darkMode
                          ? 'border-white/10 bg-white/[0.05] text-neutral-200 hover:border-[#ff5500]/60 hover:text-white'
                          : 'border-neutral-300 bg-neutral-100 text-neutral-800 hover:border-[#ff5500]/60 hover:bg-neutral-200/70'
                      }`}
                    >
                      {lang === 'tr' ? 'Dil: TR' : 'Lang: EN'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDarkMode((d) => !d)}
                      className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${
                        darkMode
                          ? 'border-white/10 bg-white/[0.05] text-neutral-200 hover:border-[#ff5500]/60 hover:text-white'
                          : 'border-neutral-300 bg-neutral-100 text-neutral-800 hover:border-[#ff5500]/60 hover:bg-neutral-200/70'
                      }`}
                    >
                      {darkMode ? <Sun className="h-3.5 w-3.5 text-[#ff5500]" /> : <Moon className="h-3.5 w-3.5 text-[#ff5500]" />}
                      {darkMode ? (lang === 'en' ? 'Light' : 'Açık') : lang === 'en' ? 'Dark' : 'Koyu'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-7 py-5 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:px-6">
        {/* Seçenek A: Sol Kenar Çubuğu (Masaüstü) */}
        <aside className="hidden w-48 shrink-0 flex-col gap-6 pt-1 lg:flex">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => handleNavigateTab('kutuphane', 'all')}
              className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                tab === 'kutuphane' && libraryView === 'all'
                  ? darkMode
                    ? 'bg-white/[0.08] text-white'
                    : 'bg-neutral-200/80 text-neutral-950'
                  : darkMode
                    ? 'text-neutral-400 hover:bg-white/[0.04] hover:text-white'
                    : 'text-neutral-600 hover:bg-neutral-200/50 hover:text-neutral-950'
              }`}
            >
              <ListMusic
                className={`h-4 w-4 ${
                  tab === 'kutuphane' && libraryView === 'all' ? 'text-[#ff5500]' : 'text-neutral-400'
                }`}
              />
              {lang === 'en' ? 'My Library' : 'Kitaplığım'}
            </button>
            <button
              type="button"
              onClick={() => handleNavigateTab('kutuphane', 'liked')}
              className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                tab === 'kutuphane' && libraryView === 'liked'
                  ? darkMode
                    ? 'bg-white/[0.08] text-white'
                    : 'bg-neutral-200/80 text-neutral-950'
                  : darkMode
                    ? 'text-neutral-400 hover:bg-white/[0.04] hover:text-white'
                    : 'text-neutral-600 hover:bg-neutral-200/50 hover:text-neutral-950'
              }`}
            >
              <Heart
                className={`h-4 w-4 ${
                  tab === 'kutuphane' && libraryView === 'liked' ? 'text-[#ff5500]' : 'text-neutral-400'
                }`}
              />
              {lang === 'en' ? 'Liked Songs' : 'Beğenilenler'}
            </button>
            <button
              type="button"
              onClick={() => handleNavigateTab('kuyruk')}
              className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                tab === 'kuyruk'
                  ? darkMode
                    ? 'bg-white/[0.08] text-white'
                    : 'bg-neutral-200/80 text-neutral-950'
                  : darkMode
                    ? 'text-neutral-400 hover:bg-white/[0.04] hover:text-white'
                    : 'text-neutral-700 hover:bg-neutral-200/60 hover:text-neutral-950'
              }`}
            >
              <ListOrdered
                className={`h-4 w-4 ${
                  tab === 'kuyruk' ? 'text-[#ff5500]' : darkMode ? 'text-neutral-400' : 'text-neutral-600'
                }`}
              />
              {t.queue}
            </button>
            {!isListener && (
              <button
                type="button"
                onClick={() => setCollabOpen(true)}
                className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                  darkMode
                    ? 'text-neutral-400 hover:bg-white/[0.04] hover:text-white'
                    : 'text-neutral-700 hover:bg-neutral-200/60 hover:text-neutral-950'
                }`}
              >
                <Handshake className={`h-4 w-4 ${darkMode ? 'text-neutral-400' : 'text-neutral-600'}`} />
                Collab
              </button>
            )}
            <button
              type="button"
              onClick={() => setOpenMicOpen(true)}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#ff5500] transition hover:bg-[#ff5500]/10"
            >
              <Flame className="h-4 w-4 text-[#ff5500]" />
              {lang === 'en' ? 'Open Mic' : 'Açık Sahne'}
            </button>
          </div>

          <div className={`space-y-1.5 border-t pt-4 ${darkMode ? 'border-white/[0.07]' : 'border-neutral-200'}`}>
            <button
              type="button"
              onClick={() => handleNavigateTab('listeler')}
              className={`px-2.5 text-[10px] font-bold uppercase tracking-widest transition ${
                darkMode ? 'text-neutral-500 hover:text-neutral-300' : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              {lang === 'en' ? 'Playlists' : 'Çalma Listeleri'}
            </button>
            {playlists.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => handleNavigateTab('listeler')}
                className={`flex w-full cursor-pointer items-center gap-2 truncate rounded-lg px-2.5 py-1.5 text-xs transition ${
                  darkMode
                    ? 'text-neutral-400 hover:bg-white/[0.04] hover:text-white'
                    : 'text-neutral-700 hover:bg-neutral-200/60 hover:text-neutral-950'
                }`}
              >
                <ListMusic className={`h-3.5 w-3.5 shrink-0 ${darkMode ? 'text-neutral-500' : 'text-neutral-600'}`} />
                <span className="truncate">{pl.name}</span>
              </button>
            ))}
          </div>

          <div className={`mt-auto space-y-1 border-t pt-4 ${darkMode ? 'border-white/[0.07]' : 'border-neutral-200'}`}>
            {pwaPrompt && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await pwaPrompt.prompt();
                    setPwaPrompt(null);
                  } catch {
                    // ignore
                  }
                }}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg bg-[#ff5500]/15 px-2.5 py-1.5 text-xs font-semibold text-[#ff5500] hover:bg-[#ff5500]/25"
              >
                <Download className="h-3.5 w-3.5" />
                {lang === 'en' ? 'Install App (PWA)' : 'Uygulamayı Kur (PWA)'}
              </button>
            )}
            <a
              href="https://appgallery.huawei.com/app/C120347053"
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-400 hover:bg-rose-500/10"
            >
              <Download className="h-3.5 w-3.5" />
              Huawei AppGallery
            </a>
            <a
              href="https://github.com/osmanuguz/OzSound_Mobile/releases/latest/download/OzSound-v1.5.0-release.apk"
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#ff5500] hover:bg-[#ff5500]/10"
            >
              <Smartphone className="h-3.5 w-3.5" />
              {lang === 'en' ? 'Android App (APK)' : 'Android APK İndir'}
            </a>
            <button
              type="button"
              onClick={() => setIntroOpen(true)}
              className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs transition ${
                darkMode ? 'text-neutral-500 hover:text-neutral-200' : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5" />
              {lang === 'en' ? 'OzSound Intro' : 'Tanıtım'}
            </button>
            {cloudUser && (
              <button
                type="button"
                disabled={authBusy}
                onClick={handleSignOut}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-neutral-500 hover:text-red-400"
              >
                <LogOut className="h-3.5 w-3.5" />
                {lang === 'en' ? 'Sign Out' : 'Çıkış Yap'}
              </button>
            )}
          </div>
        </aside>

        <main className="min-w-0 flex-1">
        {/* Telefon & Tablet Arama (Telefonda sadece temiz arama çubuğu; araçlar Ayarlar menüsünde) */}
        <div className="mb-3 flex items-center gap-2 md:hidden">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-2.5 h-3.5 w-3.5 text-neutral-500" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                const val = e.target.value;
                setSearchQuery(val);
                if (val.trim() && selectedArtist) setSelectedArtist(null);
                if (tab !== 'kesfet') setTab('kesfet');
              }}
              placeholder={t.searchPlaceholder}
              className={`w-full rounded-full border py-2 pl-9 pr-4 text-xs focus:outline-none ${
                darkMode
                  ? 'border-white/10 bg-white/[0.05] text-neutral-100 placeholder:text-neutral-500 focus:border-[#ff5500]/60'
                  : 'border-neutral-300 bg-white text-neutral-900 placeholder:text-neutral-400 focus:border-[#ff5500]'
              }`}
            />
          </div>
        </div>

        {/* Tablet Hızlı Araçlar (sm–lg arası görünür; telefonda Ayarlar'da, PC'de sol menüde) */}
        <div className="mb-3 hidden items-center justify-between gap-2 sm:flex lg:hidden">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRoomModalOpen(true)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                activeRoom
                  ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]'
                  : darkMode
                    ? 'border-white/10 bg-white/[0.05] text-neutral-300 hover:border-[#ff5500]'
                    : 'border-neutral-200 bg-white text-neutral-700 hover:border-[#ff5500]'
              }`}
            >
              <Radio className="h-3.5 w-3.5 text-[#ff5500]" />
              {activeRoom ? activeRoom.code : lang === 'en' ? 'Live Room' : 'Canlı Oda'}
            </button>
            {!isListener && (
              <button
                type="button"
                onClick={() => setCollabOpen(true)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  darkMode
                    ? 'border-white/10 bg-white/[0.05] text-neutral-300 hover:border-[#ff5500]'
                    : 'border-neutral-200 bg-white text-neutral-700 hover:border-[#ff5500]'
                }`}
              >
                <Handshake className="h-3.5 w-3.5 text-[#ff5500]" /> Collab
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <a
              href="https://appgallery.huawei.com/app/C120347053"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/12 px-3 py-1.5 text-xs font-semibold text-rose-400 hover:bg-rose-500/20"
            >
              <Download className="h-3.5 w-3.5" />
              AppGallery
            </a>
            <a
              href="https://github.com/osmanuguz/OzSound_Mobile/releases/latest/download/OzSound-v1.5.0-release.apk"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#ff5500]/40 bg-[#ff5500]/10 px-3 py-1.5 text-xs font-semibold text-[#ff5500] hover:bg-[#ff5500]/20"
            >
              <Smartphone className="h-3.5 w-3.5" />
              {lang === 'en' ? 'Android APK' : 'Android APK İndir'}
            </a>
          </div>
        </div>

        {/* Telefon & Tablet Yatay Kaydırılabilir Navigasyon */}
        <div className="no-scrollbar mb-5 flex gap-2 overflow-x-auto pb-1 lg:hidden">
          {(
            [
              ['kesfet', lang === 'en' ? 'Discover' : 'Keşfet', Compass],
              ['trendler', lang === 'en' ? 'Charts' : 'Trendler', TrendingUp],
              ['kutuphane', lang === 'en' ? 'Library' : 'Kütüphane', Heart],
              ['kuyruk', lang === 'en' ? 'Queue' : 'Kuyruk', ListOrdered],
              ['listeler', lang === 'en' ? 'Playlists' : 'Listeler', ListMusic],
              ...(!isListener
                ? ([['studyo', lang === 'en' ? 'Studio' : 'Stüdyo', BarChart3]] as const)
                : ([] as const)),
            ] as readonly (readonly [NavTab, string, typeof Compass])[]
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => handleNavigateTab(key)}
              className={`flex shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                tab === key
                  ? 'border-[#ff5500] bg-[#ff5500] text-white shadow-[0_4px_14px_rgba(255,85,0,0.35)]'
                  : darkMode
                    ? 'border-white/10 bg-white/[0.04] text-neutral-300 hover:border-white/20 hover:text-white'
                    : 'border-neutral-200 bg-white text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>

        {/* 1B. HAFTALIK TOP 10 & TRENDLER */}
        {tab === 'trendler' && (
          <ChartsPanel
            tracks={approvedTracks}
            activeTrackId={activeTrackId}
            isPlaying={isPlaying}
            darkMode={darkMode}
            lang={lang}
            onPlayTrack={(id) => {
              const found = tracks.find((tr) => tr.id === id);
              if (found) handleTrackPlayClick(found);
            }}
            onTogglePlayPause={togglePlayPause}
            onPlayQueue={(ids) => {
              if (ids.length === 0) return;
              ids.slice(1).forEach((id) => addToUpNext(id));
              const first = tracks.find((tr) => tr.id === ids[0]);
              if (first) handleTrackPlayClick(first);
            }}
            onToggleLike={toggleLike}
            onSelectArtist={(artist) => openArtistProfile(artist)}
          />
        )}

        {/* 1. KEŞFET */}
        {tab === 'kesfet' && (
          <section className="space-y-5">
            {/* Konsept C — Sinematik Parça / Albüm Detay Görünümü */}
            {selectedDetailTrackId && (() => {
              const detailTrack = approvedTracks.find((tr) => tr.id === selectedDetailTrackId);
              if (!detailTrack) return null;
              const autoAuthor =
                myProfile.displayName.trim() ||
                cloudUser?.displayName?.trim() ||
                (cloudUser?.email ? cloudUser.email.split('@')[0] : '') ||
                (lang === 'en' ? 'Listener' : 'Dinleyici');
              return (
                <TrackDetailView
                  track={detailTrack}
                  allTracks={approvedTracks}
                  activeTrackId={activeTrackId}
                  isPlaying={isPlaying}
                  shuffle={shuffle}
                  darkMode={darkMode}
                  lang={lang}
                  repostCount={reposts.filter((r) => r.trackId === detailTrack.id).length}
                  commentAuthorName={autoAuthor}
                  onBack={() => setSelectedDetailTrackId(null)}
                  onPlayTrack={handleTrackPlayClick}
                  onToggleShuffle={toggleShuffle}
                  onToggleLike={toggleLike}
                  onOpenRepost={(tr) => {
                    setRepostTarget(tr);
                    setRepostNote('');
                  }}
                  onCopyLink={(tr) => {
                    const url = `https://ozsound.com/?track=${encodeURIComponent(tr.id)}`;
                    navigator.clipboard?.writeText(url).catch(() => {});
                    showToast(
                      'success',
                      lang === 'en' ? 'Track link copied!' : 'Parça bağlantısı kopyalandı!'
                    );
                  }}
                  onSelectArtist={(artistName) => {
                    setSelectedDetailTrackId(null);
                    setSelectedArtist(artistName);
                  }}
                  onAddComment={(trackId, text) => {
                    const sec = activeTrackId === trackId ? Math.floor(currentTime) : 0;
                    addComment(trackId, autoAuthor, text, sec);
                    if (cloudUser) {
                      publishCommunityComment(trackId, autoAuthor, text, sec).catch(() => {});
                    }
                  }}
                  onSeekToTimestamp={(tr, sec) => {
                    if (activeTrackId !== tr.id) handleTrackPlayClick(tr);
                    handleSeek(sec);
                  }}
                />
              );
            })()}

            {/* Option A: Sahne Işığı & Koyu Cam Hero Vitrini */}
            {!selectedDetailTrackId && !selectedArtist && !searchQuery.trim() && approvedTracks.length > 0 && (() => {
              const hero =
                (activeTrack && (activeTrack.moderationStatus ?? 'approved') === 'approved'
                  ? activeTrack
                  : null) || approvedTracks[0];
              const heroPlaying = activeTrackId === hero.id && isPlaying;
              return (
                <div
                  className={`relative overflow-hidden rounded-2xl border p-5 sm:p-7 ${
                    darkMode
                      ? 'border-white/10 bg-neutral-900/60 shadow-[0_20px_60px_rgba(0,0,0,0.55)] backdrop-blur-xl'
                      : 'border-neutral-200 bg-white shadow-md'
                  }`}
                >
                  {/* Sıcak turuncu sahne ışığı ambiyansı */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-12 opacity-60 blur-3xl"
                    style={{
                      background:
                        'radial-gradient(circle at 22% 45%, rgba(255,85,0,0.34), transparent 52%), radial-gradient(circle at 82% 30%, rgba(255,140,40,0.18), transparent 55%)',
                    }}
                  />
                  <div className="relative z-10 flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:gap-7">
                    <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl border border-white/15 shadow-[0_12px_36px_rgba(255,85,0,0.22)] sm:h-36 sm:w-36">
                      {hero.coverImageUrl ? (
                        <img
                          src={hero.coverImageUrl}
                          alt={hero.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#ff5500]/80 via-neutral-900 to-neutral-950 text-3xl font-extrabold text-white">
                          {hero.title.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest ${
                          darkMode
                            ? 'border-white/15 bg-white/10 text-neutral-200'
                            : 'border-[#ff5500]/30 bg-[#ff5500]/10 text-[#ff5500]'
                        }`}
                      >
                        {lang === 'en'
                          ? 'Open Stage for Emerging Artists'
                          : 'Yeni Sanatçılara Açık Sahne'}
                      </span>
                      <div>
                        <h1 className="truncate text-xl font-extrabold tracking-tight sm:text-3xl">
                          {hero.title} —{' '}
                          <span className={`font-semibold ${darkMode ? 'text-neutral-300' : 'text-neutral-600'}`}>
                            {hero.artist}
                          </span>
                        </h1>
                        <div className="mt-2 max-w-xs">
                          <WaveformBars
                            bars={hero.waveform.slice(0, 36)}
                            progressRatio={activeTrackId === hero.id ? currentTime / Math.max(hero.durationSec, 1) : 0.35}
                            isActive={true}
                            darkMode={darkMode}
                            height={22}
                            mirrored={true}
                            onSeek={(r) => {
                              if (activeTrackId !== hero.id) handleTrackPlayClick(hero);
                              handleSeek(Math.round(r * hero.durationSec));
                            }}
                          />
                        </div>
                        <p className="mt-1.5 text-xs text-neutral-400">
                          {formatTime(hero.durationSec)} · {hero.plays.toLocaleString('tr-TR')}{' '}
                          {lang === 'en' ? 'plays' : 'dinlenme'} · {hero.genre}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                        <button
                          type="button"
                          onClick={() => handleTrackPlayClick(hero)}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#ff5500] px-5 py-2 text-xs font-bold text-white shadow-[0_8px_28px_rgba(255,85,0,0.45)] transition hover:brightness-110"
                        >
                          {heroPlaying ? (
                            <>
                              <Pause className="h-3.5 w-3.5 fill-current" />{' '}
                              {lang === 'en' ? 'Pause' : 'Duraklat'}
                            </>
                          ) : (
                            <>
                              <Play className="h-3.5 w-3.5 fill-current" />{' '}
                              {lang === 'en' ? 'Listen Now' : 'Hemen Dinle'}
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setOpenMicOpen(true)}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                            darkMode
                              ? 'border-white/15 bg-white/[0.06] text-neutral-200 hover:border-[#ff5500]/60 hover:text-white'
                              : 'border-neutral-300 bg-white text-neutral-800 hover:border-[#ff5500]'
                          }`}
                        >
                          <Flame className="h-3.5 w-3.5 text-[#ff5500]" />
                          {lang === 'en' ? 'Weekly Open Mic' : 'Haftalık Açık Sahne'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Konsept C: Editoryal Kare Kapak Vitrini (Basınca Sinematik Parça Detayı açılır) */}
            {!selectedDetailTrackId && !selectedArtist && !searchQuery.trim() && approvedTracks.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold tracking-tight sm:text-base">
                    {lang === 'en' ? 'Featured Releases' : 'Öne Çıkan Parçalar'}
                  </h2>
                  {selectedTag && (
                    <button
                      type="button"
                      onClick={() => setSelectedTag(null)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#ff5500] px-2.5 py-1 text-xs font-semibold text-white"
                    >
                      #{selectedTag} <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {filteredTracks.slice(0, 10).map((tr) => {
                    const isCurr = activeTrackId === tr.id;
                    return (
                      <div
                        key={`grid-${tr.id}`}
                        onClick={() => setSelectedDetailTrackId(tr.id)}
                        className="group cursor-pointer space-y-2.5"
                      >
                        <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-white/10 shadow-lg transition duration-300 group-hover:border-[#ff5500]/50">
                          {tr.coverImageUrl ? (
                            <img
                              src={tr.coverImageUrl}
                              alt={tr.title}
                              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#ff5500] via-[#3a1608] to-[#0b0b0f] text-3xl font-black text-white">
                              {tr.title.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleTrackPlayClick(tr);
                            }}
                            aria-label={isCurr && isPlaying ? 'Duraklat' : 'Oynat'}
                            className={`absolute bottom-2.5 right-2.5 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white shadow-[0_8px_24px_rgba(0,0,0,0.55)] transition duration-200 ${
                              isCurr
                                ? 'translate-y-0 opacity-100'
                                : 'translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100'
                            }`}
                          >
                            {isCurr && isPlaying ? (
                              <Pause className="h-4 w-4 fill-current" />
                            ) : (
                              <Play className="ml-0.5 h-4 w-4 fill-current" />
                            )}
                          </button>
                        </div>
                        <div className="min-w-0 px-0.5">
                          <div
                            className={`truncate text-sm font-bold leading-snug ${
                              isCurr ? 'text-[#ff5500]' : ''
                            }`}
                          >
                            {tr.title}
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedArtist(tr.artist);
                            }}
                            className={`mt-0.5 block max-w-full cursor-pointer truncate text-left text-xs hover:underline ${
                              darkMode ? 'text-neutral-400' : 'text-neutral-500'
                            }`}
                          >
                            {tr.artist}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Yeni Keşifler: Sesini Duyuran Yeni Başlayan Sanatçılar Vitrini */}
            {!selectedArtist && !searchQuery.trim() && (() => {
              const byKey = new Map<
                string,
                {
                  name: string;
                  avatar?: string;
                  trackCount: number;
                  firstTrack?: Track;
                  verified: boolean;
                }
              >();
              for (const tr of approvedTracks) {
                const key = normalizeArtistKey(tr.artist);
                if (!key) continue;
                const prev = byKey.get(key);
                if (prev) {
                  prev.trackCount += 1;
                } else {
                  byKey.set(key, {
                    name: tr.artist,
                    avatar:
                      artistProfiles[tr.artist]?.avatarDataUrl ||
                      publicProfiles.find((p) => normalizeArtistKey(p.displayName) === key)?.avatarDataUrl,
                    trackCount: 1,
                    firstTrack: tr,
                    verified: isArtistVerified(tr.artist),
                  });
                }
              }
              for (const p of publicProfiles) {
                if (p.accountRole === 'listener' && !p.isVerifiedAdmin) continue;
                const key = normalizeArtistKey(p.displayName);
                if (!key || byKey.has(key)) continue;
                byKey.set(key, {
                  name: p.displayName,
                  avatar: p.avatarDataUrl,
                  trackCount: 0,
                  verified: Boolean(p.isVerifiedAdmin) || isArtistVerified(p.displayName),
                });
              }
              const rising = Array.from(byKey.values())
                .filter((a) => a.trackCount <= 5)
                .slice(0, 4);
              if (rising.length === 0) return null;

              return (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h2 className="inline-flex items-center gap-1.5 text-sm font-bold tracking-tight">
                      <Sparkles className="h-4 w-4 text-[#ff5500]" />
                      {lang === 'en'
                        ? 'Rising Voices · Emerging Artists'
                        : 'Yeni Keşifler · Sesini Duyuranlar'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setOpenMicOpen(true)}
                      className="cursor-pointer text-[11px] font-semibold text-[#ff5500] hover:underline"
                    >
                      {lang === 'en' ? 'Join Open Mic →' : 'Açık Sahne’ye Katıl →'}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    {rising.map((art) => (
                      <div
                        key={art.name}
                        className={`flex items-center justify-between gap-2.5 rounded-2xl border p-3 transition ${
                          darkMode
                            ? 'border-white/10 bg-white/[0.035] hover:border-[#ff5500]/50'
                            : 'border-neutral-200 bg-white hover:border-[#ff5500]/50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => openArtistProfile(art.name)}
                          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                        >
                          {art.avatar ? (
                            <img
                              src={art.avatar}
                              alt={art.name}
                              className="h-10 w-10 shrink-0 rounded-full border border-white/15 object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#ff5500]/85 via-[#3a1608] to-[#0e0e12] text-xs font-extrabold text-white">
                              {art.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="inline-flex max-w-full items-center gap-1 text-xs font-bold">
                              <span className="truncate">{art.name}</span>
                              {art.verified && <VerifiedBadge size={13} />}
                            </div>
                            <div className="truncate text-[10px] text-neutral-400">
                              {art.trackCount > 0
                                ? `${art.trackCount} ${
                                    lang === 'en'
                                      ? art.trackCount === 1
                                        ? 'track'
                                        : 'tracks'
                                      : 'parça'
                                  }`
                                : lang === 'en'
                                  ? 'New artist'
                                  : 'Yeni sanatçı'}
                            </div>
                          </div>
                        </button>
                        {art.firstTrack ? (
                          <button
                            type="button"
                            onClick={() => handleTrackPlayClick(art.firstTrack!)}
                            aria-label={lang === 'en' ? 'Play' : 'Dinle'}
                            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white shadow-[0_0_12px_rgba(255,85,0,0.4)] hover:brightness-110"
                          >
                            <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleFollow(art.name)}
                            className={`shrink-0 cursor-pointer rounded-full border px-2.5 py-1 text-[10px] font-semibold transition ${
                              followedArtists.includes(art.name)
                                ? 'border-[#ff5500]/60 bg-[#ff5500]/15 text-[#ff5500]'
                                : darkMode
                                  ? 'border-white/12 bg-white/[0.05] text-neutral-300 hover:border-[#ff5500]'
                                  : 'border-neutral-300 bg-neutral-100 text-neutral-800 hover:border-[#ff5500] hover:text-[#ff5500]'
                            }`}
                          >
                            {followedArtists.includes(art.name)
                              ? lang === 'en'
                                ? 'Following'
                                : 'Takipte'
                              : lang === 'en'
                                ? 'Follow'
                                : 'Takip'}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Öne Çıkan Parçalar Başlık + Sıralama (sanatçı profili açıkken gizlenir) */}
            {!selectedArtist && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <h2 className="text-sm font-bold tracking-tight">
                {lang === 'en' ? 'Featured Tracks' : 'Öne Çıkan Parçalar'}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOnlyFollowing((v) => !v)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition ${
                    onlyFollowing
                      ? 'border-[#ff5500] bg-[#ff5500] text-white'
                      : darkMode
                        ? `${borderCls} text-neutral-400 hover:text-white`
                        : 'border-neutral-300 bg-white text-neutral-700 hover:border-[#ff5500] hover:text-neutral-950'
                  }`}
                >
                  {lang === 'en' ? 'Following' : 'Takip Ettiklerim'} ({followedArtists.length})
                </button>
                <select
                  aria-label={lang === 'en' ? 'Sort' : 'Sıralama'}
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'recent' | 'plays' | 'likes')}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs focus:outline-none ${
                    darkMode
                      ? 'border-white/10 bg-white/[0.05] text-neutral-200 [&>option]:bg-[#141418]'
                      : 'border-neutral-300 bg-white text-neutral-800'
                  }`}
                >
                  <option value="recent">{lang === 'en' ? 'Sort: Newest' : 'Sırala: Yeni'}</option>
                  <option value="plays">{lang === 'en' ? 'Trending (Most Played)' : 'Trendler (En Çok Dinlenen)'}</option>
                  <option value="likes">{lang === 'en' ? 'Most Liked' : 'En Çok Beğenilen'}</option>
                </select>
              </div>
            </div>
            )}

            {/* Arama Sonuçları: Eşleşen Hesaplar / Sanatçılar */}
            {searchQuery.trim().length > 0 && matchingAccounts.length > 0 && (
              <div
                className={`rounded-2xl border p-4 space-y-2.5 ${
                  darkMode ? 'oz-glass-card' : 'border-neutral-200 bg-white shadow-sm'
                }`}
              >
                <div className={`text-[10px] font-bold uppercase tracking-widest ${darkMode ? 'text-neutral-400' : 'text-neutral-500'}`}>
                  {lang === 'en' ? 'Accounts & Artists' : 'Hesaplar & Sanatçılar'} ({matchingAccounts.length})
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {matchingAccounts.map((acc) => {
                    const followingAcc = followedArtists.includes(acc.name);
                    return (
                      <div
                        key={acc.name}
                        className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 transition hover:border-[#ff5500]/50 ${
                          darkMode
                            ? 'border-white/10 bg-white/[0.04]'
                            : 'border-neutral-200 bg-neutral-50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => openArtistProfile(acc.name)}
                          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                        >
                          {acc.avatar ? (
                            <img
                              src={acc.avatar}
                              alt={acc.name}
                              className="h-10 w-10 shrink-0 rounded-full border border-white/15 object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#ff5500]/85 via-[#3a1608] to-[#0e0e12] text-xs font-extrabold text-white">
                              {acc.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="inline-flex max-w-full items-center gap-1.5 text-sm font-bold">
                              <span className="truncate">{acc.name}</span>
                              {acc.verified && <VerifiedBadge size={14} />}
                            </div>
                            <div className="truncate text-[11px] text-neutral-400">
                              {acc.followerCount} takipçi · {acc.trackCount} parça
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleFollow(acc.name)}
                          className={`shrink-0 cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                            followingAcc
                              ? 'border-[#ff5500]/60 bg-[#ff5500]/15 text-[#ff5500]'
                              : darkMode
                                ? 'border-white/12 bg-white/[0.06] text-neutral-200 hover:border-[#ff5500] hover:text-white'
                                : 'border-neutral-300 bg-white text-neutral-800 hover:border-[#ff5500] hover:text-[#ff5500]'
                          }`}
                        >
                          {followingAcc
                            ? lang === 'en'
                              ? 'Following'
                              : 'Takip Ediliyor'
                            : lang === 'en'
                              ? 'Follow'
                              : 'Takip Et'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Takip Edilen Hesapların Tekrar Paylaşımları (Repost Akışı) */}
            {!selectedArtist && !searchQuery.trim() && (() => {
              const followedKeys = new Set(followedArtists.map((a) => normalizeArtistKey(a)));
              const visibleReposts = reposts
                .filter((rp) => {
                  const isMine = Boolean(cloudUser && rp.uid === cloudUser.uid);
                  const isFollowedReposter = followedKeys.has(normalizeArtistKey(rp.authorName));
                  return isMine || isFollowedReposter;
                })
                .map((rp) => ({
                  repost: rp,
                  track: approvedTracks.find((tr) => tr.id === rp.trackId),
                }))
                .filter((x): x is { repost: CloudRepost; track: Track } => Boolean(x.track))
                .slice(0, 6);

              if (visibleReposts.length === 0) return null;
              return (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-400">
                    <Repeat2 className="h-3.5 w-3.5 text-[#ff5500]" />
                    <span>
                      {lang === 'en'
                        ? 'Reposted by People You Follow'
                        : 'Takip Ettiklerinden Tekrar Paylaşımlar'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {visibleReposts.map(({ repost, track }) => (
                      <div
                        key={repost.id}
                        className={`rounded-2xl border p-3.5 transition ${
                          darkMode
                            ? 'border-white/10 bg-white/[0.035] hover:border-[#ff5500]/45'
                            : 'border-neutral-200 bg-white hover:border-[#ff5500]/50'
                        }`}
                      >
                        <div className="mb-2 flex items-center justify-between gap-2 text-[11px] text-neutral-400">
                          <button
                            type="button"
                            onClick={() => openArtistProfile(repost.authorName)}
                            className="inline-flex cursor-pointer items-center gap-1.5 font-semibold hover:text-[#ff5500]"
                          >
                            <Repeat2 className="h-3.5 w-3.5 text-[#ff5500]" />
                            <span>
                              <strong className={darkMode ? 'text-neutral-200' : 'text-neutral-900'}>
                                {repost.authorName}
                              </strong>{' '}
                              {lang === 'en' ? 'reposted' : 'tekrar paylaştı'}
                            </span>
                          </button>
                          {cloudUser && (repost.uid === cloudUser.uid || isAdmin) && (
                            <button
                              type="button"
                              onClick={() => {
                                deleteCommunityRepost(repost.id)
                                  .then(() =>
                                    showToast(
                                      'success',
                                      lang === 'en' ? 'Repost removed.' : 'Tekrar paylaşım geri alındı.'
                                    )
                                  )
                                  .catch(() => {});
                              }}
                              className="cursor-pointer text-[10px] text-neutral-500 hover:text-red-400"
                            >
                              {lang === 'en' ? 'Undo' : 'Geri Al'}
                            </button>
                          )}
                        </div>
                        {repost.note && (
                          <p
                            className={`mb-2.5 rounded-xl border-l-2 border-[#ff5500] px-3 py-1.5 text-xs italic ${
                              darkMode ? 'bg-white/[0.04] text-neutral-200' : 'bg-orange-50/70 text-neutral-700'
                            }`}
                          >
                            “{repost.note}”
                          </p>
                        )}
                        <div className="flex items-center justify-between gap-2.5">
                          <button
                            type="button"
                            onClick={() => handleTrackPlayClick(track)}
                            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                          >
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ff5500] text-white shadow-[0_0_14px_rgba(255,85,0,0.45)]">
                              {activeTrackId === track.id && isPlaying ? (
                                <Pause className="h-3.5 w-3.5 fill-current" />
                              ) : (
                                <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-xs font-bold">{track.title}</div>
                              <div className="truncate text-[11px] text-neutral-400">
                                {track.artist} · {formatTime(track.durationSec)}
                              </div>
                            </div>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {!selectedDetailTrackId && selectedArtist && (
              <ArtistProfilePanel
                artist={selectedArtist}
                tracks={approvedTracks}
                reposts={reposts}
                currentUserUid={cloudUser?.uid}
                isAdmin={isAdmin}
                isFollowed={followedArtists.includes(selectedArtist)}
                cloudFollowerCount={cloudFollowerCounts[normalizeArtistKey(selectedArtist)] ?? 0}
                isVerified={isArtistVerified(selectedArtist)}
                isListenerProfile={(() => {
                  const pub = publicProfiles.find(
                    (p) => normalizeArtistKey(p.displayName) === normalizeArtistKey(selectedArtist)
                  );
                  const hasTracks = approvedTracks.some(
                    (t) => normalizeArtistKey(t.artist) === normalizeArtistKey(selectedArtist)
                  );
                  return Boolean(pub?.accountRole === 'listener' && !hasTracks && !pub.isVerifiedAdmin);
                })()}
                darkMode={darkMode}
                lang={lang}
                canEdit={Boolean(
                  cloudUser &&
                    (artistProfiles[selectedArtist]?.ownerUid === cloudUser.uid ||
                      (myProfile.displayName.trim() !== '' &&
                        myProfile.displayName.trim().toLowerCase() ===
                          selectedArtist.trim().toLowerCase()) ||
                      (cloudUser.displayName &&
                        cloudUser.displayName.trim().toLowerCase() ===
                          selectedArtist.trim().toLowerCase()) ||
                      tracks.some(
                        (t) => t.artist === selectedArtist && t.ownerUid === cloudUser.uid
                      ))
                )}
                customProfile={(() => {
                  const localProf = artistProfiles[selectedArtist];
                  const pubProf = publicProfiles.find(
                    (p) => normalizeArtistKey(p.displayName) === normalizeArtistKey(selectedArtist)
                  );
                  if (!localProf && !pubProf) return undefined;
                  return {
                    ...localProf,
                    bio: localProf?.bio || pubProf?.bio,
                    avatarDataUrl: localProf?.avatarDataUrl || pubProf?.avatarDataUrl,
                  };
                })()}
                onSaveProfile={(patch) =>
                  updateArtistProfile(selectedArtist, { ...patch, ownerUid: cloudUser?.uid })
                }
                onToggleFollow={() => handleToggleFollow(selectedArtist)}
                isMutualFollow={Boolean(
                  cloudUser &&
                    mutualProfiles.some(
                      (p) =>
                        normalizeArtistKey(p.displayName) ===
                        normalizeArtistKey(selectedArtist)
                    )
                )}
                onMessageClick={(() => {
                  if (!cloudUser) return undefined;
                  const pub = publicProfiles.find(
                    (p) =>
                      normalizeArtistKey(p.displayName) ===
                      normalizeArtistKey(selectedArtist)
                  );
                  if (!pub || pub.uid === cloudUser.uid) return undefined;
                  const isMutual = mutualProfiles.some((p) => p.uid === pub.uid);
                  return () => {
                    if (!isMutual) {
                      showToast(
                        'error',
                        lang === 'en'
                          ? 'You must follow each other to send messages.'
                          : 'Mesajlaşmak için karşılıklı takipleşmeniz gerekir.'
                      );
                      return;
                    }
                    setDmInitialPeerUid(pub.uid);
                    setDmModalOpen(true);
                  };
                })()}
                onPlayTrack={handleTrackPlayClick}
                onOpenTrackDetail={(tr) => {
                  setSelectedArtist(null);
                  setSelectedDetailTrackId(tr.id);
                }}
                onUndoRepost={(repostId) => {
                  deleteCommunityRepost(repostId)
                    .then(() =>
                      showToast(
                        'success',
                        lang === 'en' ? 'Repost removed.' : 'Tekrar paylaşım geri alındı.'
                      )
                    )
                    .catch(() => {});
                }}
                onClose={closeArtistProfile}
              />
            )}

            {/* Seçenek A: İnce Cam Yatay Parça Satırları (sanatçı profili veya detay açıkken gizlenir) */}
            {!selectedDetailTrackId && !selectedArtist && (
            <div className="space-y-2.5">
              {filteredTracks.map((track, idx) => {
                const isCurrent = activeTrackId === track.id;
                const progress = isCurrent ? currentTime / Math.max(track.durationSec, 1) : 0;
                const isExpanded = detailTrackId === track.id;

                return (
                  <article
                    key={track.id}
                    className={`rounded-xl border px-3.5 py-2.5 transition ${
                      isCurrent
                        ? darkMode
                          ? 'border-[#ff5500]/50 bg-white/[0.06] shadow-[0_8px_30px_rgba(255,85,0,0.12)] backdrop-blur-md'
                          : 'border-[#ff5500]/50 bg-orange-50/40'
                        : darkMode
                          ? 'border-white/[0.07] bg-white/[0.03] hover:border-white/15 hover:bg-white/[0.05] backdrop-blur-md'
                          : 'border-neutral-200 bg-white hover:border-neutral-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`hidden w-7 shrink-0 text-xs font-bold tracking-tight tabular-nums sm:inline ${
                          isCurrent ? 'text-[#ff5500]' : 'text-neutral-500'
                        }`}
                      >
                        #{String(idx + 1).padStart(2, '0')}
                      </span>

                      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-white/10">
                        {track.coverImageUrl ? (
                          <img
                            src={track.coverImageUrl}
                            alt={track.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#ff5500]/70 to-neutral-900 text-xs font-bold text-white">
                            {track.title.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleTrackPlayClick(track)}
                        aria-label={`${track.title} oynat`}
                        className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition ${
                          isCurrent && isPlaying
                            ? 'bg-[#ff5500] text-white shadow-[0_0_16px_rgba(255,85,0,0.5)]'
                            : darkMode
                              ? 'bg-white/10 text-white hover:bg-[#ff5500]'
                              : 'bg-neutral-900 text-white hover:bg-[#ff5500]'
                        }`}
                      >
                        {isCurrent && isPlaying ? (
                          <Pause className="h-3.5 w-3.5 fill-current" />
                        ) : (
                          <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1 sm:w-44 sm:flex-none">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleTrackPlayClick(track)}
                            className={`block min-w-0 cursor-pointer truncate text-left text-sm font-semibold hover:text-[#ff5500] ${
                              isCurrent ? 'text-[#ff5500]' : ''
                            }`}
                          >
                            {track.title}
                          </button>
                          {track.isExplicit && (
                            <span
                              title={lang === 'en' ? 'Explicit / Parental Advisory' : 'Argo / +18 İçerik Uyarısı'}
                              className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border border-amber-500/50 bg-amber-500/20 text-[9px] font-black text-amber-300"
                            >
                              E
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => openArtistProfile(track.artist)}
                          className={`inline-flex max-w-full cursor-pointer items-center gap-1 truncate text-left text-xs hover:underline ${
                            darkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-600 hover:text-neutral-950'
                          }`}
                        >
                          <span className="truncate">{track.artist}</span>
                          {isArtistVerified(track.artist) && <VerifiedBadge size={13} />}
                        </button>
                      </div>

                      <div className="hidden flex-1 px-2 md:block">
                        <WaveformBars
                          bars={track.waveform}
                          progressRatio={progress}
                          isActive={isCurrent}
                          darkMode={darkMode}
                          durationSec={track.durationSec}
                          comments={track.comments}
                          height={28}
                          mirrored={true}
                          onSeek={(ratio) => {
                            if (!isCurrent) playTrack(track.id);
                            handleSeek(Math.round(ratio * track.durationSec));
                          }}
                        />
                      </div>

                      <div
                        className={`flex shrink-0 items-center gap-2.5 text-xs ${
                          darkMode ? 'text-neutral-400' : 'text-neutral-600'
                        }`}
                      >
                        <span className="hidden text-xs font-medium tracking-tight tabular-nums sm:inline">
                          {formatTime(track.durationSec)}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleLike(track.id)}
                          aria-label="Beğen"
                          className="cursor-pointer p-1 hover:text-[#ff5500]"
                        >
                          <Heart
                            className={`h-4 w-4 ${
                              track.likedByMe ? 'fill-[#ff5500] text-[#ff5500]' : ''
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleShare(track.id)}
                          aria-label="Paylaş"
                          title={copiedId === track.id ? 'Kopyalandı' : 'Paylaş'}
                          className={`cursor-pointer p-1 transition ${
                            darkMode ? 'hover:text-white' : 'hover:text-neutral-950'
                          }`}
                        >
                          {copiedId === track.id ? (
                            <Check className="h-4 w-4 text-emerald-500" />
                          ) : (
                            <Share2 className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetailTrackId(isExpanded ? null : track.id)}
                          aria-label="Daha fazla ve detaylar"
                          title={lang === 'en' ? 'Lyrics, comments & actions' : 'Sözler, yorumlar ve işlemler'}
                          className={`cursor-pointer rounded-full p-1 transition ${
                            isExpanded
                              ? 'bg-[#ff5500]/20 text-[#ff5500]'
                              : darkMode
                                ? 'hover:bg-white/10 hover:text-white'
                                : 'hover:bg-neutral-200 hover:text-neutral-950'
                          }`}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {(() => {
                      const matchedLyric = findMatchingLyricLine(track.lyrics, searchQuery);
                      if (!matchedLyric) return null;
                      return (
                        <div className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded border border-[#ff5500]/30 bg-[#ff5500]/10 px-2 py-0.5 text-[11px] text-[#ff5500]">
                          <span>♪</span>
                          <span className="truncate italic">"{matchedLyric}"</span>
                        </div>
                      );
                    })()}

                    {/* Seçenek 2: Sekmeli Minimal Cam Parça Detay Paneli */}
                    {isExpanded && (
                      <div
                        className={`mt-3 space-y-4 rounded-2xl border p-4 backdrop-blur-xl ${
                          darkMode
                            ? 'border-white/10 bg-white/[0.03]'
                            : 'border-neutral-200 bg-neutral-50/90'
                        }`}
                      >
                        {/* Üst Sekme Çubuğu + Hızlı İkonlar */}
                        <div className={`flex flex-wrap items-center justify-between gap-3 border-b pb-3 ${borderCls}`}>
                          <div
                            className={`inline-flex flex-wrap items-center gap-1 rounded-full border p-1 ${
                              darkMode
                                ? 'border-white/10 bg-white/[0.04]'
                                : 'border-neutral-200 bg-white'
                            }`}
                          >
                            {(
                              [
                                ['lyrics', lang === 'en' ? 'Lyrics' : 'Sözler'],
                                [
                                  'comments',
                                  `${lang === 'en' ? 'Comments' : 'Yorumlar'} (${track.comments.length})`,
                                ],
                                ['tools', lang === 'en' ? 'Share & Tools' : 'Paylaş & Araçlar'],
                              ] as const
                            ).map(([subKey, subLabel]) => (
                              <button
                                key={subKey}
                                type="button"
                                onClick={() => setDetailSubTab(subKey)}
                                className={`cursor-pointer rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                                  detailSubTab === subKey
                                    ? 'bg-[#ff5500] text-white shadow-[0_2px_12px_rgba(255,85,0,0.4)]'
                                    : darkMode
                                      ? 'text-neutral-300 hover:text-white'
                                      : 'text-neutral-600 hover:text-neutral-900'
                                }`}
                              >
                                {subLabel}
                              </button>
                            ))}
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="hidden text-[11px] text-neutral-400 sm:inline">
                              {track.genre} · {track.plays.toLocaleString('tr-TR')}{' '}
                              {lang === 'en' ? 'plays' : 'dinlenme'} · {track.likes}{' '}
                              {lang === 'en' ? 'likes' : 'beğeni'}
                            </span>
                            <button
                              type="button"
                              onClick={() => setStoryTrack(track)}
                              title="Instagram Story"
                              className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition hover:border-[#ff5500] hover:text-[#ff5500] ${
                                darkMode
                                  ? 'border-white/10 bg-white/[0.05] text-neutral-300'
                                  : 'border-neutral-200 bg-white text-neutral-600'
                              }`}
                            >
                              <Instagram className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setQrTarget({
                                  title: track.title,
                                  subtitle: track.artist,
                                  url: `https://ozsound.com/?track=${encodeURIComponent(track.id)}`,
                                })
                              }
                              title="QR Kod"
                              className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition hover:border-[#ff5500] hover:text-[#ff5500] ${
                                darkMode
                                  ? 'border-white/10 bg-white/[0.05] text-neutral-300'
                                  : 'border-neutral-200 bg-white text-neutral-600'
                              }`}
                            >
                              <QrCode className="h-3.5 w-3.5" />
                            </button>
                            {(track.audioType === 'static' || track.audioType === 'uploaded') && (
                              <button
                                type="button"
                                onClick={() => handleDownloadTrack(track)}
                                title={lang === 'en' ? 'Download' : 'İndir'}
                                className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition hover:border-[#ff5500] hover:text-[#ff5500] ${
                                  darkMode
                                    ? 'border-white/10 bg-white/[0.05] text-neutral-300'
                                    : 'border-neutral-200 bg-white text-neutral-600'
                                }`}
                              >
                                {downloadedIds.includes(track.id) ? (
                                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                                ) : (
                                  <Download className="h-3.5 w-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>

                        {/* SEKME 1: SÖZLER */}
                        {detailSubTab === 'lyrics' && (
                          <div className="space-y-3">
                            <div className="max-h-60 overflow-y-auto rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 sm:p-5">
                              {track.lyrics ? (
                                <div className="space-y-2 text-sm leading-relaxed">
                                  {track.lyrics
                                    .split(/\r?\n/)
                                    .map((line) =>
                                      line.replace(/\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]\s*/g, '').trim()
                                    )
                                    .filter(Boolean)
                                    .map((line, i) => (
                                      <p
                                        key={i}
                                        className={
                                          i === 0
                                            ? 'font-bold text-[#ff5500]'
                                            : darkMode
                                              ? 'text-neutral-200'
                                              : 'text-neutral-700'
                                        }
                                      >
                                        {line}
                                      </p>
                                    ))}
                                </div>
                              ) : (
                                <p className="py-4 text-center text-xs text-neutral-400">
                                  {lang === 'en'
                                    ? 'No lyrics added yet.'
                                    : 'Bu parça için henüz şarkı sözü eklenmemiş.'}
                                </p>
                              )}
                            </div>
                          </div>
                        )}

                        {/* SEKME 2: YORUMLAR */}
                        {detailSubTab === 'comments' && (
                          <div className="space-y-3">
                            {/* Saniyeye Tek Tıkla Etiketli Sanatçı Geri Bildirimi */}
                            <div className="flex flex-wrap items-center gap-1.5">
                              {(lang === 'en'
                                ? [
                                    '🔥 Fire Chorus',
                                    '✍️ Great Lyrics',
                                    '🎛️ Clean Mix',
                                    '🎤 Strong Vocals',
                                  ]
                                : [
                                    '🔥 Nakarat Efsane',
                                    '✍️ Sözler Çok İyi',
                                    '🎛️ Miks Temiz',
                                    '🎤 Vokal Güçlü',
                                  ]
                              ).map((chip) => (
                                <button
                                  key={chip}
                                  type="button"
                                  onClick={() => {
                                    const authorName =
                                      commentAuthor.trim() ||
                                      myProfile.displayName ||
                                      cloudUser?.displayName ||
                                      (lang === 'en' ? 'Listener' : 'Dinleyici');
                                    const sec = Math.floor(currentTime);
                                    addComment(track.id, authorName, chip, sec);
                                    if (cloudUser) {
                                      publishCommunityComment(track.id, authorName, chip, sec).catch(() => {});
                                    }
                                    showToast(
                                      'success',
                                      lang === 'en'
                                        ? `Feedback added at ${formatTime(sec)}!`
                                        : `${formatTime(sec)} anına geri bildirim eklendi!`
                                    );
                                  }}
                                  className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition hover:border-[#ff5500] hover:text-[#ff5500] ${
                                    darkMode
                                      ? 'border-white/10 bg-white/[0.04] text-neutral-300'
                                      : 'border-neutral-200 bg-neutral-100 text-neutral-700'
                                  }`}
                                >
                                  {chip}
                                </button>
                              ))}
                            </div>
                            <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                              {track.comments.length === 0 ? (
                                <p className="py-5 text-center text-xs text-neutral-400">
                                  {lang === 'en'
                                    ? 'No comments yet. Be the first!'
                                    : 'Henüz yorum yok. İlk yorumu sen bırak!'}
                                </p>
                              ) : (
                                [...track.comments]
                                  .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)))
                                  .map((c) => {
                                  const currentAuthor = (
                                    myProfile.displayName ||
                                    cloudUser?.displayName ||
                                    ''
                                  )
                                    .trim()
                                    .toLowerCase();
                                  const isMyComment =
                                    Boolean(currentAuthor) &&
                                    c.author.trim().toLowerCase() === currentAuthor;
                                  const isArtistComment =
                                    c.author.trim().toLowerCase() ===
                                    track.artist.trim().toLowerCase();
                                  return (
                                    <div
                                      key={c.id}
                                      className={`flex items-start gap-3 rounded-2xl border p-3 text-xs ${
                                        c.pinned
                                          ? 'border-[#ff5500]/45 bg-[#ff5500]/[0.08]'
                                          : darkMode
                                            ? 'border-white/[0.08] bg-white/[0.03]'
                                            : 'border-neutral-200 bg-white'
                                      }`}
                                    >
                                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#ff5500]/80 to-neutral-800 text-[10px] font-bold text-white">
                                        {c.author.slice(0, 1).toUpperCase()}
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between gap-2">
                                          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                                            <span className="truncate font-semibold">{c.author}</span>
                                            {isArtistVerified(c.author) && <VerifiedBadge size={13} />}
                                            {isArtistComment && (
                                              <span className="rounded-full border border-[#ff5500]/40 bg-[#ff5500]/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#ff5500]">
                                                {lang === 'en' ? 'Artist' : 'Sanatçı'}
                                              </span>
                                            )}
                                            {c.pinned && (
                                              <span className="inline-flex items-center gap-0.5 rounded-full bg-[#ff5500] px-1.5 py-0.5 text-[9px] font-bold text-white">
                                                <Pin className="h-2.5 w-2.5" />
                                                {lang === 'en' ? 'Pinned' : 'Sabitlendi'}
                                              </span>
                                            )}
                                            <span className="text-[11px] text-neutral-500">
                                              · {c.createdAt}
                                            </span>
                                          </div>
                                          <div className="flex shrink-0 items-center gap-1.5">
                                            <button
                                              type="button"
                                              onClick={() => {
                                                if (activeTrackId !== track.id) playTrack(track.id);
                                                handleSeek(c.timestampSec);
                                              }}
                                              className="cursor-pointer rounded-full border border-[#ff5500]/30 bg-[#ff5500]/15 px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-[#ff5500] hover:bg-[#ff5500]/25"
                                            >
                                              {formatTime(c.timestampSec)}
                                            </button>
                                            {canManageTrack(track) && (
                                              <button
                                                type="button"
                                                onClick={() => togglePinComment(track.id, c.id)}
                                                aria-label="Yorumu sabitle"
                                                title={
                                                  c.pinned
                                                    ? lang === 'en'
                                                      ? 'Unpin comment'
                                                      : 'Sabitlemeyi kaldır'
                                                    : lang === 'en'
                                                      ? 'Pin comment'
                                                      : 'Yorumu sabitle'
                                                }
                                                className={`cursor-pointer transition ${
                                                  c.pinned
                                                    ? 'text-[#ff5500]'
                                                    : 'text-neutral-500 hover:text-[#ff5500]'
                                                }`}
                                              >
                                                <Pin className="h-3.5 w-3.5" />
                                              </button>
                                            )}
                                            {isMyComment && (
                                              <button
                                                type="button"
                                                onClick={() => deleteComment(track.id, c.id)}
                                                aria-label="Yorumu sil"
                                                title={lang === 'en' ? 'Delete comment' : 'Yorumu sil'}
                                                className="cursor-pointer text-neutral-500 hover:text-red-400"
                                              >
                                                <Trash2 className="h-3.5 w-3.5" />
                                              </button>
                                            )}
                                          </div>
                                        </div>
                                        <p className="mt-1 text-neutral-300">{c.text}</p>
                                      </div>
                                    </div>
                                  );
                                })
                              )}
                            </div>

                            {/* Altta İnce Şeffaf Cam Yorum Çubuğu */}
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                if (!commentAuthor.trim() || !commentText.trim()) return;
                                addComment(
                                  track.id,
                                  commentAuthor,
                                  commentText,
                                  Math.floor(currentTime)
                                );
                                if (cloudUser) {
                                  publishCommunityComment(
                                    track.id,
                                    commentAuthor,
                                    commentText,
                                    Math.floor(currentTime)
                                  ).catch(() => {});
                                }
                                setCommentText('');
                              }}
                              className={`flex flex-wrap items-center gap-2 rounded-full border p-1.5 pl-3.5 ${
                                darkMode
                                  ? 'border-white/10 bg-white/[0.04]'
                                  : 'border-neutral-300 bg-white'
                              }`}
                            >
                              <input
                                type="text"
                                value={commentAuthor}
                                onChange={(e) => setCommentAuthor(e.target.value)}
                                placeholder={lang === 'en' ? 'Name' : 'Ad'}
                                className="w-24 bg-transparent text-xs font-semibold text-[#ff5500] placeholder:text-neutral-500 focus:outline-none"
                              />
                              <span className="h-3.5 w-px bg-white/10" />
                              <input
                                type="text"
                                value={commentText}
                                onChange={(e) => setCommentText(e.target.value)}
                                placeholder={lang === 'en' ? 'Write a comment...' : 'Yorum yaz...'}
                                className="min-w-[120px] flex-1 bg-transparent text-xs placeholder:text-neutral-500 focus:outline-none"
                              />
                              <button
                                type="submit"
                                className="cursor-pointer rounded-full bg-[#ff5500] px-4 py-1.5 text-xs font-bold text-white shadow-[0_2px_12px_rgba(255,85,0,0.4)] transition hover:brightness-110"
                              >
                                {lang === 'en' ? 'Send' : 'Gönder'}
                              </button>
                            </form>
                          </div>
                        )}

                        {/* SEKME 3: PAYLAŞ & ARAÇLAR */}
                        {detailSubTab === 'tools' && (
                          <div className="flex flex-wrap gap-2">
                            {(() => {
                              const defaultPl = playlists[0];
                              const inPl = Boolean(defaultPl && defaultPl.trackIds.includes(track.id));
                              return (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!defaultPl) {
                                      createPlaylist(lang === 'en' ? 'Favorites' : 'Favorilerim');
                                      window.setTimeout(() => {
                                        const firstPl = useMusicStore.getState().playlists[0];
                                        if (firstPl) toggleTrackInPlaylist(firstPl.id, track.id);
                                      }, 0);
                                      showToast(
                                        'success',
                                        lang === 'en'
                                          ? 'Added to Favorites playlist.'
                                          : 'Favorilerim listesine eklendi.'
                                      );
                                      return;
                                    }
                                    toggleTrackInPlaylist(defaultPl.id, track.id);
                                    showToast(
                                      'success',
                                      inPl
                                        ? lang === 'en'
                                          ? `Removed from "${defaultPl.name}".`
                                          : `"${defaultPl.name}" listesinden çıkarıldı.`
                                        : lang === 'en'
                                          ? `Added to "${defaultPl.name}".`
                                          : `"${defaultPl.name}" listesine eklendi.`
                                    );
                                  }}
                                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition hover:border-[#ff5500] ${
                                    inPl
                                      ? 'border-[#ff5500]/60 bg-[#ff5500]/15 text-[#ff5500]'
                                      : darkMode
                                        ? 'border-white/10 bg-white/[0.04] text-neutral-200'
                                        : 'border-neutral-200 bg-white text-neutral-700'
                                  }`}
                                >
                                  <ListMusic className="h-3.5 w-3.5 text-[#ff5500]" />
                                  {inPl ? t.inPlaylist : t.addToPlaylist}
                                </button>
                              );
                            })()}
                            <button
                              type="button"
                              onClick={() => {
                                if (upNextIds.includes(track.id)) {
                                  removeFromUpNext(track.id);
                                  showToast(
                                    'success',
                                    lang === 'en' ? 'Removed from Up Next queue.' : 'Sıradaki kuyruğundan çıkarıldı.'
                                  );
                                } else {
                                  addToUpNext(track.id);
                                  showToast(
                                    'success',
                                    lang === 'en' ? 'Added to Up Next queue.' : 'Sıradaki kuyruğuna eklendi.'
                                  );
                                }
                              }}
                              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition hover:border-[#ff5500] ${
                                upNextIds.includes(track.id)
                                  ? 'border-[#ff5500]/60 bg-[#ff5500]/15 text-[#ff5500]'
                                  : darkMode
                                    ? 'border-white/10 bg-white/[0.04] text-neutral-200'
                                    : 'border-neutral-200 bg-white text-neutral-700'
                              }`}
                            >
                              <ListPlus className="h-3.5 w-3.5 text-[#ff5500]" />
                              {upNextIds.includes(track.id) ? t.queued : t.upNext}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!cloudUser) {
                                  showToast(
                                    'error',
                                    lang === 'en'
                                      ? 'Sign in with Google to repost tracks to your followers.'
                                      : 'Takipçilerine tekrar paylaşmak için önce Google ile giriş yap.'
                                  );
                                  return;
                                }
                                setRepostNote('');
                                setRepostTarget(track);
                              }}
                              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition hover:border-[#ff5500] ${
                                reposts.some((r) => r.trackId === track.id && r.uid === cloudUser?.uid)
                                  ? 'border-[#ff5500]/60 bg-[#ff5500]/15 text-[#ff5500]'
                                  : darkMode
                                    ? 'border-white/10 bg-white/[0.04] text-neutral-200'
                                    : 'border-neutral-200 bg-white text-neutral-700'
                              }`}
                            >
                              <Repeat2 className="h-3.5 w-3.5 text-[#ff5500]" />
                              {lang === 'en' ? 'Repost' : 'Tekrar Paylaş'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleShare(track.id)}
                              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition hover:border-[#ff5500] ${
                                darkMode
                                  ? 'border-white/10 bg-white/[0.04] text-neutral-200'
                                  : 'border-neutral-200 bg-white text-neutral-700'
                              }`}
                            >
                              {copiedId === track.id ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-400" /> {t.copiedCap}
                                </>
                              ) : (
                                <>
                                  <Share2 className="h-3.5 w-3.5 text-[#ff5500]" /> {t.share}
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setStoryTrack(track)}
                              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition hover:border-[#ff5500] ${
                                darkMode
                                  ? 'border-white/10 bg-white/[0.04] text-neutral-200'
                                  : 'border-neutral-200 bg-white text-neutral-700'
                              }`}
                            >
                              <Instagram className="h-3.5 w-3.5 text-[#ff5500]" /> Story
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setQrTarget({
                                  title: track.title,
                                  subtitle: track.artist,
                                  url: `https://ozsound.com/?track=${encodeURIComponent(track.id)}`,
                                })
                              }
                              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition hover:border-[#ff5500] ${
                                darkMode
                                  ? 'border-white/10 bg-white/[0.04] text-neutral-200'
                                  : 'border-neutral-200 bg-white text-neutral-700'
                              }`}
                            >
                              <QrCode className="h-3.5 w-3.5 text-[#ff5500]" /> QR
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopyEmbed(track.id)}
                              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition hover:border-[#ff5500] ${
                                darkMode
                                  ? 'border-white/10 bg-white/[0.04] text-neutral-200'
                                  : 'border-neutral-200 bg-white text-neutral-700'
                              }`}
                            >
                              {copiedEmbedId === track.id ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-400" /> Embed Kopyalandı
                                </>
                              ) : (
                                <>
                                  <Code2 className="h-3.5 w-3.5 text-[#ff5500]" /> Embed
                                </>
                              )}
                            </button>
                            {(track.audioType === 'static' || track.audioType === 'uploaded') && (
                              <button
                                type="button"
                                onClick={() => handleDownloadTrack(track)}
                                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition hover:border-[#ff5500] ${
                                  darkMode
                                    ? 'border-white/10 bg-white/[0.04] text-neutral-200'
                                    : 'border-neutral-200 bg-white text-neutral-700'
                                }`}
                              >
                                {downloadedIds.includes(track.id) ? (
                                  <>
                                    <Check className="h-3.5 w-3.5 text-emerald-400" />{' '}
                                    {lang === 'en' ? 'Downloaded' : 'İndirildi'}
                                  </>
                                ) : (
                                  <>
                                    <Download className="h-3.5 w-3.5 text-[#ff5500]" />{' '}
                                    {lang === 'en' ? 'Download' : 'İndir'}
                                  </>
                                )}
                              </button>
                            )}
                            {canManageTrack(track) && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setEditingTrack(track)}
                                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition hover:border-[#ff5500] ${
                                    darkMode
                                      ? 'border-white/10 bg-white/[0.04] text-neutral-200'
                                      : 'border-neutral-200 bg-white text-neutral-700'
                                  }`}
                                >
                                  <Pencil className="h-3.5 w-3.5 text-[#ff5500]" />{' '}
                                  {lang === 'en' ? 'Edit' : 'Düzenle'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTrack(track)}
                                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-400 transition hover:bg-red-500/20"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />{' '}
                                  {lang === 'en' ? 'Delete' : 'Sil'}
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
              {filteredTracks.length === 0 && (
                <div className={`rounded-lg border p-8 text-center ${cardCls}`}>
                  <p className="text-sm text-neutral-500">
                    {selectedArtist
                      ? lang === 'en'
                        ? 'This artist has no published tracks yet.'
                        : 'Bu hesabın henüz yayınlanmış parçası yok.'
                      : lang === 'en'
                        ? 'No tracks match this genre or search yet.'
                        : 'Bu türde veya aramada henüz parça bulunamadı.'}
                  </p>
                  {selectedArtist ? (
                    <button
                      type="button"
                      onClick={() => handleNavigateTab('kesfet')}
                      className="mt-3 cursor-pointer rounded-full border border-[#ff5500] bg-[#ff5500]/10 px-4 py-1.5 text-xs font-semibold text-[#ff5500] transition hover:bg-[#ff5500]/20"
                    >
                      {lang === 'en' ? 'Back to Discover' : 'Keşfet’e Dön'}
                    </button>
                  ) : (
                    (selectedGenre !== 'Tümü' || searchQuery || selectedTag || onlyFollowing) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedGenre('Tümü');
                          setSearchQuery('');
                          setSelectedTag(null);
                          setOnlyFollowing(false);
                        }}
                        className="mt-3 cursor-pointer rounded border border-[#ff5500] px-3 py-1.5 text-xs font-medium text-[#ff5500] hover:bg-[#ff5500]/10"
                      >
                        {lang === 'en' ? 'Clear Filters' : 'Filtreleri Temizle'}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
            )}
          </section>
        )}

        {/* 1.5. KÜTÜPHANE (BEĞENİLENLER & SON DİNLENENLER) */}
        {tab === 'kutuphane' && (
          <section className={`grid grid-cols-1 gap-6 ${libraryView === 'all' ? 'md:grid-cols-2' : ''}`}>
            {/* Beğenilen Şarkılar */}
            <div className={`rounded-lg border p-4 ${cardCls}`}>
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold">
                    {lang === 'en' ? 'Liked Songs' : 'Beğenilen Şarkılar'}
                  </h2>
                  <p className="text-xs text-neutral-500">
                    {tracks.filter((t) => t.likedByMe).length} {lang === 'en' ? 'tracks' : 'parça'}
                  </p>
                </div>
                {tracks.some((t) => t.likedByMe) && (
                  <button
                    type="button"
                    onClick={() => {
                      const firstLiked = tracks.find((t) => t.likedByMe);
                      if (firstLiked) handleTrackPlayClick(firstLiked);
                    }}
                    className="cursor-pointer rounded bg-[#ff5500] px-3 py-1 text-xs font-medium text-white"
                  >
                    {lang === 'en' ? 'Play Liked' : 'Beğenilenleri Çal'}
                  </button>
                )}
              </div>
              {tracks.filter((t) => t.likedByMe).length === 0 ? (
                <p className="text-xs text-neutral-500">
                  {lang === 'en'
                    ? 'No liked tracks yet. Tap the heart icon on any track in Discover.'
                    : 'Henüz beğendiğin parça yok. Keşfet sekmesinden kalp ikonuna basabilirsin.'}
                </p>
              ) : (
                <div className="space-y-2">
                  {tracks
                    .filter((t) => t.likedByMe)
                    .map((t) => (
                      <div
                        key={t.id}
                        className={`flex items-center justify-between rounded border px-3 py-2 text-xs ${borderCls}`}
                      >
                        <button
                          type="button"
                          onClick={() => handleTrackPlayClick(t)}
                          className="cursor-pointer text-left hover:text-[#ff5500]"
                        >
                          <div className="font-medium">{t.title}</div>
                          <div className="text-neutral-500">{t.artist}</div>
                        </button>
                        <span className="tabular-nums text-neutral-500">
                          {formatTime(t.durationSec)}
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* Son Dinlenenler */}
            {libraryView === 'all' && (() => {
              const resolvedRecent = recentlyPlayedIds
                .map((id) => tracks.find((t) => t.id === id))
                .filter((t): t is Track => Boolean(t));
              return (
            <div className={`rounded-lg border p-4 ${cardCls}`}>
              <h2 className="mb-1 text-sm font-semibold">
                {lang === 'en' ? 'Recently Played' : 'Son Dinlenenler'}
              </h2>
              <p className="mb-3 text-xs text-neutral-500">
                {resolvedRecent.length}{' '}
                {lang === 'en'
                  ? resolvedRecent.length === 1
                    ? 'history item'
                    : 'history items'
                  : 'geçmiş kaydı'}
              </p>
              {resolvedRecent.length === 0 ? (
                <p className="text-xs text-neutral-500">
                  {lang === 'en' ? 'You have not played any tracks yet.' : 'Henüz bir parça çalmadın.'}
                </p>
              ) : (
                <div className="space-y-2">
                  {resolvedRecent.map((t) => (
                      <div
                        key={t.id}
                        className={`flex items-center justify-between rounded border px-3 py-2 text-xs ${borderCls}`}
                      >
                        <button
                          type="button"
                          onClick={() => handleTrackPlayClick(t)}
                          className="cursor-pointer text-left hover:text-[#ff5500]"
                        >
                          <div className="font-medium">{t.title}</div>
                          <div className="text-neutral-500">{t.artist}</div>
                        </button>
                        <span className="tabular-nums text-neutral-500">
                          {formatTime(t.durationSec)}
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </div>
              );
            })()}
          </section>
        )}

        {/* 2. SIRADAKİ KUYRUK */}
        {tab === 'kuyruk' && (
          <section className="space-y-5">
            {upNextIds.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#ff5500]">
                    {lang === 'en'
                      ? `Up Next (Priority · ${upNextIds.length})`
                      : `Sıradaki (Öncelikli · ${upNextIds.length})`}
                  </h2>
                  <button
                    type="button"
                    onClick={clearUpNext}
                    className="cursor-pointer text-xs text-neutral-500 hover:text-red-500"
                  >
                    {lang === 'en' ? 'Clear' : 'Temizle'}
                  </button>
                </div>
                <div className={`divide-y rounded-lg border border-[#ff5500]/40 ${darkMode ? 'divide-neutral-800' : 'divide-neutral-200'}`}>
                  {upNextIds
                    .map((id) => tracks.find((t) => t.id === id))
                    .filter((t): t is Track => Boolean(t))
                    .map((t, idx, arr) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            removeFromUpNext(t.id);
                            handleTrackPlayClick(t);
                          }}
                          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left hover:text-[#ff5500]"
                        >
                          <span className="w-5 text-xs font-bold tabular-nums text-[#ff5500]">
                            #{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate font-medium">{t.title}</div>
                            <div className="truncate text-xs text-neutral-500">{t.artist}</div>
                          </div>
                        </button>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveUpNext(idx, -1)}
                            aria-label="Yukarı taşı"
                            className="cursor-pointer p-1 text-neutral-500 hover:text-current disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === arr.length - 1}
                            onClick={() => moveUpNext(idx, 1)}
                            aria-label="Aşağı taşı"
                            className="cursor-pointer p-1 text-neutral-500 hover:text-current disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFromUpNext(t.id)}
                            aria-label="Sıradan çıkar"
                            className="cursor-pointer p-1 text-neutral-500 hover:text-red-500"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            <div className="space-y-3">
              <h2 className="text-sm font-semibold">
                {lang === 'en'
                  ? `Play Queue (${approvedTracks.length} tracks)`
                  : `Çalma Kuyruğu (${approvedTracks.length} parça)`}
              </h2>
              <div className={`divide-y rounded-lg border ${borderCls} ${darkMode ? 'divide-neutral-800' : 'divide-neutral-200'}`}>
                {approvedTracks.map((t, i) => (
                  <div
                    key={t.id}
                    onClick={() => handleTrackPlayClick(t)}
                    className={`flex cursor-pointer items-center justify-between px-4 py-3 text-sm transition ${
                      activeTrackId === t.id
                        ? 'text-[#ff5500]'
                        : darkMode
                        ? 'hover:bg-neutral-900'
                        : 'hover:bg-neutral-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-5 text-xs tabular-nums text-neutral-500">{i + 1}</span>
                      <div>
                        <div className="font-medium">{t.title}</div>
                        <div className="text-xs text-neutral-500">{t.artist}</div>
                      </div>
                    </div>
                    <span className="text-xs tabular-nums text-neutral-500">
                      {formatTime(t.durationSec)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 3. ÇALMA LİSTELERİ */}
        {tab === 'listeler' && (
          <section className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newPlaylistName.trim()) return;
                createPlaylist(newPlaylistName);
                setNewPlaylistName('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={newPlaylistName}
                onChange={(e) => setNewPlaylistName(e.target.value)}
                placeholder={lang === 'en' ? 'New playlist name...' : 'Yeni çalma listesi adı...'}
                className={`w-full max-w-xs rounded border px-3 py-1.5 text-xs ${borderCls} bg-transparent`}
              />
              <button
                type="submit"
                className="inline-flex cursor-pointer items-center gap-1 rounded bg-[#ff5500] px-3 py-1.5 text-xs font-medium text-white"
              >
                <Plus className="h-3.5 w-3.5" /> {lang === 'en' ? 'Create' : 'Oluştur'}
              </button>
            </form>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {playlists.map((pl) => {
                const plTracks = tracks.filter((t) => pl.trackIds.includes(t.id));
                return (
                  <div key={pl.id} className={`rounded-lg border p-4 ${cardCls}`}>
                    <div className="mb-3 flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-sm">{pl.name}</div>
                        <div className="text-xs text-neutral-500">
                          {plTracks.length} {lang === 'en' ? 'tracks' : 'parça'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {plTracks.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setCurrentTime(0);
                              playPlaylist(pl.id);
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 rounded bg-[#ff5500] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                          >
                            <Play className="h-3 w-3 fill-current" />{' '}
                            {lang === 'en' ? 'Play All' : 'Tümünü Çal'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const url = `${window.location.origin}${window.location.pathname}?playlist=${encodeURIComponent(pl.id)}`;
                            navigator.clipboard?.writeText(url).catch(() => {});
                            setCopiedId(pl.id);
                            setTimeout(() => setCopiedId(null), 1800);
                          }}
                          title={lang === 'en' ? 'Share playlist' : 'Listeyi paylaş'}
                          className={`cursor-pointer rounded border p-1 text-neutral-500 hover:text-current ${borderCls}`}
                        >
                          {copiedId === pl.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                          ) : (
                            <Share2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const nextName = window.prompt(
                              lang === 'en' ? 'New playlist name:' : 'Yeni liste adı:',
                              pl.name
                            );
                            if (nextName) renamePlaylist(pl.id, nextName);
                          }}
                          title={lang === 'en' ? 'Rename' : 'Yeniden adlandır'}
                          className={`cursor-pointer rounded border p-1 text-neutral-500 hover:text-current ${borderCls}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletePlaylistTarget({ id: pl.id, name: pl.name })}
                          aria-label={lang === 'en' ? 'Delete playlist' : 'Listeyi sil'}
                          title={lang === 'en' ? 'Delete playlist' : 'Listeyi sil'}
                          className={`cursor-pointer rounded border p-1 text-neutral-500 hover:text-red-500 ${borderCls}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      {plTracks.map((t) => (
                        <div key={t.id} className="flex items-center justify-between text-xs">
                          <button
                            type="button"
                            onClick={() => handleTrackPlayClick(t)}
                            className="cursor-pointer hover:text-[#ff5500]"
                          >
                            {t.title} — <span className="text-neutral-500">{t.artist}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleTrackInPlaylist(pl.id, t.id)}
                            className="cursor-pointer text-neutral-500 hover:text-red-500"
                          >
                            {lang === 'en' ? 'Remove' : 'Çıkar'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

            {/* 4. SANATÇI STÜDYOSU */}
        {tab === 'studyo' && !isListener && (
          <section className="space-y-5 pb-28">
            {/* Yönetici Onay Paneli (Yalnızca ozsoundofficial@gmail.com) */}
            {isAdmin && (
              <div className="oz-glass-card rounded-3xl border border-[#ff5500]/35 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ff5500]/15 text-[#ff5500]">
                      <ShieldCheck className="h-4 w-4" />
                    </span>
                    <div>
                      <h2 className="text-sm font-extrabold tracking-tight">
                        Yönetici Onay Paneli — Telif &amp; Kalite İncelemesi
                      </h2>
                      <p className="text-[11px] text-neutral-400">
                        {pendingTracks.length > 0
                          ? `${pendingTracks.length} parça onayını bekliyor. Dinleyip onaylayabilir veya telif/kural dışıysa reddedebilirsin.`
                          : 'Şu an onay bekleyen parça yok.'}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full border border-[#ff5500]/40 bg-[#ff5500]/15 px-3 py-1 text-xs font-bold text-[#ff5500]">
                    {pendingTracks.length} Bekleyen
                  </span>
                </div>

                {pendingTracks.length > 0 && (
                  <div className="space-y-3">
                    {pendingTracks.map((pt) => {
                      const isPlayingThis = activeTrackId === pt.id && isPlaying;
                      return (
                        <div
                          key={pt.id}
                          className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-3">
                              <button
                                type="button"
                                onClick={() => handleTrackPlayClick(pt)}
                                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white shadow-[0_0_18px_rgba(255,85,0,0.45)] hover:brightness-110"
                                title={isPlayingThis ? 'Duraklat' : 'Dinle ve İncele'}
                              >
                                {isPlayingThis ? (
                                  <Pause className="h-4 w-4 fill-current" />
                                ) : (
                                  <Play className="ml-0.5 h-4 w-4 fill-current" />
                                )}
                              </button>
                              <div className="min-w-0">
                                <div className="truncate text-sm font-bold">{pt.title}</div>
                                <div className="truncate text-xs text-neutral-400">
                                  {pt.artist} · {pt.genre} · {formatTime(pt.durationSec)} ·{' '}
                                  {pt.createdAt}
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={aiScanningId === pt.id}
                                onClick={() => handleScanWithAi(pt)}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-purple-500/40 bg-purple-500/15 px-3 py-1.5 text-xs font-semibold text-purple-300 transition hover:bg-purple-500/25 disabled:opacity-50"
                              >
                                <Sparkles className="h-3.5 w-3.5" />
                                {aiScanningId === pt.id ? 'AI Tarıyor...' : 'AI ile İncele'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleModerateTrack(pt, 'approved', '', false)}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-[0_4px_14px_rgba(16,185,129,0.35)] hover:bg-emerald-500"
                              >
                                <Check className="h-3.5 w-3.5" /> Onayla
                              </button>
                              <button
                                type="button"
                                onClick={() => handleModerateTrack(pt, 'approved', '', true)}
                                title="Argo / +18 [E] uyarısı ekleyerek yayınla"
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/25"
                              >
                                <Check className="h-3.5 w-3.5" /> Onayla + [E]
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleModerateTrack(
                                    pt,
                                    'rejected',
                                    aiReports[pt.id]?.copyrightNote ||
                                      'Telif hakkı veya platform kurallarına uygun bulunmadı.',
                                    false
                                  )
                                }
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-red-500/40 bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/25"
                              >
                                <X className="h-3.5 w-3.5" /> Reddet (Telif)
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteTrack(pt)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-neutral-300 hover:border-red-500/50 hover:text-red-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" /> Sil
                              </button>
                            </div>
                          </div>

                          {/* AI İnceleme Raporu */}
                          {aiReports[pt.id] && (() => {
                            const rep = aiReports[pt.id];
                            return (
                              <div className="rounded-2xl border border-purple-500/30 bg-purple-500/[0.08] p-3.5 text-xs space-y-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="inline-flex items-center gap-1 font-bold text-purple-300">
                                    <Sparkles className="h-3.5 w-3.5" /> AI İnceleme Raporu
                                  </span>
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                      rep.copyrightRisk === 'high'
                                        ? 'bg-red-500/25 text-red-300'
                                        : rep.copyrightRisk === 'medium'
                                          ? 'bg-amber-500/25 text-amber-300'
                                          : 'bg-emerald-500/20 text-emerald-300'
                                    }`}
                                  >
                                    Telif Riski:{' '}
                                    {rep.copyrightRisk === 'high'
                                      ? 'YÜKSEK'
                                      : rep.copyrightRisk === 'medium'
                                        ? 'ORTA'
                                        : 'DÜŞÜK'}
                                  </span>
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                      rep.explicit
                                        ? 'bg-amber-500/25 text-amber-300'
                                        : 'bg-emerald-500/20 text-emerald-300'
                                    }`}
                                  >
                                    Argo / +18: {rep.explicit ? 'TESPİT EDİLDİ [E]' : 'TEMİZ'}
                                  </span>
                                  {rep.spamOrNonsense && (
                                    <span className="rounded-full bg-red-500/25 px-2 py-0.5 text-[10px] font-bold text-red-300">
                                      SPAM / ALAKASIZ
                                    </span>
                                  )}
                                </div>
                                <p className="text-neutral-200">{rep.summary}</p>
                                <div className="text-[11px] text-neutral-400">
                                  Telif: {rep.copyrightNote} · Argo: {rep.explicitNote}
                                </div>
                              </div>
                            );
                          })()}

                          {pt.lyrics && (
                            <div className="max-h-24 overflow-y-auto rounded-xl border border-white/[0.07] bg-black/25 p-2.5 text-[11px] leading-relaxed text-neutral-300">
                              {pt.lyrics.slice(0, 320)}
                              {pt.lyrics.length > 320 ? '...' : ''}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <ArtistRoadmapCard
              darkMode={darkMode}
              lang={lang}
              hasProfile={Boolean(myProfile.displayName.trim() && myProfile.bio.trim())}
              uploadedCount={studioStats.myTracks.length}
              approvedCount={
                studioStats.myTracks.filter((t) => (t.moderationStatus ?? 'approved') === 'approved')
                  .length
              }
              hasReposted={Boolean(cloudUser && reposts.some((r) => r.uid === cloudUser.uid))}
              onOpenProfile={() => {
                if (cloudUser) setProfileOpen(true);
                else handleGoogleSignIn();
              }}
              onOpenUpload={() => setUploadOpen(true)}
              onOpenCollab={() => setCollabOpen(true)}
              onOpenOpenMic={() => setOpenMicOpen(true)}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className={`rounded-lg border p-4 ${cardCls}`}>
                <div className="text-xs text-neutral-500">
                  {lang === 'en' ? 'Total Plays' : 'Toplam Dinlenme'}
                </div>
                <div className="mt-1 text-xl font-bold tabular-nums">
                  {studioStats.totalPlays.toLocaleString('tr-TR')}
                </div>
              </div>
              <div className={`rounded-lg border p-4 ${cardCls}`}>
                <div className="text-xs text-neutral-500">
                  {lang === 'en' ? 'Total Likes' : 'Toplam Beğeni'}
                </div>
                <div className="mt-1 text-xl font-bold tabular-nums">
                  {studioStats.totalLikes.toLocaleString('tr-TR')}
                </div>
              </div>
              <div className={`rounded-lg border p-4 ${cardCls}`}>
                <div className="text-xs text-neutral-500">
                  {lang === 'en' ? 'My Uploaded Tracks' : 'Yüklenen Parçalarım'}
                </div>
                <div className="mt-1 text-xl font-bold tabular-nums">
                  {studioStats.myTracks.length}
                </div>
              </div>
            </div>

            <StudioTools darkMode={darkMode} lang={lang} />

            <div className={`rounded-lg border p-4 ${cardCls}`}>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold">
                  {lang === 'en' ? 'Plays & Engagement Chart' : 'Dinlenme & Etkileşim Grafiği'}
                </h2>
                <span className="text-[11px] text-neutral-500">
                  {lang === 'en' ? 'Top 6 most played tracks' : 'En çok dinlenen 6 parça'}
                </span>
              </div>
              <div className="space-y-3">
                {(() => {
                  const top = [...approvedTracks].sort((a, b) => b.plays - a.plays).slice(0, 6);
                  const maxPlays = Math.max(1, ...top.map((t) => t.plays));
                  return top.map((t) => {
                    const pct = Math.max(6, Math.round((t.plays / maxPlays) * 100));
                    const rate = t.plays > 0 ? ((t.likes / t.plays) * 100).toFixed(1) : '0.0';
                    return (
                      <div key={t.id} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="truncate font-medium">
                            {t.title} <span className="text-neutral-500">· {t.artist}</span>
                          </span>
                          <span className="shrink-0 tabular-nums text-neutral-500">
                            {t.plays.toLocaleString('tr-TR')} {lang === 'en' ? 'plays' : 'dinlenme'} ·{' '}
                            {lang === 'en' ? `${rate}% likes` : `%${rate} beğeni`}
                          </span>
                        </div>
                        <div className={`h-2 w-full overflow-hidden rounded-full ${darkMode ? 'bg-neutral-800' : 'bg-neutral-200'}`}>
                          <div
                            className="h-full rounded-full bg-[#ff5500] transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>

            <div className={`rounded-lg border p-4 ${cardCls}`}>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold">
                  {lang === 'en' ? 'Your Published Tracks' : 'Yayınladığın Parçalar'}
                </h2>
                <button
                  type="button"
                  onClick={() => setUploadOpen(true)}
                  className="cursor-pointer rounded bg-[#ff5500] px-3 py-1 text-xs font-medium text-white"
                >
                  {lang === 'en' ? 'Upload New' : 'Yeni Yükle'}
                </button>
              </div>
              {studioStats.myTracks.length === 0 ? (
                <p className="text-xs text-neutral-500">
                  {lang === 'en'
                    ? 'No uploaded tracks yet. Share your first song to be heard!'
                    : 'Henüz yüklenmiş parçan yok. Sesini duyurmak için ilk şarkını hemen yükle!'}
                </p>
              ) : (
                <div className="space-y-2">
                  {studioStats.myTracks.map((t) => (
                    <div
                      key={t.id}
                      className={`flex items-center justify-between rounded border px-3 py-2 text-sm ${borderCls}`}
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">{t.title}</span>
                          {(t.moderationStatus ?? 'approved') === 'approved' && (
                            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                              ✓ Yayında
                            </span>
                          )}
                          {t.moderationStatus === 'pending' && (
                            <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                              ⏳ İnceleme Bekliyor
                            </span>
                          )}
                          {t.moderationStatus === 'rejected' && (
                            <span className="rounded-full border border-red-500/35 bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-400">
                              ✕ Reddedildi
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-neutral-500">
                          {t.artist} · {t.plays} dinlenme · {t.likes} beğeni
                        </div>
                        {t.moderationStatus === 'rejected' && t.moderationReason && (
                          <div className="mt-0.5 text-[11px] text-red-400">
                            Sebep: {t.moderationReason}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingTrack(t)}
                          aria-label="Parçayı düzenle"
                          className="cursor-pointer p-1.5 text-neutral-500 hover:text-[#ff5500]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTrack(t)}
                          aria-label="Parçayı sil"
                          className="cursor-pointer p-1.5 text-neutral-500 hover:text-red-500"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
        </main>
      </div>

      <ArtistSetupModal
        isOpen={artistSetupOpen}
        darkMode={darkMode}
        lang={lang}
        defaultName={myProfile.displayName || cloudUser?.displayName || ''}
        initialRole={pendingUploadAfterSetup ? 'artist' : myProfile.accountRole || 'listener'}
        onSave={(displayName, bio, accountRole) => {
          updateMyProfile({ displayName, bio, accountRole }, cloudUser?.uid);
          try {
            window.localStorage.setItem('ozsound-artist-setup-done', '1');
          } catch {
            // Sessizce geç
          }
          setArtistSetupOpen(false);
          if (pendingUploadAfterSetup && accountRole === 'artist') {
            setPendingUploadAfterSetup(false);
            setUploadOpen(true);
          } else {
            setPendingUploadAfterSetup(false);
          }
        }}
        onClose={() => {
          setArtistSetupOpen(false);
          setPendingUploadAfterSetup(false);
        }}
      />

      <UploadTrackModal
        isOpen={uploadOpen && !isListener}
        darkMode={darkMode}
        lang={lang}
        artistName={myProfile.displayName || cloudUser?.displayName || (lang === 'en' ? 'Independent Artist' : 'Bağımsız Sanatçı')}
        onClose={() => setUploadOpen(false)}
        onPublished={async (track, onStatus, options) => {
          const initialStatus: 'approved' | 'pending' = isAdmin ? 'approved' : 'pending';
          let finalTrack: Track = { ...track, moderationStatus: initialStatus };
          let aiFailed = false;
          if (cloudUser) {
            onStatus('Ses dosyası buluta hazırlanıyor...');
            const blob = await getAudioBlob(track.id).catch(() => null);
            const pre = await uploadCommunityAudioChunks(track.id, blob);
            finalTrack = {
              ...finalTrack,
              hasCloudAudio: pre.hasCloudAudio,
              ownerUid: cloudUser.uid,
              moderationStatus: initialStatus,
            };

            const hasManualLyrics = Boolean(track.lyrics && track.lyrics.trim());
            const wantsAiSync = Boolean(options?.useAiSync);
            if (
              wantsAiSync &&
              pre.hasCloudAudio &&
              hasManualLyrics &&
              !hasTimedLyrics(track.lyrics, track.durationSec)
            ) {
              onStatus('Yapay Zeka yazdığın sözleri saniyeliyor (~5 sn)...');
              try {
                const syncedLrc = await requestGeminiLyricSync(
                  track.id,
                  track.lyrics,
                  track.durationSec
                );
                if (syncedLrc.trim()) {
                  finalTrack = { ...finalTrack, lyrics: syncedLrc };
                }
              } catch {
                aiFailed = true;
              }
              autoSyncedLyricIdsRef.current.add(track.id);
            }

            onStatus(isAdmin ? 'Parça yayınlanıyor...' : 'Parça incelemeye gönderiliyor...');
            await publishCommunityTrack(finalTrack, null, pre);
          }
          setCurrentTime(0);
          publishTrack(finalTrack);
          if (!isAdmin) {
            showToast(
              'success',
              `"${finalTrack.title}" incelemeye gönderildi! Telif ve kalite onayından sonra herkese açık yayınlanacak.`
            );
          } else if (aiFailed) {
            showToast(
              'success',
              `"${finalTrack.title}" yayınlandı! AI saniyeleyemedi — Elle İnce Ayar ile kolayca saniyeleyebilirsin.`
            );
          } else {
            showToast('success', `"${finalTrack.title}" başarıyla yayınlandı!`);
          }
        }}
      />

      <NowPlayingModal
        isOpen={nowPlayingOpen}
        darkMode={darkMode}
        lang={lang}
        track={activeTrack}
        isPlaying={isPlaying}
        currentTime={currentTime}
        spatialMode={spatialMode}
        loopA={loopA}
        loopB={loopB}
        onSetLoopA={() => {
          const sec = Math.floor(currentTime);
          setLoopA(sec);
          if (loopB !== null && loopB <= sec) setLoopB(null);
        }}
        onSetLoopB={() => {
          const sec = Math.floor(currentTime);
          if (loopA !== null && sec > loopA) setLoopB(sec);
        }}
        onClearLoop={() => {
          setLoopA(null);
          setLoopB(null);
        }}
        onClose={() => setNowPlayingOpen(false)}
        onTogglePlay={togglePlayPause}
        onPrev={handlePrevTrack}
        onNext={handleNextTrack}
        onSeek={handleSeek}
        onToggleLike={toggleLike}
        onSpatialModeChange={setSpatialMode}
        onOpenStoryShare={(t) => setStoryTrack(t)}
        onSaveSyncedLyrics={(trackId, syncedLyrics) => {
          updateTrack(trackId, { lyrics: syncedLyrics });
          if (cloudUser) {
            updateCommunityTrack(trackId, { lyrics: syncedLyrics }).catch(() => {});
          }
        }}
        onAddReaction={addReaction}
        isAutoSyncingLyrics={Boolean(activeTrack && syncingLyricTrackId === activeTrack.id)}
        analyser={spatialNodesRef.current?.analyser || null}
        karaokeMode={karaokeMode}
        onToggleKaraoke={() => setKaraokeMode((v) => !v)}
        onOpenCarMode={() => {
          setNowPlayingOpen(false);
          setCarModeOpen(true);
        }}
      />

      <CarModeModal
        isOpen={carModeOpen}
        lang={lang}
        track={activeTrack}
        isPlaying={isPlaying}
        currentTime={currentTime}
        onClose={() => setCarModeOpen(false)}
        onTogglePlay={togglePlayPause}
        onPrev={handlePrevTrack}
        onNext={handleNextTrack}
        onSeek={handleSeek}
        onToggleLike={toggleLike}
      />

      <StoryShareModal
        track={storyTrack}
        darkMode={darkMode}
        onClose={() => setStoryTrack(null)}
      />

      <UserProfileModal
        isOpen={profileOpen}
        darkMode={darkMode}
        lang={lang}
        user={cloudUser}
        profile={myProfile}
        stats={(() => {
          const sample =
            recentlyPlayedIds.length > 0
              ? recentlyPlayedIds
                  .map((id) => tracks.find((t) => t.id === id))
                  .filter((t): t is Track => Boolean(t))
              : tracks.filter((t) => t.likedByMe).length > 0
                ? tracks.filter((t) => t.likedByMe)
                : tracks.slice(0, 3);
          const genreCount: Record<string, number> = {};
          const artistCount: Record<string, number> = {};
          let totalSec = 0;
          for (const t of sample) {
            genreCount[t.genre] = (genreCount[t.genre] || 0) + 1;
            artistCount[t.artist] = (artistCount[t.artist] || 0) + 1;
            totalSec += t.durationSec;
          }
          const topGenre =
            Object.entries(genreCount).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Indie / Alternatif';
          const topArtist =
            Object.entries(artistCount).sort((a, b) => b[1] - a[1])[0]?.[0] || 'SoundHelix';
          return {
            uploadedCount: studioStats.myTracks.length,
            likedCount: likedTrackIds.length,
            followingCount: followedArtists.length,
            playlistCount: playlists.length,
            topGenre,
            topArtist,
            listeningMinutes: Math.max(1, Math.round(totalSec / 60)),
          };
        })()}
        onSave={(patch) => updateMyProfile(patch, cloudUser?.uid)}
        onClose={() => setProfileOpen(false)}
      />

      <EditTrackModal
        track={editingTrack}
        darkMode={darkMode}
        onClose={() => setEditingTrack(null)}
        onSave={(id, patch) => {
          updateTrack(id, patch);
          if (cloudUser) {
            updateCommunityTrack(id, patch).catch(() => {});
          }
        }}
      />

      <QrShareModal
        target={qrTarget}
        darkMode={darkMode}
        onClose={() => setQrTarget(null)}
      />

      <OpenMicModal
        isOpen={openMicOpen}
        darkMode={darkMode}
        lang={lang}
        canSubmit={!isListener}
        tracks={approvedTracks}
        repostCounts={reposts.reduce<Record<string, number>>((acc, rp) => {
          acc[rp.trackId] = (acc[rp.trackId] || 0) + 1;
          return acc;
        }, {})}
        onPlayTrack={handleTrackPlayClick}
        onJoinChallenge={() => {
          setOpenMicOpen(false);
          if (!cloudUser) {
            setPendingUploadAfterSetup(true);
            handleGoogleSignIn();
            return;
          }
          setUploadOpen(true);
        }}
        onClose={() => setOpenMicOpen(false)}
      />

      <CollabBoardModal
        isOpen={collabOpen && !isListener}
        darkMode={darkMode}
        lang={lang}
        posts={collabPosts}
        currentUserUid={cloudUser?.uid}
        currentUserName={myProfile.displayName || cloudUser?.displayName || undefined}
        onCreatePost={async (post) => {
          await createCollabPost(post);
        }}
        onDeletePost={async (id) => {
          await deleteCollabPost(id);
        }}
        onClose={() => setCollabOpen(false)}
      />

      <WelcomeIntroModal
        isOpen={introOpen}
        darkMode={darkMode}
        lang={lang}
        onFinish={() => {
          try {
            window.localStorage.setItem('ozsound-intro-seen-v1', '1');
          } catch {
            // Sessizce geç
          }
          setIntroOpen(false);
        }}
      />

      <ListeningRoomModal
        isOpen={roomModalOpen}
        darkMode={darkMode}
        lang={lang}
        room={activeRoom}
        currentUserUid={cloudUser?.uid}
        activeTrack={activeTrack}
        currentTime={currentTime}
        isPlaying={isPlaying}
        onCreateRoom={async () => {
          const track = activeTrack || approvedTracks[0];
          if (!track) return;
          const code = `OZ-${1000 + Math.floor(Math.random() * 9000)}`;
          await createOrUpdateListeningRoom({
            code,
            hostName: myProfile.displayName || cloudUser?.displayName || 'Bağımsız Sanatçı',
            trackId: track.id,
            trackTitle: track.title,
            trackArtist: track.artist,
            isPlaying,
            positionSec: Math.floor(currentTime),
          });
          setActiveRoomCode(code);
        }}
        onJoinRoom={async (code) => {
          const exists = await checkListeningRoomExists(code);
          if (!exists) return false;
          setActiveRoomCode(code);
          return true;
        }}
        onLeaveRoom={() => setActiveRoomCode(null)}
        onSyncNow={async () => {
          if (!activeRoomCode || !activeTrack) return;
          await createOrUpdateListeningRoom({
            code: activeRoomCode,
            hostName: myProfile.displayName || cloudUser?.displayName || 'Bağımsız Sanatçı',
            trackId: activeTrack.id,
            trackTitle: activeTrack.title,
            trackArtist: activeTrack.artist,
            isPlaying,
            positionSec: Math.floor(currentTime),
          });
        }}
        onSendMessage={async (text) => {
          if (!activeRoomCode) return;
          await sendListeningRoomMessage(
            activeRoomCode,
            myProfile.displayName || cloudUser?.displayName || 'Dinleyici',
            text
          );
        }}
        onClose={() => setRoomModalOpen(false)}
      />

      <DirectMessagesModal
        isOpen={dmModalOpen}
        darkMode={darkMode}
        lang={lang}
        currentUserUid={cloudUser?.uid}
        currentUserName={myProfile.displayName || cloudUser?.displayName || 'Dinleyici'}
        currentUserAvatar={myProfile.avatarDataUrl || cloudUser?.photoURL || undefined}
        mutualProfiles={mutualProfiles}
        allProfiles={publicProfiles}
        threads={directChats}
        tracks={approvedTracks}
        activeTrack={activeTrack}
        initialPeerUid={dmInitialPeerUid}
        onPlayTrack={(trackId) => {
          const found = approvedTracks.find((tr) => tr.id === trackId);
          if (found) {
            handleTrackPlayClick(found);
            showToast(
              'success',
              lang === 'en' ? `Playing: ${found.title}` : `Çalınıyor: ${found.title}`
            );
          } else {
            showToast(
              'error',
              lang === 'en' ? 'Track not found.' : 'Parça bulunamadı.'
            );
          }
        }}
        onStartListenTogether={async () => {
          const track = activeTrack || approvedTracks[0];
          if (!track || !cloudUser) return null;
          const code = activeRoomCode || `OZ-${1000 + Math.floor(Math.random() * 9000)}`;
          await createOrUpdateListeningRoom({
            code,
            hostName: myProfile.displayName || cloudUser.displayName || 'Dinleyici',
            trackId: track.id,
            trackTitle: track.title,
            trackArtist: track.artist,
            isPlaying,
            positionSec: Math.floor(currentTime),
          });
          setActiveRoomCode(code);
          return {
            roomCode: code,
            trackTitle: track.title,
            trackArtist: track.artist,
          };
        }}
        onJoinListeningRoom={async (code) => {
          const exists = await checkListeningRoomExists(code);
          if (!exists) return false;
          setActiveRoomCode(code);
          setRoomModalOpen(true);
          return true;
        }}
        onClose={() => setDmModalOpen(false)}
      />

      {/* iOS, Windows & Android Ana Ekrana Ekle Rehber Penceresi */}
      {installGuideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Ana Ekrana Ekle"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={() => setInstallGuideOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md overflow-hidden rounded-3xl border shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-2xl ${
              darkMode
                ? 'border-white/12 bg-[#121216]/95 text-neutral-100'
                : 'border-neutral-200 bg-white/95 text-neutral-900'
            }`}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ff5500]/15 text-[#ff5500]">
                  <Download className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold tracking-tight">
                    {lang === 'en' ? 'Add OzSound to Home Screen' : 'OzSound’u Ana Ekrana Ekle'}
                  </h3>
                  <p className="text-[11px] text-neutral-400">
                    iOS · Windows / PC · Android
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInstallGuideOpen(false)}
                aria-label="Kapat"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-neutral-300 hover:border-[#ff5500]/60 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 p-6 text-xs">
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                <div className="mb-1 font-bold text-[#ff5500]">iPhone / iPad (iOS Safari)</div>
                <p className="leading-relaxed text-neutral-300">
                  1. Alt menüdeki <strong>Paylaş</strong> simgesine dokun.
                  <br />
                  2. Aşağı kaydırıp <strong>“Ana Ekrana Ekle”</strong> seçeneğine dokun.
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                <div className="mb-1 font-bold text-[#ff5500]">Windows / PC (Chrome &amp; Edge)</div>
                <p className="leading-relaxed text-neutral-300">
                  1. Adres çubuğunun sağındaki <strong>Uygulamayı Yükle</strong> simgesine tıkla (veya sağ üst <strong>⋮</strong> menü → <strong>Kaydet ve paylaş → Uygulama olarak yükle</strong>).
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                <div className="mb-1 font-bold text-[#ff5500]">Android (Chrome veya APK)</div>
                <p className="leading-relaxed text-neutral-300">
                  Tarayıcı sağ üst <strong>⋮</strong> menüsünden <strong>“Ana ekrana ekle”</strong>ye dokun veya doğrudan Android uygulamasını indir:
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <a
                    href="https://appgallery.huawei.com/app/C120347053"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-1.5 text-[11px] font-bold text-white shadow-[0_4px_16px_rgba(225,29,72,0.4)] hover:brightness-110"
                  >
                    <Download className="h-3.5 w-3.5" /> Huawei AppGallery
                  </a>
                  <a
                    href="https://github.com/osmanuguz/OzSound_Mobile/releases/latest/download/OzSound-v1.5.0-release.apk"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#ff5500] px-4 py-1.5 text-[11px] font-bold text-white shadow-[0_4px_16px_rgba(255,85,0,0.4)] hover:brightness-110"
                  >
                    <Smartphone className="h-3.5 w-3.5" /> Android APK İndir
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Şeffaf Cam Silme Onay Penceresi */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Parçayı Sil"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={() => {
            if (!deletingTrack) setDeleteTarget(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-sm rounded-3xl border p-6 shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-2xl ${
              darkMode
                ? 'border-white/12 bg-[#121216]/95 text-neutral-100'
                : 'border-neutral-200 bg-white/95 text-neutral-900'
            }`}
          >
            <div className="mb-3 flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-red-500/15 text-red-400">
                <Trash2 className="h-4 w-4" />
              </span>
              <h3 className="text-base font-extrabold tracking-tight">
                {lang === 'en' ? 'Delete Track' : 'Parçayı Sil'}
              </h3>
            </div>
            <p className="mb-5 text-xs leading-relaxed text-neutral-400">
              {lang === 'en'
                ? `Are you sure you want to permanently delete "${deleteTarget.title}"?`
                : `"${deleteTarget.title}" parçasını kalıcı olarak silmek istediğine emin misin?`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={deletingTrack}
                onClick={() => setDeleteTarget(null)}
                className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition disabled:opacity-40 ${
                  darkMode
                    ? 'border-white/12 bg-white/[0.05] text-neutral-300 hover:bg-white/[0.1]'
                    : 'border-neutral-300 bg-neutral-100 text-neutral-700'
                }`}
              >
                {lang === 'en' ? 'Cancel' : 'Vazgeç'}
              </button>
              <button
                type="button"
                disabled={deletingTrack}
                onClick={confirmDeleteTrack}
                className="cursor-pointer rounded-full bg-red-600 px-5 py-2 text-xs font-bold text-white shadow-[0_4px_18px_rgba(220,38,38,0.45)] transition hover:bg-red-500 disabled:opacity-50"
              >
                {deletingTrack
                  ? lang === 'en'
                    ? 'Deleting...'
                    : 'Siliniyor...'
                  : lang === 'en'
                    ? 'Delete'
                    : 'Evet, Sil'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Çalma Listesi Silme Onay Modalı (Buzlu Cam) */}
      {deletePlaylistTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'en' ? 'Delete Playlist' : 'Çalma Listesini Sil'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={() => setDeletePlaylistTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-sm rounded-3xl border p-6 shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-2xl ${
              darkMode
                ? 'border-white/12 bg-[#121216]/95 text-neutral-100'
                : 'border-neutral-200 bg-white/95 text-neutral-900'
            }`}
          >
            <div className="mb-3 flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-red-500/15 text-red-400">
                <Trash2 className="h-4 w-4" />
              </span>
              <h3 className="text-base font-extrabold tracking-tight">
                {lang === 'en' ? 'Delete Playlist' : 'Çalma Listesini Sil'}
              </h3>
            </div>
            <p className="mb-5 text-xs leading-relaxed text-neutral-400">
              {lang === 'en'
                ? `Are you sure you want to delete "${deletePlaylistTarget.name}"?`
                : `"${deletePlaylistTarget.name}" çalma listesini silmek istediğine emin misin?`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletePlaylistTarget(null)}
                className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition ${
                  darkMode
                    ? 'border-white/12 bg-white/[0.05] text-neutral-300 hover:bg-white/[0.1]'
                    : 'border-neutral-300 bg-neutral-100 text-neutral-700'
                }`}
              >
                {lang === 'en' ? 'Cancel' : 'Vazgeç'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = deletePlaylistTarget;
                  deletePlaylist(target.id);
                  setDeletePlaylistTarget(null);
                  showToast('success', `"${target.name}" çalma listesi silindi.`);
                }}
                className="cursor-pointer rounded-full bg-red-600 px-5 py-2 text-xs font-bold text-white shadow-[0_4px_18px_rgba(220,38,38,0.45)] transition hover:bg-red-500"
              >
                {lang === 'en' ? 'Delete' : 'Evet, Sil'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tekrar Paylaş (Repost / Söz Paylaşımı) Modalı */}
      {repostTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'en' ? 'Repost Track' : 'Şarkıyı Tekrar Paylaş'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={() => {
            if (!reposting) setRepostTarget(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md rounded-3xl border p-6 shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-2xl ${
              darkMode
                ? 'border-white/12 bg-[#121216]/95 text-neutral-100'
                : 'border-neutral-200 bg-white/95 text-neutral-900'
            }`}
          >
            <div className="mb-3 flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ff5500]/15 text-[#ff5500]">
                <Repeat2 className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-extrabold tracking-tight">
                  {lang === 'en' ? 'Repost to Your Followers' : 'Takipçilerinle Tekrar Paylaş'}
                </h3>
                <p className="text-[11px] text-neutral-400">
                  {repostTarget.title} — {repostTarget.artist}
                </p>
              </div>
            </div>

            <label className="mb-1.5 block text-[11px] font-medium text-neutral-400">
              {lang === 'en'
                ? 'Add a favorite lyric line or note (optional)'
                : 'Sevdiğin bir söz satırı veya not ekle (isteğe bağlı)'}
            </label>
            <textarea
              rows={3}
              maxLength={220}
              value={repostNote}
              onChange={(e) => setRepostNote(e.target.value)}
              placeholder={
                lang === 'en'
                  ? 'e.g. "This chorus hits different at night..."'
                  : 'Örn: "Bu nakarat gece sürüşünde harika gidiyor..."'
              }
              className={`mb-4 w-full rounded-2xl border px-3.5 py-2.5 text-xs focus:border-[#ff5500] focus:outline-none ${
                darkMode
                  ? 'border-white/10 bg-white/[0.05] text-neutral-100 placeholder:text-neutral-500'
                  : 'border-neutral-300 bg-neutral-50 text-neutral-900 placeholder:text-neutral-400'
              }`}
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={reposting}
                onClick={() => setRepostTarget(null)}
                className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition ${
                  darkMode
                    ? 'border-white/12 bg-white/[0.05] text-neutral-300 hover:bg-white/[0.1]'
                    : 'border-neutral-300 bg-neutral-100 text-neutral-700'
                }`}
              >
                {lang === 'en' ? 'Cancel' : 'Vazgeç'}
              </button>
              <button
                type="button"
                disabled={reposting}
                onClick={async () => {
                  setReposting(true);
                  try {
                    await publishCommunityRepost({
                      trackId: repostTarget.id,
                      authorName:
                        myProfile.displayName || cloudUser?.displayName || 'Sanatçı',
                      authorAvatar: myProfile.avatarDataUrl,
                      note: repostNote,
                    });
                    showToast(
                      'success',
                      lang === 'en'
                        ? `"${repostTarget.title}" reposted to your followers!`
                        : `"${repostTarget.title}" takipçilerinle tekrar paylaşıldı!`
                    );
                    setRepostTarget(null);
                    setRepostNote('');
                  } catch (err) {
                    showToast(
                      'error',
                      err instanceof Error
                        ? err.message
                        : lang === 'en'
                          ? 'Repost failed.'
                          : 'Tekrar paylaşım yapılamadı.'
                    );
                  } finally {
                    setReposting(false);
                  }
                }}
                className="cursor-pointer rounded-full bg-[#ff5500] px-5 py-2 text-xs font-bold text-white shadow-[0_4px_18px_rgba(255,85,0,0.45)] transition hover:brightness-110 disabled:opacity-50"
              >
                {reposting
                  ? lang === 'en'
                    ? 'Sharing...'
                    : 'Paylaşılıyor...'
                  : lang === 'en'
                    ? 'Repost Now'
                    : 'Tekrar Paylaş'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Yüzen Bildirim (Toast) */}
      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+4.5rem)] z-[60] flex justify-center px-4">
          <div
            className={`pointer-events-auto flex items-center gap-2.5 rounded-full border px-4 py-2.5 text-xs font-semibold shadow-[0_14px_40px_rgba(0,0,0,0.65)] backdrop-blur-2xl ${
              toast.type === 'success'
                ? 'border-emerald-500/40 bg-[#0d1a14]/92 text-emerald-300'
                : 'border-red-500/40 bg-[#1e0d0d]/92 text-red-300'
            }`}
          >
            {toast.type === 'success' ? (
              <Check className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <X className="h-4 w-4 shrink-0 text-red-400" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <PlayerBar
        track={activeTrack}
        isPlaying={isPlaying}
        shuffle={shuffle}
        repeatOne={repeatOne}
        radioMode={radioMode}
        darkMode={darkMode}
        lang={lang}
        currentTime={currentTime}
        duration={actualAudioDuration || activeTrack?.durationSec || 180}
        volume={volume}
        spatialMode={spatialMode}
        playbackRate={playbackRate}
        sleepMinutesLeft={sleepMinutesLeft}
        onTogglePlay={togglePlayPause}
        onToggleShuffle={toggleShuffle}
        onToggleRepeatOne={toggleRepeatOne}
        onToggleRadioMode={toggleRadioMode}
        onPrev={handlePrevTrack}
        onNext={handleNextTrack}
        onSeek={handleSeek}
        onVolumeChange={setVolume}
        onSpatialModeChange={setSpatialMode}
        onPlaybackRateChange={setPlaybackRate}
        onSleepTimerChange={setSleepMinutesLeft}
        onToggleLike={toggleLike}
        onOpenNowPlaying={() => setNowPlayingOpen(true)}
        onOpenCarMode={() => setCarModeOpen(true)}
      />
    </div>
  );
}
