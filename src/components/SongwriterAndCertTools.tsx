import React, { useMemo, useState } from 'react';
import { Award, Check, Copy, Download, FileSignature, Music2, Sparkles, Upload } from 'lucide-react';
import type { AppLang } from '../lib/i18n';
import type { Track } from '../types/music';

interface SongwriterAndCertToolsProps {
  mode: 'songwriter' | 'certificate';
  darkMode: boolean;
  lang: AppLang;
  artistName: string;
  myTracks: Track[];
  onExportLyricsToUpload?: (lyrics: string) => void;
}

const PAD_STORAGE_KEY = 'ozsound-songwriter-pad-v1';

const TR_RHYME_BANK = [
  'gece', 'hece', 'sadece', 'yüce', 'bilmece',
  'yol', 'sol', 'dol', 'kol', 'bol',
  'aşk', 'başka', 'yaş', 'taş', 'savaş', 'yavaş',
  'göz', 'söz', 'köz', 'öz', 'çöz',
  'ses', 'nefes', 'heves', 'kafes', 'kes',
  'gün', 'dün', 'bütün', 'hüzün', 'sürgün',
  'kal', 'dal', 'masal', 'hayal', 'al', 'çal',
  'son', 'ton', 'kon', 'don',
  'yıldız', 'yalnız', 'sessiz', 'izsiz', 'deniz', 'iz',
  'rüya', 'dünya', 'sevda', 'veda', 'seda',
  'ateş', 'güneş', 'eş', 'peş',
  'zaman', 'duman', 'liman', 'roman', 'aman', 'yaman',
  'kalbim', 'derdim', 'verdim', 'sevdim', 'geldim',
  'şehir', 'nehir', 'sihir', 'zehir',
  'akşam', 'yaşam', 'tamam', 'devam', 'selam',
];

function countTurkishSyllables(line: string): number {
  const clean = line.replace(/\[[^\]]+\]/g, '');
  const matches = clean.match(/[aeıioöuüAEIİOÖUÜ]/g);
  return matches ? matches.length : 0;
}

function getEndingTail(word: string): string {
  const clean = word
    .toLocaleLowerCase('tr-TR')
    .replace(/[^a-zçğıöşü]/gi, '');
  if (clean.length <= 2) return clean;
  return clean.slice(-3);
}

export const SongwriterAndCertTools: React.FC<SongwriterAndCertToolsProps> = ({
  mode,
  darkMode,
  lang,
  artistName,
  myTracks,
  onExportLyricsToUpload,
}) => {
  const isEn = lang === 'en';

  // --- SONGWRITER PAD STATE ---
  const [lyricsText, setLyricsText] = useState<string>(() => {
    try {
      return (
        window.localStorage.getItem(PAD_STORAGE_KEY) ||
        '[Am] Gece sokaklar yine sessiz\n[F] Adımlarım kaldı izsiz\n[C] Bir nefes kadar yakınsın\n[G] Ama rüyalarda yalnız'
      );
    } catch {
      return '';
    }
  });
  const [copiedLyrics, setCopiedLyrics] = useState(false);

  const lines = useMemo(() => lyricsText.split(/\r?\n/), [lyricsText]);

  const lastWord = useMemo(() => {
    for (let i = lines.length - 1; i >= 0; i--) {
      const stripped = lines[i].replace(/\[[^\]]+\]/g, '').trim();
      if (stripped) {
        const parts = stripped.split(/\s+/);
        return parts[parts.length - 1] || '';
      }
    }
    return '';
  }, [lines]);

  const rhymeSuggestions = useMemo(() => {
    const clean = lastWord.toLocaleLowerCase('tr-TR').replace(/[^a-zçğıöşü]/gi, '');
    if (clean.length < 2) return TR_RHYME_BANK.slice(0, 10);
    const tail2 = clean.slice(-2);
    const tail3 = clean.slice(-3);
    const exact3 = TR_RHYME_BANK.filter((w) => w !== clean && w.endsWith(tail3));
    const exact2 = TR_RHYME_BANK.filter((w) => w !== clean && !exact3.includes(w) && w.endsWith(tail2));
    return [...exact3, ...exact2].slice(0, 10);
  }, [lastWord]);

  const updateLyrics = (val: string) => {
    setLyricsText(val);
    try {
      window.localStorage.setItem(PAD_STORAGE_KEY, val);
    } catch {
      // ignore
    }
  };

  // --- TIMESTAMP CERTIFICATE STATE ---
  const [certTitle, setCertTitle] = useState<string>(myTracks[0]?.title || '');
  const [certArtist, setCertArtist] = useState<string>(artistName || 'Bağımsız Sanatçı');
  const [certHash, setCertHash] = useState<string>('');
  const [certTime, setCertTime] = useState<string>('');
  const [hashing, setHashing] = useState(false);

  const computeSha256 = async (buf: ArrayBuffer): Promise<string> => {
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  };

  const handleCertFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setHashing(true);
    try {
      const ab = await file.arrayBuffer();
      const hex = await computeSha256(ab);
      setCertHash(hex);
      setCertTime(new Date().toISOString());
      if (!certTitle) setCertTitle(file.name.replace(/\.[^.]+$/, ''));
    } finally {
      setHashing(false);
    }
  };

  const handleHashFromTrack = async (tr: Track) => {
    setHashing(true);
    try {
      const payload = new TextEncoder().encode(
        `${tr.id}|${tr.title}|${tr.artist}|${tr.createdAt}|${tr.durationSec}|${(tr.lyrics || '').slice(0, 200)}`
      );
      const hex = await computeSha256(payload.buffer);
      setCertTitle(tr.title);
      setCertArtist(tr.artist);
      setCertHash(hex);
      setCertTime(new Date().toISOString());
    } finally {
      setHashing(false);
    }
  };

  const downloadCertificatePng = () => {
    if (!certHash || !certTitle) return;
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 850;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0B0B0D';
    ctx.fillRect(0, 0, 1200, 850);
    ctx.strokeStyle = '#FF5500';
    ctx.lineWidth = 5;
    ctx.strokeRect(36, 36, 1128, 778);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(52, 52, 1096, 746);

    ctx.fillStyle = '#FF5500';
    ctx.font = '800 22px "Segoe UI", sans-serif';
    ctx.fillText('OZSOUND · ESER ZAMAN DAMGASI & YAYIN SERTİFİKASI', 96, 130);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 54px "Segoe UI", sans-serif';
    ctx.fillText(certTitle.slice(0, 32), 96, 235);

    ctx.fillStyle = '#B4B4C2';
    ctx.font = '700 30px "Segoe UI", sans-serif';
    ctx.fillText(`${isEn ? 'Artist' : 'Sanatçı'}: ${certArtist}`, 96, 295);

    ctx.fillStyle = '#15151A';
    ctx.fillRect(96, 355, 1008, 220);
    ctx.strokeStyle = '#26262E';
    ctx.strokeRect(96, 355, 1008, 220);

    ctx.fillStyle = '#FF7A33';
    ctx.font = '800 18px "Segoe UI", sans-serif';
    ctx.fillText('SHA-256 KRİPTOGRAFİK ESER PARMAK İZİ', 128, 405);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 21px monospace';
    ctx.fillText(certHash.slice(0, 32), 128, 452);
    ctx.fillText(certHash.slice(32), 128, 486);

    ctx.fillStyle = '#9E9EB0';
    ctx.font = '600 20px "Segoe UI", sans-serif';
    ctx.fillText(`UTC Timestamp: ${certTime}`, 128, 542);

    ctx.fillStyle = '#9E9EB0';
    ctx.font = '500 20px "Segoe UI", sans-serif';
    ctx.fillText(
      'Bu belge OzSound üzerinde oluşturulan kriptografik SHA-256 özetini ve kayıt zamanını kanıtlar.',
      96,
      660
    );

    ctx.fillStyle = '#FF5500';
    ctx.font = '900 26px "Segoe UI", sans-serif';
    ctx.fillText('ozsound.com', 96, 742);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `ozsound-sertifika-${certTitle.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}.png`;
    a.click();
  };

  const panelCls = darkMode
    ? 'border-[#242429] bg-[#131316] text-neutral-100'
    : 'border-neutral-200 bg-white text-neutral-900';

  if (mode === 'songwriter') {
    return (
      <div className={`space-y-4 rounded-2xl border p-4 ${panelCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileSignature className="h-4 w-4 text-[#ff5500]" />
            <h3 className="text-sm font-bold">{isEn ? 'Songwriter Lyric & Syllable Pad' : 'Söz, Akor & Hece Defteri'}</h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['[Am]', '[Dm]', '[F]', '[G]', '[C]', '[Em]'].map((chord) => (
              <button
                key={chord}
                type="button"
                onClick={() => updateLyrics(`${lyricsText}${lyricsText.endsWith('\n') || !lyricsText ? '' : ' '}${chord} `)}
                className="cursor-pointer rounded-lg border border-white/10 bg-white/[0.05] px-2 py-1 text-[11px] font-bold text-[#ff7a33] hover:bg-white/10"
              >
                {chord}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-[1fr_210px]">
          <textarea
            rows={8}
            value={lyricsText}
            onChange={(e) => updateLyrics(e.target.value)}
            placeholder={isEn ? 'Write your lyrics here...' : 'Şarkı sözlerini buraya yaz...'}
            className="w-full rounded-xl border border-white/10 bg-[#0b0b0d] p-3 font-mono text-xs leading-relaxed text-white focus:border-[#ff5500] focus:outline-none"
          />

          <div className="space-y-2 rounded-xl border border-white/10 bg-[#0b0b0d] p-3">
            <div className="text-[11px] font-bold text-neutral-400">
              {isEn ? 'Syllables per line' : 'Satır Hece Ölçüsü'}
            </div>
            <div className="max-h-44 space-y-1 overflow-y-auto text-[11px]">
              {lines.map((ln, idx) => {
                const syl = countTurkishSyllables(ln);
                const tail = getEndingTail(ln.trim().split(/\s+/).pop() || '');
                return (
                  <div key={idx} className="flex items-center justify-between rounded bg-white/[0.03] px-2 py-1">
                    <span className="text-neutral-400">#{idx + 1}</span>
                    <span className="font-mono font-bold text-[#ff7a33]">{syl} {isEn ? 'syl' : 'hece'}</span>
                    <span className="text-[10px] text-neutral-500">-{tail}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-400">
            <Sparkles className="h-3.5 w-3.5 text-[#ff5500]" />
            {isEn ? `Rhyme ideas for "${lastWord}":` : `"${lastWord || '...'}" için kafiye önerileri:`}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {rhymeSuggestions.map((word) => (
              <button
                key={word}
                type="button"
                onClick={() => updateLyrics(`${lyricsText} ${word}`)}
                className="cursor-pointer rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium hover:border-[#ff5500]/50 hover:text-white"
              >
                + {word}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(lyricsText).catch(() => {});
              setCopiedLyrics(true);
              window.setTimeout(() => setCopiedLyrics(false), 1800);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold hover:bg-white/10"
          >
            {copiedLyrics ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedLyrics ? (isEn ? 'Copied!' : 'Kopyalandı!') : (isEn ? 'Copy Lyrics' : 'Sözleri Kopyala')}
          </button>
          {onExportLyricsToUpload && (
            <button
              type="button"
              onClick={() => onExportLyricsToUpload(lyricsText)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#ff5500] px-4 py-2 text-xs font-bold text-white hover:bg-[#ff6a1a]"
            >
              <Music2 className="h-3.5 w-3.5" />
              {isEn ? 'Send to Track Upload' : 'Yükleme Ekranına Aktar'}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-4 rounded-2xl border p-4 ${panelCls}`}>
      <div className="flex items-center gap-2">
        <Award className="h-4 w-4 text-[#ff5500]" />
        <h3 className="text-sm font-bold">
          {isEn ? 'SHA-256 Work Timestamp Certificate' : 'Eser Zaman Damgası & Yayın Sertifikası (SHA-256)'}
        </h3>
      </div>
      <p className="text-xs text-neutral-400">
        {isEn
          ? 'Generate a cryptographic SHA-256 proof-of-existence certificate card for your audio file or published OzSound track.'
          : 'Ses dosyanın veya OzSound parçanın kriptografik SHA-256 parmak izini ve zaman damgasını içeren indirilebilir sertifika oluştur.'}
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <input
          type="text"
          value={certTitle}
          onChange={(e) => setCertTitle(e.target.value)}
          placeholder={isEn ? 'Track title...' : 'Eser adı...'}
          className="rounded-xl border border-white/10 bg-[#0b0b0d] px-3 py-2 text-xs text-white focus:border-[#ff5500] focus:outline-none"
        />
        <input
          type="text"
          value={certArtist}
          onChange={(e) => setCertArtist(e.target.value)}
          placeholder={isEn ? 'Artist name...' : 'Sanatçı adı...'}
          className="rounded-xl border border-white/10 bg-[#0b0b0d] px-3 py-2 text-xs text-white focus:border-[#ff5500] focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#ff5500]/40 bg-[#ff5500]/15 px-3.5 py-2 text-xs font-bold text-[#ff7a33] hover:bg-[#ff5500]/25">
          <Upload className="h-3.5 w-3.5" />
          {hashing ? '...' : isEn ? 'Hash Audio File (MP3/WAV)' : 'Ses Dosyası Seç (MP3/WAV)'}
          <input type="file" accept="audio/*" onChange={handleCertFile} className="hidden" />
        </label>
        {myTracks.slice(0, 3).map((tr) => (
          <button
            key={tr.id}
            type="button"
            onClick={() => handleHashFromTrack(tr)}
            className="cursor-pointer rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-[11px] font-semibold text-neutral-300 hover:bg-white/10"
          >
            {tr.title}
          </button>
        ))}
      </div>

      {certHash && (
        <div className="space-y-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
          <div className="text-[10px] font-bold tracking-wider text-emerald-400 uppercase">SHA-256</div>
          <div className="break-all font-mono text-[11px] text-white">{certHash}</div>
          <div className="text-[11px] text-neutral-400">UTC: {certTime}</div>
          <button
            type="button"
            onClick={downloadCertificatePng}
            className="mt-1 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#ff5500] px-4 py-2 text-xs font-bold text-white hover:bg-[#ff6a1a]"
          >
            <Download className="h-3.5 w-3.5" />
            {isEn ? 'Download Certificate PNG' : 'Sertifika Kartı İndir (PNG)'}
          </button>
        </div>
      )}
    </div>
  );
};
