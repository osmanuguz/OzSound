import { initializeApp, getApps } from 'firebase/app';
import {
  deleteUser,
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
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { EarlyDiscovererBadge, Playlist, Track, TrackComment } from '../types/music';
import type { TasteProfile } from './tasteMatch';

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

export const ADMIN_EMAILS = ['ozsoundofficial@gmail.com'] as const;

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return (ADMIN_EMAILS as readonly string[]).includes(email.trim().toLowerCase());
}

export interface CloudArtistEvent {
  id: string;
  date: string;
  city: string;
  venue: string;
}

function normalizeEventsList(raw: unknown): CloudArtistEvent[] {
  let list: unknown[] = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string' && raw.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed;
    } catch {}
  }
  return list
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      id: String(item.id || `ev-${idx}`),
      date: String(item.date || ''),
      city: String(item.city || ''),
      venue: String(item.venue || ''),
    }))
    .filter((ev) => ev.date || ev.city || ev.venue)
    .slice(0, 40);
}

export function normalizeRoomCode(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, '');
  if (!cleaned) return '';
  if (/^\d{4,6}$/.test(cleaned)) return `OZ-${cleaned}`;
  return cleaned;
}

export interface OzSoundCloudPayload {
  likedTrackIds: string[];
  followedArtists: string[];
  recentlyPlayedIds: string[];
  playlists: Playlist[];
  earlyBadges?: EarlyDiscovererBadge[];
  artistProfiles?: Record<
    string,
    {
      bio?: string;
      avatarDataUrl?: string;
      bannerDataUrl?: string;
      ownerUid?: string;
      instagram?: string;
      youtube?: string;
      website?: string;
      events?: CloudArtistEvent[];
    }
  >;
  myProfile?: {
    displayName?: string;
    bio?: string;
    accountRole?: 'artist' | 'listener';
    avatarDataUrl?: string;
    bannerDataUrl?: string;
    instagram?: string;
    youtube?: string;
    website?: string;
  };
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

/** Kullanıcının Firestore profilini ve Firebase Auth hesabını kalıcı olarak siler */
export async function deleteMyAccount(): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Aktif oturum bulunamadı.');
  const uid = user.uid;
  try {
    await deleteDoc(doc(db, 'users', uid)).catch(() => {});
    await deleteDoc(doc(db, 'public_profiles', uid)).catch(() => {});
    await deleteUser(user);
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/requires-recent-login') {
      throw new Error(
        'Güvenlik için hesabını silmeden önce çıkış yapıp tekrar giriş yapman gerekiyor.'
      );
    }
    throw err;
  }
}

export function subscribeAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function getCurrentIdToken(): Promise<string | null> {
  if (!auth.currentUser) return null;
  return auth.currentUser.getIdToken();
}

function sanitizeSafeImageUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 450_000) return undefined;
  // SVG data URL engellenir (script içerebilir); yalnızca güvenli raster data URL veya güvenilir origin'ler
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  if (/^\.\/[A-Za-z0-9_./-]+$/.test(trimmed) && !trimmed.includes('..')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'ozsound.com' ||
        parsed.hostname === 'www.ozsound.com' ||
        parsed.hostname.endsWith('.googleusercontent.com'))
    ) {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export const OZSOUND_API_BASE = 'https://ozsound-api.vercel.app';

export function buildShareTrackUrl(trackId: string, demoToken?: string): string {
  const base = `${OZSOUND_API_BASE}/api/share?track=${encodeURIComponent(trackId)}`;
  if (demoToken && demoToken.trim()) {
    return `${base}&demo=${encodeURIComponent(demoToken.trim())}`;
  }
  return base;
}

function normalizeEarlyBadges(raw: unknown): EarlyDiscovererBadge[] {
  if (!Array.isArray(raw)) return [];
  const out: EarlyDiscovererBadge[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const trackId = String(r.trackId || '').trim().slice(0, 120);
    if (!trackId || seen.has(trackId)) continue;
    seen.add(trackId);
    out.push({
      trackId,
      trackTitle: String(r.trackTitle || 'Parça').slice(0, 120),
      artist: String(r.artist || 'Sanatçı').slice(0, 100),
      rankAtDiscovery: Math.max(1, Math.min(50, Number(r.rankAtDiscovery ?? r.rank ?? 1) || 1)),
      discoveredAtMs: Number(r.discoveredAtMs || Date.now()) || Date.now(),
    });
    if (out.length >= 20) break;
  }
  return out;
}

function sanitizeSafeAudioUrl(raw: unknown): string {
  const fallback = './audio/gece_surusu.mp3';
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (/^\.\/audio\/[A-Za-z0-9_.-]+$/.test(trimmed) && !trimmed.includes('..')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' && !parsed.pathname.includes('..')) {
      if (parsed.hostname === 'ozsound.com' && parsed.pathname.startsWith('/audio/')) {
        return parsed.toString();
      }
      if (
        (parsed.hostname === 'media.ozsound.com' || parsed.hostname.endsWith('.r2.dev')) &&
        parsed.pathname.startsWith('/tracks/')
      ) {
        return parsed.toString();
      }
    }
  } catch {
    return fallback;
  }
  return fallback;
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
        earlyBadges: normalizeEarlyBadges(raw.earlyBadges),
        artistProfiles: (() => {
          if (!raw.artistProfiles || typeof raw.artistProfiles !== 'object') return {};
          const out: NonNullable<OzSoundCloudPayload['artistProfiles']> = {};
          for (const [k, v] of Object.entries(raw.artistProfiles)) {
            if (!v || typeof v !== 'object') continue;
            const rec = v as Record<string, unknown>;
            const evs = normalizeEventsList(rec.events);
            out[k] = {
              bio: typeof rec.bio === 'string' ? rec.bio : undefined,
              avatarDataUrl: typeof rec.avatarDataUrl === 'string' ? rec.avatarDataUrl : undefined,
              bannerDataUrl: typeof rec.bannerDataUrl === 'string' ? rec.bannerDataUrl : undefined,
              ownerUid: typeof rec.ownerUid === 'string' ? rec.ownerUid : undefined,
              instagram: typeof rec.instagram === 'string' ? rec.instagram : undefined,
              youtube: typeof rec.youtube === 'string' ? rec.youtube : undefined,
              website: typeof rec.website === 'string' ? rec.website : undefined,
              events: evs.length > 0 ? evs : undefined,
            };
          }
          return out;
        })(),
        myProfile:
          raw.myProfile && typeof raw.myProfile === 'object'
            ? raw.myProfile
            : undefined,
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
        earlyBadges: normalizeEarlyBadges(payload.earlyBadges),
        artistProfiles: payload.artistProfiles || {},
        myProfile: payload.myProfile || {},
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
        if (d.moderationStatus === 'rejected') return;
        list.push({
          id: docSnap.id,
          title: String(d.title || 'İsimsiz Parça'),
          artist: String(d.artist || 'Bağımsız Sanatçı'),
          genre: (d.genre as Track['genre']) || 'Indie / Alternatif',
          coverGradient: String(d.coverGradient || 'bg-neutral-800'),
          coverImageUrl: sanitizeSafeImageUrl(d.coverImageUrl),
          durationSec: Number(d.durationSec || 180),
          plays: Number(d.plays || 1),
          likes: Number(d.likes || 0),
          audioType: d.hasCloudAudio || Number(d.chunkCount || 0) > 0 ? 'uploaded' : 'static',
          audioUrl: sanitizeSafeAudioUrl(d.audioUrl),
          lyrics: d.lyrics ? String(d.lyrics) : undefined,
          album: d.album ? String(d.album) : undefined,
          tags: Array.isArray(d.tags) ? d.tags.map(String) : undefined,
          description: d.description ? String(d.description) : 'Topluluk yayını',
          waveform: Array.isArray(d.waveform) ? d.waveform.map(Number) : [],
          comments: [],
          createdAt: String(d.createdAt || new Date().toISOString().slice(0, 10)),
          isUserUploaded: true,
          hasCloudAudio: Boolean(d.hasCloudAudio) || Number(d.chunkCount || 0) > 0,
          ownerUid: d.uid ? String(d.uid) : undefined,
          moderationStatus:
            d.moderationStatus === 'pending' || d.moderationStatus === 'rejected'
              ? d.moderationStatus
              : 'approved',
          moderationReason: d.moderationReason ? String(d.moderationReason) : undefined,
          isExplicit: Boolean(d.isExplicit),
          isUnlistedDemo: Boolean(d.isUnlistedDemo),
          demoToken: d.demoToken ? String(d.demoToken) : undefined,
          releaseAtMs: typeof d.releaseAtMs === 'number' && d.releaseAtMs > 0 ? d.releaseAtMs : undefined,
          hookStartSec: typeof d.hookStartSec === 'number' && d.hookStartSec >= 0 ? d.hookStartSec : undefined,
          openForRemix: Boolean(d.openForRemix),
          remixOfTrackId: d.remixOfTrackId ? String(d.remixOfTrackId) : undefined,
          remixOfTitle: d.remixOfTitle ? String(d.remixOfTitle) : undefined,
          remixOfArtist: d.remixOfArtist ? String(d.remixOfArtist) : undefined,
        });
      });
      onTracks(list);
    },
    (err) => console.warn('Topluluk parçaları dinleme uyarısı:', err)
  );
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Ses dosyası okunamadı'));
    reader.onload = () => {
      const res = String(reader.result || '');
      const comma = res.indexOf(',');
      resolve(comma >= 0 ? res.slice(comma + 1) : res);
    };
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(b64: string, mime = 'audio/mpeg'): Blob {
  const binary = atob(b64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export async function uploadCommunityAudioChunks(
  trackId: string,
  audioBlob?: Blob | null
): Promise<{ hasCloudAudio: boolean; chunkCount: number; r2AudioUrl?: string }> {
  if (!auth.currentUser || !audioBlob || audioBlob.size <= 0 || audioBlob.size > 18 * 1024 * 1024) {
    return { hasCloudAudio: false, chunkCount: 0 };
  }
  try {
    const b64 = await blobToBase64(audioBlob);
    const mime = (audioBlob.type || 'audio/mpeg').toLowerCase();

    // 1. Önce Cloudflare R2 CDN yüklemesini dene (yapılandırılmışsa 0 çıkış maliyetiyle doğrudan streaming)
    if (audioBlob.size <= 15 * 1024 * 1024) {
      try {
        const token = await auth.currentUser.getIdToken();
        const r2Res = await fetch(`${OZSOUND_API_BASE}/api/r2-upload`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ trackId, mime, base64: b64 }),
        });
        if (r2Res.ok) {
          const data = (await r2Res.json()) as { uploaded?: boolean; audioUrl?: string };
          if (data.uploaded && typeof data.audioUrl === 'string' && data.audioUrl.startsWith('https://')) {
            return { hasCloudAudio: false, chunkCount: 0, r2AudioUrl: data.audioUrl };
          }
        }
      } catch {
        // R2 yapılandırılmamış veya geçici erişilemezse sessizce Firestore parçacık yedeğine geç
      }
    }

    // 2. Güvenli yedek: Firestore audio_chunks
    const chunkSize = 500_000;
    const chunkCount = Math.ceil(b64.length / chunkSize);
    for (let i = 0; i < chunkCount; i++) {
      const chunkData = b64.slice(i * chunkSize, (i + 1) * chunkSize);
      await setDoc(doc(db, 'community_tracks', trackId, 'audio_chunks', String(i).padStart(4, '0')), {
        index: i,
        data: chunkData,
        mime: audioBlob.type || 'audio/mpeg',
        uid: auth.currentUser.uid,
      });
    }
    return { hasCloudAudio: true, chunkCount };
  } catch (err) {
    console.warn('Bulut ses yükleme uyarısı:', err);
    return { hasCloudAudio: false, chunkCount: 0 };
  }
}

export async function publishCommunityTrack(
  track: Track,
  audioBlob?: Blob | null,
  preUploaded?: { hasCloudAudio: boolean; chunkCount: number; r2AudioUrl?: string }
): Promise<void> {
  if (!auth.currentUser) return;
  const { hasCloudAudio, chunkCount, r2AudioUrl } =
    preUploaded ?? (await uploadCommunityAudioChunks(track.id, audioBlob));
  const resolvedAudioUrl = r2AudioUrl || track.audioUrl || './audio/gece_surusu.mp3';

  await setDoc(doc(db, 'community_tracks', track.id), {
    title: track.title,
    artist: track.artist,
    genre: track.genre,
    coverGradient: track.coverGradient,
    coverImageUrl: track.coverImageUrl || '',
    durationSec: track.durationSec,
    plays: track.plays,
    likes: track.likes,
    audioUrl: resolvedAudioUrl,
    hasCloudAudio,
    chunkCount,
    lyrics: track.lyrics || '',
    album: track.album || '',
    tags: track.tags || [],
    description: track.description || 'Topluluk yayını',
    waveform: track.waveform,
    moderationStatus: isAdminEmail(auth.currentUser.email)
      ? track.moderationStatus || 'approved'
      : 'pending',
    moderationReason: '',
    isExplicit: isAdminEmail(auth.currentUser.email) ? Boolean(track.isExplicit) : false,
    isUnlistedDemo: Boolean(track.isUnlistedDemo),
    demoToken: track.isUnlistedDemo && track.demoToken ? track.demoToken.slice(0, 64) : '',
    releaseAtMs:
      typeof track.releaseAtMs === 'number' && track.releaseAtMs > 0
        ? Math.floor(track.releaseAtMs)
        : 0,
    hookStartSec:
      typeof track.hookStartSec === 'number' && track.hookStartSec >= 0
        ? Math.floor(track.hookStartSec)
        : 0,
    openForRemix: Boolean(track.openForRemix),
    remixOfTrackId: track.remixOfTrackId ? track.remixOfTrackId.slice(0, 120) : '',
    remixOfTitle: track.remixOfTitle ? track.remixOfTitle.slice(0, 150) : '',
    remixOfArtist: track.remixOfArtist ? track.remixOfArtist.slice(0, 100) : '',
    uid: auth.currentUser.uid,
    createdAt: track.createdAt,
    createdAtMs: Date.now(),
  });
}

export async function fetchCommunityTrackById(trackId: string): Promise<Track | null> {
  try {
    const snap = await getDoc(doc(db, 'community_tracks', trackId));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      id: snap.id,
      title: String(d.title || 'İsimsiz Parça'),
      artist: String(d.artist || 'Bağımsız Sanatçı'),
      genre: (d.genre as Track['genre']) || 'Indie / Alternatif',
      coverGradient: String(d.coverGradient || 'bg-neutral-800'),
      coverImageUrl: sanitizeSafeImageUrl(d.coverImageUrl),
      durationSec: Number(d.durationSec || 180),
      plays: Number(d.plays || 1),
      likes: Number(d.likes || 0),
      audioType: d.hasCloudAudio ? 'uploaded' : 'static',
      audioUrl: sanitizeSafeAudioUrl(d.audioUrl),
      lyrics: d.lyrics ? String(d.lyrics) : undefined,
      description: d.description ? String(d.description) : 'Topluluk yayını',
      waveform: Array.isArray(d.waveform) ? d.waveform.map(Number) : [],
      comments: [],
      createdAt: String(d.createdAt || new Date().toISOString().slice(0, 10)),
      isUserUploaded: true,
      hasCloudAudio: Boolean(d.hasCloudAudio),
      ownerUid: d.uid ? String(d.uid) : undefined,
      moderationStatus:
        d.moderationStatus === 'pending' || d.moderationStatus === 'rejected'
          ? d.moderationStatus
          : 'approved',
      isUnlistedDemo: Boolean(d.isUnlistedDemo),
      demoToken: d.demoToken ? String(d.demoToken) : undefined,
      releaseAtMs: typeof d.releaseAtMs === 'number' && d.releaseAtMs > 0 ? d.releaseAtMs : undefined,
      hookStartSec: typeof d.hookStartSec === 'number' && d.hookStartSec >= 0 ? d.hookStartSec : undefined,
      openForRemix: Boolean(d.openForRemix),
      remixOfTrackId: d.remixOfTrackId ? String(d.remixOfTrackId) : undefined,
      remixOfTitle: d.remixOfTitle ? String(d.remixOfTitle) : undefined,
      remixOfArtist: d.remixOfArtist ? String(d.remixOfArtist) : undefined,
    };
  } catch (err) {
    console.warn('Tekil topluluk parçası çekme uyarısı:', err);
    return null;
  }
}

export async function fetchCommunityAudio(trackId: string): Promise<Blob | null> {
  try {
    const snap = await getDocs(collection(db, 'community_tracks', trackId, 'audio_chunks'));
    if (snap.empty) return null;
    const parts: { index: number; data: string; mime: string }[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      parts.push({
        index: Number(d.index ?? 0),
        data: String(d.data || ''),
        mime: String(d.mime || 'audio/mpeg'),
      });
    });
    parts.sort((a, b) => a.index - b.index);
    const fullB64 = parts.map((p) => p.data).join('');
    if (!fullB64) return null;
    return base64ToBlob(fullB64, parts[0]?.mime || 'audio/mpeg');
  } catch (err) {
    console.warn('Bulut ses indirme uyarısı:', err);
    return null;
  }
}

export async function deleteCommunityTrack(trackId: string): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('Şarkı silmek için önce giriş yapmalısın.');
  }
  const ref = doc(db, 'community_tracks', trackId);
  const snap = await getDoc(ref);
  const admin = isAdminEmail(auth.currentUser.email);
  if (!admin && snap.exists() && snap.data()?.uid && snap.data()?.uid !== auth.currentUser.uid) {
    throw new Error('Bu parçayı yalnızca yükleyen sanatçı veya yönetici silebilir.');
  }
  // Önce ses parçacıklarını (audio_chunks) Firebase'den tamamen temizle
  try {
    const chunksSnap = await getDocs(collection(db, 'community_tracks', trackId, 'audio_chunks'));
    for (const chunkDoc of chunksSnap.docs) {
      await deleteDoc(chunkDoc.ref).catch(() => {});
    }
  } catch {
    // Sessizce devam et ve ana belgeyi sil
  }
  if (snap.exists()) {
    await deleteDoc(ref);
  }
}

// --- Tekrar Paylaşma (Repost / Söz Paylaşımı) ---
export interface CloudRepost {
  id: string;
  trackId: string;
  uid: string;
  authorName: string;
  authorAvatar?: string;
  note?: string;
  createdAtMs: number;
}

export function subscribeCommunityReposts(
  onReposts: (reposts: CloudRepost[]) => void
): () => void {
  const q = query(collection(db, 'community_reposts'), orderBy('createdAtMs', 'desc'), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      const list: CloudRepost[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const trackId = String(d.trackId || '');
        const authorName = String(d.authorName || '').trim();
        if (!trackId || !authorName) return;
        list.push({
          id: docSnap.id,
          trackId,
          uid: String(d.uid || ''),
          authorName,
          authorAvatar: d.authorAvatar ? String(d.authorAvatar) : undefined,
          note: d.note ? String(d.note) : undefined,
          createdAtMs: Number(d.createdAtMs || Date.now()),
        });
      });
      onReposts(list);
    },
    (err) => console.warn('Tekrar paylaşım dinleme uyarısı:', err)
  );
}

export async function publishCommunityRepost(payload: {
  trackId: string;
  authorName: string;
  authorAvatar?: string;
  note?: string;
}): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('Tekrar paylaşmak için önce giriş yapmalısın.');
  }
  const repostId = `${auth.currentUser.uid}__${payload.trackId}`;
  await setDoc(doc(db, 'community_reposts', repostId), {
    trackId: payload.trackId,
    uid: auth.currentUser.uid,
    authorName: payload.authorName.trim() || auth.currentUser.displayName || 'Sanatçı',
    authorAvatar: payload.authorAvatar || '',
    note: (payload.note || '').trim().slice(0, 220),
    createdAtMs: Date.now(),
  });
}

export async function deleteCommunityRepost(repostId: string): Promise<void> {
  if (!auth.currentUser) return;
  await deleteDoc(doc(db, 'community_reposts', repostId));
}

export async function moderateCommunityTrack(
  trackId: string,
  status: 'approved' | 'rejected',
  reason = '',
  isExplicit = false
): Promise<void> {
  if (!auth.currentUser || !isAdminEmail(auth.currentUser.email)) {
    throw new Error('Bu işlem için yönetici yetkisi gerekir.');
  }
  await setDoc(
    doc(db, 'community_tracks', trackId),
    {
      moderationStatus: status,
      moderationReason: reason,
      isExplicit,
      moderatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

function normalizeArtistKey(artist: string): string {
  return artist
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9ğüşıöç]+/gi, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80);
}

/** Hesaplar arası gerçek bulut takip / takipten çıkma */
export async function toggleCloudArtistFollow(artist: string, follow: boolean): Promise<void> {
  if (!auth.currentUser) return;
  const key = normalizeArtistKey(artist);
  if (!key) return;
  const followId = `${auth.currentUser.uid}__${key}`;
  const ref = doc(db, 'artist_follows', followId);
  if (follow) {
    await setDoc(ref, {
      followerUid: auth.currentUser.uid,
      artistName: artist.trim(),
      artistKey: key,
      createdAtMs: Date.now(),
    });
  } else {
    await deleteDoc(ref).catch(() => {});
  }
}

export interface CloudFollowEvent {
  id: string;
  followerUid: string;
  artistName: string;
  artistKey: string;
  createdAtMs: number;
}

/** Tüm sanatçıların gerçek bulut takipçi sayılarını (ve takip olaylarını) canlı dinler */
export function subscribeCloudFollowerCounts(
  onCounts: (counts: Record<string, number>) => void,
  onFollowEvents?: (events: CloudFollowEvent[]) => void
): () => void {
  return onSnapshot(
    collection(db, 'artist_follows'),
    (snap) => {
      const counts: Record<string, number> = {};
      const events: CloudFollowEvent[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const key = String(d.artistKey || normalizeArtistKey(String(d.artistName || '')));
        if (!key) return;
        counts[key] = (counts[key] || 0) + 1;
        events.push({
          id: docSnap.id,
          followerUid: String(d.followerUid || ''),
          artistName: String(d.artistName || ''),
          artistKey: key,
          createdAtMs: Number(d.createdAtMs || 0),
        });
      });
      onCounts(counts);
      if (onFollowEvents) {
        events.sort((a, b) => b.createdAtMs - a.createdAtMs);
        onFollowEvents(events);
      }
    },
    (err) => console.warn('Takipçi sayısı dinleme uyarısı:', err)
  );
}

/** Yönetici/resmi doğrulanmış hesap adını buluta kaydeder (tüm kullanıcılar rozeti görsün) */
export async function publishVerifiedArtist(artistName: string): Promise<void> {
  if (!auth.currentUser || !isAdminEmail(auth.currentUser.email)) return;
  const key = normalizeArtistKey(artistName);
  if (!key) return;
  await setDoc(
    doc(db, 'verified_artists', key),
    {
      artistName: artistName.trim(),
      artistKey: key,
      verifiedBy: auth.currentUser.email,
      updatedAtMs: Date.now(),
    },
    { merge: true }
  );
}

export function subscribeVerifiedArtists(onKeys: (keys: Set<string>) => void): () => void {
  return onSnapshot(
    collection(db, 'verified_artists'),
    (snap) => {
      const keys = new Set<string>(['ozsound', 'ozsound_official', 'ozsoundofficial']);
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const key = String(d.artistKey || docSnap.id);
        if (key) keys.add(key);
      });
      onKeys(keys);
    },
    () => onKeys(new Set(['ozsound', 'ozsound_official', 'ozsoundofficial']))
  );
}

export interface PublicAccountProfile {
  uid: string;
  displayName: string;
  bio?: string;
  accountRole?: 'artist' | 'listener';
  avatarDataUrl?: string;
  bannerDataUrl?: string;
  instagram?: string;
  youtube?: string;
  website?: string;
  events?: CloudArtistEvent[];
  playlists?: Playlist[];
  tasteProfile?: TasteProfile;
  earlyBadges?: EarlyDiscovererBadge[];
  isVerifiedAdmin?: boolean;
}

/** Kullanıcının herkese açık hesap bilgisini arama, takip, playlist ve konser takvimi için buluta yazar */
export async function publishPublicProfile(profile: {
  displayName: string;
  bio?: string;
  accountRole?: 'artist' | 'listener';
  avatarDataUrl?: string;
  bannerDataUrl?: string;
  instagram?: string;
  youtube?: string;
  website?: string;
  events?: CloudArtistEvent[];
  playlists?: Playlist[];
  tasteProfile?: TasteProfile;
  earlyBadges?: EarlyDiscovererBadge[];
}): Promise<void> {
  if (!auth.currentUser) return;
  const name = profile.displayName.trim();
  if (!name) return;
  const payload: Record<string, unknown> = {
    uid: auth.currentUser.uid,
    displayName: name,
    artistKey: normalizeArtistKey(name),
    bio: (profile.bio || '').slice(0, 240),
    accountRole: profile.accountRole === 'listener' ? 'listener' : 'artist',
    avatarDataUrl: profile.avatarDataUrl || '',
    instagram: (profile.instagram || '').slice(0, 200),
    youtube: (profile.youtube || '').slice(0, 200),
    website: (profile.website || '').slice(0, 200),
    isVerifiedAdmin: isAdminEmail(auth.currentUser.email),
    updatedAtMs: Date.now(),
  };
  if (profile.bannerDataUrl !== undefined) {
    payload.bannerDataUrl = profile.bannerDataUrl || '';
  }
  if (profile.events !== undefined) {
    payload.events = normalizeEventsList(profile.events);
  }
  if (profile.playlists !== undefined) {
    payload.playlists = profile.playlists.slice(0, 40).map((pl) => ({
      id: String(pl.id || ''),
      name: String(pl.name || '').slice(0, 100),
      trackIds: Array.isArray(pl.trackIds) ? pl.trackIds.slice(0, 100).map(String) : [],
      createdAt: String(pl.createdAt || ''),
    }));
  }
  if (profile.tasteProfile !== undefined) {
    payload.tasteProfile = {
      topGenres: profile.tasteProfile.topGenres.slice(0, 6).map((g) => String(g).slice(0, 40)),
      likedTrackIds: profile.tasteProfile.likedTrackIds.slice(0, 40).map(String),
      followedArtists: profile.tasteProfile.followedArtists.slice(0, 30).map((a) => String(a).slice(0, 80)),
    };
  }
  if (profile.earlyBadges !== undefined) {
    payload.earlyBadges = normalizeEarlyBadges(profile.earlyBadges);
  }
  await setDoc(doc(db, 'public_profiles', auth.currentUser.uid), payload, { merge: true });
}

/** Tüm kayıtlı OzSound hesaplarını arama kutusunda ve sanatçı/dinleyici profilinde göstermek için canlı dinler */
export function subscribePublicProfiles(
  onProfiles: (profiles: PublicAccountProfile[]) => void
): () => void {
  return onSnapshot(
    collection(db, 'public_profiles'),
    (snap) => {
      const list: PublicAccountProfile[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const displayName = String(d.displayName || '').trim();
        if (!displayName) return;
        const evs = normalizeEventsList(d.events);
        const pls: Playlist[] = Array.isArray(d.playlists)
          ? d.playlists
              .filter((p: unknown): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
              .map((p: Record<string, unknown>, idx: number) => ({
                id: String(p.id || `pl-${idx}`),
                name: String(p.name || 'Çalma Listesi'),
                trackIds: Array.isArray(p.trackIds) ? p.trackIds.map(String) : [],
                createdAt: String(p.createdAt || ''),
              }))
          : [];
        const rawTaste =
          d.tasteProfile && typeof d.tasteProfile === 'object'
            ? (d.tasteProfile as Record<string, unknown>)
            : null;
        const tasteProfile: TasteProfile | undefined = rawTaste
          ? {
              topGenres: Array.isArray(rawTaste.topGenres)
                ? rawTaste.topGenres.map(String).slice(0, 10)
                : [],
              likedTrackIds: Array.isArray(rawTaste.likedTrackIds)
                ? rawTaste.likedTrackIds.map(String).slice(0, 50)
                : [],
              followedArtists: Array.isArray(rawTaste.followedArtists)
                ? rawTaste.followedArtists.map(String).slice(0, 50)
                : [],
            }
          : undefined;
        list.push({
          uid: String(d.uid || docSnap.id),
          displayName,
          bio: d.bio ? String(d.bio) : undefined,
          accountRole: d.accountRole === 'listener' ? 'listener' : 'artist',
          avatarDataUrl: sanitizeSafeImageUrl(d.avatarDataUrl),
          bannerDataUrl: sanitizeSafeImageUrl(d.bannerDataUrl),
          instagram: d.instagram ? String(d.instagram) : undefined,
          youtube: d.youtube ? String(d.youtube) : undefined,
          website: d.website ? String(d.website) : undefined,
          events: evs.length > 0 ? evs : undefined,
          playlists: pls.length > 0 ? pls : undefined,
          tasteProfile,
          earlyBadges: (() => {
            const eb = normalizeEarlyBadges(d.earlyBadges);
            return eb.length > 0 ? eb : undefined;
          })(),
          isVerifiedAdmin: Boolean(d.isVerifiedAdmin),
        });
      });
      onProfiles(list);
    },
    (err) => console.warn('Hesap listesi dinleme uyarısı:', err)
  );
}

export { normalizeArtistKey };

export async function updateCommunityTrack(
  trackId: string,
  patch: Partial<
    Pick<Track, 'title' | 'artist' | 'genre' | 'description' | 'lyrics' | 'coverImageUrl' | 'album' | 'tags'>
  >
): Promise<void> {
  if (!auth.currentUser) return;
  const ref = doc(db, 'community_tracks', trackId);
  const snap = await getDoc(ref);
  const admin = isAdminEmail(auth.currentUser.email);
  if (!admin && snap.exists() && snap.data()?.uid && snap.data()?.uid !== auth.currentUser.uid) {
    throw new Error('Bu parçayı yalnızca yükleyen sanatçı veya yönetici düzenleyebilir.');
  }
  await setDoc(
    ref,
    {
      ...patch,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

export async function incrementCommunityPlayCount(trackId: string): Promise<void> {
  if (!auth.currentUser) return;
  await updateDoc(doc(db, 'community_tracks', trackId), {
    plays: increment(1),
  });
}

// --- Müzisyen İş Birliği Panosu (Collab) ---
export interface CloudCollabPost {
  id: string;
  title: string;
  role: 'Vokal' | 'Beat / Prodüksiyon' | 'Söz Yazarı' | 'Enstrüman';
  genre: string;
  description: string;
  contact: string;
  authorName: string;
  uid: string;
  createdAt: string;
}

export function subscribeCollabPosts(cb: (posts: CloudCollabPost[]) => void): () => void {
  const q = query(collection(db, 'collab_posts'), orderBy('createdAtMs', 'desc'), limit(40));
  return onSnapshot(
    q,
    (snap) => {
      const list: CloudCollabPost[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        list.push({
          id: docSnap.id,
          title: String(d.title || ''),
          role: (d.role as CloudCollabPost['role']) || 'Vokal',
          genre: String(d.genre || 'Indie / Alternatif'),
          description: String(d.description || ''),
          contact: String(d.contact || ''),
          authorName: String(d.authorName || 'Bağımsız Sanatçı'),
          uid: String(d.uid || ''),
          createdAt: String(d.createdAt || new Date().toISOString().slice(0, 10)),
        });
      });
      cb(list);
    },
    (err) => console.warn('Collab dinleme uyarısı:', err)
  );
}

export async function createCollabPost(
  post: Omit<CloudCollabPost, 'id' | 'uid' | 'createdAt'>
): Promise<void> {
  if (!auth.currentUser) return;
  const id = `collab-${Date.now()}`;
  await setDoc(doc(db, 'collab_posts', id), {
    ...post,
    uid: auth.currentUser.uid,
    createdAt: new Date().toISOString().slice(0, 10),
    createdAtMs: Date.now(),
  });
}

export async function deleteCollabPost(postId: string): Promise<void> {
  if (!auth.currentUser) return;
  await deleteDoc(doc(db, 'collab_posts', postId));
}

// --- Canlı Dinleme Odası (Listening Party + Ortak Sıra Jukebox & Tepkiler) ---
export interface CloudRoomMessage {
  id: string;
  author: string;
  text: string;
  time: string;
}

export interface CloudRoomSuggestion {
  id: string;
  trackId: string;
  title: string;
  artist: string;
  addedBy: string;
  votes: string[];
}

export type CloudRoomReactionKind = 'fire' | 'heart' | 'music' | 'clap';

export interface CloudRoomReaction {
  id: string;
  kind: CloudRoomReactionKind;
  author: string;
  atMs: number;
}

export interface CloudListeningRoom {
  code: string;
  hostUid: string;
  hostName: string;
  trackId: string;
  trackTitle: string;
  trackArtist: string;
  isPlaying: boolean;
  positionSec: number;
  updatedAtMs: number;
  messages: CloudRoomMessage[];
  queueSuggestions: CloudRoomSuggestion[];
  reactions: CloudRoomReaction[];
}

export async function createOrUpdateListeningRoom(payload: {
  code: string;
  hostName: string;
  trackId: string;
  trackTitle: string;
  trackArtist: string;
  isPlaying: boolean;
  positionSec: number;
}): Promise<void> {
  if (!auth.currentUser) return;
  await setDoc(
    doc(db, 'listening_rooms', payload.code),
    {
      ...payload,
      hostUid: auth.currentUser.uid,
      updatedAtMs: Date.now(),
    },
    { merge: true }
  );
}

export async function checkListeningRoomExists(code: string): Promise<boolean> {
  const norm = normalizeRoomCode(code);
  if (!norm) return false;
  const snap = await getDoc(doc(db, 'listening_rooms', norm));
  return snap.exists();
}

export function subscribeListeningRoom(
  code: string,
  cb: (room: CloudListeningRoom | null) => void
): () => void {
  const norm = normalizeRoomCode(code);
  if (!norm) return () => {};
  return onSnapshot(
    doc(db, 'listening_rooms', norm),
    (snap) => {
      if (!snap.exists()) {
        cb(null);
        return;
      }
      const d = snap.data();
      const rawMsgs = Array.isArray(d.messages) ? d.messages : [];
      const rawSug = Array.isArray(d.queueSuggestions) ? d.queueSuggestions : [];
      const rawReacts = Array.isArray(d.reactions) ? d.reactions : [];
      cb({
        code: String(d.code || code),
        hostUid: String(d.hostUid || ''),
        hostName: String(d.hostName || 'Kurucu'),
        trackId: String(d.trackId || ''),
        trackTitle: String(d.trackTitle || ''),
        trackArtist: String(d.trackArtist || ''),
        isPlaying: Boolean(d.isPlaying),
        positionSec: Number(d.positionSec || 0),
        updatedAtMs: Number(d.updatedAtMs || Date.now()),
        messages: rawMsgs.map((m: Record<string, unknown>) => ({
          id: String(m.id || ''),
          author: String(m.author || ''),
          text: String(m.text || ''),
          time: String(m.time || ''),
        })),
        queueSuggestions: rawSug
          .filter((s: unknown): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
          .map((s: Record<string, unknown>) => ({
            id: String(s.id || ''),
            trackId: String(s.trackId || ''),
            title: String(s.title || ''),
            artist: String(s.artist || ''),
            addedBy: String(s.addedBy || 'Dinleyici'),
            votes: Array.isArray(s.votes) ? s.votes.map(String) : [],
          }))
          .filter((s) => Boolean(s.trackId)),
        reactions: rawReacts
          .filter((r: unknown): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
          .map((r: Record<string, unknown>) => {
            const rawKind = String(r.kind || 'fire');
            const kind: CloudRoomReactionKind =
              rawKind === 'heart' || rawKind === 'music' || rawKind === 'clap' ? rawKind : 'fire';
            return {
              id: String(r.id || ''),
              kind,
              author: String(r.author || 'Dinleyici'),
              atMs: Number(r.atMs || 0),
            };
          }),
      });
    },
    (err) => console.warn('Dinleme odası uyarısı:', err)
  );
}

export async function sendListeningRoomMessage(
  code: string,
  author: string,
  text: string
): Promise<void> {
  if (!auth.currentUser) return;
  const ref = doc(db, 'listening_rooms', code);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const existing = Array.isArray(snap.data().messages) ? snap.data().messages : [];
  const now = new Date();
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const next = [
    ...existing.slice(-29),
    {
      id: `m-${Date.now()}`,
      author: author.trim() || 'Dinleyici',
      text: text.trim(),
      time: hhmm,
    },
  ];
  await setDoc(ref, { messages: next, updatedAtMs: Date.now() }, { merge: true });
}

export async function suggestTrackToListeningRoom(
  code: string,
  item: { trackId: string; title: string; artist: string; addedBy: string }
): Promise<void> {
  if (!auth.currentUser) return;
  const norm = normalizeRoomCode(code);
  const ref = doc(db, 'listening_rooms', norm);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const existing = Array.isArray(snap.data().queueSuggestions)
    ? (snap.data().queueSuggestions as Record<string, unknown>[])
    : [];
  const uid = auth.currentUser.uid;
  if (existing.some((s) => String(s.trackId || '') === item.trackId)) {
    const updated = existing.map((s) => {
      if (String(s.trackId || '') !== item.trackId) return s;
      const votes = Array.isArray(s.votes) ? s.votes.map(String) : [];
      return { ...s, votes: votes.includes(uid) ? votes : [...votes, uid] };
    });
    await setDoc(ref, { queueSuggestions: updated.slice(-15), updatedAtMs: Date.now() }, { merge: true });
    return;
  }
  const next = [
    ...existing.slice(-14),
    {
      id: `sug-${Date.now()}`,
      trackId: item.trackId.slice(0, 120),
      title: item.title.slice(0, 120),
      artist: item.artist.slice(0, 100),
      addedBy: (item.addedBy || 'Dinleyici').slice(0, 60),
      votes: [uid],
    },
  ];
  await setDoc(ref, { queueSuggestions: next, updatedAtMs: Date.now() }, { merge: true });
}

export async function voteListeningRoomSuggestion(
  code: string,
  suggestionId: string
): Promise<void> {
  if (!auth.currentUser) return;
  const norm = normalizeRoomCode(code);
  const ref = doc(db, 'listening_rooms', norm);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const uid = auth.currentUser.uid;
  const existing = Array.isArray(snap.data().queueSuggestions)
    ? (snap.data().queueSuggestions as Record<string, unknown>[])
    : [];
  const next = existing.map((s) => {
    if (String(s.id || '') !== suggestionId) return s;
    const votes = Array.isArray(s.votes) ? s.votes.map(String) : [];
    const nextVotes = votes.includes(uid) ? votes.filter((v) => v !== uid) : [...votes, uid];
    return { ...s, votes: nextVotes };
  });
  await setDoc(ref, { queueSuggestions: next, updatedAtMs: Date.now() }, { merge: true });
}

export async function removeListeningRoomSuggestion(
  code: string,
  suggestionId: string
): Promise<void> {
  if (!auth.currentUser) return;
  const norm = normalizeRoomCode(code);
  const ref = doc(db, 'listening_rooms', norm);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const existing = Array.isArray(snap.data().queueSuggestions)
    ? (snap.data().queueSuggestions as Record<string, unknown>[])
    : [];
  const next = existing.filter((s) => String(s.id || '') !== suggestionId);
  await setDoc(ref, { queueSuggestions: next, updatedAtMs: Date.now() }, { merge: true });
}

export async function sendListeningRoomReaction(
  code: string,
  author: string,
  kind: CloudRoomReactionKind
): Promise<void> {
  if (!auth.currentUser) return;
  const norm = normalizeRoomCode(code);
  const ref = doc(db, 'listening_rooms', norm);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const existing = Array.isArray(snap.data().reactions) ? snap.data().reactions : [];
  const next = [
    ...existing.slice(-19),
    {
      id: `rx-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      kind,
      author: (author || 'Dinleyici').slice(0, 60),
      atMs: Date.now(),
    },
  ];
  await setDoc(ref, { reactions: next, updatedAtMs: Date.now() }, { merge: true });
}

// ---------- Dinleyiciler Arası Özel Mesajlaşma (DM), Şarkı Önerme & Beraber Dinleme ----------

export type DirectChatMessageType = 'text' | 'track' | 'room_invite';

export interface DirectChatMessage {
  id: string;
  senderUid: string;
  senderName: string;
  type: DirectChatMessageType;
  text: string;
  trackId?: string;
  trackTitle?: string;
  trackArtist?: string;
  trackCoverUrl?: string;
  roomCode?: string;
  createdAtMs: number;
}

export interface DirectChatThread {
  chatId: string;
  participants: string[];
  participantNames: Record<string, string>;
  participantAvatars: Record<string, string>;
  lastMessageText: string;
  lastMessageType: DirectChatMessageType;
  lastSenderUid: string;
  lastMessageAtMs: number;
  unreadBy: string[];
}

export function buildDirectChatId(uidA: string, uidB: string): string {
  return uidA < uidB ? `${uidA}__${uidB}` : `${uidB}__${uidA}`;
}

export function subscribeDirectChats(
  uid: string,
  cb: (threads: DirectChatThread[]) => void
): () => void {
  const q = query(
    collection(db, 'direct_chats'),
    where('participants', 'array-contains', uid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const threads: DirectChatThread[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const participants = Array.isArray(d.participants)
          ? d.participants.map((p: unknown) => String(p))
          : [];
        if (participants.length !== 2) return;
        const rawType = String(d.lastMessageType || 'text');
        const lastMessageType: DirectChatMessageType =
          rawType === 'track' || rawType === 'room_invite' ? rawType : 'text';
        threads.push({
          chatId: docSnap.id,
          participants,
          participantNames:
            d.participantNames && typeof d.participantNames === 'object'
              ? (d.participantNames as Record<string, string>)
              : {},
          participantAvatars:
            d.participantAvatars && typeof d.participantAvatars === 'object'
              ? (d.participantAvatars as Record<string, string>)
              : {},
          lastMessageText: String(d.lastMessageText || ''),
          lastMessageType,
          lastSenderUid: String(d.lastSenderUid || ''),
          lastMessageAtMs: Number(d.lastMessageAtMs || 0),
          unreadBy: Array.isArray(d.unreadBy)
            ? d.unreadBy.map((u: unknown) => String(u))
            : [],
        });
      });
      threads.sort((a, b) => b.lastMessageAtMs - a.lastMessageAtMs);
      cb(threads);
    },
    (err) => console.warn('Direkt mesajlar dinleme uyarısı:', err)
  );
}

export function subscribeDirectChatMessages(
  chatId: string,
  cb: (messages: DirectChatMessage[]) => void
): () => void {
  const q = query(
    collection(db, 'direct_chats', chatId, 'messages'),
    orderBy('createdAtMs', 'asc'),
    limit(120)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: DirectChatMessage[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const rawType = String(d.type || 'text');
        const type: DirectChatMessageType =
          rawType === 'track' || rawType === 'room_invite' ? rawType : 'text';
        list.push({
          id: docSnap.id,
          senderUid: String(d.senderUid || ''),
          senderName: String(d.senderName || 'Dinleyici'),
          type,
          text: String(d.text || ''),
          trackId: d.trackId ? String(d.trackId) : undefined,
          trackTitle: d.trackTitle ? String(d.trackTitle) : undefined,
          trackArtist: d.trackArtist ? String(d.trackArtist) : undefined,
          trackCoverUrl: sanitizeSafeImageUrl(d.trackCoverUrl),
          roomCode: d.roomCode ? String(d.roomCode) : undefined,
          createdAtMs: Number(d.createdAtMs || 0),
        });
      });
      cb(list);
    },
    (err) => console.warn('Mesaj geçmişi dinleme uyarısı:', err)
  );
}

export async function ensureDirectChat(params: {
  myUid: string;
  myName: string;
  myAvatar?: string;
  peerUid: string;
  peerName: string;
  peerAvatar?: string;
}): Promise<string> {
  const chatId = buildDirectChatId(params.myUid, params.peerUid);
  const participants =
    params.myUid < params.peerUid
      ? [params.myUid, params.peerUid]
      : [params.peerUid, params.myUid];
  const ref = doc(db, 'direct_chats', chatId);
  const existing = await getDoc(ref);
  if (!existing.exists()) {
    await setDoc(ref, {
      participants,
      participantNames: {
        [params.myUid]: params.myName.slice(0, 80),
        [params.peerUid]: params.peerName.slice(0, 80),
      },
      participantAvatars: {
        [params.myUid]: params.myAvatar || '',
        [params.peerUid]: params.peerAvatar || '',
      },
      lastMessageText: '',
      lastMessageType: 'text',
      lastSenderUid: '',
      lastMessageAtMs: Date.now(),
      unreadBy: [],
    });
  }
  return chatId;
}

export async function sendDirectMessage(params: {
  myUid: string;
  myName: string;
  myAvatar?: string;
  peerUid: string;
  peerName: string;
  peerAvatar?: string;
  type: DirectChatMessageType;
  text: string;
  trackId?: string;
  trackTitle?: string;
  trackArtist?: string;
  trackCoverUrl?: string;
  roomCode?: string;
}): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== params.myUid) return;
  const chatId = await ensureDirectChat(params);
  const now = Date.now();
  const cleanText = params.text.trim().slice(0, 1000);
  const safeCover = sanitizeSafeImageUrl(params.trackCoverUrl) || '';

  const msgPayload: Record<string, unknown> = {
    senderUid: params.myUid,
    senderName: (params.myName || 'Dinleyici').slice(0, 80),
    type: params.type,
    text: cleanText,
    createdAtMs: now,
  };
  if (params.type === 'track') {
    msgPayload.trackId = (params.trackId || '').slice(0, 120);
    msgPayload.trackTitle = (params.trackTitle || '').slice(0, 150);
    msgPayload.trackArtist = (params.trackArtist || '').slice(0, 100);
    if (safeCover) msgPayload.trackCoverUrl = safeCover;
  } else if (params.type === 'room_invite') {
    msgPayload.roomCode = (params.roomCode || '').slice(0, 30);
    msgPayload.trackTitle = (params.trackTitle || '').slice(0, 150);
    msgPayload.trackArtist = (params.trackArtist || '').slice(0, 100);
  }

  await addDoc(collection(db, 'direct_chats', chatId, 'messages'), msgPayload);

  const previewText =
    params.type === 'track'
      ? `🎵 ${params.trackTitle || 'Şarkı önerisi'}`
      : params.type === 'room_invite'
        ? `📻 Beraber dinle daveti (${params.roomCode || ''})`
        : cleanText;

  await updateDoc(doc(db, 'direct_chats', chatId), {
    participantNames: {
      [params.myUid]: params.myName.slice(0, 80),
      [params.peerUid]: params.peerName.slice(0, 80),
    },
    participantAvatars: {
      [params.myUid]: params.myAvatar || '',
      [params.peerUid]: params.peerAvatar || '',
    },
    lastMessageText: previewText.slice(0, 300),
    lastMessageType: params.type,
    lastSenderUid: params.myUid,
    lastMessageAtMs: now,
    unreadBy: arrayUnion(params.peerUid),
  });
}

export async function markDirectChatRead(chatId: string, uid: string): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  await updateDoc(doc(db, 'direct_chats', chatId), {
    unreadBy: arrayRemove(uid),
  }).catch(() => {});
}

// ---------- Haftalık 1v1 Şarkı / Beat Düellosu (Battle Arena) ----------

export function getCurrentWeekKey(now = new Date()): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export interface BattleVote {
  id: string;
  weekKey: string;
  matchId: string;
  uid: string;
  choice: 'A' | 'B';
  trackId: string;
  updatedAtMs: number;
}

export function subscribeBattleVotes(
  weekKey: string,
  cb: (votes: BattleVote[]) => void
): () => void {
  const q = query(collection(db, 'battle_votes'), where('weekKey', '==', weekKey));
  return onSnapshot(
    q,
    (snap) => {
      const list: BattleVote[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const choice = d.choice === 'B' ? 'B' : d.choice === 'A' ? 'A' : null;
        if (!choice) return;
        list.push({
          id: docSnap.id,
          weekKey: String(d.weekKey || weekKey),
          matchId: String(d.matchId || ''),
          uid: String(d.uid || ''),
          choice,
          trackId: String(d.trackId || ''),
          updatedAtMs: Number(d.updatedAtMs || 0),
        });
      });
      cb(list);
    },
    (err) => console.warn('Düello oyları dinleme uyarısı:', err)
  );
}

export async function castBattleVote(params: {
  weekKey: string;
  matchId: string;
  choice: 'A' | 'B';
  trackId: string;
}): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('Oy vermek için önce giriş yapmalısın.');
  }
  const voteId = `${params.weekKey}__${params.matchId}__${auth.currentUser.uid}`;
  await setDoc(doc(db, 'battle_votes', voteId), {
    weekKey: params.weekKey.slice(0, 20),
    matchId: params.matchId.slice(0, 40),
    uid: auth.currentUser.uid,
    choice: params.choice,
    trackId: params.trackId.slice(0, 120),
    updatedAtMs: Date.now(),
  });
}

// ---------- İleri Tarihli Yayın (Pre-Save & Geri Sayım) ----------

export interface CloudPreSave {
  id: string;
  trackId: string;
  uid: string;
  trackTitle: string;
  artist: string;
  releaseAtMs: number;
  createdAtMs: number;
}

export function subscribePreSaves(cb: (list: CloudPreSave[]) => void): () => void {
  return onSnapshot(
    collection(db, 'pre_saves'),
    (snap) => {
      const list: CloudPreSave[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const trackId = String(d.trackId || '');
        if (!trackId) return;
        list.push({
          id: docSnap.id,
          trackId,
          uid: String(d.uid || ''),
          trackTitle: String(d.trackTitle || ''),
          artist: String(d.artist || ''),
          releaseAtMs: Number(d.releaseAtMs || 0),
          createdAtMs: Number(d.createdAtMs || 0),
        });
      });
      cb(list);
    },
    (err) => console.warn('Pre-Save dinleme uyarısı:', err)
  );
}

export async function togglePreSave(params: {
  trackId: string;
  trackTitle: string;
  artist: string;
  releaseAtMs: number;
  save: boolean;
}): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('Pre-Save için önce giriş yapmalısın.');
  }
  const docId = `${params.trackId}__${auth.currentUser.uid}`;
  const ref = doc(db, 'pre_saves', docId);
  if (params.save) {
    await setDoc(ref, {
      trackId: params.trackId.slice(0, 120),
      uid: auth.currentUser.uid,
      trackTitle: params.trackTitle.slice(0, 150),
      artist: params.artist.slice(0, 100),
      releaseAtMs: Math.floor(params.releaseAtMs),
      createdAtMs: Date.now(),
    });
  } else {
    await deleteDoc(ref).catch(() => {});
  }
}

// ---------- Sanatçı Duyuru Kanalı (Sahne Arkası / Broadcast) ----------

export interface CloudArtistBroadcast {
  id: string;
  uid: string;
  artistName: string;
  artistKey: string;
  text: string;
  createdAtMs: number;
}

export function subscribeArtistBroadcasts(
  cb: (list: CloudArtistBroadcast[]) => void
): () => void {
  const q = query(
    collection(db, 'artist_broadcasts'),
    orderBy('createdAtMs', 'desc'),
    limit(60)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: CloudArtistBroadcast[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const text = String(d.text || '').trim();
        if (!text) return;
        list.push({
          id: docSnap.id,
          uid: String(d.uid || ''),
          artistName: String(d.artistName || 'Sanatçı'),
          artistKey: String(d.artistKey || normalizeArtistKey(String(d.artistName || ''))),
          text,
          createdAtMs: Number(d.createdAtMs || 0),
        });
      });
      cb(list);
    },
    (err) => console.warn('Sanatçı duyuruları dinleme uyarısı:', err)
  );
}

export async function publishArtistBroadcast(params: {
  artistName: string;
  text: string;
}): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('Duyuru paylaşmak için önce giriş yapmalısın.');
  }
  const cleanText = params.text.trim().slice(0, 300);
  if (!cleanText) return;
  const cleanArtist = params.artistName.trim().slice(0, 100) || 'Sanatçı';
  await addDoc(collection(db, 'artist_broadcasts'), {
    uid: auth.currentUser.uid,
    artistName: cleanArtist,
    artistKey: normalizeArtistKey(cleanArtist),
    text: cleanText,
    createdAtMs: Date.now(),
  });
}

export async function deleteArtistBroadcast(broadcastId: string): Promise<void> {
  if (!auth.currentUser) return;
  await deleteDoc(doc(db, 'artist_broadcasts', broadcastId));
}
