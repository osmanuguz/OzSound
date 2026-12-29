import type { Track } from '../types/music';
import type { AppLang } from './i18n';

export interface TasteProfile {
  topGenres: string[];
  likedTrackIds: string[];
  followedArtists: string[];
}

export interface TasteMatchResult {
  score: number;
  label: string;
  sharedGenres: string[];
  sharedArtists: string[];
  sharedTrackIds: string[];
}

export function buildTasteProfile(params: {
  likedTrackIds: string[];
  recentlyPlayedIds: string[];
  followedArtists: string[];
  tracks: Track[];
}): TasteProfile {
  const trackMap = new Map(params.tracks.map((t) => [t.id, t]));
  const genreCounts = new Map<string, number>();

  for (const id of params.likedTrackIds) {
    const g = trackMap.get(id)?.genre?.trim();
    if (g) genreCounts.set(g, (genreCounts.get(g) || 0) + 2);
  }
  for (const id of params.recentlyPlayedIds) {
    const g = trackMap.get(id)?.genre?.trim();
    if (g) genreCounts.set(g, (genreCounts.get(g) || 0) + 1);
  }

  const topGenres = Array.from(genreCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([g]) => g);

  return {
    topGenres,
    likedTrackIds: Array.from(new Set(params.likedTrackIds)).slice(0, 40),
    followedArtists: Array.from(new Set(params.followedArtists)).slice(0, 30),
  };
}

function overlapScore(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let common = 0;
  for (const item of a) {
    if (b.has(item)) common++;
  }
  const dice = (2 * common) / (a.size + b.size);
  const simpson = common / Math.min(a.size, b.size);
  return 0.6 * simpson + 0.4 * dice;
}

export function computeTasteMatch(
  mine?: TasteProfile | null,
  peer?: TasteProfile | null,
  lang: AppLang = 'tr'
): TasteMatchResult | null {
  if (!mine || !peer) return null;

  const myTracks = new Set(mine.likedTrackIds.filter(Boolean));
  const peerTracks = new Set(peer.likedTrackIds.filter(Boolean));

  const myArtistsNorm = new Map<string, string>();
  for (const a of mine.followedArtists) {
    const k = a.trim().toLowerCase();
    if (k) myArtistsNorm.set(k, a.trim());
  }
  const peerArtistsNorm = new Map<string, string>();
  for (const a of peer.followedArtists) {
    const k = a.trim().toLowerCase();
    if (k) peerArtistsNorm.set(k, a.trim());
  }

  const myGenresNorm = new Map<string, string>();
  for (const g of mine.topGenres) {
    const k = g.trim().toLowerCase();
    if (k) myGenresNorm.set(k, g.trim());
  }
  const peerGenresNorm = new Map<string, string>();
  for (const g of peer.topGenres) {
    const k = g.trim().toLowerCase();
    if (k) peerGenresNorm.set(k, g.trim());
  }

  const myHasAny = myTracks.size > 0 || myArtistsNorm.size > 0 || myGenresNorm.size > 0;
  const peerHasAny = peerTracks.size > 0 || peerArtistsNorm.size > 0 || peerGenresNorm.size > 0;
  if (!myHasAny || !peerHasAny) return null;

  const sharedTrackIds = Array.from(myTracks).filter((id) => peerTracks.has(id));
  const sharedArtists = Array.from(myArtistsNorm.entries())
    .filter(([k]) => peerArtistsNorm.has(k))
    .map(([, v]) => v);
  const sharedGenres = Array.from(myGenresNorm.entries())
    .filter(([k]) => peerGenresNorm.has(k))
    .map(([, v]) => v);

  let weightedSum = 0;
  let totalWeight = 0;

  if (myTracks.size > 0 && peerTracks.size > 0) {
    weightedSum += overlapScore(myTracks, peerTracks) * 0.45;
    totalWeight += 0.45;
  }
  if (myArtistsNorm.size > 0 && peerArtistsNorm.size > 0) {
    weightedSum += overlapScore(new Set(myArtistsNorm.keys()), new Set(peerArtistsNorm.keys())) * 0.3;
    totalWeight += 0.3;
  }
  if (myGenresNorm.size > 0 && peerGenresNorm.size > 0) {
    weightedSum += overlapScore(new Set(myGenresNorm.keys()), new Set(peerGenresNorm.keys())) * 0.25;
    totalWeight += 0.25;
  }

  const rawRatio = totalWeight > 0 ? weightedSum / totalWeight : 0;
  const score =
    rawRatio >= 0.995
      ? 100
      : Math.max(12, Math.min(99, Math.round(rawRatio * 100)));

  const isEn = lang === 'en';
  const label =
    score >= 85
      ? isEn
        ? 'Music Soulmates'
        : 'Müzik Ruh İkizi'
      : score >= 65
        ? isEn
          ? 'High Harmony'
          : 'Yüksek Frekans'
        : score >= 40
          ? isEn
            ? 'Shared Vibe'
            : 'Ortak Zevk'
          : isEn
            ? 'Fresh Discovery'
            : 'Yeni Keşif';

  return {
    score,
    label,
    sharedGenres: sharedGenres.slice(0, 4),
    sharedArtists: sharedArtists.slice(0, 4),
    sharedTrackIds: sharedTrackIds.slice(0, 5),
  };
}
