import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import type { Playlist, Track, TrackComment } from '../types/music';

const firebaseConfig = {
  apiKey: 'AIzaSyDvW2nxdxHwG9Vy7A57iwFnvyDum-hE2qk',
  authDomain: 'ozsound-b343b.firebaseapp.com',
  projectId: 'ozsound-b343b',
  storageBucket: 'ozsound-b343b.firebasestorage.app',
  messagingSenderId: '1002684591585',
  appId: '1:1002684591585:web:70824ba84efe34253776a0',
};

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export interface OzSoundCloudPayload {
  likedTrackIds: string[];
  followedArtists: string[];
  recentlyPlayedIds: string[];
  playlists: Playlist[];
  artistProfiles?: Record<string, { bio?: string; avatarDataUrl?: string }>;
}

export async function signInWithGoogle(): Promise<User | null> {
  try {
    const res = await signInWithPopup(auth, googleProvider);
    return res.user;
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request'
    ) {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export function subscribeAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export function subscribeCloudLibrary(
  uid: string,
  onData: (data: OzSoundCloudPayload) => void
): () => void {
  const ref = doc(db, 'users', uid);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      const raw = snap.data()?.ozsound as Partial<OzSoundCloudPayload> | undefined;
      if (!raw) return;
      onData({
        likedTrackIds: Array.isArray(raw.likedTrackIds) ? raw.likedTrackIds : [],
        followedArtists: Array.isArray(raw.followedArtists) ? raw.followedArtists : [],
        recentlyPlayedIds: Array.isArray(raw.recentlyPlayedIds) ? raw.recentlyPlayedIds : [],
        playlists: Array.isArray(raw.playlists) ? raw.playlists : [],
        artistProfiles:
          raw.artistProfiles && typeof raw.artistProfiles === 'object'
            ? raw.artistProfiles
            : {},
      });
    },
    (error) => {
      console.warn('OzSound Firestore sync dinleme uyarısı:', error);
    }
  );
}

export async function saveCloudLibrary(
  uid: string,
  payload: OzSoundCloudPayload
): Promise<void> {
  const ref = doc(db, 'users', uid);
  await setDoc(
    ref,
    {
      ozsound: {
        likedTrackIds: payload.likedTrackIds,
        followedArtists: payload.followedArtists,
        recentlyPlayedIds: payload.recentlyPlayedIds,
        playlists: payload.playlists,
        artistProfiles: payload.artistProfiles || {},
        updatedAt: new Date().toISOString(),
      },
    },
    { merge: true }
  );
}

export interface CommunityCommentDoc {
  id: string;
  trackId: string;
  author: string;
  text: string;
  timestampSec: number;
  createdAt: string;
}

export function subscribeCommunityComments(
  onComments: (byTrack: Record<string, TrackComment[]>) => void
): () => void {
  const q = query(collection(db, 'community_comments'), orderBy('createdAtMs', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const grouped: Record<string, TrackComment[]> = {};
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const trackId = String(d.trackId || '');
        if (!trackId) return;
        const item: TrackComment = {
          id: docSnap.id,
          author: String(d.author || 'Dinleyici'),
          text: String(d.text || ''),
          timestampSec: Number(d.timestampSec || 0),
          createdAt: String(d.createdAt || 'Bulut'),
        };
        if (!grouped[trackId]) grouped[trackId] = [];
        grouped[trackId].push(item);
      });
      onComments(grouped);
    },
    (err) => console.warn('Topluluk yorumları dinleme uyarısı:', err)
  );
}

export async function publishCommunityComment(
  trackId: string,
  author: string,
  text: string,
  timestampSec: number
): Promise<void> {
  if (!auth.currentUser) return;
  await addDoc(collection(db, 'community_comments'), {
    trackId,
    author: author.trim() || auth.currentUser.displayName || 'Dinleyici',
    text: text.trim(),
    timestampSec,
    uid: auth.currentUser.uid,
    createdAt: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
    createdAtMs: Date.now(),
  });
}

export function subscribeCommunityTracks(
  onTracks: (tracks: Track[]) => void
): () => void {
  const q = query(collection(db, 'community_tracks'), orderBy('createdAtMs', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const list: Track[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        list.push({
          id: docSnap.id,
          title: String(d.title || 'İsimsiz Parça'),
          artist: String(d.artist || 'Bağımsız Sanatçı'),
          genre: (d.genre as Track['genre']) || 'Indie / Alternatif',
          coverGradient: String(d.coverGradient || 'bg-neutral-800'),
          coverImageUrl: d.coverImageUrl ? String(d.coverImageUrl) : undefined,
          durationSec: Number(d.durationSec || 180),
          plays: Number(d.plays || 1),
          likes: Number(d.likes || 0),
          audioType: 'static',
          audioUrl: String(d.audioUrl || './audio/gece_surusu.mp3'),
          lyrics: d.lyrics ? String(d.lyrics) : undefined,
          description: d.description ? String(d.description) : 'Topluluk yayını',
          waveform: Array.isArray(d.waveform) ? d.waveform.map(Number) : [],
          comments: [],
          createdAt: String(d.createdAt || new Date().toISOString().slice(0, 10)),
          isUserUploaded: true,
        });
      });
      onTracks(list);
    },
    (err) => console.warn('Topluluk parçaları dinleme uyarısı:', err)
  );
}

export async function publishCommunityTrack(track: Track): Promise<void> {
  if (!auth.currentUser) return;
  await setDoc(doc(db, 'community_tracks', track.id), {
    title: track.title,
    artist: track.artist,
    genre: track.genre,
    coverGradient: track.coverGradient,
    coverImageUrl: track.coverImageUrl || '',
    durationSec: track.durationSec,
    plays: track.plays,
    likes: track.likes,
    audioUrl: track.audioUrl || './audio/gece_surusu.mp3',
    lyrics: track.lyrics || '',
    description: track.description || 'Topluluk yayını',
    waveform: track.waveform,
    uid: auth.currentUser.uid,
    createdAt: track.createdAt,
    createdAtMs: Date.now(),
  });
}

export async function deleteCommunityTrack(trackId: string): Promise<void> {
  if (!auth.currentUser) return;
  await deleteDoc(doc(db, 'community_tracks', trackId));
}
