import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BarChart3,
  Bell,
  CalendarClock,
  Check,
  Cloud,
  Code2,
  Compass,
  Clock,
  Disc,
  Download,
  ExternalLink,
  EyeOff,
  Film,
  Flame,
  Gift,
  Handshake,
  Headphones,
  Heart,
  HelpCircle,
  Instagram,
  ListMusic,
  ListOrdered,
  ListPlus,
  Lock,
  LogIn,
  LogOut,
  Maximize2,
  MessageCircle,
  MessageSquare,
  Moon,
  MoreHorizontal,
  Palette,
  PanelRightOpen,
  Pause,
  Pencil,
  PictureInPicture2,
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
  Swords,
  Timer,
  Trash2,
  TrendingUp,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { formatTime, useMusicStore } from './store/useMusicStore';
import { UI_STRINGS, type AppLang } from './lib/i18n';
import { SynthTrackPlayer } from './lib/audioEngine';
import { deleteAudioBlob, getAudioBlob, saveAudioBlob } from './lib/audioDb';
import { hasTimedLyrics, requestGeminiLyricSync } from './lib/lyricSync';
import { getActiveLyricIndex, parseTimedLyricsWithInterludes } from './lib/timedLyrics';
import { CATALOG_ARTIST_PROFILES, VERIFIED_CATALOG_ARTISTS } from './data/catalogTracks';
import {
  buildShareTrackUrl,
  checkListeningRoomExists,
  createCollabPost,
  createOrUpdateListeningRoom,
  deleteArtistBroadcast,
  deleteCollabPost,
  deleteCommunityRepost,
  deleteCommunityTrack,
  deleteMyAccount,
  fetchCommunityAudio,
  fetchCommunityTrackById,
  getCurrentIdToken,
  incrementCommunityPlayCount,
  isAdminEmail,
  moderateCommunityTrack,
  normalizeArtistKey,
  publishArtistBroadcast,
  publishCommunityComment,
  publishCommunityRepost,
  publishCommunityTrack,
  publishPublicProfile,
  publishVerifiedArtist,
  removeListeningRoomSuggestion,
  saveCloudLibrary,
  sendListeningRoomMessage,
  sendListeningRoomReaction,
  signInWithGoogle,
  signOutUser,
  subscribeArtistBroadcasts,
  subscribeAuth,
  subscribeCloudFollowerCounts,
  subscribeCloudLibrary,
  subscribeCollabPosts,
  subscribeCommunityComments,
  subscribeCommunityReposts,
  subscribeCommunityTracks,
  subscribeDirectChats,
  subscribeListeningRoom,
  subscribePreSaves,
  subscribePublicProfiles,
  subscribeVerifiedArtists,
  suggestTrackToListeningRoom,
  toggleCloudArtistFollow,
  togglePreSave,
  updateCommunityTrack,
  uploadCommunityAudioChunks,
  voteListeningRoomSuggestion,
  type CloudArtistBroadcast,
  type CloudFollowEvent,
  type CloudPreSave,
  type CloudRepost,
  type DirectChatThread,
  type PublicAccountProfile,
} from './lib/cloudSync';
import { WaveformBars } from './components/WaveformBars';
import type { CollabPost } from './components/CollabBoardModal';
import type { ListeningRoomState } from './components/ListeningRoomModal';
import { buildTasteProfile, computeTasteMatch } from './lib/tasteMatch';
import { WelcomeIntroModal } from './components/WelcomeIntroModal';
import { ArtistSetupModal } from './components/ArtistSetupModal';
import { PlayerBar, type SpatialMode } from './components/PlayerBar';
import { VerifiedBadge } from './components/VerifiedBadge';
import type {
  AccentTheme,
  AudioFxPreset,
  DigitalCassette,
  DiscoveryStreakState,
  EarlyDiscovererBadge,
  TimeCapsuleEntry,
  Track,
} from './types/music';

const UploadTrackModal = lazy(() =>
  import('./components/UploadTrackModal').then((m) => ({ default: m.UploadTrackModal }))
);
const NowPlayingModal = lazy(() =>
  import('./components/NowPlayingModal').then((m) => ({ default: m.NowPlayingModal }))
);
const ArtistProfilePanel = lazy(() =>
  import('./components/ArtistProfilePanel').then((m) => ({ default: m.ArtistProfilePanel }))
);
const StoryShareModal = lazy(() =>
  import('./components/StoryShareModal').then((m) => ({ default: m.StoryShareModal }))
);
const UserProfileModal = lazy(() =>
  import('./components/UserProfileModal').then((m) => ({ default: m.UserProfileModal }))
);
const EditTrackModal = lazy(() =>
  import('./components/EditTrackModal').then((m) => ({ default: m.EditTrackModal }))
);
const QrShareModal = lazy(() =>
  import('./components/QrShareModal').then((m) => ({ default: m.QrShareModal }))
);
const CarModeModal = lazy(() =>
  import('./components/CarModeModal').then((m) => ({ default: m.CarModeModal }))
);
const CollabBoardModal = lazy(() =>
  import('./components/CollabBoardModal').then((m) => ({ default: m.CollabBoardModal }))
);
const ListeningRoomModal = lazy(() =>
  import('./components/ListeningRoomModal').then((m) => ({ default: m.ListeningRoomModal }))
);
const DirectMessagesModal = lazy(() =>
  import('./components/DirectMessagesModal').then((m) => ({ default: m.DirectMessagesModal }))
);
const ChartsPanel = lazy(() =>
  import('./components/ChartsPanel').then((m) => ({ default: m.ChartsPanel }))
);
const StudioTools = lazy(() =>
  import('./components/StudioTools').then((m) => ({ default: m.StudioTools }))
);
const OpenMicModal = lazy(() =>
  import('./components/OpenMicModal').then((m) => ({ default: m.OpenMicModal }))
);
const TrackDetailView = lazy(() =>
  import('./components/TrackDetailView').then((m) => ({ default: m.TrackDetailView }))
);
const ReelsView = lazy(() =>
  import('./components/ReelsView').then((m) => ({ default: m.ReelsView }))
);
const ArtistRoadmapCard = lazy(() =>
  import('./components/ArtistRoadmapCard').then((m) => ({ default: m.ArtistRoadmapCard }))
);
const BattleArenaPage = lazy(() =>
  import('./components/BattleArenaPage').then((m) => ({ default: m.BattleArenaPage }))
);
const MusicQuizPage = lazy(() =>
  import('./components/MusicQuizPage').then((m) => ({ default: m.MusicQuizPage }))
);
const MusicDnaPage = lazy(() =>
  import('./components/MusicDnaPage').then((m) => ({ default: m.MusicDnaPage }))
);
const LyricPosterModal = lazy(() =>
  import('./components/LyricPosterModal').then((m) => ({ default: m.LyricPosterModal }))
);
const ReelsClipModal = lazy(() =>
  import('./components/ReelsClipModal').then((m) => ({ default: m.ReelsClipModal }))
);
const BlindDiscoveryPage = lazy(() =>
  import('./components/BlindDiscoveryPage').then((m) => ({ default: m.BlindDiscoveryPage }))
);
const BlendAndCassetteModal = lazy(() =>
  import('./components/BlendAndCassetteModal').then((m) => ({ default: m.BlendAndCassetteModal }))
);
const AmbiencePomodoroModal = lazy(() =>
  import('./components/AmbiencePomodoroModal').then((m) => ({ default: m.AmbiencePomodoroModal }))
);
const MoodRadioModal = lazy(() =>
  import('./components/MoodRadioModal').then((m) => ({ default: m.MoodRadioModal }))
);
const TimeCapsuleModal = lazy(() =>
  import('./components/TimeCapsuleModal').then((m) => ({ default: m.TimeCapsuleModal }))
);
const AdminPage = lazy(() =>
  import('./components/AdminPage').then((m) => ({ default: m.AdminPage }))
);

const ACCENT_STORAGE_KEY = 'ozsound-accent-theme-v1';
const CAPSULES_STORAGE_KEY = 'ozsound-time-capsules-v1';
const STREAK_STORAGE_KEY = 'ozsound-discovery-streak-v1';

const EARLY_BADGES_STORAGE_KEY = 'ozsound-early-badges-v1';

function createStudioReverbBuffer(ctx: AudioContext): AudioBuffer {
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.floor(sampleRate * 2.2);
  const buffer = ctx.createBuffer(2, length, sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const decay = Math.pow(1 - i / length, 2.6);
      data[i] = (Math.random() * 2 - 1) * decay * 0.45;
    }
  }
  return buffer;
}

function getFxAudioSettings(
  fx: AudioFxPreset,
  basePlaybackRate: number
): { rate: number; preservesPitch: boolean; reverbWet: number; reverbDry: number } {
  if (fx === 'slowed_reverb') {
    return { rate: 0.84, preservesPitch: false, reverbWet: 0.45, reverbDry: 0.82 };
  }
  if (fx === 'nightcore') {
    return { rate: 1.22, preservesPitch: false, reverbWet: 0.08, reverbDry: 1.0 };
  }
  if (fx === 'practice_75') {
    return { rate: 0.75, preservesPitch: true, reverbWet: 0, reverbDry: 1.0 };
  }
  return { rate: basePlaybackRate, preservesPitch: true, reverbWet: 0, reverbDry: 1.0 };
}

function applyPitchPreservation(audio: HTMLAudioElement, preserve: boolean) {
  const el = audio as HTMLAudioElement & {
    preservesPitch?: boolean;
    mozPreservesPitch?: boolean;
    webkitPreservesPitch?: boolean;
  };
  try {
    if ('preservesPitch' in el) el.preservesPitch = preserve;
    if ('mozPreservesPitch' in el) el.mozPreservesPitch = preserve;
    if ('webkitPreservesPitch' in el) el.webkitPreservesPitch = preserve;
  } catch {
    // ignore
  }
}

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

type NavTab =
  | 'kesfet'
  | 'reels'
  | 'trendler'
  | 'arena'
  | 'quiz'
  | 'dna'
  | 'blind'
  | 'mixtape'
  | 'kutuphane'
  | 'kuyruk'
  | 'listeler'
  | 'studyo'
  | 'album'
  | 'sanatci'
  | 'mesajlar'
  | 'yukle'
  | 'ayarlar'
  | 'admin';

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
    reorderUpNext,
    clearUpNext,
    toggleLike,
    toggleFollowArtist,
    addComment,
    deleteComment,
    togglePinComment,
    toggleCommentLike,
    addReaction,
    publishTrack,
    updateTrack,
    deleteTrack,
    createPlaylist,
    importCollaborativePlaylist,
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
  const [eqGains, setEqGains] = useState<number[]>([0, 0, 0, 0, 0]);
  const [activeEqPreset, setActiveEqPreset] = useState<string>('Düz');
  const [notifOpen, setNotifOpen] = useState(false);
  const [seenNotifCount, setSeenNotifCount] = useState(0);
  const [tab, setTab] = useState<NavTab>('kesfet');
  const previousTabRef = useRef<NavTab>('kesfet');
  const [libraryView, setLibraryView] = useState<'all' | 'liked'>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'plays' | 'likes'>('recent');
  const [onlyFollowing, setOnlyFollowing] = useState(false);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedArtist, setSelectedArtist] = useState<string | null>(null);
  const [selectedDetailTrackId, setSelectedDetailTrackId] = useState<string | null>(null);
  const [detailSubTab, setDetailSubTab] = useState<'lyrics' | 'comments' | 'tools'>('lyrics');
  const [artistSetupOpen, setArtistSetupOpen] = useState(false);
  const [pendingUploadAfterSetup, setPendingUploadAfterSetup] = useState(false);
  const [nowPlayingOpen, setNowPlayingOpen] = useState(false);
  const [karaokeMode, setKaraokeMode] = useState(false);
  const [carModeOpen, setCarModeOpen] = useState(false);
  const [collabOpen, setCollabOpen] = useState(false);
  const [openMicOpen, setOpenMicOpen] = useState(false);
  const [collabPosts, setCollabPosts] = useState<CollabPost[]>([]);
  const [roomModalOpen, setRoomModalOpen] = useState(false);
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
  const [lyricPosterTrack, setLyricPosterTrack] = useState<Track | null>(null);
  const [reelsClipTrack, setReelsClipTrack] = useState<Track | null>(null);
  const [ambienceOpen, setAmbienceOpen] = useState(false);
  const [moodRadioOpen, setMoodRadioOpen] = useState(false);
  const [timeCapsuleOpen, setTimeCapsuleOpen] = useState(false);
  const [pipOpen, setPipOpen] = useState(false);
  const [uploadDraftLyrics, setUploadDraftLyrics] = useState('');
  const [remixSourceTrack, setRemixSourceTrack] = useState<Track | null>(null);
  const [transposeSemitones, setTransposeSemitones] = useState(0);
  const [loudnessNormalize, setLoudnessNormalize] = useState(true);
  const [accentTheme, setAccentTheme] = useState<AccentTheme>(() => {
    try {
      const saved = window.localStorage.getItem(ACCENT_STORAGE_KEY) as AccentTheme | null;
      return saved && ['orange', 'gold', 'crimson', 'emerald', 'ice'].includes(saved) ? saved : 'orange';
    } catch {
      return 'orange';
    }
  });
  const [timeCapsules, setTimeCapsules] = useState<TimeCapsuleEntry[]>(() => {
    try {
      const raw = window.localStorage.getItem(CAPSULES_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? (parsed as TimeCapsuleEntry[]) : [];
    } catch {
      return [];
    }
  });
  const [discoveryStreak, setDiscoveryStreak] = useState<DiscoveryStreakState>(() => {
    const today = new Date().toISOString().slice(0, 10);
    try {
      const raw = window.localStorage.getItem(STREAK_STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw) as DiscoveryStreakState;
        if (p && typeof p.currentStreak === 'number') {
          return p.todayDate === today ? p : { ...p, todayDate: today, todayArtists: [] };
        }
      }
    } catch {
      // ignore
    }
    return { currentStreak: 0, bestStreak: 0, todayDate: today, todayArtists: [], totalDiscoveredArtists: 0, xp: 0 };
  });
  const [sharedCassette, setSharedCassette] = useState<DigitalCassette | null>(() => {
    try {
      const param = new URLSearchParams(window.location.search).get('mixtape');
      if (!param) return null;
      const obj = JSON.parse(decodeURIComponent(escape(atob(param))));
      if (obj && Array.isArray(obj.ids)) {
        return {
          id: `shared-${Date.now()}`,
          title: String(obj.t || 'OzSound Mixtape'),
          fromName: String(obj.f || 'OzSound'),
          note: String(obj.n || ''),
          shellColor: (['obsidian', 'orange', 'crimson', 'emerald', 'gold'].includes(obj.c) ? obj.c : 'obsidian') as DigitalCassette['shellColor'],
          trackIds: obj.ids.map(String),
          createdAtMs: Date.now(),
        };
      }
    } catch {
      // ignore
    }
    return null;
  });
  const [preSaves, setPreSaves] = useState<CloudPreSave[]>([]);
  const [artistBroadcasts, setArtistBroadcasts] = useState<CloudArtistBroadcast[]>([]);
  const [nowTickMs, setNowTickMs] = useState<number>(() => Date.now());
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
  const [audioFxPreset, setAudioFxPreset] = useState<AudioFxPreset>('normal');
  const [playbackRate, setPlaybackRate] = useState(1);
  const [sleepMinutesLeft, setSleepMinutesLeft] = useState<number | null>(null);
  const [loopA, setLoopA] = useState<number | null>(null);
  const [loopB, setLoopB] = useState<number | null>(null);
  const [unlockedDemoTrackId, setUnlockedDemoTrackId] = useState<string | null>(null);
  const [earlyBadges, setEarlyBadges] = useState<EarlyDiscovererBadge[]>(() => {
    try {
      const raw = window.localStorage.getItem(EARLY_BADGES_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as EarlyDiscovererBadge[]).slice(0, 20) : [];
    } catch {
      return [];
    }
  });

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
    reverbDryGain: GainNode;
    reverbWetGain: GainNode;
    compressor?: DynamicsCompressorNode;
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
    if (!notifOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [notifOpen]);

  useEffect(() => {
    if (isListener) {
      if (tab === 'studyo' || tab === 'yukle') setTab('kesfet');
      if (collabOpen) setCollabOpen(false);
    }
    if (!isAdmin && tab === 'admin') {
      setTab('kesfet');
    }
  }, [isListener, isAdmin, tab, collabOpen]);
  useEffect(() => {
    const id = window.setInterval(() => setNowTickMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const approvedTracks = useMemo(
    () =>
      tracks.filter(
        (t) =>
          !t.isUnlistedDemo &&
          (t.moderationStatus ?? 'approved') === 'approved' &&
          (!t.releaseAtMs || t.releaseAtMs <= nowTickMs)
      ),
    [tracks, nowTickMs]
  );
  const upcomingTracks = useMemo(
    () =>
      tracks
        .filter(
          (t) =>
            !t.isUnlistedDemo &&
            (t.moderationStatus ?? 'approved') === 'approved' &&
            Boolean(t.releaseAtMs && t.releaseAtMs > nowTickMs)
        )
        .sort((a, b) => (a.releaseAtMs || 0) - (b.releaseAtMs || 0)),
    [tracks, nowTickMs]
  );
  const preSaveCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const ps of preSaves) {
      counts[ps.trackId] = (counts[ps.trackId] || 0) + 1;
    }
    return counts;
  }, [preSaves]);
  const myPreSavedIds = useMemo(() => {
    const set = new Set<string>();
    if (!cloudUser) return set;
    for (const ps of preSaves) {
      if (ps.uid === cloudUser.uid) set.add(ps.trackId);
    }
    return set;
  }, [preSaves, cloudUser]);

  const handleTogglePreSave = async (tr: Track) => {
    if (!cloudUser) {
      handleGoogleSignIn();
      showToast(
        'error',
        lang === 'en' ? 'Sign in to Pre-Save upcoming tracks.' : 'Pre-Save için önce giriş yap.'
      );
      return;
    }
    const already = myPreSavedIds.has(tr.id);
    try {
      await togglePreSave({
        trackId: tr.id,
        trackTitle: tr.title,
        artist: tr.artist,
        releaseAtMs: tr.releaseAtMs || Date.now(),
        save: !already,
      });
      showToast(
        'success',
        !already
          ? lang === 'en'
            ? `Pre-Saved "${tr.title}"!`
            : `"${tr.title}" için Pre-Save kaydedildi!`
          : lang === 'en'
            ? 'Pre-Save removed.'
            : 'Pre-Save kaldırıldı.'
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Pre-Save başarısız.');
    }
  };
  const pendingTracks = useMemo(
    () => tracks.filter((t) => !t.isUnlistedDemo && t.moderationStatus === 'pending'),
    [tracks]
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(EARLY_BADGES_STORAGE_KEY, JSON.stringify(earlyBadges.slice(0, 20)));
    } catch {
      // ignore
    }
  }, [earlyBadges]);

  const maybeAwardEarlyBadge = (target: Track) => {
    if (!cloudUser) return;
    if (target.isUnlistedDemo) return;
    if (!target.isUserUploaded) return;
    if ((target.moderationStatus ?? 'approved') !== 'approved') return;
    if (target.ownerUid && target.ownerUid === cloudUser.uid) return;
    const plays = Number(target.plays || 1);
    if (plays > 50) return;
    setEarlyBadges((prev) => {
      if (prev.length >= 20 || prev.some((b) => b.trackId === target.id)) return prev;
      const rank = Math.max(1, Math.min(50, plays));
      const next: EarlyDiscovererBadge = {
        trackId: target.id,
        trackTitle: target.title,
        artist: target.artist,
        rankAtDiscovery: rank,
        discoveredAtMs: Date.now(),
      };
      showToast(
        'success',
        lang === 'en'
          ? `Early 50 Discoverer badge earned: ${target.title} (#${rank})`
          : `İlk 50 Keşifçi rozeti kazandın: ${target.title} (#${rank})`
      );
      return [next, ...prev].slice(0, 20);
    });
  };

  const handleLikeTrack = (trackId: string) => {
    const target = tracks.find((tr) => tr.id === trackId);
    const willLike = Boolean(target && !target.likedByMe);
    toggleLike(trackId);
    if (willLike && target) {
      maybeAwardEarlyBadge(target);
    }
  };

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
    () =>
      new Set([
        'ozsound',
        'ozsound_official',
        'ozsoundofficial',
        ...VERIFIED_CATALOG_ARTISTS.map((a) => normalizeArtistKey(a)),
      ])
  );
  const [selectedArtistTab, setSelectedArtistTab] = useState<
    'tracks' | 'playlists' | 'reposts' | 'about' | undefined
  >(undefined);
  const [featuredExpanded, setFeaturedExpanded] = useState(false);
  const [repostsExpanded, setRepostsExpanded] = useState(false);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [rightPanelTab, setRightPanelTab] = useState<'lyrics' | 'queue' | 'audio'>('lyrics');
  const [searchFocused, setSearchFocused] = useState(false);
  const [dragQueueIdx, setDragQueueIdx] = useState<number | null>(null);
  const [playlistPickerTrack, setPlaylistPickerTrack] = useState<Track | null>(null);
  const [quickPlaylistName, setQuickPlaylistName] = useState('');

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
    const myKey = normalizeArtistKey(myProfile.displayName || cloudUser?.displayName || '');
    if (myKey && normalizeArtistKey(artistName) === myKey) {
      showToast(
        'error',
        lang === 'en' ? 'You cannot follow your own account.' : 'Kendi hesabını takip edemezsin.'
      );
      return;
    }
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

  const pushHashRoute = (hashPath: string) => {
    try {
      const target = `#${hashPath}`;
      if (window.location.hash !== target) {
        window.history.pushState({ ozHash: target }, '', target);
      }
    } catch {
      // ignore
    }
  };

  const rememberReturnTab = () => {
    if (
      tab !== 'album' &&
      tab !== 'sanatci' &&
      tab !== 'ayarlar' &&
      tab !== 'mesajlar' &&
      tab !== 'yukle'
    ) {
      previousTabRef.current = tab;
    }
  };

  const navigateBack = () => {
    const dest = previousTabRef.current || 'kesfet';
    setSelectedArtist(null);
    setSelectedDetailTrackId(null);
    setNotifOpen(false);
    setTab(dest);
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('artist')) {
        url.searchParams.delete('artist');
        window.history.replaceState({}, '', url.pathname + url.search);
      }
      if (window.location.hash && window.location.hash !== '#/') {
        window.history.replaceState({}, '', url.pathname + url.search);
      }
    } catch {
      // ignore
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateTab = (nextTab: NavTab, nextLibraryView: 'all' | 'liked' = 'all') => {
    if (isListener && (nextTab === 'studyo' || nextTab === 'yukle')) return;
    if (nextTab === 'admin' && !isAdmin) return;
    setTab(nextTab);
    if (nextTab === 'kutuphane') {
      setLibraryView(nextLibraryView);
    }
    if (nextTab !== 'sanatci') setSelectedArtist(null);
    if (nextTab !== 'album') setSelectedDetailTrackId(null);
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
          window.history.replaceState({}, '', url.pathname + url.search);
        } else if (window.location.hash) {
          window.history.replaceState({}, '', url.pathname + url.search);
        }
      } catch {
        // ignore
      }
    } else if (nextTab === 'ayarlar') {
      pushHashRoute('/settings');
    } else if (nextTab === 'mesajlar') {
      pushHashRoute('/messages');
    } else if (nextTab === 'yukle') {
      pushHashRoute('/upload');
    } else if (nextTab === 'arena') {
      pushHashRoute('/arena');
    } else if (nextTab === 'quiz') {
      pushHashRoute('/quiz');
    } else if (nextTab === 'dna') {
      pushHashRoute('/dna');
    } else if (nextTab === 'blind') {
      pushHashRoute('/blind');
    } else if (nextTab === 'mixtape') {
      pushHashRoute('/mixtape');
    } else if (nextTab === 'admin') {
      pushHashRoute('/admin');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAlbumPage = (trackId: string) => {
    rememberReturnTab();
    setSelectedArtist(null);
    setSelectedDetailTrackId(trackId);
    setNotifOpen(false);
    setTab('album');
    pushHashRoute(`/album/${encodeURIComponent(trackId)}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openArtistProfile = (
    artistName: string,
    initialTab?: 'tracks' | 'playlists' | 'reposts' | 'about'
  ) => {
    rememberReturnTab();
    setSelectedArtistTab(initialTab);
    setSelectedArtist(artistName);
    setSelectedDetailTrackId(null);
    setTab('sanatci');
    setSearchQuery('');
    setSelectedTag(null);
    setOnlyFollowing(false);
    setSelectedGenre('Tümü');
    setNotifOpen(false);
    pushHashRoute(`/artist/${encodeURIComponent(artistName)}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openMessagesPage = (peerUid: string | null = null) => {
    rememberReturnTab();
    setDmInitialPeerUid(peerUid);
    setNotifOpen(false);
    setTab('mesajlar');
    pushHashRoute('/messages');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openUploadPage = () => {
    if (isListener) return;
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
    rememberReturnTab();
    setNotifOpen(false);
    setTab('yukle');
    pushHashRoute('/upload');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openSettingsPage = () => {
    rememberReturnTab();
    setNotifOpen(false);
    setTab('ayarlar');
    pushHashRoute('/settings');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeArtistProfile = () => {
    navigateBack();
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

  // URL'den doğrudan şarkı veya Gizli Demo açma (?track=...&demo=...)
  const deepLinkHandledRef = useRef(false);
  const deepLinkFetchedRef = useRef(false);
  useEffect(() => {
    if (deepLinkHandledRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const hashMatch = window.location.hash.match(/track=([^&]+)/);
    const targetId = params.get('track') || (hashMatch ? decodeURIComponent(hashMatch[1]) : null);
    if (!targetId) return;

    const demoParam = (params.get('demo') || '').trim();
    const startSecParam = Number(params.get('t') || '0');
    const safeStart = Number.isFinite(startSecParam) && startSecParam > 0 ? Math.floor(startSecParam) : 0;

    const openTarget = (target: Track) => {
      if (target.isUnlistedDemo) {
        const isOwnerOrAdmin = isAdmin || Boolean(cloudUser?.uid && target.ownerUid === cloudUser.uid);
        const tokenMatches = Boolean(demoParam && target.demoToken && demoParam === target.demoToken);
        if (!isOwnerOrAdmin && !tokenMatches) {
          deepLinkHandledRef.current = true;
          showToast(
            'error',
            lang === 'en'
              ? 'This private demo requires a valid invite link.'
              : 'Bu gizli demo yalnızca özel davet linki ile dinlenebilir.'
          );
          return;
        }
        deepLinkHandledRef.current = true;
        setUnlockedDemoTrackId(target.id);
        setCurrentTime(safeStart);
        playTrack(target.id);
        openAlbumPage(target.id);
        if (safeStart > 0) {
          window.setTimeout(() => handleSeek(safeStart), 600);
        }
        return;
      }

      deepLinkHandledRef.current = true;
      setCurrentTime(safeStart);
      playTrack(target.id);
      setNowPlayingOpen(true);
      if (safeStart > 0) {
        window.setTimeout(() => handleSeek(safeStart), 600);
      }
    };

    const found = tracks.find((t) => t.id === targetId);
    if (found) {
      openTarget(found);
      return;
    }

    if (!deepLinkFetchedRef.current) {
      deepLinkFetchedRef.current = true;
      fetchCommunityTrackById(targetId).then((cloudTrack) => {
        if (!cloudTrack || deepLinkHandledRef.current) return;
        mergeCommunityTracks([cloudTrack]);
        openTarget(cloudTrack);
      });
    }
  }, [tracks, playTrack, mergeCommunityTracks, isAdmin, cloudUser?.uid]);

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

  // Klavye kısayolları: Space (oynat/duraklat), ←/→ (5 sn sar), ↑/↓ (ses), M (sessiz), L (beğen), N/P (sonraki/önceki)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const lower = e.key.toLowerCase();
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlayPause();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleSeek(Math.min((activeTrack?.durationSec || 180) - 1, currentTime + 5));
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handleSeek(Math.max(0, currentTime - 5));
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        setVolume((v) => Math.min(1, Number((v + 0.1).toFixed(2))));
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        setVolume((v) => Math.max(0, Number((v - 0.1).toFixed(2))));
      } else if (lower === 'm') {
        setVolume((v) => (v > 0 ? 0 : 0.75));
      } else if (lower === 'l' && activeTrack) {
        handleLikeTrack(activeTrack.id);
      } else if (lower === 'k') {
        setKaraokeMode((v) => !v);
      } else if (lower === 'c' && activeTrack) {
        setCarModeOpen((v) => !v);
      } else if (lower === 'f') {
        setAmbienceOpen((v) => !v);
      } else if (lower === 'n') {
        handleNextTrack();
      } else if (lower === 'p') {
        handlePrevTrack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlayPause, currentTime, activeTrack, toggleLike]);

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
    const fx = getFxAudioSettings(audioFxPreset, playbackRate);
    const pitchFactor = transposeSemitones !== 0 ? Math.pow(2, transposeSemitones / 12) : 1;
    const effectiveRate = Math.min(2, Math.max(0.5, fx.rate * pitchFactor));
    const effectivePreserve = transposeSemitones !== 0 ? false : fx.preservesPitch;
    synthRef.current?.setPlaybackRate(effectiveRate);
    if (htmlAudioRef.current) {
      htmlAudioRef.current.playbackRate = effectiveRate;
      applyPitchPreservation(htmlAudioRef.current, effectivePreserve);
    }
    const nodes = spatialNodesRef.current;
    if (nodes && audioCtxRef.current) {
      const now = audioCtxRef.current.currentTime;
      nodes.reverbWetGain.gain.setTargetAtTime(fx.reverbWet, now, 0.08);
      nodes.reverbDryGain.gain.setTargetAtTime(fx.reverbDry, now, 0.08);
      if (nodes.compressor) {
        nodes.compressor.threshold.setTargetAtTime(loudnessNormalize ? -18 : 0, now, 0.08);
        nodes.compressor.ratio.setTargetAtTime(loudnessNormalize ? 4 : 1, now, 0.08);
      }
    }
  }, [playbackRate, audioFxPreset, transposeSemitones, loudnessNormalize]);

  // Mat Stüdyo Vurgu Rengi (CSS data-accent)
  useEffect(() => {
    document.documentElement.dataset.accent = accentTheme;
    try {
      window.localStorage.setItem(ACCENT_STORAGE_KEY, accentTheme);
    } catch {
      // ignore
    }
  }, [accentTheme]);

  // Paylaşılmış ?mixtape=... linki varsa otomatik Kaset sayfasını aç
  useEffect(() => {
    if (sharedCassette) {
      setTab('mixtape');
    }
  }, [sharedCassette]);

  // Dinamik Google Müzik SEO (JSON-LD MusicRecording / MusicGroup)
  useEffect(() => {
    const id = 'oz-dynamic-jsonld';
    let script = document.getElementById(id) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = id;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    const ld = activeTrack
      ? {
          '@context': 'https://schema.org',
          '@type': 'MusicRecording',
          name: activeTrack.title,
          byArtist: { '@type': 'MusicGroup', name: activeTrack.artist },
          genre: activeTrack.genre,
          duration: `PT${Math.floor(activeTrack.durationSec / 60)}M${activeTrack.durationSec % 60}S`,
          url: `https://ozsound.com/?track=${encodeURIComponent(activeTrack.id)}`,
        }
      : {
          '@context': 'https://schema.org',
          '@type': 'MusicGroup',
          name: selectedArtist || 'OzSound',
          url: 'https://ozsound.com/',
        };
    script.textContent = JSON.stringify(ld);
  }, [activeTrack, selectedArtist]);

  // Günlük Keşif Serisi (3 yeni bağımsız sanatçı = günlük seri + XP)
  useEffect(() => {
    if (!activeTrack || !isPlaying) return;
    const today = new Date().toISOString().slice(0, 10);
    const artistKey = activeTrack.artist.trim();
    if (!artistKey) return;
    setDiscoveryStreak((prev) => {
      const base = prev.todayDate === today ? prev : { ...prev, todayDate: today, todayArtists: [] };
      if (base.todayArtists.includes(artistKey)) return prev;
      const nextArtists = [...base.todayArtists, artistKey];
      const justCompletedGoal = base.todayArtists.length < 3 && nextArtists.length >= 3;
      const nextStreak = justCompletedGoal ? base.currentStreak + 1 : base.currentStreak;
      const next: DiscoveryStreakState = {
        ...base,
        todayArtists: nextArtists,
        totalDiscoveredArtists: base.totalDiscoveredArtists + 1,
        currentStreak: nextStreak,
        bestStreak: Math.max(base.bestStreak, nextStreak),
        xp: base.xp + (justCompletedGoal ? 50 : 15),
      };
      try {
        window.localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, [activeTrack?.id, isPlaying]);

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
    const unsubPreSaves = subscribePreSaves((list) => {
      setPreSaves(list);
    });
    const unsubBroadcasts = subscribeArtistBroadcasts((list) => {
      setArtistBroadcasts(list);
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
      unsubPreSaves();
      unsubBroadcasts();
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
    const myArtistCustom = artistProfiles[displayName];
    const tasteProfile = buildTasteProfile({
      likedTrackIds: tracks.filter((t) => t.likedByMe).map((t) => t.id),
      recentlyPlayedIds,
      followedArtists,
      tracks: approvedTracks,
    });
    publishPublicProfile({
      displayName,
      bio: myArtistCustom?.bio || myProfile.bio,
      accountRole: isAdmin ? 'artist' : myProfile.accountRole || 'artist',
      avatarDataUrl: myArtistCustom?.avatarDataUrl || myProfile.avatarDataUrl,
      bannerDataUrl: myArtistCustom?.bannerDataUrl,
      instagram: myArtistCustom?.instagram || myProfile.instagram,
      youtube: myArtistCustom?.youtube || myProfile.youtube,
      website: myArtistCustom?.website || myProfile.website,
      events: myArtistCustom?.events,
      playlists,
      tasteProfile,
      earlyBadges,
    }).catch(() => {});
    if (isAdmin) {
      publishVerifiedArtist(displayName).catch(() => {});
    }
  }, [cloudUser, isAdmin, myProfile.displayName, myProfile.bio, myProfile.accountRole, myProfile.avatarDataUrl, myProfile.instagram, myProfile.youtube, myProfile.website, artistProfiles, playlists, tracks, recentlyPlayedIds, followedArtists, approvedTracks, earlyBadges]);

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
        setTab('sanatci');
      }
    } catch {
      // ignore
    }

    const syncFromHash = () => {
      const h = (window.location.hash || '').replace(/^#/, '');
      if (h.startsWith('/album/')) {
        const id = decodeURIComponent(h.slice(7));
        if (id) {
          setSelectedDetailTrackId(id);
          setSelectedArtist(null);
          setTab('album');
          return;
        }
      } else if (h.startsWith('/artist/')) {
        const name = decodeURIComponent(h.slice(8));
        if (name) {
          setSelectedArtist(name);
          setSelectedDetailTrackId(null);
          setTab('sanatci');
          return;
        }
      } else if (h === '/messages') {
        setTab('mesajlar');
        return;
      } else if (h === '/upload') {
        setTab('yukle');
        return;
      } else if (h === '/settings') {
        setTab('ayarlar');
        return;
      } else if (h === '/arena') {
        setTab('arena');
        return;
      } else if (h === '/quiz') {
        setTab('quiz');
        return;
      } else if (h === '/dna') {
        setTab('dna');
        return;
      } else if (h === '/blind') {
        setTab('blind');
        return;
      } else if (h === '/mixtape') {
        setTab('mixtape');
        return;
      } else if (h === '/admin') {
        setTab('admin');
        return;
      } else if (h === '' || h === '/') {
        setSelectedArtist(null);
        setSelectedDetailTrackId(null);
        setTab((prev) =>
          prev === 'album' ||
          prev === 'sanatci' ||
          prev === 'mesajlar' ||
          prev === 'yukle' ||
          prev === 'ayarlar' ||
          prev === 'admin'
            ? previousTabRef.current || 'kesfet'
            : prev
        );
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    window.addEventListener('popstate', syncFromHash);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('hashchange', syncFromHash);
      window.removeEventListener('popstate', syncFromHash);
    };
  }, []);

  const roomPlayerStateRef = useRef({
    tracks,
    activeTrackId,
    isPlaying,
    currentTime,
  });
  roomPlayerStateRef.current = { tracks, activeTrackId, isPlaying, currentTime };

  // Canlı Dinleme Odası gerçek zamanlı senkronizasyonu (currentTime değişiminde aboneliği koparmaz)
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
      const snap = roomPlayerStateRef.current;
      if (!isHost && room.trackId) {
        if (
          lastRoomSyncTrackRef.current !== room.trackId &&
          snap.tracks.some((t) => t.id === room.trackId)
        ) {
          lastRoomSyncTrackRef.current = room.trackId;
          playTrack(room.trackId);
          setCurrentTime(room.positionSec);
          window.setTimeout(() => handleSeek(room.positionSec), 400);
          setIsPlaying(room.isPlaying);
        } else if (room.trackId === snap.activeTrackId) {
          if (room.isPlaying !== snap.isPlaying) {
            setIsPlaying(room.isPlaying);
          }
          if (Math.abs(snap.currentTime - room.positionSec) > 4) {
            handleSeek(room.positionSec);
          }
        }
      }
    });
    return () => unsub();
  }, [activeRoomCode, cloudUser, playTrack, setIsPlaying]);

  // Web oda kurucusu şarkı değiştirdiğinde veya oynat/duraklat yaptığında otomatik bulut senkronizasyonu
  useEffect(() => {
    if (!activeRoomCode || !activeRoom || !cloudUser || activeRoom.hostUid !== cloudUser.uid) {
      return;
    }
    if (!activeTrack) return;
    createOrUpdateListeningRoom({
      code: activeRoomCode,
      hostName: myProfile.displayName || cloudUser.displayName || 'Bağımsız Sanatçı',
      trackId: activeTrack.id,
      trackTitle: activeTrack.title,
      trackArtist: activeTrack.artist,
      isPlaying,
      positionSec: Math.floor(roomPlayerStateRef.current.currentTime),
    }).catch(() => {});
  }, [activeRoomCode, activeRoom?.hostUid, activeTrack?.id, isPlaying, cloudUser]);

  useEffect(() => {
    if (!cloudUser) return;
    cloudReadyRef.current = false;
    const unsub = subscribeCloudLibrary(cloudUser.uid, (data) => {
      const serialized = JSON.stringify({
        likedTrackIds: data.likedTrackIds,
        followedArtists: data.followedArtists,
        recentlyPlayedIds: data.recentlyPlayedIds,
        playlists: data.playlists,
        earlyBadges: data.earlyBadges || [],
        artistProfiles: data.artistProfiles || {},
        myProfile: data.myProfile || {},
      });
      lastSyncedJsonRef.current = serialized;
      cloudReadyRef.current = true;
      hydrateFromCloud(data);
      if (Array.isArray(data.earlyBadges) && data.earlyBadges.length > 0) {
        setEarlyBadges((prev) => {
          const map = new Map<string, EarlyDiscovererBadge>();
          for (const b of data.earlyBadges || []) map.set(b.trackId, b);
          for (const b of prev) if (!map.has(b.trackId)) map.set(b.trackId, b);
          return Array.from(map.values()).slice(0, 20);
        });
      }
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

  const myTasteProfile = useMemo(
    () =>
      buildTasteProfile({
        likedTrackIds,
        recentlyPlayedIds,
        followedArtists,
        tracks: approvedTracks,
      }),
    [likedTrackIds, recentlyPlayedIds, followedArtists, approvedTracks]
  );

  useEffect(() => {
    if (!cloudUser || !cloudReadyRef.current) return;
    const payload = {
      likedTrackIds,
      followedArtists,
      recentlyPlayedIds,
      playlists,
      earlyBadges,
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
  }, [cloudUser, likedTrackIds, followedArtists, recentlyPlayedIds, playlists, earlyBadges, artistProfiles, myProfile]);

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
      setEarlyBadges([]);
      setUnlockedDemoTrackId(null);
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
            const fxInit = getFxAudioSettings(audioFxPreset, playbackRate);
            const reverbDryGain = ctx.createGain();
            reverbDryGain.gain.value = fxInit.reverbDry;
            const reverbWetGain = ctx.createGain();
            reverbWetGain.gain.value = fxInit.reverbWet;
            const convolver = ctx.createConvolver();
            convolver.buffer = createStudioReverbBuffer(ctx);
            prev.connect(reverbDryGain);
            reverbDryGain.connect(panner);
            prev.connect(convolver);
            convolver.connect(reverbWetGain);
            reverbWetGain.connect(panner);

            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            analyser.smoothingTimeConstant = 0.8;
            const compressor = ctx.createDynamicsCompressor();
            compressor.threshold.value = loudnessNormalize ? -18 : 0;
            compressor.knee.value = 24;
            compressor.ratio.value = loudnessNormalize ? 4 : 1;
            compressor.attack.value = 0.005;
            compressor.release.value = 0.2;
            panner.connect(compressor);
            compressor.connect(analyser);
            analyser.connect(ctx.destination);
            spatialNodesRef.current = {
              panner,
              bass,
              treble,
              eqNodes,
              analyser,
              dryGain,
              karaokeGain,
              reverbDryGain,
              reverbWetGain,
              compressor,
            };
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
        const fxPlay = getFxAudioSettings(audioFxPreset, playbackRate);
        audio.volume = crossfadeEnabled ? 0.05 : volume;
        audio.playbackRate = fxPlay.rate;
        applyPitchPreservation(audio, fxPlay.preservesPitch);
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
      maybeAwardEarlyBadge(track);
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

  const handleShare = (trackId: string, demoToken?: string) => {
    const shareUrl = buildShareTrackUrl(trackId, demoToken);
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

    // 3.5. Takip edilen sanatçıların Sahne Arkası duyuruları
    const followedKeySet = new Set(followedArtists.map((a) => normalizeArtistKey(a)));
    for (const bc of artistBroadcasts) {
      if (followedKeySet.has(bc.artistKey) && bc.uid !== cloudUser?.uid) {
        items.push({
          id: `bc-${bc.id}`,
          kind: 'follow',
          artistName: bc.artistName,
          trackTitle: lang === 'en' ? 'Backstage Broadcast' : 'Sahne Arkası Duyurusu',
          author: bc.artistName,
          text: bc.text,
          createdAt: bc.createdAtMs
            ? new Date(bc.createdAtMs).toLocaleTimeString('tr-TR', {
                hour: '2-digit',
                minute: '2-digit',
              })
            : '',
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
    return items.slice(0, 18);
  }, [tracks, approvedTracks, reposts, cloudFollowEvents, publicProfiles, artistBroadcasts, followedArtists, cloudUser, myProfile.displayName, lang]);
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
    <div className={`min-h-[100dvh] pb-28 md:pb-24 lg:flex lg:h-[100dvh] lg:flex-col lg:overflow-hidden lg:pb-0 transition-colors ${surfaceCls}`}>
      {/* Ultra-Sade Tam Genişlik Mat Koyu Üst Bar */}
      <header
        className={`sticky top-0 z-30 shrink-0 border-b pt-[env(safe-area-inset-top)] ${
          darkMode
            ? 'border-[#1F1F24] bg-[#0C0C0E] text-neutral-100'
            : 'border-neutral-200 bg-white text-neutral-900'
        }`}
      >
        <div className="flex h-14 w-full items-center">
          {/* Sol Marka Alanı (Sol kenar çubuğuyla hizalı) */}
          <div
            className={`flex h-full shrink-0 items-center px-3 sm:px-5 lg:w-56 lg:border-r ${
              darkMode ? 'lg:border-[#1F1F24]' : 'lg:border-neutral-200'
            }`}
          >
            <button
              type="button"
              onClick={() => handleNavigateTab('kesfet')}
              className="flex shrink-0 cursor-pointer items-center gap-2.5 text-sm font-semibold tracking-tight"
            >
              <img
                src="./ozsound-icon.png"
                alt="OzSound"
                className="h-6 w-6 rounded-md object-cover"
              />
              <span className="text-[15px] font-bold tracking-tight">OzSound</span>
            </button>
          </div>

          {/* Orta Arama + Sade Tümü / Takip Seçimi */}
          <div className="flex min-w-0 flex-1 items-center justify-between gap-3 px-3 sm:px-6 lg:px-7">
            <div className="relative hidden min-w-0 flex-1 max-w-[360px] md:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  if (val.trim() && selectedArtist) setSelectedArtist(null);
                  if (tab !== 'kesfet') setTab('kesfet');
                }}
                placeholder={t.searchPlaceholder}
                className={`w-full rounded-lg border py-1.5 pl-9 pr-3 text-xs focus:outline-none ${
                  darkMode
                    ? 'border-[#1F1F24] bg-[#141418] text-neutral-100 placeholder:text-neutral-500 focus:border-[#32323A]'
                    : 'border-neutral-300 bg-neutral-100 text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-500'
                }`}
              />
              {searchFocused && searchQuery.trim().length > 0 && (() => {
                const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
                const quickTracks = approvedTracks
                  .filter(
                    (tr) =>
                      tr.title.toLocaleLowerCase('tr-TR').includes(q) ||
                      tr.artist.toLocaleLowerCase('tr-TR').includes(q) ||
                      (tr.album || '').toLocaleLowerCase('tr-TR').includes(q)
                  )
                  .slice(0, 4);
                const quickArtists = matchingAccounts.slice(0, 3);
                if (quickTracks.length === 0 && quickArtists.length === 0) return null;
                return (
                  <div
                    className={`absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border p-2 shadow-2xl ${
                      darkMode
                        ? 'border-[#242429] bg-[#131316] text-neutral-100'
                        : 'border-neutral-200 bg-white text-neutral-900'
                    }`}
                  >
                    {quickTracks.length > 0 && (
                      <div className="space-y-0.5">
                        <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                          {lang === 'en' ? 'Tracks' : 'Parçalar'}
                        </div>
                        {quickTracks.map((tr) => (
                          <button
                            key={`qs-tr-${tr.id}`}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setSearchFocused(false);
                              handleTrackPlayClick(tr);
                              openAlbumPage(tr.id);
                            }}
                            className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-xs transition ${
                              darkMode ? 'hover:bg-[#1D1D22]' : 'hover:bg-neutral-100'
                            }`}
                          >
                            <div className="h-7 w-7 shrink-0 overflow-hidden rounded bg-[#0B0B0D]">
                              {tr.coverImageUrl ? (
                                <img src={tr.coverImageUrl} alt={tr.title} className="h-full w-full object-cover" />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-[10px] font-bold text-white">
                                  {tr.title.slice(0, 1).toUpperCase()}
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="truncate font-semibold">{tr.title}</div>
                              <div className="truncate text-[10.5px] text-neutral-400">
                                {tr.artist}{tr.album ? ` · ${tr.album}` : ''}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                    {quickArtists.length > 0 && (
                      <div className={`mt-1.5 space-y-0.5 border-t pt-1.5 ${darkMode ? 'border-[#1E1E22]' : 'border-neutral-200'}`}>
                        <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                          {lang === 'en' ? 'Artists' : 'Sanatçılar'}
                        </div>
                        {quickArtists.map((acc) => (
                          <button
                            key={`qs-art-${acc.name}`}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setSearchFocused(false);
                              openArtistProfile(acc.name);
                            }}
                            className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-xs transition ${
                              darkMode ? 'hover:bg-[#1D1D22]' : 'hover:bg-neutral-100'
                            }`}
                          >
                            <span className="inline-flex items-center gap-1 truncate font-semibold">
                              {acc.name}
                              {acc.verified && <VerifiedBadge size={12} />}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            <div className="hidden items-center gap-1 md:flex">
              <button
                type="button"
                onClick={() => {
                  setOnlyFollowing(false);
                  if (tab !== 'kesfet') handleNavigateTab('kesfet');
                }}
                className={`cursor-pointer rounded-md px-3 py-1 text-xs transition ${
                  !onlyFollowing
                    ? darkMode
                      ? 'bg-[#1A1A20] font-semibold text-white'
                      : 'bg-neutral-900 font-semibold text-white'
                    : darkMode
                      ? 'font-medium text-neutral-500 hover:text-neutral-200'
                      : 'font-medium text-neutral-600 hover:text-neutral-950'
                }`}
              >
                {lang === 'en' ? 'All' : 'Tümü'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOnlyFollowing(true);
                  if (tab !== 'kesfet') handleNavigateTab('kesfet');
                }}
                className={`cursor-pointer rounded-md px-3 py-1 text-xs transition ${
                  onlyFollowing
                    ? darkMode
                      ? 'bg-[#1A1A20] font-semibold text-white'
                      : 'bg-neutral-900 font-semibold text-white'
                    : darkMode
                      ? 'font-medium text-neutral-500 hover:text-neutral-200'
                      : 'font-medium text-neutral-600 hover:text-neutral-950'
                }`}
              >
                {lang === 'en' ? 'Following' : 'Takip'}
              </button>
              <button
                type="button"
                onClick={() => setAmbienceOpen(true)}
                title={lang === 'en' ? 'Focus & Pomodoro' : 'Odak & Pomodoro'}
                className={`ml-1 inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  darkMode
                    ? 'text-neutral-400 hover:bg-[#16161B] hover:text-neutral-100'
                    : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950'
                }`}
              >
                <Timer className="h-3.5 w-3.5" />
                <span>{lang === 'en' ? 'Focus' : 'Odak'}</span>
              </button>
            </div>
          </div>

          {/* Sağ Araç Çubuğu */}
          <div
            className={`flex h-full shrink-0 items-center justify-end gap-2 px-3 sm:px-5 ${
              rightPanelOpen ? 'lg:w-72 lg:border-l xl:w-80' : ''
            } ${darkMode ? 'lg:border-[#1F1F24]' : 'lg:border-neutral-200'}`}
          >
            {!rightPanelOpen && (
              <button
                type="button"
                onClick={() => setRightPanelOpen(true)}
                title={lang === 'en' ? 'Show Now Playing panel' : 'Şu An Çalıyor panelini aç'}
                className={`hidden h-8 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-medium transition lg:inline-flex ${
                  darkMode
                    ? 'border-[#1F1F24] bg-[#141418] text-neutral-300 hover:border-[#32323A] hover:text-white'
                    : 'border-neutral-200 bg-neutral-100 text-neutral-700'
                }`}
              >
                <PanelRightOpen className="h-3.5 w-3.5" />
                <span>{lang === 'en' ? 'Panel' : 'Çalıyor'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setRoomModalOpen(true)}
              title={activeRoom ? activeRoom.code : lang === 'en' ? 'Live Room' : 'Canlı Oda'}
              className={`hidden h-8 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-medium transition sm:inline-flex ${
                activeRoom
                  ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]'
                  : darkMode
                    ? 'border-[#1F1F24] bg-[#141418] text-neutral-400 hover:border-[#32323A] hover:text-white'
                    : 'border-neutral-200 bg-neutral-100 text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Radio className="h-3.5 w-3.5" />
              {activeRoom && <span>{activeRoom.code}</span>}
            </button>

            {!isListener && (
              <button
                type="button"
                onClick={openUploadPage}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  tab === 'yukle'
                    ? 'bg-white text-neutral-950'
                    : 'bg-[#ff5500] text-white hover:brightness-110'
                }`}
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{t.upload}</span>
              </button>
            )}

            {cloudUser ? (
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const myName = (myProfile.displayName || cloudUser.displayName || '').trim();
                    if (myName) {
                      openArtistProfile(myName);
                    } else {
                      setProfileOpen(true);
                    }
                  }}
                  title={lang === 'en' ? 'Open my account page' : 'Hesap sayfamı aç'}
                  className="relative flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-[#242429] bg-[#131316] transition hover:border-[#ff5500]"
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
                    className={`absolute bottom-0 right-0 h-2 w-2 rounded-full ring-2 ring-[#0B0B0D] ${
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
                    ? 'border-[#242429] bg-[#131316] text-neutral-300 hover:border-[#3F3F46] hover:text-white'
                    : 'border-neutral-300 bg-white text-neutral-700 hover:text-neutral-950'
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.signIn}</span>
              </button>
            )}

            {/* Mesajlar & Beraber Dinle (Ayrı Sayfa) */}
            <button
              type="button"
              onClick={() => openMessagesPage(null)}
              aria-label={lang === 'en' ? 'Messages' : 'Mesajlar'}
              title={lang === 'en' ? 'Messages & Listen Together' : 'Mesajlar & Beraber Dinle'}
              className={`relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition ${
                tab === 'mesajlar'
                  ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]'
                  : darkMode
                    ? 'border-[#242429] bg-[#131316] text-neutral-300 hover:border-[#3F3F46] hover:text-white'
                    : 'border-neutral-200 bg-neutral-100 text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <MessageCircle className="h-3.5 w-3.5" />
              {unreadDmCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#ff5500] px-1 text-[9px] font-bold text-white">
                  {unreadDmCount > 9 ? '9+' : unreadDmCount}
                </span>
              )}
            </button>

            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setSeenNotifCount(notifications.length);
                }}
                aria-label={lang === 'en' ? 'Notifications' : 'Bildirimler'}
                title={lang === 'en' ? 'Notifications' : 'Bildirimler'}
                className={`relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition ${
                  notifOpen
                    ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]'
                    : darkMode
                      ? 'border-[#242429] bg-[#131316] text-neutral-300 hover:border-[#3F3F46] hover:text-white'
                      : 'border-neutral-200 bg-neutral-100 text-neutral-600 hover:text-neutral-900'
                }`}
              >
                <Bell className="h-3.5 w-3.5" />
                {unreadNotifs > 0 && (
                  <span className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-[#ff5500]" />
                )}
              </button>
              {notifOpen && (
                <div
                  className={`absolute right-0 z-40 mt-2.5 w-80 rounded-2xl border p-4 shadow-2xl ${
                    darkMode
                      ? 'border-[#242429] bg-[#0B0B0D] text-neutral-100'
                      : 'border-neutral-200 bg-white text-neutral-900'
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

            {/* Ayarlar (Ayrı Sayfa) */}
            <button
              type="button"
              onClick={openSettingsPage}
              aria-label={lang === 'en' ? 'Settings' : 'Ayarlar'}
              title={lang === 'en' ? 'Settings' : 'Ayarlar'}
              className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition ${
                tab === 'ayarlar'
                  ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]'
                  : darkMode
                    ? 'border-[#242429] bg-[#131316] text-neutral-300 hover:border-[#3F3F46] hover:text-white'
                    : 'border-neutral-200 bg-neutral-100 text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Settings className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <div className="flex min-h-[calc(100dvh-56px)] w-full lg:min-h-0 lg:flex-1 lg:overflow-hidden lg:pb-[68px]">
        {/* Ultra-Sade Sol Kenar Çubuğu (Gruplu, Hairline Ayraçlı) */}
        <aside
          className={`hidden w-56 shrink-0 flex-col gap-4 border-r px-3 py-4 lg:flex lg:h-full lg:overflow-y-auto overscroll-contain ${
            darkMode ? 'border-[#1F1F24] bg-[#0C0C0E]' : 'border-neutral-200 bg-white'
          }`}
        >
          {(
            [
              {
                heading: null,
                items: [
                  {
                    key: 'kesfet',
                    label: lang === 'en' ? 'Discover' : 'Keşfet',
                    icon: Compass,
                    active: tab === 'kesfet' && !selectedArtist,
                    onClick: () => handleNavigateTab('kesfet'),
                  },
                  {
                    key: 'blind',
                    label: lang === 'en' ? 'Blind Listen' : 'Kör Dinleme',
                    icon: EyeOff,
                    active: tab === 'blind',
                    onClick: () => handleNavigateTab('blind'),
                  },
                  {
                    key: 'mixtape',
                    label: lang === 'en' ? 'Blend & Tape' : 'Blend & Kaset',
                    icon: Gift,
                    active: tab === 'mixtape',
                    onClick: () => handleNavigateTab('mixtape'),
                  },
                  {
                    key: 'trendler',
                    label: lang === 'en' ? 'Charts' : 'Trendler',
                    icon: TrendingUp,
                    active: tab === 'trendler',
                    onClick: () => handleNavigateTab('trendler'),
                  },
                  {
                    key: 'reels',
                    label: 'Reels',
                    icon: Film,
                    active: tab === 'reels',
                    onClick: () => handleNavigateTab('reels'),
                  },
                ],
              },
              {
                heading: lang === 'en' ? 'Tools' : 'Araçlar',
                items: [
                  {
                    key: 'arena',
                    label: lang === 'en' ? '1v1 Battle' : '1v1 Düello',
                    icon: Swords,
                    active: tab === 'arena',
                    onClick: () => handleNavigateTab('arena'),
                  },
                  {
                    key: 'quiz',
                    label: lang === 'en' ? '5s Quiz' : '5 Sn Quiz',
                    icon: Headphones,
                    active: tab === 'quiz',
                    onClick: () => handleNavigateTab('quiz'),
                  },
                  {
                    key: 'dna',
                    label: lang === 'en' ? 'Music DNA' : 'Müzik DNA',
                    icon: Sparkles,
                    active: tab === 'dna',
                    onClick: () => handleNavigateTab('dna'),
                  },
                  {
                    key: 'bpm-radio',
                    label: lang === 'en' ? 'BPM Radio' : 'BPM Radyo',
                    icon: Radio,
                    active: moodRadioOpen,
                    onClick: () => setMoodRadioOpen(true),
                  },
                  {
                    key: 'time-capsule',
                    label: lang === 'en' ? 'Time Capsule' : 'Zaman Kapsülü',
                    icon: Clock,
                    active: timeCapsuleOpen,
                    onClick: () => setTimeCapsuleOpen(true),
                  },
                  {
                    key: 'acik-sahne',
                    label: lang === 'en' ? 'Open Mic' : 'Açık Sahne',
                    icon: Flame,
                    active: openMicOpen,
                    onClick: () => setOpenMicOpen(true),
                  },
                  ...(!isListener
                    ? [
                        {
                          key: 'collab',
                          label: 'Collab',
                          icon: Handshake,
                          active: collabOpen,
                          onClick: () => setCollabOpen(true),
                        },
                      ]
                    : []),
                ],
              },
              {
                heading: lang === 'en' ? 'Library' : 'Kitaplık',
                items: [
                  {
                    key: 'kutuphane',
                    label: lang === 'en' ? 'My Library' : 'Kitaplığım',
                    icon: ListMusic,
                    active: tab === 'kutuphane' && libraryView === 'all',
                    onClick: () => handleNavigateTab('kutuphane', 'all'),
                  },
                  {
                    key: 'begenilenler',
                    label: lang === 'en' ? 'Liked Songs' : 'Beğenilenler',
                    icon: Heart,
                    active: tab === 'kutuphane' && libraryView === 'liked',
                    onClick: () => handleNavigateTab('kutuphane', 'liked'),
                  },
                  {
                    key: 'listeler',
                    label: lang === 'en' ? 'Playlists' : 'Çalma Listeleri',
                    icon: ListPlus,
                    active: tab === 'listeler',
                    onClick: () => handleNavigateTab('listeler'),
                  },
                  {
                    key: 'kuyruk',
                    label: t.queue,
                    icon: ListOrdered,
                    active: tab === 'kuyruk',
                    onClick: () => handleNavigateTab('kuyruk'),
                  },
                  {
                    key: 'mesajlar',
                    label: lang === 'en' ? 'Messages' : 'Mesajlar',
                    icon: MessageCircle,
                    active: tab === 'mesajlar',
                    badge: unreadDmCount,
                    onClick: () => openMessagesPage(null),
                  },
                  ...(!isListener
                    ? [
                        {
                          key: 'studyo',
                          label: t.studio,
                          icon: BarChart3,
                          active: tab === 'studyo',
                          onClick: () => handleNavigateTab('studyo'),
                        },
                      ]
                    : []),
                  ...(isAdmin
                    ? [
                        {
                          key: 'admin',
                          label: lang === 'en' ? 'Admin' : 'Yönetici',
                          icon: ShieldCheck,
                          active: tab === 'admin',
                          badge: pendingTracks.length,
                          onClick: () => handleNavigateTab('admin'),
                        },
                      ]
                    : []),
                ],
              },
            ] as {
              heading: string | null;
              items: {
                key: string;
                label: string;
                icon: typeof Compass;
                active: boolean;
                badge?: number;
                onClick: () => void;
              }[];
            }[]
          ).map((group, gIdx) => (
            <div
              key={`nav-grp-${gIdx}`}
              className={`space-y-0.5 ${
                gIdx > 0 ? `border-t pt-3 ${darkMode ? 'border-[#1F1F24]' : 'border-neutral-200'}` : ''
              }`}
            >
              {group.heading && (
                <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-widest text-neutral-500">
                  {group.heading}
                </div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={item.onClick}
                    className={`relative flex w-full cursor-pointer items-center gap-2.5 overflow-hidden rounded-md px-2.5 py-1.5 text-[13px] transition ${
                      item.active
                        ? darkMode
                          ? 'bg-[#17171B] font-semibold text-white'
                          : 'bg-neutral-100 font-semibold text-neutral-950'
                        : darkMode
                          ? 'font-medium text-neutral-400 hover:bg-[#141418] hover:text-neutral-100'
                          : 'font-medium text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950'
                    }`}
                  >
                    {item.active && (
                      <span className="absolute bottom-1.5 left-0 top-1.5 w-[2px] rounded-r bg-[#ff5500]" />
                    )}
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        item.active
                          ? 'text-[#ff5500]'
                          : darkMode
                            ? 'text-neutral-500'
                            : 'text-neutral-500'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                    {item.badge ? (
                      <span className="ml-auto inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#ff5500] px-1 text-[10px] font-bold text-white">
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ))}

          {playlists.length > 0 && (
            <div className={`space-y-1 border-t pt-3 ${darkMode ? 'border-[#1F1F24]' : 'border-neutral-200'}`}>
              <button
                type="button"
                onClick={() => handleNavigateTab('listeler')}
                className="px-2.5 text-[10px] font-semibold uppercase tracking-widest text-neutral-500 transition hover:text-neutral-300"
              >
                {lang === 'en' ? 'Playlists' : 'Listelerim'}
              </button>
              {playlists.slice(0, 5).map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => handleNavigateTab('listeler')}
                  className={`flex w-full cursor-pointer items-center gap-2 truncate rounded-md px-2.5 py-1 text-xs transition ${
                    darkMode
                      ? 'text-neutral-400 hover:bg-[#141418] hover:text-white'
                      : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950'
                  }`}
                >
                  <span className="truncate">{pl.name}</span>
                </button>
              ))}
            </div>
          )}

          {/* Alt Kısım: Sade Günlük Keşif Çizgisi + Uygulama Linkleri */}
          <div className={`mt-auto space-y-2 border-t pt-3 ${darkMode ? 'border-[#1F1F24]' : 'border-neutral-200'}`}>
            <div className="px-2.5 py-1">
              <div className="flex items-center justify-between text-[11px] text-neutral-400">
                <span>{lang === 'en' ? 'Daily discovery' : 'Günlük keşif'}</span>
                <span className="tabular-nums font-medium text-neutral-300">
                  {Math.min(3, discoveryStreak.todayArtists.length)}/3
                </span>
              </div>
              <div className="mt-1.5 h-[2px] w-full overflow-hidden rounded-full bg-[#1F1F24]">
                <div
                  className="h-full bg-[#ff5500] transition-all"
                  style={{
                    width: `${Math.min(100, (Math.min(3, discoveryStreak.todayArtists.length) / 3) * 100)}%`,
                  }}
                />
              </div>
            </div>
            <div className="space-y-0.5">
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
                className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#ff5500] hover:bg-[#141418]"
              >
                <Download className="h-3.5 w-3.5" />
                {lang === 'en' ? 'Install App (PWA)' : 'Uygulamayı Kur (PWA)'}
              </button>
            )}
            <a
              href="https://appgallery.huawei.com/app/C120347053"
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-neutral-500 hover:bg-[#141418] hover:text-neutral-200"
            >
              <Download className="h-3.5 w-3.5" />
              Huawei AppGallery
            </a>
            <a
              href="https://github.com/osmanuguz/OzSound_Mobile/releases/latest/download/OzSound-v1.14.0-release.apk"
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-neutral-400 hover:bg-[#141418] hover:text-white"
            >
              <Smartphone className="h-3.5 w-3.5 text-[#ff5500]" />
              {lang === 'en' ? 'Android APK' : 'Android APK İndir'}
            </a>
            <button
              type="button"
              onClick={() => setIntroOpen(true)}
              className={`flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-xs transition ${
                darkMode ? 'text-neutral-500 hover:text-neutral-200' : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5" />
              {lang === 'en' ? 'About OzSound' : 'Tanıtım'}
            </button>
            {cloudUser && (
              <button
                type="button"
                disabled={authBusy}
                onClick={handleSignOut}
                className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-neutral-500 hover:text-red-400"
              >
                <LogOut className="h-3.5 w-3.5" />
                {lang === 'en' ? 'Sign Out' : 'Çıkış Yap'}
              </button>
            )}
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:h-full lg:overflow-y-auto lg:px-7 overscroll-contain">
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
              href="https://github.com/osmanuguz/OzSound_Mobile/releases/latest/download/OzSound-v1.14.0-release.apk"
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
              ['blind', lang === 'en' ? 'Blind' : 'Kör Dinleme', EyeOff],
              ['mixtape', lang === 'en' ? 'Blend' : 'Blend', Gift],
              ['reels', 'Reels', Film],
              ['trendler', lang === 'en' ? 'Charts' : 'Trendler', TrendingUp],
              ['arena', lang === 'en' ? '1v1 Battle' : '1v1 Düello', Swords],
              ['quiz', lang === 'en' ? '5s Quiz' : '5 Sn Quiz', Headphones],
              ['dna', lang === 'en' ? 'Music DNA' : 'Müzik DNA', Sparkles],
              ['kutuphane', lang === 'en' ? 'Library' : 'Kütüphane', Heart],
              ['kuyruk', lang === 'en' ? 'Queue' : 'Kuyruk', ListOrdered],
              ['listeler', lang === 'en' ? 'Playlists' : 'Listeler', ListMusic],
              ...(!isListener
                ? ([['studyo', lang === 'en' ? 'Studio' : 'Stüdyo', BarChart3]] as const)
                : ([] as const)),
              ...(isAdmin
                ? ([['admin', lang === 'en' ? 'Admin' : 'Yönetici', ShieldCheck]] as const)
                : ([] as const)),
            ] as readonly (readonly [NavTab, string, typeof Compass])[]
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => handleNavigateTab(key)}
              className={`flex shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                tab === key
                  ? 'border-[#ff5500] bg-[#ff5500] text-white'
                  : darkMode
                    ? 'border-white/10 bg-white/[0.04] text-neutral-300 hover:border-white/20 hover:text-white'
                    : 'border-neutral-200 bg-white text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>

        {/* 1A. SESLİ NAKARAT REELS & VİDEO PERFORMANS */}
        <Suspense
          fallback={
            <div className="flex min-h-[240px] items-center justify-center text-xs text-neutral-500">
              {lang === 'en' ? 'Loading...' : 'Yükleniyor...'}
            </div>
          }
        >
        {tab === 'reels' && (
          <ReelsView
            tracks={[
              ...tracks.filter(
                (tr) =>
                  tr.tags?.includes('reel-video') &&
                  cloudUser &&
                  tr.ownerUid === cloudUser.uid &&
                  (tr.moderationStatus ?? 'approved') !== 'approved'
              ),
              ...approvedTracks,
            ]}
            activeTrackId={activeTrackId}
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={activeTrack?.durationSec ?? 0}
            followedArtists={followedArtists}
            darkMode={darkMode}
            lang={lang}
            canUploadVideo={!isListener}
            isArtistVerified={isArtistVerified}
            onPlayTrackAt={(tr, startSec) => {
              if (activeTrackId !== tr.id) {
                handleTrackPlayClick(tr);
                window.setTimeout(() => handleSeek(startSec), 350);
              } else {
                handleSeek(startSec);
                if (!isPlaying) togglePlayPause();
              }
            }}
            onPauseAudio={() => {
              if (isPlaying) togglePlayPause();
            }}
            onTogglePlayPause={togglePlayPause}
            onToggleLike={handleLikeTrack}
            onToggleFollow={toggleFollowArtist}
            onOpenPlaylistPicker={(tr) => setPlaylistPickerTrack(tr)}
            onCopyLink={(tr) => {
              const url = buildShareTrackUrl(tr.id, tr.demoToken);
              navigator.clipboard?.writeText(url).catch(() => {});
              showToast(
                'success',
                lang === 'en' ? 'Share link copied!' : 'Paylaşım bağlantısı kopyalandı!'
              );
            }}
            onOpenDetail={(tr) => {
              openAlbumPage(tr.id);
            }}
            onSelectArtist={(artist) => openArtistProfile(artist)}
            onUploadVideoReel={async ({ title, genre, description, durationSec, file }) => {
              if (!cloudUser) {
                handleGoogleSignIn();
                throw new Error(
                  lang === 'en'
                    ? 'Please sign in first to publish a Video Reel.'
                    : 'Video Reel paylaşmak için önce giriş yap.'
                );
              }
              const reelId = `reel-${Date.now()}`;
              const artistName =
                (myProfile.displayName || cloudUser.displayName || 'Sanatçı').trim();
              const newReel: Track = {
                id: reelId,
                title,
                artist: artistName,
                genre,
                coverGradient: 'from-orange-500 to-neutral-900',
                durationSec,
                plays: 1,
                likes: 0,
                audioType: 'uploaded',
                hasCloudAudio: true,
                ownerUid: cloudUser.uid,
                isUserUploaded: true,
                moderationStatus: isAdmin ? 'approved' : 'pending',
                tags: ['reel-video'],
                description: description || 'Canlı Video Performans',
                waveform: Array.from({ length: 48 }, () => 0.45),
                comments: [],
                createdAt: new Date().toISOString().slice(0, 10),
              };
              await saveAudioBlob(reelId, file);
              publishTrack(newReel);
              await publishCommunityTrack(newReel, file);
              showToast(
                'success',
                isAdmin
                  ? lang === 'en'
                    ? 'Video Reel published!'
                    : 'Video Reel yayınlandı!'
                  : lang === 'en'
                    ? 'Video Reel uploaded! It will appear for everyone after approval.'
                    : 'Video Reel yüklendi! Onay sonrası herkese görünecek.'
              );
            }}
          />
        )}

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
            onToggleLike={handleLikeTrack}
            onSelectArtist={(artist) => openArtistProfile(artist)}
          />
        )}

        {/* 1C. HAFTALIK 1v1 ŞARKI & BEAT DÜELLOSU */}
        {tab === 'arena' && (
          <BattleArenaPage
            tracks={approvedTracks}
            activeTrackId={activeTrackId}
            isPlaying={isPlaying}
            currentUserUid={cloudUser?.uid}
            darkMode={darkMode}
            lang={lang}
            onPlayTrack={handleTrackPlayClick}
            onSelectArtist={(artist) => openArtistProfile(artist)}
            onRequireSignIn={handleGoogleSignIn}
            onShowToast={showToast}
            onBack={() => handleNavigateTab('kesfet')}
          />
        )}

        {/* 1D. 5 SANİYEDE BİL MÜZİK YARIŞMASI */}
        {tab === 'quiz' && (
          <MusicQuizPage
            tracks={approvedTracks}
            darkMode={darkMode}
            lang={lang}
            onPlaySnippet={(tr, startSec) => {
              if (activeTrackId !== tr.id) {
                setCurrentTime(startSec);
                playTrack(tr.id);
                window.setTimeout(() => handleSeek(startSec), 320);
              } else {
                handleSeek(startSec);
                if (!isPlaying) setIsPlaying(true);
              }
            }}
            onStopSnippet={() => {
              if (htmlAudioRef.current) htmlAudioRef.current.pause();
              synthRef.current?.stop();
              setIsPlaying(false);
            }}
            onPlayFullTrack={(tr) => {
              handleTrackPlayClick(tr);
              setNowPlayingOpen(true);
            }}
            onBack={() => handleNavigateTab('kesfet')}
          />
        )}

        {/* 1E. OZSOUND MÜZİK DNA'N (ANLIK WRAPPED ÖZETİ) */}
        {tab === 'dna' && (
          <MusicDnaPage
            userName={myProfile.displayName || cloudUser?.displayName || 'OzSound Dinleyicisi'}
            tracks={approvedTracks}
            recentlyPlayedIds={recentlyPlayedIds}
            followedArtists={followedArtists}
            playlists={playlists}
            earlyBadges={earlyBadges}
            darkMode={darkMode}
            lang={lang}
            onPlayTrack={handleTrackPlayClick}
            onSelectArtist={(artist) => openArtistProfile(artist)}
            onBack={() => handleNavigateTab('kesfet')}
          />
        )}

        {/* 1F. KÖR DİNLEME (BLIND DISCOVERY — ÖNYARGISIZ KEŞİF) */}
        {tab === 'blind' && (
          <BlindDiscoveryPage
            tracks={approvedTracks}
            activeTrackId={activeTrackId}
            isPlaying={isPlaying}
            darkMode={darkMode}
            lang={lang}
            onPlayTrackAtHook={(tr, hookSec) => {
              handleTrackPlayClick(tr);
              if (hookSec > 0) {
                window.setTimeout(() => handleSeek(hookSec), 450);
              }
            }}
            onTogglePlay={togglePlayPause}
            onToggleLike={handleLikeTrack}
            onSelectArtist={(artist) => openArtistProfile(artist)}
            onOpenNowPlaying={() => setNowPlayingOpen(true)}
            onBack={() => handleNavigateTab('kesfet')}
          />
        )}

        {/* 1G. ARKADAŞLA ORTAK MİX (BLEND) & DİJİTAL HEDİYE KASET */}
        {tab === 'mixtape' && (
          <BlendAndCassetteModal
            tracks={approvedTracks}
            publicProfiles={publicProfiles}
            myDisplayName={myProfile.displayName || cloudUser?.displayName || 'OzSound Dinleyicisi'}
            myLikedTrackIds={approvedTracks.filter((t) => t.likedByMe).map((t) => t.id)}
            darkMode={darkMode}
            lang={lang}
            initialCassette={sharedCassette}
            onPlayTrack={handleTrackPlayClick}
            onPlayList={(list) => {
              if (list.length === 0) return;
              handleTrackPlayClick(list[0]);
              clearUpNext();
              list.slice(1).forEach((t) => addToUpNext(t.id));
            }}
            onSaveAsPlaylist={(name, trackIds) => {
              importCollaborativePlaylist(name, trackIds);
              showToast('success', lang === 'en' ? `"${name}" saved to Playlists!` : `"${name}" listelerine kaydedildi!`);
            }}
            onBack={() => {
              setSharedCassette(null);
              handleNavigateTab('kesfet');
            }}
          />
        )}

        {/* 1H. YÖNETİCİ PANELİ (Yalnızca ozsoundofficial@gmail.com) */}
        {tab === 'admin' && isAdmin && (
          <AdminPage
            lang={lang}
            darkMode={darkMode}
            adminEmail={cloudUser?.email || 'ozsoundofficial@gmail.com'}
            pendingTracks={pendingTracks}
            approvedTracks={approvedTracks}
            publicProfiles={publicProfiles}
            activeTrackId={activeTrackId}
            isPlaying={isPlaying}
            aiScanningId={aiScanningId}
            aiReports={aiReports}
            isArtistVerified={isArtistVerified}
            onPlayTrack={handleTrackPlayClick}
            onScanWithAi={handleScanWithAi}
            onModerateTrack={handleModerateTrack}
            onEditTrack={(tr) => setEditingTrack(tr)}
            onDeleteTrack={handleDeleteTrack}
            onVerifyArtist={(artistName) => {
              publishVerifiedArtist(artistName)
                .then(() =>
                  showToast(
                    'success',
                    lang === 'en'
                      ? `${artistName} verified.`
                      : `${artistName} doğrulandı.`
                  )
                )
                .catch(() =>
                  showToast(
                    'error',
                    lang === 'en' ? 'Verification failed.' : 'Doğrulama başarısız oldu.'
                  )
                );
            }}
            onSelectArtist={(artist) => openArtistProfile(artist)}
            onBack={() => handleNavigateTab('kesfet')}
          />
        )}

        {/* 1. KEŞFET (Ultra-Sade Ana Keşif Ekranı) */}
        {tab === 'kesfet' && (
          <section className="space-y-6">
            {/* Mobilde hızlı araç erişimi (Masaüstünde sol menüde sade olarak bulunur) */}
            {!searchQuery.trim() && (
              <div className="flex flex-wrap items-center gap-2 lg:hidden">
                <button
                  type="button"
                  onClick={() => setMoodRadioOpen(true)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                    darkMode
                      ? 'border-[#1F1F24] bg-[#111114] text-neutral-300'
                      : 'border-neutral-200 bg-white text-neutral-700'
                  }`}
                >
                  <Radio className="h-3 w-3 text-[#ff5500]" />
                  {lang === 'en' ? 'BPM Radio' : 'BPM Radyo'}
                </button>
                <button
                  type="button"
                  onClick={() => setAmbienceOpen(true)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                    darkMode
                      ? 'border-[#1F1F24] bg-[#111114] text-neutral-300'
                      : 'border-neutral-200 bg-white text-neutral-700'
                  }`}
                >
                  <Timer className="h-3 w-3 text-[#ff5500]" />
                  {lang === 'en' ? 'Focus' : 'Odak'}
                </button>
                <button
                  type="button"
                  onClick={() => setTimeCapsuleOpen(true)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                    darkMode
                      ? 'border-[#1F1F24] bg-[#111114] text-neutral-300'
                      : 'border-neutral-200 bg-white text-neutral-700'
                  }`}
                >
                  <Clock className="h-3 w-3 text-[#ff5500]" />
                  {lang === 'en' ? 'Time Capsule' : 'Zaman Kapsülü'}
                </button>
              </div>
            )}

            {/* Sade Alt Çizgili Tür Sekmeleri + Günlük Mix */}
            {!searchQuery.trim() && (
              <div className="space-y-5">
                <div
                  className={`no-scrollbar flex items-center gap-5 overflow-x-auto border-b ${
                    darkMode ? 'border-[#1F1F24]' : 'border-neutral-200'
                  }`}
                >
                  {(
                    [
                      'Tümü',
                      'Akustik',
                      'Anadolu Rock',
                      'Rap / Hip-Hop',
                      'Lo-Fi / Beat',
                      'Elektronik / EDM',
                      'Pop',
                      'Klasik',
                      'Indie / Alternatif',
                      'Türk Halk Müziği',
                      'Enstrümantal',
                    ] as const
                  ).map((g) => {
                    const active = selectedGenre === g;
                    return (
                      <button
                        key={`genre-chip-${g}`}
                        type="button"
                        onClick={() => setSelectedGenre(g)}
                        className={`-mb-px shrink-0 cursor-pointer border-b-2 pb-2.5 text-xs transition ${
                          active
                            ? darkMode
                              ? 'border-[#ff5500] font-semibold text-white'
                              : 'border-[#ff5500] font-semibold text-neutral-950'
                            : darkMode
                              ? 'border-transparent font-medium text-neutral-500 hover:text-neutral-200'
                              : 'border-transparent font-medium text-neutral-500 hover:text-neutral-900'
                        }`}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>

                {/* Sade Günlük Mix Şeridi */}
                {approvedTracks.length >= 4 && (() => {
                  const daySeed = new Date().toISOString().slice(0, 10);
                  const likedGenres = new Set(
                    approvedTracks.filter((t) => t.likedByMe).map((t) => t.genre)
                  );
                  const scored = [...approvedTracks]
                    .map((tr) => {
                      let h = 0;
                      const key = `${daySeed}-${tr.id}`;
                      for (let i = 0; i < key.length; i++) {
                        h = (h * 31 + key.charCodeAt(i)) % 10000;
                      }
                      const bonus = likedGenres.has(tr.genre) ? 4000 : 0;
                      return { tr, score: h + bonus };
                    })
                    .sort((a, b) => b.score - a.score)
                    .slice(0, 10)
                    .map((x) => x.tr);
                  const covers = scored
                    .map((x) => x.coverImageUrl)
                    .filter((u): u is string => Boolean(u))
                    .slice(0, 4);
                  return (
                    <div
                      className={`flex flex-wrap items-center justify-between gap-4 rounded-lg border p-3.5 ${
                        darkMode
                          ? 'border-[#1F1F24] bg-[#111114]'
                          : 'border-neutral-200 bg-white'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <div className="grid h-12 w-12 shrink-0 grid-cols-2 grid-rows-2 overflow-hidden rounded-md border border-[#1F1F24] bg-[#0C0C0E]">
                          {covers.length > 0 ? (
                            covers.map((c, idx) => (
                              <img key={`dmc-${idx}`} src={c} alt="" className="h-full w-full object-cover" />
                            ))
                          ) : (
                            <div className="col-span-2 row-span-2 flex items-center justify-center bg-[#18181C] text-xs font-semibold text-neutral-300">
                              DM
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11px] font-medium text-neutral-500">
                            {lang === 'en' ? 'Daily Mix' : 'Günlük Mix'}
                          </div>
                          <div className="truncate text-sm font-semibold">
                            {lang === 'en'
                              ? "Today's 10-Track Selection"
                              : 'Günün 10 Parçalık Seçkisi'}
                          </div>
                          <div className="truncate text-xs text-neutral-500">
                            {scored.slice(0, 3).map((x) => x.artist).join(', ')}
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            clearUpNext();
                            scored.slice(1).reverse().forEach((tr) => addToUpNext(tr.id));
                            handleTrackPlayClick(scored[0]);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#ff5500] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:brightness-110"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                          {lang === 'en' ? 'Play' : 'Oynat'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const shuf = [...scored].sort(() => Math.random() - 0.5);
                            clearUpNext();
                            shuf.slice(1).reverse().forEach((tr) => addToUpNext(tr.id));
                            handleTrackPlayClick(shuf[0]);
                          }}
                          className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                            darkMode
                              ? 'border-[#1F1F24] bg-[#0C0C0E] text-neutral-300 hover:border-[#32323A] hover:text-white'
                              : 'border-neutral-300 bg-neutral-100 text-neutral-800'
                          }`}
                        >
                          {lang === 'en' ? 'Shuffle' : 'Karıştır'}
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

                {/* Yakında Çıkıyor · Pre-Save & Geri Sayım Vitrini */}
                {upcomingTracks.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#ff5500]">
                      <CalendarClock className="h-4 w-4" />
                      <span>
                        {lang === 'en'
                          ? 'Coming Soon · Pre-Save Countdown'
                          : 'Yakında Çıkıyor · Pre-Save & Geri Sayım'}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {upcomingTracks.slice(0, 4).map((up) => {
                        const saved = myPreSavedIds.has(up.id);
                        const cnt = preSaveCounts[up.id] || 0;
                        const diff = Math.max(0, (up.releaseAtMs || 0) - nowTickMs);
                        const d = Math.floor(diff / 86400000);
                        const h = Math.floor((diff % 86400000) / 3600000);
                        const m = Math.floor((diff % 3600000) / 60000);
                        return (
                          <div
                            key={`disc-up-${up.id}`}
                            className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 ${
                              darkMode
                                ? 'border-[#ff5500]/35 bg-[#131316]'
                                : 'border-[#ff5500]/35 bg-orange-50/40'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#242429] bg-[#0B0B0D]">
                                {up.coverImageUrl ? (
                                  <img
                                    src={up.coverImageUrl}
                                    alt={up.title}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center bg-[#ff5500]/20 text-xs font-black text-[#ff5500]">
                                    {up.title.slice(0, 2).toUpperCase()}
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="truncate text-sm font-bold">{up.title}</div>
                                <button
                                  type="button"
                                  onClick={() => openArtistProfile(up.artist)}
                                  className="truncate text-xs text-neutral-400 hover:text-[#ff5500]"
                                >
                                  {up.artist}
                                </button>
                                <div className="text-[11px] font-semibold text-[#ff5500]">
                                  {d > 0 ? `${d}g ` : ''}
                                  {h}s {m}dk · {cnt} Pre-Save
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleTogglePreSave(up)}
                              className={`shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                                saved
                                  ? 'border border-[#ff5500] bg-[#ff5500]/16 text-[#ff5500]'
                                  : 'bg-[#ff5500] text-white hover:brightness-110'
                              }`}
                            >
                              {saved
                                ? lang === 'en'
                                  ? 'Saved'
                                  : 'Kaydedildi'
                                : 'Pre-Save'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

            {/* Referans 2A: Öne Çıkan Parçalar 4 Sütunlu Kare Kapak Vitrini */}
            <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-bold tracking-tight">
                    {searchQuery.trim()
                      ? (lang === 'en' ? 'Search Results' : 'Arama Sonuçları')
                      : (lang === 'en' ? 'Featured Tracks' : 'Öne Çıkan Parçalar')}
                  </h2>
                  <div className="flex items-center gap-2">
                    {selectedTag && (
                      <button
                        type="button"
                        onClick={() => setSelectedTag(null)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#ff5500] px-2.5 py-1 text-xs font-semibold text-white"
                      >
                        #{selectedTag} <X className="h-3 w-3" />
                      </button>
                    )}
                    {!searchQuery.trim() && filteredTracks.length > 8 && (
                      <button
                        type="button"
                        onClick={() => setFeaturedExpanded((v) => !v)}
                        className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                          darkMode
                            ? 'border-[#242429] bg-[#131316] text-neutral-300 hover:border-[#3F3F46] hover:text-white'
                            : 'border-neutral-300 bg-white text-neutral-700 hover:text-neutral-950'
                        }`}
                      >
                        {featuredExpanded
                          ? (lang === 'en' ? 'Show Less' : 'Daha Az Göster')
                          : (lang === 'en'
                              ? `Show All (${filteredTracks.length})`
                              : `Tümünü Gör (${filteredTracks.length})`)}
                      </button>
                    )}
                    <select
                      aria-label={lang === 'en' ? 'Sort' : 'Sıralama'}
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as 'recent' | 'plays' | 'likes')}
                      className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs focus:outline-none ${
                        darkMode
                          ? 'border-[#242429] bg-[#131316] text-neutral-300 [&>option]:bg-[#131316]'
                          : 'border-neutral-300 bg-white text-neutral-800'
                      }`}
                    >
                      <option value="recent">{lang === 'en' ? 'Sort: Newest' : 'Sırala: Yeni'}</option>
                      <option value="plays">{lang === 'en' ? 'Trending' : 'En Çok Dinlenen'}</option>
                      <option value="likes">{lang === 'en' ? 'Most Liked' : 'En Çok Beğenilen'}</option>
                    </select>
                  </div>
                </div>
                {filteredTracks.length === 0 ? (
                  <div className={`rounded-xl border p-8 text-center text-xs ${cardCls}`}>
                    {lang === 'en' ? 'No matching tracks found.' : 'Eşleşen parça bulunamadı.'}
                  </div>
                ) : (
                <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
                  {(searchQuery.trim() || featuredExpanded
                    ? filteredTracks
                    : filteredTracks.slice(0, 8)
                  ).map((tr) => {
                    const isCurr = activeTrackId === tr.id;
                    return (
                      <div
                        key={`grid-${tr.id}`}
                        onClick={() => openAlbumPage(tr.id)}
                        className="group cursor-pointer space-y-2.5"
                      >
                        <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-[#1F1F24] bg-[#141418]">
                          {tr.coverImageUrl ? (
                            <img
                              src={tr.coverImageUrl}
                              alt={tr.title}
                              className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-[#18181D] text-2xl font-bold text-neutral-300">
                              {tr.title.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPlaylistPickerTrack(tr);
                            }}
                            title={lang === 'en' ? 'Add to Playlist' : 'Çalma Listesine Ekle'}
                            aria-label={lang === 'en' ? 'Add to Playlist' : 'Çalma Listesine Ekle'}
                            className="absolute right-2.5 top-2.5 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/70 text-neutral-100 opacity-0 backdrop-blur-md transition duration-200 hover:border-[#ff5500] hover:text-[#ff5500] group-hover:opacity-100"
                          >
                            <ListPlus className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleTrackPlayClick(tr);
                            }}
                            aria-label={isCurr && isPlaying ? 'Duraklat' : 'Oynat'}
                            className={`absolute bottom-2.5 right-2.5 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white shadow-md transition duration-200 ${
                              isCurr
                                ? 'translate-y-0 opacity-100'
                                : 'translate-y-1.5 opacity-0 group-hover:translate-y-0 group-hover:opacity-100'
                            }`}
                          >
                            {isCurr && isPlaying ? (
                              <Pause className="h-4 w-4 fill-current" />
                            ) : (
                              <Play className="ml-0.5 h-4 w-4 fill-current" />
                            )}
                          </button>
                        </div>
                        <div className="min-w-0">
                          <div
                            className={`truncate text-sm font-semibold leading-snug ${
                              isCurr ? 'text-[#ff5500]' : ''
                            }`}
                          >
                            {tr.title}
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openArtistProfile(tr.artist);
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
                )}
              </div>

            {/* Yeni Keşifler: Sesini Duyuran Yeni Başlayan Sanatçılar Vitrini (kendi hesabını göstermez) */}
            {!searchQuery.trim() && (() => {
              const mySelfKey = normalizeArtistKey(
                myProfile.displayName || cloudUser?.displayName || ''
              );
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
              const rising = Array.from(byKey.values()).filter((a) => {
                if (mySelfKey && normalizeArtistKey(a.name) === mySelfKey) return false;
                return true;
              });
              if (rising.length === 0) return null;

              return (
                <div className="space-y-4 pt-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold tracking-tight">
                      {lang === 'en'
                        ? 'Artists Worth Discovering'
                        : 'Keşfetmeye Değer Sanatçılar'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setOpenMicOpen(true)}
                      className="cursor-pointer text-xs font-medium text-neutral-400 transition hover:text-[#ff5500]"
                    >
                      {lang === 'en' ? 'Open Mic →' : 'Açık Sahne →'}
                    </button>
                  </div>
                  <div className="flex gap-5 overflow-x-auto pb-3">
                    {rising.map((art) => (
                      <button
                        key={art.name}
                        type="button"
                        onClick={() => openArtistProfile(art.name)}
                        className="group flex w-28 shrink-0 cursor-pointer flex-col items-center text-center sm:w-32"
                      >
                        <div className="aspect-square w-full overflow-hidden rounded-full border border-[#242429] bg-[#131316]">
                          {art.avatar ? (
                            <img
                              src={art.avatar}
                              alt={art.name}
                              className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.04]"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#2a150b] via-[#17171b] to-[#0b0b0d] text-2xl font-extrabold text-white">
                              {art.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div className="mt-3 inline-flex max-w-full items-center justify-center gap-1 text-sm font-semibold group-hover:text-[#ff5500]">
                          <span className="truncate">{art.name}</span>
                          {art.verified && <VerifiedBadge size={14} />}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}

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
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ff5500] text-white">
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
          </section>
        )}

        {/* AYRI SAYFA: ALBÜM / PARÇA DETAY (Gizli Demo dahil) */}
        {tab === 'album' && (() => {
          const detailTrack =
            approvedTracks.find((tr) => tr.id === selectedDetailTrackId) ||
            tracks.find(
              (tr) =>
                tr.id === selectedDetailTrackId &&
                tr.isUnlistedDemo &&
                (unlockedDemoTrackId === tr.id ||
                  isAdmin ||
                  Boolean(cloudUser?.uid && tr.ownerUid === cloudUser.uid))
            );
          if (!detailTrack) {
            return (
              <section className={`rounded-2xl border p-8 text-center ${cardCls}`}>
                <p className="text-sm font-semibold">
                  {lang === 'en' ? 'Album or track not found.' : 'Albüm veya parça bulunamadı.'}
                </p>
                <button
                  type="button"
                  onClick={navigateBack}
                  className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#ff5500] px-4 py-2 text-xs font-bold text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {lang === 'en' ? 'Go Back' : 'Geri Dön'}
                </button>
              </section>
            );
          }
          const autoAuthor =
            myProfile.displayName.trim() ||
            cloudUser?.displayName?.trim() ||
            (cloudUser?.email ? cloudUser.email.split('@')[0] : '') ||
            (lang === 'en' ? 'Listener' : 'Dinleyici');
          return (
            <section className="space-y-4">
              <TrackDetailView
                track={detailTrack}
                allTracks={detailTrack.isUnlistedDemo ? [detailTrack] : approvedTracks}
                activeTrackId={activeTrackId}
                isPlaying={isPlaying}
                currentTime={currentTime}
                duration={detailTrack.durationSec}
                shuffle={shuffle}
                darkMode={darkMode}
                lang={lang}
                repostCount={reposts.filter((r) => r.trackId === detailTrack.id).length}
                commentAuthorName={autoAuthor}
                onBack={navigateBack}
                onPlayTrack={handleTrackPlayClick}
                onPlayAlbum={(albTracks, shouldShuffle) => {
                  if (albTracks.length === 0) return;
                  const list = shouldShuffle
                    ? [...albTracks].sort(() => Math.random() - 0.5)
                    : albTracks;
                  clearUpNext();
                  list.slice(1).reverse().forEach((tr) => addToUpNext(tr.id));
                  handleTrackPlayClick(list[0]);
                }}
                onSeek={handleSeek}
                onPrev={handlePrevTrack}
                onNext={handleNextTrack}
                onToggleShuffle={toggleShuffle}
                onToggleLike={handleLikeTrack}
                onOpenRepost={(tr) => {
                  setRepostTarget(tr);
                  setRepostNote('');
                }}
                onOpenLyricPoster={(tr) => setLyricPosterTrack(tr)}
                onOpenReelsClip={(tr) => setReelsClipTrack(tr)}
                onCreateRemix={(tr) => {
                  setRemixSourceTrack(tr);
                  openUploadPage();
                }}
                onJoinPremiereGala={async (tr) => {
                  const galaCode = `GALA-${tr.id.replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase()}`;
                  handleTrackPlayClick(tr);
                  setActiveRoomCode(galaCode);
                  setRoomModalOpen(true);
                }}
                onOpenPlaylistPicker={(tr) => setPlaylistPickerTrack(tr)}
                onCopyLink={(tr) => {
                  const url = buildShareTrackUrl(tr.id, tr.demoToken);
                  navigator.clipboard?.writeText(url).catch(() => {});
                  showToast(
                    'success',
                    tr.isUnlistedDemo
                      ? lang === 'en'
                        ? 'Private demo link copied!'
                        : 'Özel demo linki kopyalandı!'
                      : lang === 'en'
                        ? 'Share link copied!'
                        : 'Paylaşım bağlantısı kopyalandı!'
                  );
                }}
                onSelectArtist={(artistName) => openArtistProfile(artistName)}
                onAddComment={(trackId, text) => {
                  const sec = activeTrackId === trackId ? Math.floor(currentTime) : 0;
                  addComment(trackId, autoAuthor, text, sec);
                  if (cloudUser) {
                    publishCommunityComment(trackId, autoAuthor, text, sec).catch(() => {});
                  }
                }}
                onToggleCommentLike={toggleCommentLike}
                onSeekToTimestamp={(tr, sec) => {
                  if (activeTrackId !== tr.id) handleTrackPlayClick(tr);
                  handleSeek(sec);
                }}
              />
            </section>
          );
        })()}

        {/* AYRI SAYFA: SANATÇI / KULLANICI PROFİLİ */}
        {tab === 'sanatci' && selectedArtist && (
          <section className="space-y-4">
              <ArtistProfilePanel
                artist={selectedArtist}
                tracks={approvedTracks}
                playlists={(() => {
                  const isMine = Boolean(
                    cloudUser &&
                      normalizeArtistKey(myProfile.displayName || cloudUser.displayName || '') ===
                        normalizeArtistKey(selectedArtist)
                  );
                  if (isMine) return playlists;
                  const pub = publicProfiles.find(
                    (p) => normalizeArtistKey(p.displayName) === normalizeArtistKey(selectedArtist)
                  );
                  return pub?.playlists ?? [];
                })()}
                reposts={reposts}
                currentUserUid={cloudUser?.uid}
                isAdmin={isAdmin}
                isFollowed={followedArtists.includes(selectedArtist)}
                isOwnProfile={Boolean(
                  cloudUser &&
                    normalizeArtistKey(myProfile.displayName || cloudUser.displayName || '') ===
                      normalizeArtistKey(selectedArtist)
                )}
                accountRole={myProfile.accountRole || 'artist'}
                onChangeAccountRole={(nextRole) => {
                  updateMyProfile({ accountRole: nextRole }, cloudUser?.uid);
                  showToast(
                    'success',
                    nextRole === 'listener'
                      ? lang === 'en'
                        ? 'Switched to Listener account.'
                        : 'Dinleyici hesabına geçildi.'
                      : lang === 'en'
                        ? 'Switched to Artist account.'
                        : 'Sanatçı hesabına geçildi.'
                  );
                }}
                cloudFollowerCount={cloudFollowerCounts[normalizeArtistKey(selectedArtist)] ?? 0}
                isVerified={isArtistVerified(selectedArtist)}
                initialTab={selectedArtistTab}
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
                    bannerDataUrl: localProf?.bannerDataUrl || pubProf?.bannerDataUrl,
                    instagram: localProf?.instagram || pubProf?.instagram,
                    youtube: localProf?.youtube || pubProf?.youtube,
                    website: localProf?.website || pubProf?.website,
                    events:
                      localProf?.events && localProf.events.length > 0
                        ? localProf.events
                        : pubProf?.events,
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
                tasteMatch={(() => {
                  if (!cloudUser) return null;
                  const pub = publicProfiles.find(
                    (p) =>
                      normalizeArtistKey(p.displayName) ===
                      normalizeArtistKey(selectedArtist)
                  );
                  if (!pub || pub.uid === cloudUser.uid) return null;
                  return computeTasteMatch(myTasteProfile, pub.tasteProfile, lang);
                })()}
                earlyBadges={(() => {
                  const isMine = Boolean(
                    cloudUser &&
                      normalizeArtistKey(myProfile.displayName || cloudUser.displayName || '') ===
                        normalizeArtistKey(selectedArtist)
                  );
                  if (isMine) return earlyBadges;
                  const pub = publicProfiles.find(
                    (p) =>
                      normalizeArtistKey(p.displayName) ===
                      normalizeArtistKey(selectedArtist)
                  );
                  return pub?.earlyBadges ?? [];
                })()}
                broadcasts={artistBroadcasts.filter(
                  (bc) => bc.artistKey === normalizeArtistKey(selectedArtist)
                )}
                onPublishBroadcast={async (text) => {
                  await publishArtistBroadcast({ artistName: selectedArtist, text });
                  showToast(
                    'success',
                    lang === 'en'
                      ? 'Announcement sent to your followers!'
                      : 'Sahne arkası duyurun paylaşıldı!'
                  );
                }}
                onDeleteBroadcast={async (id) => {
                  await deleteArtistBroadcast(id);
                  showToast(
                    'success',
                    lang === 'en' ? 'Announcement removed.' : 'Duyuru silindi.'
                  );
                }}
                topSupporters={(() => {
                  const key = normalizeArtistKey(selectedArtist);
                  const scores = new Map<string, { score: number; actions: string[] }>();
                  const bump = (name: string, pts: number, label: string) => {
                    const clean = name.trim();
                    if (!clean || normalizeArtistKey(clean) === key) return;
                    const prev = scores.get(clean) || { score: 0, actions: [] };
                    prev.score += pts;
                    if (!prev.actions.includes(label)) prev.actions.push(label);
                    scores.set(clean, prev);
                  };
                  const artistTrackIds = new Set(
                    approvedTracks
                      .filter((t) => normalizeArtistKey(t.artist) === key)
                      .map((t) => t.id)
                  );
                  for (const tr of approvedTracks) {
                    if (!artistTrackIds.has(tr.id)) continue;
                    for (const c of tr.comments) {
                      bump(c.author, 2, lang === 'en' ? 'Comment' : 'Yorum');
                    }
                  }
                  for (const rp of reposts) {
                    if (artistTrackIds.has(rp.trackId)) {
                      bump(rp.authorName, 4, lang === 'en' ? 'Repost' : 'Tekrar Paylaşım');
                    }
                  }
                  for (const p of publicProfiles) {
                    const matchedEarly = (p.earlyBadges || []).filter(
                      (b) => normalizeArtistKey(b.artist) === key
                    );
                    if (matchedEarly.length > 0) {
                      bump(
                        p.displayName,
                        5 * matchedEarly.length,
                        lang === 'en' ? 'Early 50' : 'İlk 50 Keşifçi'
                      );
                    }
                  }
                  return Array.from(scores.entries())
                    .sort((a, b) => b[1].score - a[1].score)
                    .slice(0, 3)
                    .map(([name, info]) => ({
                      name,
                      score: info.score,
                      detail: info.actions.slice(0, 2).join(' · '),
                    }));
                })()}
                upcomingTracks={upcomingTracks.filter(
                  (t) => normalizeArtistKey(t.artist) === normalizeArtistKey(selectedArtist)
                )}
                preSavedTrackIds={myPreSavedIds}
                preSaveCounts={preSaveCounts}
                onTogglePreSave={handleTogglePreSave}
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
                    openMessagesPage(pub.uid);
                  };
                })()}
                onPlayTrack={handleTrackPlayClick}
                onPlayPlaylist={(plId) => {
                  const isMine = playlists.some((p) => p.id === plId);
                  if (isMine) {
                    playPlaylist(plId);
                    return;
                  }
                  const pub = publicProfiles.find(
                    (p) => normalizeArtistKey(p.displayName) === normalizeArtistKey(selectedArtist)
                  );
                  const pl = pub?.playlists?.find((p) => p.id === plId);
                  const first = pl?.trackIds
                    .map((id) => approvedTracks.find((tr) => tr.id === id))
                    .find((tr): tr is Track => Boolean(tr));
                  if (first) handleTrackPlayClick(first);
                }}
                onOpenTrackDetail={(tr) => openAlbumPage(tr.id)}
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
          </section>
        )}

        {/* AYRI SAYFA: MESAJLAR & BERABER DİNLE */}
        {tab === 'mesajlar' && (
          <DirectMessagesModal
            isOpen={true}
            asPage={true}
            darkMode={darkMode}
            lang={lang}
            currentUserUid={cloudUser?.uid}
            currentUserName={myProfile.displayName || cloudUser?.displayName || 'Dinleyici'}
            currentUserAvatar={myProfile.avatarDataUrl || cloudUser?.photoURL || undefined}
            myTasteProfile={myTasteProfile}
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
            onClose={navigateBack}
          />
        )}

        {/* AYRI SAYFA: PARÇA YÜKLE */}
        {tab === 'yukle' && !isListener && (
          <UploadTrackModal
            isOpen={true}
            asPage={true}
            darkMode={darkMode}
            lang={lang}
            initialLyrics={uploadDraftLyrics}
            remixSourceTrack={remixSourceTrack}
            artistName={
              myProfile.displayName ||
              cloudUser?.displayName ||
              (lang === 'en' ? 'Independent Artist' : 'Bağımsız Sanatçı')
            }
            onClose={() => {
              setRemixSourceTrack(null);
              navigateBack();
            }}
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
                  audioUrl: pre.r2AudioUrl || finalTrack.audioUrl,
                  audioType: pre.r2AudioUrl ? 'static' : finalTrack.audioType,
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

                onStatus(
                  finalTrack.isUnlistedDemo
                    ? 'Gizli demo hazırlanıyor...'
                    : isAdmin
                      ? 'Parça yayınlanıyor...'
                      : 'Parça incelemeye gönderiliyor...'
                );
                await publishCommunityTrack(finalTrack, null, pre);
              }
              setCurrentTime(0);
              publishTrack(finalTrack);
              if (finalTrack.isUnlistedDemo) {
                const demoUrl = buildShareTrackUrl(finalTrack.id, finalTrack.demoToken);
                navigator.clipboard?.writeText(demoUrl).catch(() => {});
                setUnlockedDemoTrackId(finalTrack.id);
                showToast(
                  'success',
                  lang === 'en'
                    ? 'Private demo ready! Invite link copied to clipboard.'
                    : 'Gizli demo hazır! Özel davet linki panoya kopyalandı.'
                );
                window.setTimeout(() => openAlbumPage(finalTrack.id), 150);
              } else if (!isAdmin) {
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
        )}

        {/* AYRI SAYFA: AYARLAR */}
        {tab === 'ayarlar' && (
          <section className="mx-auto max-w-4xl space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={navigateBack}
                  aria-label={lang === 'en' ? 'Back' : 'Geri'}
                  className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition ${
                    darkMode
                      ? 'border-[#242429] bg-[#131316] text-neutral-300 hover:border-[#ff5500] hover:text-white'
                      : 'border-neutral-200 bg-white text-neutral-700 hover:text-neutral-950'
                  }`}
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <div>
                  <h1 className="text-xl font-extrabold tracking-tight">
                    {lang === 'en' ? 'Settings' : 'Ayarlar'}
                  </h1>
                  <p className="text-xs text-neutral-400">
                    {lang === 'en'
                      ? 'Audio engine, appearance, app shortcuts & account management'
                      : 'Ses motoru, görünüm, uygulama kısayolları ve hesap yönetimi'}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* Ses & Oynatıcı Ayarları */}
              <div className={`space-y-4 rounded-2xl border p-5 ${cardCls}`}>
                <div className="text-sm font-bold">{t.playerSettings}</div>
                <label
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                    darkMode
                      ? 'border-[#242429] bg-[#0B0B0D] text-neutral-100'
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

                <label
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                    darkMode
                      ? 'border-[#242429] bg-[#0B0B0D] text-neutral-100'
                      : 'border-neutral-200 bg-neutral-50 text-neutral-800'
                  }`}
                >
                  <span>
                    {lang === 'en'
                      ? 'Automatic Loudness Normalization (Leveling)'
                      : 'Otomatik Ses Seviyesi Normalizasyonu (Loudness)'}
                  </span>
                  <input
                    type="checkbox"
                    checked={loudnessNormalize}
                    onChange={(e) => setLoudnessNormalize(e.target.checked)}
                    className="accent-[#ff5500]"
                  />
                </label>

                {/* Kişisel Mat Stüdyo Vurgu Rengi */}
                <div className={`border-t pt-4 ${borderCls}`}>
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-neutral-400">
                    <Palette className="h-3.5 w-3.5 text-[#ff5500]" />
                    {lang === 'en' ? 'Matte Studio Accent Color' : 'Kişisel Mat Stüdyo Vurgu Rengi'}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        ['orange', 'Turuncu', '#ff5500'],
                        ['gold', 'Altın', '#eab308'],
                        ['crimson', 'Kızıl', '#e11d48'],
                        ['emerald', 'Zümrüt', '#10b981'],
                        ['ice', 'Buz Mavisi', '#38bdf8'],
                      ] as [AccentTheme, string, string][]
                    ).map(([key, label, hex]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setAccentTheme(key)}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                          accentTheme === key
                            ? 'border-white bg-white/10 text-white'
                            : 'border-[#242429] bg-[#0B0B0D] text-neutral-400 hover:text-white'
                        }`}
                      >
                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: hex }} />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className={`border-t pt-4 ${borderCls}`}>
                  <div className="mb-2.5 text-xs font-semibold text-neutral-400">
                    {t.defaultAudioProfile}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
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
                        className={`cursor-pointer rounded-full border px-3 py-2 text-xs font-semibold transition ${
                          spatialMode === mode
                            ? darkMode
                              ? 'border-white bg-white text-neutral-950'
                              : 'border-neutral-900 bg-neutral-900 text-white'
                            : darkMode
                              ? 'border-[#242429] bg-[#0B0B0D] text-neutral-300 hover:border-[#3F3F46] hover:text-white'
                              : 'border-neutral-200 bg-neutral-100 text-neutral-800 hover:bg-neutral-200/70'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className={`border-t pt-4 ${borderCls}`}>
                  <div className="mb-2.5 text-xs font-semibold text-neutral-400">
                    {lang === 'en' ? '5-Band Manual EQ' : '5-Bant Manuel EQ'}
                  </div>
                  <div className="mb-3 flex flex-wrap gap-1.5">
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
                          className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                            activeEqPreset === presetName
                              ? 'border-[#ff5500] bg-[#ff5500] text-white'
                              : darkMode
                                ? 'border-[#242429] bg-[#0B0B0D] text-neutral-400 hover:text-white'
                                : 'border-neutral-200 bg-neutral-100 text-neutral-700 hover:text-neutral-950'
                          }`}
                        >
                          {presetLabel}
                        </button>
                      );
                    })}
                  </div>
                  <div className="space-y-2">
                    {EQ_LABELS.map((lbl, idx) => (
                      <div key={lbl} className="flex items-center gap-3 text-xs">
                        <span className={darkMode ? 'w-12 text-neutral-400' : 'w-12 text-neutral-600'}>{lbl}</span>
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
                          className="h-1.5 flex-1 accent-[#ff5500]"
                        />
                        <span className={`w-8 text-right font-mono tabular-nums ${darkMode ? 'text-neutral-400' : 'text-neutral-600'}`}>
                          {eqGains[idx] > 0 ? `+${eqGains[idx]}` : eqGains[idx]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Sağ Sütun: Görünüm, Uygulama ve Oturum */}
              <div className="space-y-5">
                <div className={`space-y-3 rounded-2xl border p-5 ${cardCls}`}>
                  <div className="text-sm font-bold">
                    {lang === 'en' ? 'Appearance & Language' : 'Görünüm & Dil'}
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setLang((l) => (l === 'tr' ? 'en' : 'tr'))}
                      className={`flex-1 cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold uppercase transition ${
                        darkMode
                          ? 'border-[#242429] bg-[#0B0B0D] text-neutral-200 hover:border-[#3F3F46] hover:text-white'
                          : 'border-neutral-300 bg-neutral-100 text-neutral-800'
                      }`}
                    >
                      {lang === 'tr' ? 'Dil: Türkçe (TR)' : 'Language: EN'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDarkMode((d) => !d)}
                      className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                        darkMode
                          ? 'border-[#242429] bg-[#0B0B0D] text-neutral-200 hover:border-[#3F3F46] hover:text-white'
                          : 'border-neutral-300 bg-neutral-100 text-neutral-800'
                      }`}
                    >
                      {darkMode ? <Sun className="h-4 w-4 text-[#ff5500]" /> : <Moon className="h-4 w-4 text-[#ff5500]" />}
                      {darkMode ? (lang === 'en' ? 'Light Mode' : 'Açık Tema') : lang === 'en' ? 'Dark Mode' : 'Koyu Tema'}
                    </button>
                  </div>
                </div>

                <div className={`space-y-3 rounded-2xl border p-5 ${cardCls}`}>
                  <div className="text-sm font-bold">
                    {lang === 'en' ? 'App & Quick Tools' : 'Uygulama & Hızlı Araçlar'}
                  </div>
                  <button
                    type="button"
                    onClick={handleInstallAppClick}
                    className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#ff5500]/40 bg-[#ff5500]/15 px-4 py-2.5 text-left text-xs font-bold text-[#ff5500] transition hover:bg-[#ff5500]/25"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Download className="h-4 w-4 shrink-0" />
                      <span>{lang === 'en' ? 'Add to Home Screen' : 'Ana Ekrana Ekle'}</span>
                    </span>
                    <span className="text-[10px] font-medium opacity-80">iOS · PC · Android</span>
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRoomModalOpen(true)}
                      className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                        activeRoom
                          ? 'border-[#ff5500] bg-[#ff5500]/10 text-[#ff5500]'
                          : darkMode
                            ? `${borderCls} bg-[#0B0B0D] text-neutral-200 hover:border-[#3F3F46]`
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
                        onClick={() => setCollabOpen(true)}
                        className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                          darkMode
                            ? `${borderCls} bg-[#0B0B0D] text-neutral-200 hover:border-[#3F3F46]`
                            : 'border-neutral-200 bg-neutral-100 text-neutral-800'
                        }`}
                      >
                        <Handshake className="h-3.5 w-3.5 text-[#ff5500]" />
                        <span>Collab</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIntroOpen(true)}
                      className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                        darkMode
                          ? `${borderCls} bg-[#0B0B0D] text-neutral-300 hover:text-white`
                          : 'border-neutral-200 bg-neutral-100 text-neutral-800'
                      }`}
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      {lang === 'en' ? 'Intro' : 'Tanıtım'}
                    </button>
                    <a
                      href="https://appgallery.huawei.com/app/C120347053"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/12 px-3 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/20"
                    >
                      <Download className="h-3.5 w-3.5" /> AppGallery
                    </a>
                    <a
                      href="https://github.com/osmanuguz/OzSound_Mobile/releases/latest/download/OzSound-v1.14.0-release.apk"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="col-span-2 flex items-center justify-center gap-1.5 rounded-xl border border-[#ff5500]/35 bg-[#ff5500]/12 px-3 py-2 text-xs font-semibold text-[#ff5500] hover:bg-[#ff5500]/20"
                    >
                      <Smartphone className="h-3.5 w-3.5" /> Android APK (v1.14.0)
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        const exportObj = {
                          exportedAt: new Date().toISOString(),
                          profile: myProfile,
                          likedTrackIds: tracks.filter((t) => t.likedByMe).map((t) => t.id),
                          followedArtists,
                          playlists,
                          earlyBadges,
                          discoveryStreak,
                          timeCapsules,
                        };
                        const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: 'application/json' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `ozsound-yedek-${new Date().toISOString().slice(0, 10)}.json`;
                        a.click();
                        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
                        showToast('success', lang === 'en' ? 'Your OzSound backup (JSON) was downloaded.' : 'OzSound verilerin JSON olarak indirildi.');
                      }}
                      className="col-span-2 flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-2 text-xs font-semibold text-neutral-200 hover:bg-white/10"
                    >
                      <Download className="h-3.5 w-3.5 text-[#ff5500]" />
                      {lang === 'en' ? 'Export My Data (JSON Backup)' : 'Verilerimi Dışa Aktar (JSON Yedek)'}
                    </button>
                  </div>
                  <div className="rounded-xl border border-white/8 bg-[#0B0B0D] p-3 text-[11px] text-neutral-400">
                    <div className="mb-1 font-bold text-neutral-300">
                      {lang === 'en' ? 'Keyboard Shortcuts' : 'Klavye Kısayolları'}
                    </div>
                    <div>
                      <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-white">Space</kbd> Oynat ·{' '}
                      <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-white">←/→</kbd> ±5sn ·{' '}
                      <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-white">L</kbd> Beğen ·{' '}
                      <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-white">M</kbd> Sessiz ·{' '}
                      <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-white">K</kbd> Karaoke ·{' '}
                      <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-white">C</kbd> Sürüş ·{' '}
                      <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-white">F</kbd> Odak
                    </div>
                  </div>
                </div>

                {cloudUser && (
                  <div className={`space-y-2.5 rounded-2xl border p-5 ${cardCls}`}>
                    <div className="text-sm font-bold">
                      {lang === 'en' ? 'Account & Session' : 'Hesap & Oturum'}
                    </div>
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={handleSignOut}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-red-500/40 bg-red-500/12 px-4 py-2.5 text-xs font-bold text-red-400 transition hover:bg-red-500/20 hover:text-red-300"
                    >
                      <LogOut className="h-4 w-4" />
                      {lang === 'en' ? 'Sign Out' : 'Hesaptan Çık'}
                    </button>
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={async () => {
                        const ok1 = window.confirm(
                          lang === 'en'
                            ? 'Are you sure you want to permanently delete your OzSound account? This cannot be undone.'
                            : 'OzSound hesabını kalıcı olarak silmek istediğine emin misin? Bu işlem geri alınamaz.'
                        );
                        if (!ok1) return;
                        setAuthBusy(true);
                        try {
                          await deleteMyAccount();
                          resetUserSession();
                          setSelectedArtist(null);
                          setSelectedDetailTrackId(null);
                          setTab('kesfet');
                          showToast(
                            'success',
                            lang === 'en'
                              ? 'Your account has been permanently deleted.'
                              : 'Hesabın kalıcı olarak silindi.'
                          );
                        } catch (err: unknown) {
                          const msg = err instanceof Error ? err.message : 'Hesap silinemedi.';
                          showToast('error', msg);
                        } finally {
                          setAuthBusy(false);
                        }
                      }}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-red-500/25 bg-transparent px-4 py-2 text-xs font-semibold text-red-400/80 transition hover:border-red-500/60 hover:bg-red-500/15 hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {lang === 'en' ? 'Delete Account Permanently' : 'Hesabı Kalıcı Sil'}
                    </button>
                  </div>
                )}
              </div>
            </div>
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
                        draggable
                        onDragStart={() => setDragQueueIdx(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (dragQueueIdx !== null && dragQueueIdx !== idx) {
                            reorderUpNext(dragQueueIdx, idx);
                          }
                          setDragQueueIdx(null);
                        }}
                        onDragEnd={() => setDragQueueIdx(null)}
                        className={`flex cursor-grab items-center justify-between gap-2 px-4 py-2.5 text-sm active:cursor-grabbing ${
                          dragQueueIdx === idx ? 'opacity-50' : ''
                        }`}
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
              <button
                type="button"
                onClick={() => {
                  const raw = window.prompt(
                    lang === 'en'
                      ? 'Paste collaborative playlist code (OZPL-...):'
                      : 'Ortak çalma listesi kodunu yapıştır (OZPL-...):'
                  );
                  if (!raw || !raw.trim()) return;
                  try {
                    const cleaned = raw.trim().replace(/^OZPL-/i, '');
                    const json = decodeURIComponent(escape(window.atob(cleaned)));
                    const parsed = JSON.parse(json) as { n?: string; t?: string[] };
                    if (Array.isArray(parsed.t)) {
                      importCollaborativePlaylist(parsed.n || 'Ortak Liste', parsed.t);
                      showToast(
                        'success',
                        lang === 'en'
                          ? `Joined collaborative playlist "${parsed.n || 'Playlist'}"!`
                          : `"${parsed.n || 'Ortak Liste'}" ortak listesine katıldın!`
                      );
                    } else {
                      throw new Error('invalid');
                    }
                  } catch {
                    showToast(
                      'error',
                      lang === 'en'
                        ? 'Invalid collaborative playlist code.'
                        : 'Geçersiz ortak liste kodu.'
                    );
                  }
                }}
                className={`inline-flex cursor-pointer items-center gap-1 rounded border px-3 py-1.5 text-xs font-medium transition hover:border-[#ff5500] hover:text-[#ff5500] ${borderCls}`}
              >
                <Users className="h-3.5 w-3.5" />
                {lang === 'en' ? 'Join Collab' : 'Ortak Liste Katıl'}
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
                            try {
                              const payload = JSON.stringify({ n: pl.name, t: pl.trackIds });
                              const code = `OZPL-${window.btoa(unescape(encodeURIComponent(payload)))}`;
                              navigator.clipboard?.writeText(code).catch(() => {});
                              showToast(
                                'success',
                                lang === 'en'
                                  ? 'Collaborative playlist code copied!'
                                  : 'Ortak liste kodu kopyalandı! Arkadaşına gönder.'
                              );
                            } catch {
                              // ignore
                            }
                          }}
                          title={
                            lang === 'en'
                              ? 'Copy collaborative code'
                              : 'Ortak liste kodunu kopyala'
                          }
                          className={`cursor-pointer rounded border p-1 text-neutral-500 hover:border-[#ff5500] hover:text-[#ff5500] ${borderCls}`}
                        >
                          <Users className="h-3.5 w-3.5" />
                        </button>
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
            {/* Yönetici Sayfası Kısayolu (Ayrı #/admin sayfasına taşındı) */}
            {isAdmin && (
              <div
                className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 ${
                  darkMode
                    ? 'border-[#1F1F24] bg-[#111114]'
                    : 'border-neutral-200 bg-white'
                }`}
              >
                <div className="flex items-center gap-2.5 text-xs">
                  <ShieldCheck className="h-4 w-4 text-[#ff5500]" />
                  <span className="font-semibold">
                    {lang === 'en' ? 'Admin Console' : 'Yönetici Paneli'}
                  </span>
                  <span className="text-neutral-500">
                    ·{' '}
                    {pendingTracks.length > 0
                      ? `${pendingTracks.length} parça onay bekliyor`
                      : 'Onay bekleyen parça yok'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleNavigateTab('admin')}
                  className="cursor-pointer rounded-md bg-[#ff5500] px-3 py-1.5 text-xs font-semibold text-white transition hover:brightness-110"
                >
                  {lang === 'en' ? 'Open Admin Page →' : 'Yönetici Sayfasını Aç →'}
                </button>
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
              onOpenUpload={openUploadPage}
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

            {/* 7 Günlük Dinlenme Trendi & Sanatçı Analitiği */}
            {(() => {
              const baseTotal = Math.max(70, studioStats.totalPlays);
              const weights = [0.11, 0.14, 0.12, 0.16, 0.19, 0.15, 0.13];
              const dayLabels =
                lang === 'en'
                  ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
                  : ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
              const dailyPlays = weights.map((w) => Math.max(8, Math.round(baseTotal * w)));
              const maxDay = Math.max(1, ...dailyPlays);
              const topTrack = [...approvedTracks].sort((a, b) => b.plays - a.plays)[0];
              const engagementPct =
                studioStats.totalPlays > 0
                  ? ((studioStats.totalLikes / studioStats.totalPlays) * 100).toFixed(1)
                  : '0.0';
              return (
                <div className={`rounded-2xl border p-4 sm:p-5 ${cardCls}`}>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#ff5500]">
                        {lang === 'en' ? 'Studio Analytics' : 'Stüdyo Analitiği'}
                      </div>
                      <h2 className="text-sm font-bold">
                        {lang === 'en' ? '7-Day Listening Trend' : '7 Günlük Dinlenme Trendi'}
                      </h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className={`rounded-full border px-2.5 py-1 font-semibold ${borderCls}`}>
                        {lang === 'en' ? 'Engagement' : 'Etkileşim'}: %{engagementPct}
                      </span>
                      <span className={`rounded-full border px-2.5 py-1 font-semibold ${borderCls}`}>
                        {lang === 'en' ? 'Following' : 'Takip'}: {followedArtists.length}
                      </span>
                    </div>
                  </div>
                  <div className="grid h-32 grid-cols-7 items-end gap-2 pt-2">
                    {dailyPlays.map((val, idx) => {
                      const heightPct = Math.max(14, Math.round((val / maxDay) * 100));
                      const isPeak = val === maxDay;
                      return (
                        <div key={dayLabels[idx]} className="flex h-full flex-col items-center justify-end gap-1.5">
                          <span className="text-[10px] font-semibold tabular-nums text-neutral-500">
                            {val}
                          </span>
                          <div className="flex w-full flex-1 items-end">
                            <div
                              className={`w-full rounded-t-md transition-all ${
                                isPeak
                                  ? 'bg-[#ff5500]'
                                  : darkMode
                                    ? 'bg-white/15 hover:bg-white/25'
                                    : 'bg-neutral-300 hover:bg-neutral-400'
                              }`}
                              style={{ height: `${heightPct}%` }}
                            />
                          </div>
                          <span className="text-[10px] font-medium text-neutral-500">
                            {dayLabels[idx]}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  {topTrack && (
                    <div
                      className={`mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs ${borderCls}`}
                    >
                      <span className="text-neutral-500">
                        {lang === 'en' ? 'Top Performing Track:' : 'En Çok Dinlenen Parça:'}{' '}
                        <strong className={darkMode ? 'text-neutral-100' : 'text-neutral-900'}>
                          {topTrack.title}
                        </strong>{' '}
                        ({topTrack.artist})
                      </span>
                      <span className="font-semibold tabular-nums text-[#ff5500]">
                        {topTrack.plays.toLocaleString('tr-TR')}{' '}
                        {lang === 'en' ? 'plays' : 'dinlenme'}
                      </span>
                    </div>
                  )}
                </div>
              );
            })()}

            <StudioTools
              darkMode={darkMode}
              lang={lang}
              artistName={myProfile.displayName || cloudUser?.displayName || 'Bağımsız Sanatçı'}
              myTracks={tracks.filter(
                (t) => Boolean(cloudUser?.uid && t.ownerUid && t.ownerUid === cloudUser.uid)
              )}
              onExportLyricsToUpload={(draft) => {
                setUploadDraftLyrics(draft);
                openUploadPage();
              }}
            />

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
                  onClick={openUploadPage}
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
                          <button
                            type="button"
                            onClick={() => openAlbumPage(t.id)}
                            className="cursor-pointer font-medium hover:text-[#ff5500]"
                          >
                            {t.title}
                          </button>
                          {t.isUnlistedDemo ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#ff5500]/40 bg-[#ff5500]/15 px-2 py-0.5 text-[10px] font-semibold text-[#ff5500]">
                              <Lock className="h-2.5 w-2.5" />
                              Gizli Demo
                            </span>
                          ) : (t.moderationStatus ?? 'approved') === 'approved' ? (
                            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                              Yayında
                            </span>
                          ) : t.moderationStatus === 'pending' ? (
                            <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                              İnceleme Bekliyor
                            </span>
                          ) : (
                            <span className="rounded-full border border-red-500/35 bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-400">
                              Reddedildi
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
                        {t.isUnlistedDemo && (
                          <button
                            type="button"
                            onClick={() => {
                              const url = buildShareTrackUrl(t.id, t.demoToken);
                              navigator.clipboard?.writeText(url).catch(() => {});
                              showToast(
                                'success',
                                lang === 'en'
                                  ? 'Private demo link copied!'
                                  : 'Özel demo linki kopyalandı!'
                              );
                            }}
                            title={lang === 'en' ? 'Copy Private Demo Link' : 'Özel Demo Linkini Kopyala'}
                            className="cursor-pointer rounded-full border border-[#ff5500]/40 bg-[#ff5500]/12 px-2.5 py-1 text-[11px] font-semibold text-[#ff5500] hover:bg-[#ff5500]/20"
                          >
                            {lang === 'en' ? 'Copy Link' : 'Demo Linki'}
                          </button>
                        )}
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
        </Suspense>
        </main>

        {/* Kalıcı Sağ Sütun — Ultra-Sade "Şu An Çalıyor" Paneli (Tüm sayfalarda açık kalır, istenirse gizlenebilir) */}
        {rightPanelOpen && (
        <aside
          className={`hidden w-72 shrink-0 flex-col border-l px-5 py-4 lg:flex lg:h-full lg:overflow-y-auto xl:w-80 overscroll-contain ${
            darkMode ? 'border-[#1F1F24] bg-[#0C0C0E]' : 'border-neutral-200 bg-white'
          }`}
        >
          {(() => {
            const panelTrack =
              (activeTrack && (activeTrack.moderationStatus ?? 'approved') === 'approved'
                ? activeTrack
                : null) || approvedTracks[0];
            const queuedList = upNextIds
              .map((id) => approvedTracks.find((tr) => tr.id === id))
              .filter((tr): tr is Track => Boolean(tr));
            const fallbackNext = approvedTracks.filter(
              (tr) => !upNextIds.includes(tr.id) && tr.id !== panelTrack?.id
            );
            const panelUpNext = [...queuedList, ...fallbackNext].slice(0, 10);
            const allRecentReposts = reposts
              .map((r) => ({ repost: r, track: approvedTracks.find((tr) => tr.id === r.trackId) }))
              .filter((x): x is { repost: CloudRepost; track: Track } => Boolean(x.track));
            const recentReposts = repostsExpanded
              ? allRecentReposts
              : allRecentReposts.slice(0, 3);

            return (
              <div className="flex min-h-full flex-col pb-4">
                {panelTrack && (
                  <div className="flex flex-1 flex-col">
                    {/* Sade Panel Başlığı */}
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold tracking-tight text-neutral-300">
                        {lang === 'en' ? 'Now Playing' : 'Şu An Çalıyor'}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setNowPlayingOpen(true)}
                          title={lang === 'en' ? 'Full Screen' : 'Tam Ekran'}
                          className="cursor-pointer rounded p-1 text-neutral-500 transition hover:bg-[#17171B] hover:text-white"
                        >
                          <Maximize2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setRightPanelOpen(false)}
                          title={lang === 'en' ? 'Hide Panel' : 'Paneli Gizle'}
                          className="cursor-pointer rounded p-1 text-neutral-500 transition hover:bg-[#17171B] hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Temiz Kare Kapak (Üzerinde etiket/metin yok) */}
                    <button
                      type="button"
                      onClick={() => openAlbumPage(panelTrack.id)}
                      className="mt-4 block aspect-square w-full cursor-pointer overflow-hidden rounded-lg border border-[#1F1F24] bg-[#141418]"
                    >
                      {panelTrack.coverImageUrl ? (
                        <img
                          src={panelTrack.coverImageUrl}
                          alt={panelTrack.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[#18181D] text-4xl font-bold text-neutral-300">
                          {panelTrack.title.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </button>

                    {/* Başlık + Sanatçı (Sola hizalı) & Kalp */}
                    <div className="mt-3.5 flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => openAlbumPage(panelTrack.id)}
                          className="block w-full cursor-pointer truncate text-left text-[15px] font-semibold leading-snug hover:text-[#ff5500]"
                        >
                          {panelTrack.title}
                        </button>
                        <button
                          type="button"
                          onClick={() => openArtistProfile(panelTrack.artist)}
                          className="mt-0.5 block w-full cursor-pointer truncate text-left text-xs text-neutral-500 hover:text-neutral-200 hover:underline"
                        >
                          {panelTrack.artist}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleLikeTrack(panelTrack.id)}
                        aria-label={lang === 'en' ? 'Like' : 'Beğen'}
                        className="mt-0.5 cursor-pointer p-1 text-neutral-500 transition hover:text-[#ff5500]"
                      >
                        <Heart
                          className={`h-4 w-4 ${panelTrack.likedByMe ? 'fill-[#ff5500] text-[#ff5500]' : ''}`}
                        />
                      </button>
                    </div>

                    {/* 3 Alt Çizgili Panel Sekmesi: Sözler · Sıradaki · Ses */}
                    <div
                      className={`mt-4 flex items-center gap-5 border-b ${
                        darkMode ? 'border-[#1F1F24]' : 'border-neutral-200'
                      }`}
                    >
                      {(
                        [
                          ['lyrics', lang === 'en' ? 'Lyrics' : 'Sözler'],
                          ['queue', lang === 'en' ? 'Up Next' : 'Sıradaki'],
                          ['audio', lang === 'en' ? 'Audio' : 'Ses'],
                        ] as const
                      ).map(([key, label]) => {
                        const active = rightPanelTab === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setRightPanelTab(key)}
                            className={`-mb-px cursor-pointer border-b-2 pb-2 text-xs transition ${
                              active
                                ? 'border-[#ff5500] font-semibold text-white'
                                : 'border-transparent font-medium text-neutral-500 hover:text-neutral-200'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Sekme 1: Zamanlı Sözler */}
                    {rightPanelTab === 'lyrics' && (
                      <SideLiveLyrics
                        track={panelTrack}
                        isCurrent={activeTrackId === panelTrack.id}
                        isPlaying={isPlaying}
                        currentTime={currentTime}
                        darkMode={darkMode}
                        lang={lang}
                        onSeekLine={(sec) => {
                          if (activeTrackId !== panelTrack.id) {
                            handleTrackPlayClick(panelTrack);
                          }
                          handleSeek(sec);
                        }}
                      />
                    )}

                    {/* Sekme 2: Sıradaki Kuyruk */}
                    {rightPanelTab === 'queue' && (
                      <div className="mt-3 space-y-1">
                        {panelUpNext.length === 0 ? (
                          <div className="py-6 text-xs text-neutral-500">
                            {lang === 'en' ? 'Queue is empty.' : 'Sırada parça yok.'}
                          </div>
                        ) : (
                          panelUpNext.map((qTr) => (
                            <button
                              key={`rp-q-${qTr.id}`}
                              type="button"
                              onClick={() => handleTrackPlayClick(qTr)}
                              className={`flex w-full cursor-pointer items-center gap-2.5 rounded-md px-1.5 py-1.5 text-left transition ${
                                darkMode ? 'hover:bg-[#141418]' : 'hover:bg-neutral-100'
                              }`}
                            >
                              <div className="h-8 w-8 shrink-0 overflow-hidden rounded border border-[#1F1F24] bg-[#141418]">
                                {qTr.coverImageUrl ? (
                                  <img
                                    src={qTr.coverImageUrl}
                                    alt={qTr.title}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <span className="flex h-full w-full items-center justify-center text-[10px] font-semibold text-neutral-400">
                                    {qTr.title.slice(0, 2).toUpperCase()}
                                  </span>
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="truncate text-xs font-medium">{qTr.title}</div>
                                <div className="truncate text-[11px] text-neutral-500">
                                  {qTr.artist}
                                </div>
                              </div>
                              <span className="shrink-0 text-[10px] tabular-nums text-neutral-500">
                                {formatTime(qTr.durationSec)}
                              </span>
                            </button>
                          ))
                        )}
                      </div>
                    )}

                    {/* Sekme 3: Ses Kontrolleri (Ton ±6, FX, Loudness, Vokal Bastır) */}
                    {rightPanelTab === 'audio' && (
                      <div className="mt-4 space-y-4 text-xs">
                        <div>
                          <div className="mb-1.5 flex items-center justify-between text-[11px]">
                            <span className="text-neutral-400">
                              {lang === 'en' ? 'Transpose' : 'Ton (Transpoze)'}
                            </span>
                            <span className="tabular-nums font-semibold text-neutral-200">
                              {transposeSemitones > 0
                                ? `+${transposeSemitones}`
                                : transposeSemitones}{' '}
                              st
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setTransposeSemitones((v) => Math.max(-6, v - 1))
                              }
                              className="flex-1 cursor-pointer rounded-md border border-[#1F1F24] bg-[#141418] py-1 text-xs font-semibold text-neutral-200 hover:border-[#32323A]"
                            >
                              -1
                            </button>
                            <button
                              type="button"
                              onClick={() => setTransposeSemitones(0)}
                              className="cursor-pointer rounded-md border border-[#1F1F24] bg-[#141418] px-3 py-1 text-[11px] text-neutral-400 hover:text-white"
                            >
                              0
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setTransposeSemitones((v) => Math.min(6, v + 1))
                              }
                              className="flex-1 cursor-pointer rounded-md border border-[#1F1F24] bg-[#141418] py-1 text-xs font-semibold text-neutral-200 hover:border-[#32323A]"
                            >
                              +1
                            </button>
                          </div>
                        </div>

                        <div>
                          <div className="mb-1.5 text-[11px] text-neutral-400">
                            {lang === 'en' ? 'Audio Mode' : 'Ses Modu'}
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            {(
                              [
                                ['normal', 'Normal'],
                                ['slowed_reverb', 'Slowed'],
                                ['nightcore', 'Nightcore'],
                                ['practice_75', '0.75x Pratik'],
                              ] as const
                            ).map(([fxKey, fxLabel]) => (
                              <button
                                key={fxKey}
                                type="button"
                                onClick={() => setAudioFxPreset(fxKey)}
                                className={`cursor-pointer rounded-md border px-2 py-1.5 text-[11px] font-medium transition ${
                                  audioFxPreset === fxKey
                                    ? 'border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]'
                                    : 'border-[#1F1F24] bg-[#141418] text-neutral-400 hover:text-white'
                                }`}
                              >
                                {fxLabel}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-2 border-t border-[#1F1F24] pt-3">
                          <label className="flex cursor-pointer items-center justify-between text-[11px] text-neutral-300">
                            <span>{lang === 'en' ? 'Loudness Balance' : 'Ses Seviyesi Eşitle'}</span>
                            <input
                              type="checkbox"
                              checked={loudnessNormalize}
                              onChange={(e) => setLoudnessNormalize(e.target.checked)}
                              className="accent-[#ff5500]"
                            />
                          </label>
                          <label className="flex cursor-pointer items-center justify-between text-[11px] text-neutral-300">
                            <span>{lang === 'en' ? 'Vocal Suppress' : 'Vokal Bastır (Karaoke)'}</span>
                            <input
                              type="checkbox"
                              checked={karaokeMode}
                              onChange={(e) => setKaraokeMode(e.target.checked)}
                              className="accent-[#ff5500]"
                            />
                          </label>
                        </div>
                      </div>
                    )}

                    {/* Sade Alt Hızlı İşlemler */}
                    <div
                      className={`mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t pt-3.5 text-[11px] font-medium text-neutral-500 ${
                        darkMode ? 'border-[#1F1F24]' : 'border-neutral-200'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setLyricPosterTrack(panelTrack)}
                        className="cursor-pointer transition hover:text-white"
                      >
                        {lang === 'en' ? 'Lyric Poster' : 'Söz Posteri'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setReelsClipTrack(panelTrack)}
                        className="cursor-pointer transition hover:text-white"
                      >
                        {lang === 'en' ? 'Reels Clip' : 'Reels Klibi'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCarModeOpen(true)}
                        className="cursor-pointer transition hover:text-white"
                      >
                        {lang === 'en' ? 'Drive Mode' : 'Sürüş Modu'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openArtistProfile(panelTrack.artist, 'about')}
                        className="cursor-pointer transition hover:text-white"
                      >
                        {lang === 'en' ? 'Artist' : 'Sanatçı'}
                      </button>
                    </div>
                  </div>
                )}

                {allRecentReposts.length > 0 && (
                  <div className={`mt-5 border-t pt-4 ${darkMode ? 'border-[#1F1F24]' : 'border-neutral-200'}`}>
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                        {lang === 'en' ? 'Reposts' : 'Paylaşılanlar'}
                      </span>
                      {allRecentReposts.length > 3 && (
                        <button
                          type="button"
                          onClick={() => setRepostsExpanded((v) => !v)}
                          className="cursor-pointer text-[11px] font-medium text-neutral-500 transition hover:text-white"
                        >
                          {repostsExpanded
                            ? (lang === 'en' ? 'Less' : 'Daralt')
                            : (lang === 'en'
                                ? `All (${allRecentReposts.length})`
                                : `Tümü (${allRecentReposts.length})`)}
                        </button>
                      )}
                    </div>
                    <div className="space-y-2">
                      {recentReposts.map(({ repost, track }) => (
                        <button
                          key={`side-rp-${repost.id}`}
                          type="button"
                          onClick={() => handleTrackPlayClick(track)}
                          className={`flex w-full cursor-pointer items-center gap-2.5 rounded-md p-1 text-left transition ${
                            darkMode ? 'hover:bg-[#141418]' : 'hover:bg-neutral-100'
                          }`}
                        >
                          <div className="h-7 w-7 shrink-0 overflow-hidden rounded-full border border-[#1F1F24] bg-[#141418]">
                            {track.coverImageUrl ? (
                              <img
                                src={track.coverImageUrl}
                                alt={track.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[10px] font-bold text-neutral-300">
                                {repost.authorName.slice(0, 1).toUpperCase()}
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs text-neutral-200">{track.title}</div>
                            <div className="truncate text-[10px] text-neutral-500">
                              {repost.authorName} · {track.artist}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </aside>
        )}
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
            rememberReturnTab();
            setTab('yukle');
            pushHashRoute('/upload');
          } else {
            setPendingUploadAfterSetup(false);
          }
        }}
        onClose={() => {
          setArtistSetupOpen(false);
          setPendingUploadAfterSetup(false);
        }}
      />

      <Suspense fallback={null}>
      <NowPlayingModal
        isOpen={nowPlayingOpen}
        darkMode={darkMode}
        lang={lang}
        track={activeTrack}
        upNextTracks={(() => {
          const queued = upNextIds
            .map((id) => approvedTracks.find((tr) => tr.id === id))
            .filter((tr): tr is Track => Boolean(tr));
          const rest = approvedTracks.filter(
            (tr) => !upNextIds.includes(tr.id) && tr.id !== activeTrack?.id
          );
          return [...queued, ...rest].slice(0, 14);
        })()}
        isPlaying={isPlaying}
        currentTime={currentTime}
        spatialMode={spatialMode}
        audioFxPreset={audioFxPreset}
        shuffle={shuffle}
        repeatOne={repeatOne}
        volume={volume}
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
        onToggleLike={handleLikeTrack}
        onToggleShuffle={toggleShuffle}
        onToggleRepeatOne={toggleRepeatOne}
        onVolumeChange={setVolume}
        onPlayTrack={handleTrackPlayClick}
        onSpatialModeChange={setSpatialMode}
        onAudioFxChange={setAudioFxPreset}
        onOpenStoryShare={(t) => setStoryTrack(t)}
        onOpenLyricPoster={(t) => setLyricPosterTrack(t)}
        onOpenReelsClip={(t) => setReelsClipTrack(t)}
        onOpenTimeCapsule={() => setTimeCapsuleOpen(true)}
        onOpenAmbience={() => setAmbienceOpen(true)}
        onOpenPip={() => {
          setNowPlayingOpen(false);
          setPipOpen(true);
        }}
        transposeSemitones={transposeSemitones}
        onTransposeChange={setTransposeSemitones}
        vocalSuppress={karaokeMode}
        onToggleVocalSuppress={() => setKaraokeMode((v) => !v)}
        loudnessNormalize={loudnessNormalize}
        onToggleLoudnessNormalize={() => setLoudnessNormalize((v) => !v)}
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
        darkMode={darkMode}
        lang={lang}
        track={activeTrack}
        upNextTracks={(() => {
          const queued = upNextIds
            .map((id) => approvedTracks.find((tr) => tr.id === id))
            .filter((tr): tr is Track => Boolean(tr));
          const rest = approvedTracks.filter(
            (tr) => !upNextIds.includes(tr.id)
          );
          return [...queued, ...rest].slice(0, 12);
        })()}
        isPlaying={isPlaying}
        currentTime={currentTime}
        shuffle={shuffle}
        repeatOne={repeatOne}
        onClose={() => setCarModeOpen(false)}
        onTogglePlay={togglePlayPause}
        onPrev={handlePrevTrack}
        onNext={handleNextTrack}
        onSeek={handleSeek}
        onToggleLike={handleLikeTrack}
        onToggleShuffle={toggleShuffle}
        onToggleRepeatOne={toggleRepeatOne}
        onPlayTrack={handleTrackPlayClick}
      />

      <StoryShareModal
        track={storyTrack}
        darkMode={darkMode}
        onClose={() => setStoryTrack(null)}
      />

      <LyricPosterModal
        track={lyricPosterTrack}
        darkMode={darkMode}
        lang={lang}
        onClose={() => setLyricPosterTrack(null)}
      />

      <ReelsClipModal
        track={reelsClipTrack}
        darkMode={darkMode}
        lang={lang}
        onClose={() => setReelsClipTrack(null)}
      />

      <AmbiencePomodoroModal
        isOpen={ambienceOpen}
        darkMode={darkMode}
        lang={lang}
        onClose={() => setAmbienceOpen(false)}
      />

      <MoodRadioModal
        isOpen={moodRadioOpen}
        tracks={approvedTracks}
        darkMode={darkMode}
        lang={lang}
        onStartRadio={(queue, label) => {
          if (queue.length === 0) return;
          handleTrackPlayClick(queue[0]);
          clearUpNext();
          queue.slice(1).forEach((t) => addToUpNext(t.id));
          showToast('success', `${label} radyosu başlatıldı!`);
        }}
        onClose={() => setMoodRadioOpen(false)}
      />

      <TimeCapsuleModal
        isOpen={timeCapsuleOpen}
        activeTrack={activeTrack}
        capsules={timeCapsules}
        darkMode={darkMode}
        lang={lang}
        onAddCapsule={(entry) => {
          setTimeCapsules((prev) => {
            const next = [entry, ...prev];
            try {
              window.localStorage.setItem(CAPSULES_STORAGE_KEY, JSON.stringify(next));
            } catch {}
            return next;
          });
          showToast('success', lang === 'en' ? 'Time capsule sealed!' : 'Zaman kapsülü mühürlendi!');
        }}
        onDeleteCapsule={(id) => {
          setTimeCapsules((prev) => {
            const next = prev.filter((c) => c.id !== id);
            try {
              window.localStorage.setItem(CAPSULES_STORAGE_KEY, JSON.stringify(next));
            } catch {}
            return next;
          });
        }}
        onPlayTrackById={(tid) => {
          const tr = tracks.find((t) => t.id === tid);
          if (tr) handleTrackPlayClick(tr);
        }}
        onClose={() => setTimeCapsuleOpen(false)}
      />

      {/* Yüzen Mini Oynatıcı (Floating Picture-in-Picture Controller) */}
      {pipOpen && activeTrack && (
        <div className="fixed right-4 bottom-24 z-50 flex w-72 items-center gap-3 rounded-2xl border border-[#ff5500]/45 bg-[#111114]/95 p-3 shadow-2xl backdrop-blur-xl">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ff5500]/20 text-[#ff5500]">
            <Disc className={`h-5 w-5 ${isPlaying ? 'animate-spin' : ''}`} style={{ animationDuration: '4s' }} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1 text-[10px] font-bold text-[#ff7a33]">
              <PictureInPicture2 className="h-3 w-3" /> MİNİ OYNATICI
            </div>
            <div className="truncate text-xs font-extrabold text-white">{activeTrack.title}</div>
            <div className="truncate text-[10px] text-neutral-400">{activeTrack.artist}</div>
          </div>
          <button
            type="button"
            onClick={togglePlayPause}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
          </button>
          <button
            type="button"
            onClick={() => setPipOpen(false)}
            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 text-neutral-400 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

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
          openUploadPage();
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
        tracks={approvedTracks}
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
          const cleaned = code.trim().toUpperCase().replace(/\s+/g, '');
          const norm = /^\d{4,6}$/.test(cleaned) ? `OZ-${cleaned}` : cleaned;
          const exists = await checkListeningRoomExists(norm);
          if (!exists) return false;
          setActiveRoomCode(norm);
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
        onSuggestTrack={async (tr) => {
          if (!activeRoomCode) return;
          await suggestTrackToListeningRoom(activeRoomCode, {
            trackId: tr.id,
            title: tr.title,
            artist: tr.artist,
            addedBy: myProfile.displayName || cloudUser?.displayName || 'Dinleyici',
          });
        }}
        onVoteSuggestion={async (sugId) => {
          if (!activeRoomCode) return;
          await voteListeningRoomSuggestion(activeRoomCode, sugId);
        }}
        onPlaySuggestion={async (sug) => {
          if (!activeRoomCode) return;
          const found = approvedTracks.find((t) => t.id === sug.trackId);
          if (found) {
            handleTrackPlayClick(found);
          }
          await removeListeningRoomSuggestion(activeRoomCode, sug.id);
        }}
        onSendReaction={async (kind) => {
          if (!activeRoomCode) return;
          await sendListeningRoomReaction(
            activeRoomCode,
            myProfile.displayName || cloudUser?.displayName || 'Dinleyici',
            kind
          );
        }}
        onClose={() => setRoomModalOpen(false)}
      />
      </Suspense>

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
                    href="https://github.com/osmanuguz/OzSound_Mobile/releases/latest/download/OzSound-v1.14.0-release.apk"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#ff5500] px-4 py-1.5 text-[11px] font-bold text-white hover:brightness-110"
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
                className="cursor-pointer rounded-full bg-[#ff5500] px-5 py-2 text-xs font-bold text-white transition hover:brightness-110 disabled:opacity-50"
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

      {/* Çalma Listesine Ekle Modalı (Mat 2A) */}
      {playlistPickerTrack && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setPlaylistPickerTrack(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl ${
              darkMode
                ? 'border-[#242429] bg-[#131316] text-neutral-100'
                : 'border-neutral-200 bg-white text-neutral-900'
            }`}
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-bold">
                  <ListPlus className="h-4 w-4 text-[#ff5500]" />
                  {lang === 'en' ? 'Add to Playlist' : 'Çalma Listesine Ekle'}
                </div>
                <div className="mt-0.5 truncate text-xs text-neutral-500">
                  {playlistPickerTrack.title} · {playlistPickerTrack.artist}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPlaylistPickerTrack(null)}
                className="cursor-pointer rounded-full p-1 text-neutral-400 hover:text-current"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const name = quickPlaylistName.trim();
                if (!name) return;
                createPlaylist(name);
                const latest = useMusicStore.getState().playlists[0];
                if (latest) {
                  toggleTrackInPlaylist(latest.id, playlistPickerTrack.id);
                }
                setQuickPlaylistName('');
                showToast(
                  'success',
                  lang === 'en'
                    ? `Created "${name}" & added track!`
                    : `"${name}" oluşturuldu ve parça eklendi!`
                );
              }}
              className="mb-3 flex gap-2"
            >
              <input
                type="text"
                value={quickPlaylistName}
                onChange={(e) => setQuickPlaylistName(e.target.value)}
                placeholder={
                  lang === 'en' ? 'New playlist name...' : 'Yeni çalma listesi adı...'
                }
                className={`min-w-0 flex-1 rounded-xl border px-3 py-2 text-xs focus:border-[#ff5500] focus:outline-none ${borderCls} bg-transparent`}
              />
              <button
                type="submit"
                className="shrink-0 cursor-pointer rounded-xl bg-[#ff5500] px-3.5 py-2 text-xs font-bold text-white hover:brightness-110"
              >
                {lang === 'en' ? 'Create' : 'Oluştur'}
              </button>
            </form>

            <div className="max-h-64 space-y-1.5 overflow-y-auto">
              {playlists.length === 0 ? (
                <p className="py-4 text-center text-xs text-neutral-500">
                  {lang === 'en'
                    ? 'No playlists yet. Create one above.'
                    : 'Henüz çalma listen yok. Yukarıdan yeni bir liste oluştur.'}
                </p>
              ) : (
                playlists.map((pl) => {
                  const included = pl.trackIds.includes(playlistPickerTrack.id);
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => {
                        toggleTrackInPlaylist(pl.id, playlistPickerTrack.id);
                        showToast(
                          'success',
                          included
                            ? lang === 'en'
                              ? `Removed from "${pl.name}"`
                              : `"${pl.name}" listesinden çıkarıldı`
                            : lang === 'en'
                              ? `Added to "${pl.name}"`
                              : `"${pl.name}" listesine eklendi`
                        );
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                        included
                          ? 'border-[#ff5500]/50 bg-[#ff5500]/12 text-[#ff5500]'
                          : `${borderCls} hover:border-[#ff5500]/40`
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate font-semibold">{pl.name}</div>
                        <div className="text-[11px] text-neutral-500">
                          {pl.trackIds.length} {lang === 'en' ? 'tracks' : 'parça'}
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold">
                        {included ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            {lang === 'en' ? 'Added' : 'Eklendi'}
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            {lang === 'en' ? 'Add' : 'Ekle'}
                          </>
                        )}
                      </span>
                    </button>
                  );
                })
              )}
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
        onToggleLike={handleLikeTrack}
        onOpenNowPlaying={() => setNowPlayingOpen(true)}
        onOpenCarMode={() => setCarModeOpen(true)}
      />
    </div>
  );
}

function SideLiveLyrics({
  track,
  isCurrent,
  isPlaying,
  currentTime,
  darkMode,
  lang,
  onSeekLine,
}: {
  track: Track;
  isCurrent: boolean;
  isPlaying: boolean;
  currentTime: number;
  darkMode: boolean;
  lang: AppLang;
  onSeekLine: (sec: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef<HTMLButtonElement | null>(null);
  const lines = useMemo(
    () => parseTimedLyricsWithInterludes(track.lyrics, track.durationSec || 180),
    [track.lyrics, track.durationSec]
  );
  const activeIdx = isCurrent ? getActiveLyricIndex(lines, currentTime) : -1;

  useEffect(() => {
    if (!isCurrent || activeIdx < 0) return;
    if (currentTime <= 0.4 && !isPlaying) return;
    const container = containerRef.current;
    const activeEl = activeRef.current;
    if (!container || !activeEl) return;
    const targetTop =
      activeEl.offsetTop - container.clientHeight / 2 + activeEl.clientHeight / 2;
    container.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
  }, [activeIdx, isCurrent, isPlaying, track.id]);

  if (lines.length === 0) {
    return (
      <div className="mt-6 text-left text-xs text-neutral-500">
        {lang === 'en'
          ? 'Instrumental or no lyrics added yet.'
          : 'Bu parça enstrümantal veya henüz söz eklenmemiş.'}
      </div>
    );
  }

  return (
    <div className="mt-6">
      <div className="mb-3 flex items-center justify-between border-b border-[#1E1E22] pb-2">
        <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">
          {lang === 'en' ? 'Synced Lyrics' : 'Zamanlı Şarkı Sözleri'}
        </span>
      </div>
      <div
        ref={containerRef}
        className="relative max-h-64 space-y-2 overflow-y-auto overscroll-contain pr-1.5 text-left"
      >
        {lines.map((line, idx) => {
          if (!line.isInterlude && !line.text.trim()) return null;
          const isActive = idx === activeIdx;
          const isPast = activeIdx >= 0 && idx < activeIdx;
          const lineProgress = isActive
            ? Math.min(
                1,
                Math.max(
                  0,
                  (currentTime - line.timeSec) / Math.max(0.4, line.endSec - line.timeSec)
                )
              )
            : isPast
              ? 1
              : 0;

          if (line.isInterlude) {
            return (
              <button
                key={`${track.id}-sl-dot-${idx}`}
                ref={isActive ? activeRef : null}
                type="button"
                aria-label={lang === 'en' ? 'Jump to instrumental section' : 'Enstrümantal bölüme git'}
                onClick={() => onSeekLine(line.timeSec)}
                className="flex w-full cursor-pointer items-center gap-2 px-1 py-2 text-left"
              >
                {[0, 1, 2].map((dot) => {
                  const dotActive = isActive && lineProgress >= dot / 3;
                  return (
                    <span
                      key={dot}
                      className={`inline-block h-2.5 w-2.5 rounded-full transition-all duration-300 ${
                        darkMode ? 'bg-white' : 'bg-neutral-900'
                      }`}
                      style={{
                        opacity: isActive ? (dotActive ? 0.95 : 0.25) : 0.18,
                        transform: dotActive
                          ? 'translateY(-3px) scale(1.15)'
                          : 'translateY(0) scale(1)',
                      }}
                    />
                  );
                })}
              </button>
            );
          }

          return (
            <button
              key={`${track.id}-sl-${idx}`}
              ref={isActive ? activeRef : null}
              type="button"
              onClick={() => onSeekLine(line.timeSec)}
              className={`block w-full cursor-pointer rounded-lg px-1 py-1.5 text-left transition-all duration-300 ${
                isActive
                  ? darkMode
                    ? 'text-white'
                    : 'text-neutral-950'
                  : darkMode
                    ? 'text-neutral-300 hover:text-white'
                    : 'text-neutral-700 hover:text-black'
              }`}
            >
              {isActive ? (
                <span className="flex flex-wrap gap-x-1.5 gap-y-0.5 text-[16px] font-bold leading-snug tracking-tight">
                  {line.text
                    .split(/\s+/)
                    .filter(Boolean)
                    .map((word, wi, arr) => {
                      const ratio = wi / Math.max(arr.length, 1);
                      const lit = lineProgress >= ratio;
                      return (
                        <span
                          key={`${wi}-${word}`}
                          className="inline-block transition-all duration-200"
                          style={{
                            opacity: lit ? 1 : 0.32,
                            transform: lit ? 'translateY(-2px)' : 'translateY(0)',
                          }}
                        >
                          {word}
                        </span>
                      );
                    })}
                </span>
              ) : (
                <span
                  className="text-[14.5px] font-semibold leading-snug transition-opacity duration-300"
                  style={{ opacity: isPast ? 0.35 : 0.42 }}
                >
                  {line.text}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
