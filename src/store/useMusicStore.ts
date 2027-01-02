import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ArtistSupportLinks, Playlist, Track, TrackComment, TrackGenre } from '../types/music';
import { generateWaveform } from '../lib/audioEngine';
import { CATALOG_ARTIST_CUSTOMIZATIONS, CATALOG_TRACKS } from '../data/catalogTracks';

export const COVER_GRADIENTS = [
  'bg-neutral-800',
  'bg-stone-800',
  'bg-zinc-800',
  'bg-slate-800',
  'bg-neutral-700',
  'bg-stone-700',
];

const I_MISS_YOU_LYRICS = `[00:28.0] I miss you, where are you hiding?
[00:31.5] I miss you, your soul's not lighting up now
[00:36.0] I miss you, and the hope once shining through you
[00:42.5] Did someone hurt you?
[00:44.5] Did you give in to bribery?
[00:48.0] Did fear wrap around you?
[00:51.5] Did power strong-arm liberty?
[00:55.5] I would forgive you
[00:58.5] If you would be the change again
[01:02.5] And I could support you
[01:05.5] If freedom rang aloud again
[01:09.0] You're missing
[01:12.5] Where men with courage stand somehow
[01:16.0] You're missing
[01:19.0] Will you listen now?
[01:22.5] I miss you, overturning exec misuse
[01:27.5] Of commander-in-chief signature
[01:32.0] But now you're doling out the dollar
[01:36.5] But I would forgive you
[01:39.5] If you would be the change again
[01:43.0] And I could support you
[01:46.5] If freedom rang aloud again
[01:50.0] You're missing
[01:53.5] Where men with courage stand somehow
[01:56.8] You're missing
[02:00.0] Will you listen now?
[02:04.0] Will you listen now?
[02:07.0] You're missing
[02:13.8] You're missing
[02:20.8] I'm afraid to fly where nothing's sacred
[02:24.3] Afraid to trust this house of fakers
[02:27.8] Made a lie of justice, is she blind?
[02:32.5] I am in terror now
[02:38.5] Did someone hurt you?
[02:41.0] Did you give in to bribery?
[02:44.5] Did fear wrap around you?
[02:48.0] Did power strong-arm liberty?
[02:51.5] I would forgive you
[02:55.0] If you would be the change again
[02:58.5] And I could support you
[03:02.0] If freedom rang aloud again
[03:05.5] You're missing
[03:09.0] Where men with courage stand somehow
[03:12.0] You're missing
[03:15.5] Will you listen now?
[03:19.0] Will you listen now?
[03:22.2] I miss you
[03:26.0] Will you listen now?
[03:29.2] I miss you
[03:33.0] Will you listen now?
[03:36.2] I miss you
[03:39.8] Will you listen now?
[03:43.0] Will you listen now?`;

const INITIAL_TRACKS: Track[] = [
  {
    id: 'track-cc-i-miss-you',
    title: 'I Miss You',
    artist: 'Gonzo feat. Snowflake',
    genre: 'Indie / Alternatif',
    coverGradient: 'bg-neutral-800',
    durationSec: 228,
    plays: 1,
    likes: 0,
    likedByMe: false,
    audioType: 'static',
    audioUrl: './audio/gonzo_i_miss_u.mp3',
    bpm: 124,
    musicalKey: 'Am',
    chords: 'Am - F - C - G',
    story:
      'Creative Commons CC-BY 3.0 telifsiz bağımsız kayıt. Vokal: Snowflake, Prodüksiyon: Gonzo (ccMixter).',
    description: 'Telifsiz (CC-BY 3.0) bağımsız indie-rock vokal kaydı — senkronize sözlerle.',
    lyrics: I_MISS_YOU_LYRICS,
    waveform: generateWaveform('track-cc-i-miss-you'),
    comments: [],
    reactions: [],
    tags: ['telifsiz', 'indie', 'vokal', 'cc-by'],
    createdAt: '2026-12-16',
  },
  ...CATALOG_TRACKS,
];

const INITIAL_PLAYLISTS: Playlist[] = [
  {
    id: 'pl-1',
    name: 'Favorilerim',
    trackIds: [],
    createdAt: '2026-12-14',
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
  bannerDataUrl?: string;
  ownerUid?: string;
  instagram?: string;
  youtube?: string;
  website?: string;
  signatureTrackId?: string;
  supportLinks?: ArtistSupportLinks;
  events?: ArtistEvent[];
}

export type AccountRole = 'artist' | 'listener';

export interface UserProfileData {
  displayName: string;
  bio: string;
  accountRole?: AccountRole;
  avatarDataUrl?: string;
  instagram?: string;
  youtube?: string;
  website?: string;
  signatureTrackId?: string;
  supportLinks?: ArtistSupportLinks;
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
  radioMode: boolean;
  selectedGenre: TrackGenre;
  searchQuery: string;
  setSelectedGenre: (g: TrackGenre) => void;
  setSearchQuery: (q: string) => void;
  playTrack: (id: string) => void;
  setIsPlaying: (playing: boolean) => void;
  togglePlayPause: () => void;
  toggleShuffle: () => void;
  toggleRepeatOne: () => void;
  toggleRadioMode: () => void;
  playNext: () => void;
  playPrev: () => void;
  addToUpNext: (id: string) => void;
  removeFromUpNext: (id: string) => void;
  moveUpNext: (index: number, delta: number) => void;
  reorderUpNext: (fromIndex: number, toIndex: number) => void;
  clearUpNext: () => void;
  toggleLike: (id: string) => void;
  toggleFollowArtist: (artist: string) => void;
  addComment: (trackId: string, author: string, text: string, timestampSec?: number) => void;
  deleteComment: (trackId: string, commentId: string) => void;
  togglePinComment: (trackId: string, commentId: string) => void;
  addReaction: (trackId: string, emoji: string, timestampSec: number) => void;
  publishTrack: (track: Track) => void;
  updateTrack: (
    id: string,
    patch: Partial<
      Pick<
        Track,
        | 'title'
        | 'artist'
        | 'genre'
        | 'description'
        | 'lyrics'
        | 'coverImageUrl'
        | 'album'
        | 'tags'
        | 'story'
        | 'musicalKey'
        | 'bpm'
        | 'chords'
        | 'moderationStatus'
        | 'moderationReason'
        | 'isExplicit'
      >
    >
  ) => void;
  deleteTrack: (id: string) => void;
  toggleCommentLike: (trackId: string, commentId: string) => void;
  createPlaylist: (name: string) => void;
  importCollaborativePlaylist: (name: string, trackIds: string[]) => void;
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
  mergeCommunityTracks: (communityTracks: Track[], replaceCloud?: boolean) => void;
  resetUserSession: () => void;
}

export const useMusicStore = create<MusicState>()(
  persist(
    (set, get) => ({
      tracks: INITIAL_TRACKS,
      playlists: INITIAL_PLAYLISTS,
      followedArtists: [],
      recentlyPlayedIds: [],
      upNextIds: [],
      artistProfiles: { ...CATALOG_ARTIST_CUSTOMIZATIONS },
      myProfile: {
        displayName: '',
        bio: 'OzSound üzerinde müzik dinleyen ve paylaşan bağımsız sanatçı.',
      },
      activeTrackId: null,
      isPlaying: false,
      shuffle: false,
      repeatOne: false,
      radioMode: true,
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
      toggleRadioMode: () => set((state) => ({ radioMode: !state.radioMode })),

      playNext: () => {
        const { tracks, activeTrackId, shuffle, repeatOne, radioMode, upNextIds, recentlyPlayedIds } =
          get();
        const playable = tracks.filter((t) => (t.moderationStatus ?? 'approved') === 'approved');
        if (playable.length === 0) return;
        if (repeatOne && activeTrackId && playable.some((t) => t.id === activeTrackId)) {
          get().playTrack(activeTrackId);
          return;
        }
        if (upNextIds.length > 0) {
          const [nextId, ...rest] = upNextIds;
          set({ upNextIds: rest });
          if (playable.some((t) => t.id === nextId)) {
            get().playTrack(nextId);
            return;
          }
        }
        if (shuffle && playable.length > 1) {
          const others = playable.filter((t) => t.id !== activeTrackId);
          const pick = others[Math.floor(Math.random() * others.length)];
          get().playTrack(pick.id);
          return;
        }
        if (radioMode && playable.length > 1 && activeTrackId) {
          const current = playable.find((t) => t.id === activeTrackId);
          if (current) {
            const currentTags = new Set((current.tags || []).map((tag) => tag.toLowerCase()));
            const recentSet = new Set(recentlyPlayedIds.slice(0, 3));
            const candidates = playable
              .filter((t) => t.id !== activeTrackId)
              .map((t) => {
                let score = 0;
                if (t.genre === current.genre) score += 3;
                if (t.artist === current.artist) score += 1;
                for (const tag of t.tags || []) {
                  if (currentTags.has(tag.toLowerCase())) score += 2;
                }
                if (!recentSet.has(t.id)) score += 2;
                return { track: t, score };
              })
              .sort((a, b) => b.score - a.score);
            if (candidates.length > 0 && candidates[0].score > 2) {
              get().playTrack(candidates[0].track.id);
              return;
            }
          }
        }
        const idx = playable.findIndex((t) => t.id === activeTrackId);
        if (playable.length <= 1) {
          set({ isPlaying: false });
          return;
        }
        const next = playable[(idx + 1) % playable.length];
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

      reorderUpNext: (fromIndex, toIndex) =>
        set((state) => {
          if (
            fromIndex < 0 ||
            toIndex < 0 ||
            fromIndex >= state.upNextIds.length ||
            toIndex >= state.upNextIds.length ||
            fromIndex === toIndex
          ) {
            return state;
          }
          const copy = [...state.upNextIds];
          const [moved] = copy.splice(fromIndex, 1);
          copy.splice(toIndex, 0, moved);
          return { upNextIds: copy };
        }),

      clearUpNext: () => set({ upNextIds: [] }),

      playPrev: () => {
        const { tracks, activeTrackId } = get();
        const playable = tracks.filter((t) => (t.moderationStatus ?? 'approved') === 'approved');
        if (playable.length === 0) return;
        const idx = playable.findIndex((t) => t.id === activeTrackId);
        const prev = playable[(idx - 1 + playable.length) % playable.length];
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

      deleteComment: (trackId, commentId) =>
        set((state) => ({
          tracks: state.tracks.map((t) =>
            t.id === trackId
              ? { ...t, comments: t.comments.filter((c) => c.id !== commentId) }
              : t
          ),
        })),

      togglePinComment: (trackId, commentId) =>
        set((state) => ({
          tracks: state.tracks.map((t) =>
            t.id === trackId
              ? {
                  ...t,
                  comments: t.comments.map((c) => ({
                    ...c,
                    pinned: c.id === commentId ? !c.pinned : false,
                  })),
                }
              : t
          ),
        })),

      toggleCommentLike: (trackId, commentId) =>
        set((state) => ({
          tracks: state.tracks.map((t) =>
            t.id === trackId
              ? {
                  ...t,
                  comments: t.comments.map((c) => {
                    if (c.id !== commentId) return c;
                    const liked = !c.likedByMe;
                    return {
                      ...c,
                      likedByMe: liked,
                      likes: Math.max(0, (c.likes ?? 0) + (liked ? 1 : -1)),
                    };
                  }),
                }
              : t
          ),
        })),

      addReaction: (trackId, emoji, timestampSec) =>
        set((state) => ({
          tracks: state.tracks.map((t) =>
            t.id === trackId
              ? {
                  ...t,
                  reactions: [
                    ...(t.reactions || []),
                    {
                      id: `r-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                      emoji,
                      timestampSec: Math.max(0, Math.floor(timestampSec)),
                    },
                  ].slice(-120),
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
          upNextIds: state.upNextIds.filter((tid) => tid !== id),
          recentlyPlayedIds: state.recentlyPlayedIds.filter((tid) => tid !== id),
          playlists: state.playlists.map((pl) => ({
            ...pl,
            trackIds: pl.trackIds.filter((tid) => tid !== id),
          })),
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

      importCollaborativePlaylist: (name, trackIds) => {
        const trimmed = name.trim() || 'Ortak Liste';
        set((state) => {
          const validIds = Array.from(
            new Set(trackIds.filter((id) => state.tracks.some((t) => t.id === id)))
          );
          return {
            playlists: [
              {
                id: `pl-collab-${Date.now()}`,
                name: `${trimmed} (Ortak)`,
                trackIds: validIds,
                createdAt: new Date().toISOString().slice(0, 10),
              },
              ...state.playlists,
            ],
          };
        });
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
        const playable = tracks.filter((t) => (t.moderationStatus ?? 'approved') === 'approved');
        const validIds = pl.trackIds.filter((id) => playable.some((t) => t.id === id));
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
          const isListenerRole = nextProfile.accountRole === 'listener';
          const nextArtistProfiles =
            artistKey && !isListenerRole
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
            ? {
                ...state.myProfile,
                ...payload.myProfile,
                displayName:
                  payload.myProfile.displayName?.trim() || state.myProfile.displayName || '',
                bio: payload.myProfile.bio?.trim() || state.myProfile.bio,
              }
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

      mergeCommunityTracks: (communityTracks, replaceCloud = false) =>
        set((state) => {
          const validIncoming = communityTracks.filter((ct) => ct.moderationStatus !== 'rejected');
          if (!replaceCloud && validIncoming.length === 0) return state;
          const byId = new Map(validIncoming.map((ct) => [ct.id, ct]));

          // Buluttan silinmiş veya reddedilmiş yüklemeleri yerel listeden de temizle
          const survivingLocal = replaceCloud
            ? state.tracks.filter(
                (local) =>
                  local.moderationStatus !== 'rejected' &&
                  (!local.isUserUploaded || byId.has(local.id))
              )
            : state.tracks.filter((local) => local.moderationStatus !== 'rejected');

          const existingIds = new Set(survivingLocal.map((t) => t.id));

          // Mevcut parçaları buluttan gelen güncel söz, kapak, albüm, etiket ve oynatma sayısıyla güncelle
          const updatedExisting = survivingLocal.map((local) => {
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
              moderationStatus: cloud.moderationStatus || local.moderationStatus || 'approved',
              moderationReason:
                cloud.moderationReason !== undefined
                  ? cloud.moderationReason
                  : local.moderationReason,
              isExplicit:
                cloud.isExplicit !== undefined ? cloud.isExplicit : local.isExplicit,
            };
          });

          const fresh = validIncoming
            .filter((ct) => !existingIds.has(ct.id))
            .map((ct) => ({
              ...ct,
              waveform: ct.waveform.length > 0 ? ct.waveform : generateWaveform(ct.id),
            }));

          const merged = [...fresh, ...updatedExisting];
          const activeStillExists =
            state.activeTrackId && merged.some((t) => t.id === state.activeTrackId);
          const nextActiveId = activeStillExists
            ? state.activeTrackId
            : merged.find((t) => (t.moderationStatus ?? 'approved') === 'approved')?.id ||
              merged[0]?.id ||
              null;
          return {
            tracks: merged,
            activeTrackId: nextActiveId,
            isPlaying: activeStillExists ? state.isPlaying : false,
          };
        }),

      resetUserSession: () =>
        set((state) => ({
          tracks: state.tracks.map((t) => ({ ...t, likedByMe: false })),
          playlists: INITIAL_PLAYLISTS.map((p) => ({ ...p, trackIds: [] })),
          followedArtists: [],
          recentlyPlayedIds: [],
          upNextIds: [],
          artistProfiles: { ...CATALOG_ARTIST_CUSTOMIZATIONS },
          myProfile: {
            displayName: '',
            bio: '',
            accountRole: undefined,
            avatarDataUrl: undefined,
            instagram: '',
            youtube: '',
            website: '',
          },
          isPlaying: false,
        })),
    }),
    {
      name: 'ozsound-store-v4',
      merge: (persistedState, currentState) => {
        const persisted = (persistedState as Partial<MusicState>) || {};
        const catalogById = new Map(CATALOG_TRACKS.map((t) => [t.id, t]));
        const existingTracks = (Array.isArray(persisted.tracks) ? persisted.tracks : [])
          .filter(
            (t) =>
              !t.id.startsWith('cat-j007505-') &&
              !t.artist.toLowerCase().startsWith('porno')
          )
          .map((t) => {
            const cat = catalogById.get(t.id);
            return cat
              ? {
                  ...t,
                  coverImageUrl: cat.coverImageUrl,
                  audioUrl: cat.audioUrl,
                  lyrics: t.lyrics && t.lyrics.trim() ? t.lyrics : cat.lyrics,
                }
              : t;
          });
        const existingIds = new Set(existingTracks.map((t) => t.id));
        const missingDefaults = INITIAL_TRACKS.filter((t) => !existingIds.has(t.id));
        const mergedTracks = [...existingTracks, ...missingDefaults];
        const persistedProfiles = { ...(persisted.artistProfiles || {}) };
        delete persistedProfiles['pornophonique'];
        const mergedArtistProfiles = {
          ...persistedProfiles,
          ...CATALOG_ARTIST_CUSTOMIZATIONS,
        };
        return {
          ...currentState,
          ...persisted,
          tracks: mergedTracks,
          artistProfiles: mergedArtistProfiles,
        };
      },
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
