import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Playlist, Track, TrackGenre } from '../types/music';
import { generateWaveform } from '../lib/audioEngine';

export const COVER_GRADIENTS = [
  'from-rose-600 via-orange-500 to-amber-400',
  'from-indigo-600 via-violet-600 to-fuchsia-500',
  'from-emerald-600 via-teal-500 to-cyan-400',
  'from-sky-600 via-blue-600 to-indigo-500',
  'from-amber-600 via-red-600 to-rose-500',
  'from-fuchsia-600 via-purple-600 to-indigo-500',
];

const INITIAL_TRACKS: Track[] = [
  {
    id: 'tr-1',
    title: 'Boğazda Gece Yarısı',
    artist: 'Kuzey & Vera',
    genre: 'Indie / Alternatif',
    coverGradient: COVER_GRADIENTS[1],
    durationSec: 194,
    plays: 1420,
    likes: 286,
    audioType: 'synth',
    synthPreset: 'indie',
    bpm: 108,
    description: 'İstanbul sahilinden ilham alan bağımsız synth-indie tekli.',
    lyrics:
      'Işıklar suya düşerken sessizce\nDalgalar fısıldar adını bu gece\nUzaklarda bir vapur düdüğü çalar\nŞehir uyur ama şarkımız yaşar...',
    waveform: generateWaveform('bogazda-gece-yarisi'),
    comments: [
      {
        id: 'c-1',
        author: 'Selin',
        text: 'Nakarat geçişi efsane olmuş, gece yürüyüşü listeme ekledim!',
        timestampSec: 48,
        createdAt: '2 saat önce',
      },
    ],
    createdAt: '2026-12-08',
  },
  {
    id: 'tr-2',
    title: 'Kadıköy Lo-Fi Yağmuru',
    artist: 'BeatByMert',
    genre: 'Lo-Fi / Beat',
    coverGradient: COVER_GRADIENTS[2],
    durationSec: 162,
    plays: 2185,
    likes: 412,
    audioType: 'synth',
    synthPreset: 'lofi',
    bpm: 78,
    description: 'Kod yazarken veya ders çalışırken dinlemek için sıcak analog beat.',
    waveform: generateWaveform('kadikoy-lofi'),
    comments: [
      {
        id: 'c-2',
        author: 'Kerem',
        text: 'Vize haftası kurtarıcısı, eline sağlık!',
        timestampSec: 25,
        createdAt: '5 saat önce',
      },
    ],
    createdAt: '2026-12-07',
  },
  {
    id: 'tr-3',
    title: 'Bozkırın Rüzgarı',
    artist: 'Anadolu Ekspres',
    genre: 'Anadolu Rock',
    coverGradient: COVER_GRADIENTS[0],
    durationSec: 228,
    plays: 1890,
    likes: 354,
    audioType: 'synth',
    synthPreset: 'anatolian',
    bpm: 96,
    description: 'Modern gitar tonlarıyla harmanlanmış psikedelik Anadolu rock.',
    lyrics:
      'Yollar uzun, dağlar dumanlı\nGönlümde bir türkü yanar sevdalı\nRüzgar eser bozkırın üzerinden\nSesimiz yankılanır gecelerden...',
    waveform: generateWaveform('bozkirin-ruzgari'),
    comments: [],
    createdAt: '2026-12-06',
  },
  {
    id: 'tr-4',
    title: 'Neon Sokaklar (Freestyle)',
    artist: 'Sarp K.',
    genre: 'Rap / Hip-Hop',
    coverGradient: COVER_GRADIENTS[4],
    durationSec: 148,
    plays: 980,
    likes: 175,
    audioType: 'synth',
    synthPreset: 'trap',
    bpm: 126,
    description: 'Ev stüdyosunda kaydedilmiş karanlık 808 trap tekli.',
    waveform: generateWaveform('neon-sokaklar'),
    comments: [],
    createdAt: '2026-12-05',
  },
  {
    id: 'tr-5',
    title: 'Pencere Kenarı Akustik',
    artist: 'Defne Aksoy',
    genre: 'Akustik',
    coverGradient: COVER_GRADIENTS[3],
    durationSec: 176,
    plays: 1245,
    likes: 239,
    audioType: 'synth',
    synthPreset: 'acoustic',
    bpm: 92,
    description: 'Tek mikrofon ve klasik gitarla kaydedilmiş sade akustik parça.',
    waveform: generateWaveform('pencere-kenari'),
    comments: [],
    createdAt: '2026-12-04',
  },
];

const INITIAL_PLAYLISTS: Playlist[] = [
  {
    id: 'pl-1',
    name: 'Gece Kodlama & Odak',
    trackIds: ['tr-1', 'tr-2'],
    createdAt: '2026-12-08',
  },
];

interface MusicState {
  tracks: Track[];
  playlists: Playlist[];
  activeTrackId: string | null;
  isPlaying: boolean;
  selectedGenre: TrackGenre;
  searchQuery: string;
  setSelectedGenre: (g: TrackGenre) => void;
  setSearchQuery: (q: string) => void;
  playTrack: (id: string) => void;
  togglePlayPause: () => void;
  playNext: () => void;
  playPrev: () => void;
  toggleLike: (id: string) => void;
  addComment: (trackId: string, author: string, text: string, timestampSec?: number) => void;
  publishTrack: (track: Track) => void;
  deleteTrack: (id: string) => void;
  createPlaylist: (name: string) => void;
  toggleTrackInPlaylist: (playlistId: string, trackId: string) => void;
}

export const useMusicStore = create<MusicState>()(
  persist(
    (set, get) => ({
      tracks: INITIAL_TRACKS,
      playlists: INITIAL_PLAYLISTS,
      activeTrackId: INITIAL_TRACKS[0].id,
      isPlaying: false,
      selectedGenre: 'Tümü',
      searchQuery: '',

      setSelectedGenre: (selectedGenre) => set({ selectedGenre }),
      setSearchQuery: (searchQuery) => set({ searchQuery }),

      playTrack: (id) =>
        set((state) => ({
          activeTrackId: id,
          isPlaying: true,
          tracks: state.tracks.map((t) =>
            t.id === id ? { ...t, plays: t.plays + 1 } : t
          ),
        })),

      togglePlayPause: () => set((state) => ({ isPlaying: !state.isPlaying })),

      playNext: () => {
        const { tracks, activeTrackId } = get();
        if (tracks.length === 0) return;
        const idx = tracks.findIndex((t) => t.id === activeTrackId);
        const next = tracks[(idx + 1) % tracks.length];
        get().playTrack(next.id);
      },

      playPrev: () => {
        const { tracks, activeTrackId } = get();
        if (tracks.length === 0) return;
        const idx = tracks.findIndex((t) => t.id === activeTrackId);
        const prev = tracks[(idx - 1 + tracks.length) % tracks.length];
        get().playTrack(prev.id);
      },

      toggleLike: (id) =>
        set((state) => ({
          tracks: state.tracks.map((t) =>
            t.id === id
              ? {
                  ...t,
                  likedByMe: !t.likedByMe,
                  likes: t.likedByMe ? Math.max(0, t.likes - 1) : t.likes + 1,
                }
              : t
          ),
        })),

      addComment: (trackId, author, text, timestampSec = 0) =>
        set((state) => ({
          tracks: state.tracks.map((t) =>
            t.id === trackId
              ? {
                  ...t,
                  comments: [
                    {
                      id: `c-${Date.now()}`,
                      author: author.trim(),
                      text: text.trim(),
                      timestampSec,
                      createdAt: 'Az önce',
                    },
                    ...t.comments,
                  ],
                }
              : t
          ),
        })),

      publishTrack: (track) =>
        set((state) => ({
          tracks: [track, ...state.tracks],
          activeTrackId: track.id,
          isPlaying: true,
        })),

      deleteTrack: (id) =>
        set((state) => ({
          tracks: state.tracks.filter((t) => t.id !== id),
          activeTrackId: state.activeTrackId === id ? null : state.activeTrackId,
          isPlaying: state.activeTrackId === id ? false : state.isPlaying,
        })),

      createPlaylist: (name) => {
        const trimmed = name.trim();
        if (!trimmed) return;
        set((state) => ({
          playlists: [
            {
              id: `pl-${Date.now()}`,
              name: trimmed,
              trackIds: [],
              createdAt: new Date().toISOString().slice(0, 10),
            },
            ...state.playlists,
          ],
        }));
      },

      toggleTrackInPlaylist: (playlistId, trackId) =>
        set((state) => ({
          playlists: state.playlists.map((pl) => {
            if (pl.id !== playlistId) return pl;
            const exists = pl.trackIds.includes(trackId);
            return {
              ...pl,
              trackIds: exists
                ? pl.trackIds.filter((id) => id !== trackId)
                : [...pl.trackIds, trackId],
            };
          }),
        })),
    }),
    {
      name: 'ozsound-store-v1',
      partialize: (state) => ({
        tracks: state.tracks,
        playlists: state.playlists,
      }),
    }
  )
);

export function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}
