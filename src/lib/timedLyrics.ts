export interface TimedLyricLine {
  timeSec: number;
  endSec: number;
  text: string;
  isInterlude?: boolean;
}

export function formatLrcTag(sec: number): string {
  const s = Math.max(0, sec);
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = (s % 60).toFixed(2).padStart(5, '0');
  return `[${mm}:${ss}]`;
}

/** Sadece gerçek söz satırlarını ayrıştırır (elle düzenleme modu için) */
export function parseRawTimedLyrics(raw: string | undefined, durationSec: number): TimedLyricLine[] {
  if (!raw || !raw.trim()) return [];
  const rawLines = raw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (rawLines.length === 0) return [];

  const tsRegex = /^\[(\d{1,2}):(\d{2}(?:\.\d+)?)\]\s*(.*)$/;
  const hasAnyTimestamp = rawLines.some((l) => tsRegex.test(l));

  let base: { timeSec: number; text: string }[] = [];
  if (hasAnyTimestamp) {
    let lastSec = 0;
    for (const line of rawLines) {
      const m = line.match(tsRegex);
      if (m) {
        lastSec = Number(m[1]) * 60 + Number(m[2]);
        if (m[3].trim()) base.push({ timeSec: lastSec, text: m[3].trim() });
      } else {
        base.push({ timeSec: lastSec, text: line });
      }
    }
  } else {
    const totalDur = Math.max(durationSec, rawLines.length * 3);
    const introSec = Math.min(12, Math.floor(totalDur * 0.06));
    const outroSec = Math.min(10, Math.floor(totalDur * 0.05));
    const usableDur = Math.max(rawLines.length * 2, totalDur - introSec - outroSec);
    const weights = rawLines.map((l) => Math.max(8, l.length));
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let acc = introSec;
    base = rawLines.map((text, idx) => {
      const lineSec = Math.min(Math.max(durationSec - 1, 0), Math.round(acc));
      acc += (weights[idx] / totalWeight) * usableDur;
      return { timeSec: lineSec, text };
    });
  }

  return base.map((item, idx) => {
    const nextStart = idx + 1 < base.length ? base[idx + 1].timeSec : Math.max(durationSec, item.timeSec + 4);
    return {
      timeSec: item.timeSec,
      endSec: Math.max(item.timeSec + 0.8, nextStart),
      text: item.text,
    };
  });
}

/** Uzun intro ve iki söz arası uzun boşluklara Apple Music tarzı ••• (interlude) ekler */
export function parseTimedLyricsWithInterludes(
  raw: string | undefined,
  durationSec: number
): TimedLyricLine[] {
  const base = parseRawTimedLyrics(raw, durationSec);
  if (base.length === 0) return [];

  const out: TimedLyricLine[] = [];

  // Giriş (intro) 5 saniyeden uzunsa başına ••• ekle
  if (base[0].timeSec >= 5) {
    out.push({
      timeSec: 0,
      endSec: base[0].timeSec,
      text: '•••',
      isInterlude: true,
    });
  }

  for (let i = 0; i < base.length; i++) {
    const curr = base[i];
    const next = base[i + 1];

    if (next) {
      const gap = next.timeSec - curr.timeSec;
      // İki satır arası 8+ saniyeyse satır ~4.5 sn sürer, geri kalanı ••• bekleme olur
      if (gap >= 8) {
        const lineEnd = curr.timeSec + Math.min(4.5, gap * 0.45);
        out.push({
          timeSec: curr.timeSec,
          endSec: lineEnd,
          text: curr.text,
        });
        out.push({
          timeSec: lineEnd,
          endSec: next.timeSec,
          text: '•••',
          isInterlude: true,
        });
      } else {
        out.push({
          timeSec: curr.timeSec,
          endSec: next.timeSec,
          text: curr.text,
        });
      }
    } else {
      out.push({
        timeSec: curr.timeSec,
        endSec: Math.max(curr.timeSec + 4.5, Math.min(durationSec, curr.timeSec + 6)),
        text: curr.text,
      });
    }
  }

  return out;
}

export function getActiveLyricIndex(lines: TimedLyricLine[], currentTime: number): number {
  let active = -1;
  for (let i = 0; i < lines.length; i++) {
    if (currentTime >= lines[i].timeSec) {
      active = i;
    } else {
      break;
    }
  }
  return active;
}
