// Gemini destekli otomatik şarkı sözü zamanlama (OzSound-API sunucu fonksiyonu üzerinden)
export const LYRICS_SYNC_ENDPOINT = 'https://ozsound-api.vercel.app/api/sync-lyrics';

export function hasTimedLyrics(lyrics?: string, durationSec?: number): boolean {
  if (!lyrics) return false;
  const matches = Array.from(lyrics.matchAll(/^\s*\[(\d{1,2}):(\d{2}(?:\.\d+)?)\]/gm));
  if (matches.length === 0) return false;
  if (durationSec && durationSec > 10) {
    // Eğer herhangi bir zaman damgası şarkı süresini aşıyorsa eski bozuk eşitlemedir — yenilenmeli
    for (const m of matches) {
      const sec = Number(m[1]) * 60 + Number(m[2]);
      if (sec > durationSec + 2) return false;
    }
  }
  return true;
}

export async function requestGeminiLyricSync(trackId: string, lyrics?: string): Promise<string> {
  const res = await fetch(LYRICS_SYNC_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ trackId, lyrics }),
  });
  const json = (await res.json().catch(() => ({}))) as { lrc?: string; error?: string };
  if (!res.ok || !json.lrc) {
    throw new Error(json.error || `Senkronizasyon başarısız (${res.status})`);
  }
  return json.lrc;
}
