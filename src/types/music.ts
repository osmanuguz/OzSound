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
  album?: string;
  tags?: string[];
}

export interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: string;
}
