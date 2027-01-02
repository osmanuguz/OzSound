export const TRACK_GENRE_LIST = [
  'Türkçe Pop',
  'Pop',
  'Indie / Alternatif',
  'Rap / Hip-Hop',
  'Anadolu Rock',
  'Rock / Metal',
  'Arabesk / Fantezi',
  'Türk Halk Müziği',
  'Türk Sanat Müziği',
  'Lo-Fi / Beat',
  'Elektronik / EDM',
  'R&B / Soul',
  'Caz / Blues',
  'Klasik',
  'Akustik',
  'Enstrümantal',
] as const;

export type TrackGenre = 'Tümü' | (typeof TRACK_GENRE_LIST)[number];

export type SynthPreset = 'lofi' | 'indie' | 'anatolian' | 'trap' | 'acoustic' | 'synthpop';

export type AudioFxPreset = 'normal' | 'slowed_reverb' | 'nightcore' | 'practice_75';

export type AccentTheme = 'orange' | 'gold' | 'crimson' | 'emerald' | 'ice';

export interface ArtistSupportLinks {
  shopier?: string;
  buyMeACoffee?: string;
  patreon?: string;
  tickets?: string;
  spotify?: string;
  customLabel?: string;
  customUrl?: string;
}

export interface TimeCapsuleEntry {
  id: string;
  trackId: string;
  trackTitle: string;
  trackArtist: string;
  note: string;
  createdAtMs: number;
  unlockAtMs: number;
  opened?: boolean;
}

export interface DigitalCassette {
  id: string;
  title: string;
  fromName: string;
  note: string;
  shellColor: 'obsidian' | 'orange' | 'crimson' | 'emerald' | 'gold';
  trackIds: string[];
  createdAtMs: number;
}

export interface DiscoveryStreakState {
  currentStreak: number;
  bestStreak: number;
  todayDate: string;
  todayArtists: string[];
  totalDiscoveredArtists: number;
  xp: number;
}

export interface EarlyDiscovererBadge {
  trackId: string;
  trackTitle: string;
  artist: string;
  discoveredAtMs: number;
  rankAtDiscovery: number;
}

export interface TrackComment {
  id: string;
  author: string;
  text: string;
  timestampSec: number;
  createdAt: string;
  pinned?: boolean;
  likes?: number;
  likedByMe?: boolean;
}

export interface TrackReaction {
  id: string;
  emoji: string;
  timestampSec: number;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  genre: Exclude<TrackGenre, 'Tümü'>;
  coverGradient: string;
  coverImageUrl?: string;
  durationSec: number;
  plays: number;
  likes: number;
  likedByMe?: boolean;
  audioType: 'synth' | 'uploaded' | 'static';
  audioUrl?: string;
  synthPreset?: SynthPreset;
  bpm?: number;
  musicalKey?: string;
  chords?: string;
  story?: string;
  lyrics?: string;
  description?: string;
  waveform: number[];
  comments: TrackComment[];
  reactions?: TrackReaction[];
  createdAt: string;
  isUserUploaded?: boolean;
  hasCloudAudio?: boolean;
  ownerUid?: string;
  moderationStatus?: 'approved' | 'pending' | 'rejected';
  moderationReason?: string;
  isExplicit?: boolean;
  isUnlistedDemo?: boolean;
  demoToken?: string;
  releaseAtMs?: number;
  hookStartSec?: number;
  openForRemix?: boolean;
  remixOfTrackId?: string;
  remixOfTitle?: string;
  remixOfArtist?: string;
  replayPeaks?: number[];
  album?: string;
  tags?: string[];
}

export interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: string;
}
