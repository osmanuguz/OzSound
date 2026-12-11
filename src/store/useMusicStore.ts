import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Playlist, Track, TrackComment, TrackGenre } from '../types/music';
import { generateWaveform } from '../lib/audioEngine';

export const COVER_GRADIENTS = [
  'bg-neutral-800',
  'bg-stone-800',
  'bg-zinc-800',
  'bg-slate-800',
  'bg-neutral-700',
  'bg-stone-700',
];

const INITIAL_TRACKS: Track[] = [
  {
    id: 'hd-1',
    title: 'Gece Sürüşü (HD Audio)',
    artist: 'SoundHelix (Telifsiz)',
    genre: 'Indie / Alternatif',
    coverGradient: COVER_GRADIENTS[0],
    durationSec: 372,
    plays: 3420,
    likes: 618,
    audioType: 'static',
    audioUrl: './audio/gece_surusu.mp3',
    album: 'Gece Kayıtları EP',
    tags: ['gece', 'atmos', 'enstrümantal'],
    description: 'Telif haksız (Royalty-Free) tam kaliteli MP3 ses testi — 3D Atmos (HRTF) ve Bas Boost ile deneyin.',
    waveform: generateWaveform('gece-surusu-hd'),
    comments: [
      {
        id: 'c-hd1',
        author: 'Osman',
        text: 'Kulaklıkla 3D Atmos modunu açınca sahne genişliği hemen fark ediliyor.',
        timestampSec: 42,
        createdAt: 'Az önce',
      },
    ],
    createdAt: '2026-12-09',
  },
  {
    id: 'hd-2',
    title: 'Şehir Ritmi (HD Audio)',
    artist: 'SoundHelix (Telifsiz)',
    genre: 'Lo-Fi / Beat',
    coverGradient: COVER_GRADIENTS[1],
    durationSec: 425,
    plays: 2910,
    likes: 504,
    audioType: 'static',
    audioUrl: './audio/sehir_ritmi.mp3',
    album: 'Gece Kayıtları EP',
    tags: ['lofi', 'odak', 'beat'],
    description: 'Telif haksız (Royalty-Free) ritmik enstrümantal parça — 0.85x Slowed moduyla harika gider.',
    waveform: generateWaveform('sehir-ritmi-hd'),
    comments: [],
    createdAt: '2026-12-09',
  },
  {
    id: 'hd-3',
    title: 'Elektronik Ufuk (HD Audio)',
    artist: 'SoundHelix (Telifsiz)',
    genre: 'Türkçe Pop',
    coverGradient: COVER_GRADIENTS[2],
    durationSec: 325,
    plays: 2540,
    likes: 432,
    audioType: 'static',
    audioUrl: './audio/elektronik_ufuk.mp3',
    album: 'Elektronik Seçkiler',
    tags: ['elektronik', 'canlı', 'enerjik'],
    description: 'Telif haksız (Royalty-Free) yüksek dinamikli elektronik parça — Konser Salonu 360° testi için ideal.',
    waveform: generateWaveform('elektronik-ufuk-hd'),
    comments: [],
    createdAt: '2026-12-09',
  },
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

export interface ArtistEvent {
  id: string;
  date: string;
  city: string;
  venue: string;
}

export interface ArtistProfileCustomization {
  bio?: string;
  avatarDataUrl?: string;
  ownerUid?: string;
  instagram?: string;
  youtube?: string;
  website?: string;
  events?: ArtistEvent[];
}

export interface UserProfileData {
  displayName: string;
  bio: string;
  avatarDataUrl?: string;
  instagram?: string;
  youtube?: string;
  website?: string;
}

interface MusicState {
  tracks: Track[];
  playlists: Playlist[];
  followedArtists: string[];
  recentlyPlayedIds: string[];
  upNextIds: string[];
  artistProfiles: Record<string, ArtistProfileCustomization>;
  myProfile: UserProfileData;
  activeTrackId: string | null;
  isPlaying: boolean;
  shuffle: boolean;
  repeatOne: boolean;
  selectedGenre: TrackGenre;
  searchQuery: string;
  setSelectedGenre: (g: TrackGenre) => void;
  setSearchQuery: (q: string) => void;
  playTrack: (id: string) => void;
  setIsPlaying: (playing: boolean) => void;
  togglePlayPause: () => void;
  toggleShuffle: () => void;
  toggleRepeatOne: () => void;
  playNext: () => void;
  playPrev: () => void;
  addToUpNext: (id: string) => void;
  removeFromUpNext: (id: string) => void;
  moveUpNext: (index: number, delta: number) => void;
  clearUpNext: () => void;
  toggleLike: (id: string) => void;
  toggleFollowArtist: (artist: string) => void;
  addComment: (trackId: string, author: string, text: string, timestampSec?: number) => void;
  publishTrack: (track: Track) => void;
  updateTrack: (
    id: string,
    patch: Partial<
      Pick<Track, 'title' | 'artist' | 'genre' | 'description' | 'lyrics' | 'coverImageUrl' | 'album' | 'tags'>
    >
  ) => void;
  deleteTrack: (id: string) => void;
  createPlaylist: (name: string) => void;
  renamePlaylist: (playlistId: string, name: string) => void;
  deletePlaylist: (playlistId: string) => void;
  playPlaylist: (playlistId: string) => void;
  toggleTrackInPlaylist: (playlistId: string, trackId: string) => void;
  updateArtistProfile: (artist: string, patch: ArtistProfileCustomization) => void;
  updateMyProfile: (patch: Partial<UserProfileData>, ownerUid?: string) => void;
  hydrateFromCloud: (payload: {
    likedTrackIds: string[];
    followedArtists: string[];
    recentlyPlayedIds: string[];
    playlists: Playlist[];
    artistProfiles?: Record<string, ArtistProfileCustomization>;
    myProfile?: Partial<UserProfileData>;
  }) => void;
  mergeCommunityComments: (byTrack: Record<string, TrackComment[]>) => void;
  mergeCommunityTracks: (communityTracks: Track[]) => void;
}

export const useMusicStore = create<MusicState>()(
  persist(
    (set, get) => ({
      tracks: INITIAL_TRACKS,
      playlists: INITIAL_PLAYLISTS,
      followedArtists: ['Kuzey & Vera'],
      recentlyPlayedIds: [],
      upNextIds: [],
      artistProfiles: {},
      myProfile: {
        displayName: '',
        bio: 'OzSound üzerinde müzik dinleyen ve paylaşan bağımsız sanatçı.',
      },
      activeTrackId: INITIAL_TRACKS[0].id,
      isPlaying: false,
      shuffle: false,
      repeatOne: false,
      selectedGenre: 'Tümü',
      searchQuery: '',

      setSelectedGenre: (selectedGenre) => set({ selectedGenre }),
      setSearchQuery: (searchQuery) => set({ searchQuery }),

      playTrack: (id) =>
        set((state) => ({
          activeTrackId: id,
          isPlaying: true,
          recentlyPlayedIds: [
            id,
            ...state.recentlyPlayedIds.filter((item) => item !== id),
          ].slice(0, 20),
          tracks: state.tracks.map((t) =>
            t.id === id ? { ...t, plays: t.plays + 1 } : t
          ),
        })),

      setIsPlaying: (isPlaying) => set({ isPlaying }),
      togglePlayPause: () => set((state) => ({ isPlaying: !state.isPlaying })),
      toggleShuffle: () => set((state) => ({ shuffle: !state.shuffle })),
      toggleRepeatOne: () => set((state) => ({ repeatOne: !state.repeatOne })),

      playNext: () => {
        const { tracks, activeTrackId, shuffle, repeatOne, upNextIds } = get();
        if (tracks.length === 0) return;
        if (repeatOne && activeTrackId) {
          get().playTrack(activeTrackId);
          return;
        }
        if (upNextIds.length > 0) {
          const [nextId, ...rest] = upNextIds;
          set({ upNextIds: rest });
          if (tracks.some((t) => t.id === nextId)) {
            get().playTrack(nextId);
            return;
          }
        }
        if (shuffle && tracks.length > 1) {
          const others = tracks.filter((t) => t.id !== activeTrackId);
          const pick = others[Math.floor(Math.random() * others.length)];
          get().playTrack(pick.id);
          return;
        }
        const idx = tracks.findIndex((t) => t.id === activeTrackId);
        const next = tracks[(idx + 1) % tracks.length];
        get().playTrack(next.id);
      },

      addToUpNext: (id) =>
        set((state) => ({
          upNextIds: [id, ...state.upNextIds.filter((item) => item !== id)],
        })),

      removeFromUpNext: (id) =>
        set((state) => ({
          upNextIds: state.upNextIds.filter((item) => item !== id),
        })),

      moveUpNext: (index, delta) =>
        set((state) => {
          const target = index + delta;
          if (target < 0 || target >= state.upNextIds.length) return state;
          const copy = [...state.upNextIds];
          const [moved] = copy.splice(index, 1);
          copy.splice(target, 0, moved);
          return { upNextIds: copy };
        }),

      clearUpNext: () => set({ upNextIds: [] }),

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

      toggleFollowArtist: (artist) =>
        set((state) => ({
          followedArtists: state.followedArtists.includes(artist)
            ? state.followedArtists.filter((a) => a !== artist)
            : [...state.followedArtists, artist],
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

      updateTrack: (id, patch) =>
        set((state) => ({
          tracks: state.tracks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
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

      renamePlaylist: (playlistId, name) => {
        const trimmed = name.trim();
        if (!trimmed) return;
        set((state) => ({
          playlists: state.playlists.map((pl) =>
            pl.id === playlistId ? { ...pl, name: trimmed } : pl
          ),
        }));
      },

      deletePlaylist: (playlistId) =>
        set((state) => ({
          playlists: state.playlists.filter((pl) => pl.id !== playlistId),
        })),

      playPlaylist: (playlistId) => {
        const { playlists, tracks } = get();
        const pl = playlists.find((p) => p.id === playlistId);
        if (!pl) return;
        const validIds = pl.trackIds.filter((id) => tracks.some((t) => t.id === id));
        if (validIds.length === 0) return;
        const [first, ...rest] = validIds;
        set({ upNextIds: rest });
        get().playTrack(first);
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

      updateArtistProfile: (artist, patch) =>
        set((state) => ({
          artistProfiles: {
            ...state.artistProfiles,
            [artist]: {
              ...state.artistProfiles[artist],
              ...patch,
            },
          },
        })),

      updateMyProfile: (patch, ownerUid) =>
        set((state) => {
          const nextProfile: UserProfileData = {
            ...state.myProfile,
            ...patch,
          };
          const artistKey = nextProfile.displayName.trim();
          const nextArtistProfiles = artistKey
            ? {
                ...state.artistProfiles,
                [artistKey]: {
                  ...state.artistProfiles[artistKey],
                  bio: nextProfile.bio,
                  avatarDataUrl: nextProfile.avatarDataUrl,
                  instagram: nextProfile.instagram,
                  youtube: nextProfile.youtube,
                  website: nextProfile.website,
                  ownerUid: ownerUid || state.artistProfiles[artistKey]?.ownerUid,
                },
              }
            : state.artistProfiles;
          return {
            myProfile: nextProfile,
            artistProfiles: nextArtistProfiles,
          };
        }),

      hydrateFromCloud: (payload) =>
        set((state) => ({
          followedArtists: payload.followedArtists,
          recentlyPlayedIds: payload.recentlyPlayedIds,
          playlists: payload.playlists.length > 0 ? payload.playlists : state.playlists,
          artistProfiles:
            payload.artistProfiles && Object.keys(payload.artistProfiles).length > 0
              ? { ...state.artistProfiles, ...payload.artistProfiles }
              : state.artistProfiles,
          myProfile: payload.myProfile
            ? { ...state.myProfile, ...payload.myProfile }
            : state.myProfile,
          tracks: state.tracks.map((t) => ({
            ...t,
            likedByMe: payload.likedTrackIds.includes(t.id),
          })),
        })),

      mergeCommunityComments: (byTrack) =>
        set((state) => ({
          tracks: state.tracks.map((t) => {
            const incoming = byTrack[t.id];
            if (!incoming || incoming.length === 0) return t;
            const seen = new Set(incoming.map((c) => `${c.author}|${c.text}|${c.timestampSec}`));
            const localOnly = t.comments.filter(
              (c) => !seen.has(`${c.author}|${c.text}|${c.timestampSec}`)
            );
            return { ...t, comments: [...incoming, ...localOnly] };
          }),
        })),

      mergeCommunityTracks: (communityTracks) =>
        set((state) => {
          if (communityTracks.length === 0) return state;
          const byId = new Map(communityTracks.map((ct) => [ct.id, ct]));
          const existingIds = new Set(state.tracks.map((t) => t.id));

          // Mevcut parçaları buluttan gelen güncel söz, kapak, albüm, etiket ve oynatma sayısıyla güncelle
          const updatedExisting = state.tracks.map((local) => {
            const cloud = byId.get(local.id);
            if (!cloud) return local;
            return {
              ...local,
              title: cloud.title || local.title,
              artist: cloud.artist || local.artist,
              genre: cloud.genre || local.genre,
              description: cloud.description || local.description,
              lyrics: cloud.lyrics !== undefined ? cloud.lyrics : local.lyrics,
              coverImageUrl: cloud.coverImageUrl || local.coverImageUrl,
              album: cloud.album !== undefined ? cloud.album : local.album,
              tags: cloud.tags && cloud.tags.length > 0 ? cloud.tags : local.tags,
              durationSec: cloud.durationSec > 0 ? cloud.durationSec : local.durationSec,
              plays: Math.max(local.plays, cloud.plays),
              hasCloudAudio: local.hasCloudAudio || cloud.hasCloudAudio,
              ownerUid: local.ownerUid || cloud.ownerUid,
            };
          });

          const fresh = communityTracks
            .filter((ct) => !existingIds.has(ct.id))
            .map((ct) => ({
              ...ct,
              waveform: ct.waveform.length > 0 ? ct.waveform : generateWaveform(ct.id),
            }));

          return { tracks: [...fresh, ...updatedExisting] };
        }),
    }),
    {
      name: 'ozsound-store-v3',
      partialize: (state) => ({
        tracks: state.tracks,
        playlists: state.playlists,
        followedArtists: state.followedArtists,
        recentlyPlayedIds: state.recentlyPlayedIds,
        artistProfiles: state.artistProfiles,
        myProfile: state.myProfile,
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
