// Gemini destekli otomatik şarkı sözü zamanlama (OzSound-API sunucu fonksiyonu üzerinden)
import { getCurrentIdToken } from './cloudSync';

export const LYRICS_SYNC_ENDPOINT = 'https://ozsound-api.vercel.app/api/sync-lyrics';

export function hasTimedLyrics(lyrics?: string, durationSec?: number): boolean {
  if (!lyrics) return false;
  const matches = Array.from(lyrics.matchAll(/^\s*\[(\d{1,2}):(\d{2}(?:\.\d+)?)\]/gm));
  if (matches.length === 0) return false;
  const secs: number[] = [];
  for (const m of matches) {
    const sec = Number(m[1]) * 60 + Number(m[2]);
    if (durationSec && durationSec > 10 && sec > durationSec + 2) return false;
    secs.push(sec);
  }
  // 3 veya daha fazla satır aynı saniyeye sıkışmışsa eski bozuk eşitlemedir — yenilenmeli
  const counts = new Map<number, number>();
  for (const s of secs) {
    const rounded = Math.round(s);
    const next = (counts.get(rounded) || 0) + 1;
    if (next >= 3) return false;
    counts.set(rounded, next);
  }
  return true;
}

export async function requestGeminiLyricSync(
  trackId: string,
  lyrics?: string,
  durationSec?: number
): Promise<string> {
  const token = await getCurrentIdToken();
  if (!token) {
    throw new Error('Otomatik zamanlama için önce giriş yapmalısın.');
  }
  const res = await fetch(LYRICS_SYNC_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ trackId, lyrics, durationSec }),
  });
  const json = (await res.json().catch(() => ({}))) as { lrc?: string; error?: string };
  if (!res.ok || typeof json.lrc !== 'string') {
    throw new Error(json.error || `Senkronizasyon başarısız (${res.status})`);
  }
  return json.lrc;
}
