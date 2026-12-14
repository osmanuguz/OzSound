// Gemini destekli otomatik şarkı sözü zamanlama (OzSound-API sunucu fonksiyonu üzerinden)
export const LYRICS_SYNC_ENDPOINT = 'https://ozsound-api.vercel.app/api/sync-lyrics';

export function hasTimedLyrics(lyrics?: string): boolean {
  if (!lyrics) return false;
  return /^\s*\[\d{1,2}:\d{2}(?:\.\d+)?\]/m.test(lyrics);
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
