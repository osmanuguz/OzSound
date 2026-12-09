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
import { doc, getFirestore, onSnapshot, setDoc } from 'firebase/firestore';
import type { Playlist } from '../types/music';

const firebaseConfig = {
  apiKey: 'AIzaSyCpwA-sSomrsWVa3N4z6395Clqn9iMXK38',
  authDomain: 'ozcook-5c8d7.firebaseapp.com',
  projectId: 'ozcook-5c8d7',
  storageBucket: 'ozcook-5c8d7.firebasestorage.app',
  messagingSenderId: '2823592988',
  appId: '1:2823592988:web:2c3a2ed38a6cae749e13d9',
  measurementId: 'G-LQEQT3JGJS',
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
        updatedAt: new Date().toISOString(),
      },
    },
    { merge: true }
  );
}
