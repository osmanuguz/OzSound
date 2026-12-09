export type TrackGenre =
  | 'Tümü'
  | 'Türkçe Pop'
  | 'Indie / Alternatif'
  | 'Rap / Hip-Hop'
  | 'Anadolu Rock'
  | 'Lo-Fi / Beat'
  | 'Akustik';

export type SynthPreset = 'lofi' | 'indie' | 'anatolian' | 'trap' | 'acoustic' | 'synthpop';

export interface TrackComment {
  id: string;
  author: string;
  text: string;
  timestampSec: number;
  createdAt: string;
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
  lyrics?: string;
  description?: string;
  waveform: number[];
  comments: TrackComment[];
  createdAt: string;
  isUserUploaded?: boolean;
}

export interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: string;
}
