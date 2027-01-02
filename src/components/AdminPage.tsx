import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Pause,
  Pencil,
  Play,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import type { Track } from '../types/music';
import type { PublicAccountProfile } from '../lib/cloudSync';
import { formatTime } from '../store/useMusicStore';
import { VerifiedBadge } from './VerifiedBadge';
import type { AppLang } from '../lib/i18n';

export interface AdminAiReport {
  copyrightRisk: 'low' | 'medium' | 'high';
  copyrightNote: string;
  explicit: boolean;
  explicitNote: string;
  spamOrNonsense: boolean;
  recommendation: string;
  summary: string;
}

interface AdminPageProps {
  lang: AppLang;
  darkMode: boolean;
  adminEmail: string;
  pendingTracks: Track[];
  approvedTracks: Track[];
  publicProfiles: PublicAccountProfile[];
  activeTrackId: string | null;
  isPlaying: boolean;
  aiScanningId: string | null;
  aiReports: Record<string, AdminAiReport>;
  isArtistVerified: (name: string) => boolean;
  onPlayTrack: (track: Track) => void;
  onScanWithAi: (track: Track) => void;
  onModerateTrack: (
    track: Track,
    decision: 'approved' | 'rejected',
    note: string,
    explicit: boolean
  ) => void;
  onEditTrack: (track: Track) => void;
  onDeleteTrack: (track: Track) => void;
  onVerifyArtist: (artistName: string) => void;
  onSelectArtist: (artistName: string) => void;
  onBack: () => void;
}

export function AdminPage({
  lang,
  darkMode,
  adminEmail,
  pendingTracks,
  approvedTracks,
  publicProfiles,
  activeTrackId,
  isPlaying,
  aiScanningId,
  aiReports,
  isArtistVerified,
  onPlayTrack,
  onScanWithAi,
  onModerateTrack,
  onEditTrack,
  onDeleteTrack,
  onVerifyArtist,
  onSelectArtist,
  onBack,
}: AdminPageProps) {
  const [section, setSection] = useState<'pending' | 'catalog' | 'accounts'>(
    pendingTracks.length > 0 ? 'pending' : 'catalog'
  );
  const [catalogQuery, setCatalogQuery] = useState('');
  const [accountQuery, setAccountQuery] = useState('');

  const totalPlays = useMemo(
    () => approvedTracks.reduce((sum, t) => sum + (t.plays || 0), 0),
    [approvedTracks]
  );

  const filteredCatalog = useMemo(() => {
    const q = catalogQuery.trim().toLocaleLowerCase('tr-TR');
    if (!q) return approvedTracks;
    return approvedTracks.filter(
      (t) =>
        t.title.toLocaleLowerCase('tr-TR').includes(q) ||
        t.artist.toLocaleLowerCase('tr-TR').includes(q) ||
        t.genre.toLocaleLowerCase('tr-TR').includes(q)
    );
  }, [approvedTracks, catalogQuery]);

  const filteredAccounts = useMemo(() => {
    const q = accountQuery.trim().toLocaleLowerCase('tr-TR');
    if (!q) return publicProfiles;
    return publicProfiles.filter((p) =>
      p.displayName.toLocaleLowerCase('tr-TR').includes(q)
    );
  }, [publicProfiles, accountQuery]);

  const surfaceCls = darkMode
    ? 'border-[#1F1F24] bg-[#111114] text-neutral-100'
    : 'border-neutral-200 bg-white text-neutral-900';
  const hairlineCls = darkMode ? 'border-[#1F1F24]' : 'border-neutral-200';
  const mutedCls = darkMode ? 'text-neutral-400' : 'text-neutral-500';

  return (
    <section className="space-y-6 pb-28">
      {/* Üst Başlık */}
      <div className={`flex flex-wrap items-center justify-between gap-3 border-b pb-4 ${hairlineCls}`}>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition ${
              darkMode
                ? 'border-[#1F1F24] bg-[#111114] text-neutral-300 hover:border-[#32323A] hover:text-white'
                : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100'
            }`}
            aria-label={lang === 'en' ? 'Back' : 'Geri'}
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#ff5500]" />
              <h1 className="text-lg font-semibold tracking-tight">
                {lang === 'en' ? 'Admin Console' : 'Yönetici Paneli'}
              </h1>
            </div>
            <p className={`text-xs ${mutedCls}`}>
              {adminEmail} · {lang === 'en' ? 'Moderation, catalog & verification' : 'Onay kuyruğu, katalog ve hesap doğrulama'}
            </p>
          </div>
        </div>
      </div>

      {/* 4 Sade KPI Özeti */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className={`rounded-lg border p-3.5 ${surfaceCls}`}>
          <div className={`text-[11px] font-medium ${mutedCls}`}>
            {lang === 'en' ? 'Pending Review' : 'Onay Bekleyen'}
          </div>
          <div
            className={`mt-1 text-2xl font-semibold tabular-nums ${
              pendingTracks.length > 0 ? 'text-[#ff5500]' : ''
            }`}
          >
            {pendingTracks.length}
          </div>
        </div>
        <div className={`rounded-lg border p-3.5 ${surfaceCls}`}>
          <div className={`text-[11px] font-medium ${mutedCls}`}>
            {lang === 'en' ? 'Live Tracks' : 'Yayındaki Parça'}
          </div>
          <div className="mt-1 text-2xl font-semibold tabular-nums">
            {approvedTracks.length}
          </div>
        </div>
        <div className={`rounded-lg border p-3.5 ${surfaceCls}`}>
          <div className={`text-[11px] font-medium ${mutedCls}`}>
            {lang === 'en' ? 'Public Accounts' : 'Kayıtlı Hesap'}
          </div>
          <div className="mt-1 text-2xl font-semibold tabular-nums">
            {publicProfiles.length}
          </div>
        </div>
        <div className={`rounded-lg border p-3.5 ${surfaceCls}`}>
          <div className={`text-[11px] font-medium ${mutedCls}`}>
            {lang === 'en' ? 'Total Plays' : 'Toplam Dinlenme'}
          </div>
          <div className="mt-1 text-2xl font-semibold tabular-nums">
            {totalPlays.toLocaleString('tr-TR')}
          </div>
        </div>
      </div>

      {/* Alt Çizgili Sekmeler */}
      <div className={`flex items-center gap-6 border-b ${hairlineCls}`}>
        {(
          [
            {
              key: 'pending',
              label:
                lang === 'en'
                  ? `Review Queue (${pendingTracks.length})`
                  : `Onay Kuyruğu (${pendingTracks.length})`,
            },
            {
              key: 'catalog',
              label:
                lang === 'en'
                  ? `Live Catalog (${approvedTracks.length})`
                  : `Yayındaki Parçalar (${approvedTracks.length})`,
            },
            {
              key: 'accounts',
              label:
                lang === 'en'
                  ? `Accounts (${publicProfiles.length})`
                  : `Hesaplar & Doğrulama (${publicProfiles.length})`,
            },
          ] as const
        ).map((tabItem) => {
          const active = section === tabItem.key;
          return (
            <button
              key={tabItem.key}
              type="button"
              onClick={() => setSection(tabItem.key)}
              className={`-mb-px cursor-pointer border-b-2 pb-2.5 text-xs transition ${
                active
                  ? 'border-[#ff5500] font-semibold text-white'
                  : darkMode
                    ? 'border-transparent font-medium text-neutral-500 hover:text-neutral-200'
                    : 'border-transparent font-medium text-neutral-500 hover:text-neutral-900'
              }`}
            >
              {tabItem.label}
            </button>
          );
        })}
      </div>

      {/* 1. ONAY KUYRUĞU */}
      {section === 'pending' && (
        <div className="space-y-3">
          {pendingTracks.length === 0 ? (
            <div className={`rounded-lg border p-10 text-center text-xs ${surfaceCls}`}>
              <p className={mutedCls}>
                {lang === 'en'
                  ? 'No tracks waiting for approval.'
                  : 'Şu an onay bekleyen parça bulunmuyor.'}
              </p>
            </div>
          ) : (
            pendingTracks.map((pt) => {
              const isPlayingThis = activeTrackId === pt.id && isPlaying;
              const rep = aiReports[pt.id];
              return (
                <div key={pt.id} className={`rounded-lg border p-4 space-y-3 ${surfaceCls}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onPlayTrack(pt)}
                        className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white transition hover:brightness-110"
                        title={isPlayingThis ? 'Duraklat' : 'Dinle'}
                      >
                        {isPlayingThis ? (
                          <Pause className="h-4 w-4 fill-current" />
                        ) : (
                          <Play className="ml-0.5 h-4 w-4 fill-current" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">{pt.title}</div>
                        <div className={`truncate text-xs ${mutedCls}`}>
                          {pt.artist} · {pt.genre} · {formatTime(pt.durationSec)} · {pt.createdAt}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={aiScanningId === pt.id}
                        onClick={() => onScanWithAi(pt)}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition disabled:opacity-50 ${
                          darkMode
                            ? 'border-[#27272D] bg-[#17171B] text-neutral-200 hover:border-neutral-500'
                            : 'border-neutral-300 bg-neutral-50 text-neutral-800'
                        }`}
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[#ff5500]" />
                        {aiScanningId === pt.id ? 'Taranıyor...' : 'AI Tarama'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onModerateTrack(pt, 'approved', '', false)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                      >
                        <Check className="h-3.5 w-3.5" /> Onayla
                      </button>
                      <button
                        type="button"
                        onClick={() => onModerateTrack(pt, 'approved', '', true)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-amber-500/40 px-2.5 py-1.5 text-xs font-medium text-amber-400 hover:bg-amber-500/10"
                      >
                        Onayla + [E]
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onModerateTrack(
                            pt,
                            'rejected',
                            rep?.copyrightNote ||
                              'Telif hakkı veya platform kurallarına uygun bulunmadı.',
                            false
                          )
                        }
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-red-500/40 px-2.5 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/10"
                      >
                        <X className="h-3.5 w-3.5" /> Reddet
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTrack(pt)}
                        aria-label="Sil"
                        className={`inline-flex cursor-pointer items-center justify-center rounded-md border p-1.5 transition ${
                          darkMode
                            ? 'border-[#27272D] text-neutral-400 hover:border-red-500/50 hover:text-red-400'
                            : 'border-neutral-300 text-neutral-600 hover:text-red-600'
                        }`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {rep && (
                    <div
                      className={`rounded-md border p-3 text-xs space-y-1.5 ${
                        darkMode
                          ? 'border-[#27272D] bg-[#0C0C0E]'
                          : 'border-neutral-200 bg-neutral-50'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                        <span>AI Raporu</span>
                        <span
                          className={
                            rep.copyrightRisk === 'high'
                              ? 'text-red-400'
                              : rep.copyrightRisk === 'medium'
                                ? 'text-amber-400'
                                : 'text-emerald-400'
                          }
                        >
                          · Telif:{' '}
                          {rep.copyrightRisk === 'high'
                            ? 'Yüksek'
                            : rep.copyrightRisk === 'medium'
                              ? 'Orta'
                              : 'Düşük'}
                        </span>
                        <span className={rep.explicit ? 'text-amber-400' : 'text-emerald-400'}>
                          · Argo: {rep.explicit ? 'Tespit Edildi [E]' : 'Temiz'}
                        </span>
                        {rep.spamOrNonsense && <span className="text-red-400">· Spam</span>}
                      </div>
                      <p className="text-neutral-300">{rep.summary}</p>
                      <p className={`text-[11px] ${mutedCls}`}>
                        {rep.copyrightNote} · {rep.explicitNote}
                      </p>
                    </div>
                  )}

                  {pt.lyrics && (
                    <div
                      className={`max-h-24 overflow-y-auto rounded-md border p-2.5 text-[11px] leading-relaxed ${
                        darkMode
                          ? 'border-[#1F1F24] bg-[#0C0C0E] text-neutral-300'
                          : 'border-neutral-200 bg-neutral-50 text-neutral-700'
                      }`}
                    >
                      {pt.lyrics.slice(0, 320)}
                      {pt.lyrics.length > 320 ? '...' : ''}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 2. YAYINDAKİ PARÇALAR */}
      {section === 'catalog' && (
        <div className="space-y-3">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
            <input
              type="search"
              value={catalogQuery}
              onChange={(e) => setCatalogQuery(e.target.value)}
              placeholder={
                lang === 'en' ? 'Search title, artist or genre...' : 'Parça, sanatçı veya tür ara...'
              }
              className={`w-full rounded-lg border py-2 pl-9 pr-3 text-xs focus:outline-none ${
                darkMode
                  ? 'border-[#1F1F24] bg-[#111114] text-neutral-100 placeholder:text-neutral-500 focus:border-[#32323A]'
                  : 'border-neutral-300 bg-white text-neutral-900'
              }`}
            />
          </div>

          <div className={`overflow-hidden rounded-lg border ${surfaceCls}`}>
            <div className={`divide-y ${darkMode ? 'divide-[#1B1B20]' : 'divide-neutral-200'}`}>
              {filteredCatalog.map((tr, idx) => {
                const isCurr = activeTrackId === tr.id && isPlaying;
                return (
                  <div
                    key={tr.id}
                    className={`flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs transition ${
                      darkMode ? 'hover:bg-[#16161B]' : 'hover:bg-neutral-50'
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className={`w-5 shrink-0 text-right tabular-nums ${mutedCls}`}>
                        {idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => onPlayTrack(tr)}
                        className="relative h-9 w-9 shrink-0 cursor-pointer overflow-hidden rounded-md border border-[#1F1F24] bg-[#0C0C0E]"
                      >
                        {tr.coverImageUrl ? (
                          <img
                            src={tr.coverImageUrl}
                            alt={tr.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-[10px] font-bold text-neutral-300">
                            {tr.title.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`truncate font-medium ${isCurr ? 'text-[#ff5500]' : ''}`}
                          >
                            {tr.title}
                          </span>
                          {tr.isExplicit && (
                            <span className="shrink-0 rounded border border-neutral-600 px-1 text-[9px] font-semibold text-neutral-400">
                              E
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectArtist(tr.artist)}
                          className={`truncate text-[11px] hover:underline ${mutedCls}`}
                        >
                          {tr.artist} · {tr.genre}
                        </button>
                      </div>
                    </div>

                    <div className={`hidden shrink-0 tabular-nums sm:block ${mutedCls}`}>
                      {(tr.plays || 0).toLocaleString('tr-TR')} · {formatTime(tr.durationSec)}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onPlayTrack(tr)}
                        aria-label="Oynat"
                        className={`cursor-pointer rounded-md p-1.5 transition ${
                          isCurr
                            ? 'text-[#ff5500]'
                            : darkMode
                              ? 'text-neutral-400 hover:bg-[#1F1F25] hover:text-white'
                              : 'text-neutral-500 hover:bg-neutral-200'
                        }`}
                      >
                        {isCurr ? (
                          <Pause className="h-3.5 w-3.5 fill-current" />
                        ) : (
                          <Play className="h-3.5 w-3.5 fill-current" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditTrack(tr)}
                        aria-label="Düzenle"
                        className={`cursor-pointer rounded-md p-1.5 transition ${
                          darkMode
                            ? 'text-neutral-400 hover:bg-[#1F1F25] hover:text-white'
                            : 'text-neutral-500 hover:bg-neutral-200'
                        }`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTrack(tr)}
                        aria-label="Sil"
                        className={`cursor-pointer rounded-md p-1.5 transition ${
                          darkMode
                            ? 'text-neutral-400 hover:bg-[#1F1F25] hover:text-red-400'
                            : 'text-neutral-500 hover:bg-neutral-200 hover:text-red-600'
                        }`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
              {filteredCatalog.length === 0 && (
                <div className={`p-8 text-center text-xs ${mutedCls}`}>
                  {lang === 'en' ? 'No tracks match your filter.' : 'Aramaya uygun parça yok.'}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. HESAPLAR & DOĞRULAMA */}
      {section === 'accounts' && (
        <div className="space-y-3">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
            <input
              type="search"
              value={accountQuery}
              onChange={(e) => setAccountQuery(e.target.value)}
              placeholder={lang === 'en' ? 'Search accounts...' : 'Hesap ara...'}
              className={`w-full rounded-lg border py-2 pl-9 pr-3 text-xs focus:outline-none ${
                darkMode
                  ? 'border-[#1F1F24] bg-[#111114] text-neutral-100 placeholder:text-neutral-500 focus:border-[#32323A]'
                  : 'border-neutral-300 bg-white text-neutral-900'
              }`}
            />
          </div>

          <div className={`overflow-hidden rounded-lg border ${surfaceCls}`}>
            <div className={`divide-y ${darkMode ? 'divide-[#1B1B20]' : 'divide-neutral-200'}`}>
              {filteredAccounts.map((acc) => {
                const verified = Boolean(acc.isVerifiedAdmin) || isArtistVerified(acc.displayName);
                return (
                  <div
                    key={acc.uid}
                    className={`flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs transition ${
                      darkMode ? 'hover:bg-[#16161B]' : 'hover:bg-neutral-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectArtist(acc.displayName)}
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                    >
                      <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full border border-[#1F1F24] bg-[#0C0C0E]">
                        {acc.avatarDataUrl ? (
                          <img
                            src={acc.avatarDataUrl}
                            alt={acc.displayName}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-[11px] font-semibold text-neutral-300">
                            {acc.displayName.slice(0, 1).toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="inline-flex max-w-full items-center gap-1 font-medium">
                          <span className="truncate">{acc.displayName}</span>
                          {verified && <VerifiedBadge size={13} />}
                        </div>
                        <div className={`truncate text-[11px] ${mutedCls}`}>
                          {acc.accountRole === 'listener'
                            ? lang === 'en'
                              ? 'Listener'
                              : 'Dinleyici'
                            : lang === 'en'
                              ? 'Artist'
                              : 'Sanatçı'}
                        </div>
                      </div>
                    </button>

                    {verified ? (
                      <span className={`shrink-0 text-[11px] font-medium ${mutedCls}`}>
                        {lang === 'en' ? 'Verified' : 'Doğrulandı'}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onVerifyArtist(acc.displayName)}
                        className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                          darkMode
                            ? 'border-[#27272D] bg-[#17171B] text-neutral-200 hover:border-[#ff5500] hover:text-white'
                            : 'border-neutral-300 bg-white text-neutral-800 hover:border-[#ff5500]'
                        }`}
                      >
                        <UserCheck className="h-3 w-3 text-[#ff5500]" />
                        {lang === 'en' ? 'Verify' : 'Mavi Tik Ver'}
                      </button>
                    )}
                  </div>
                );
              })}
              {filteredAccounts.length === 0 && (
                <div className={`p-8 text-center text-xs ${mutedCls}`}>
                  {lang === 'en' ? 'No accounts found.' : 'Hesap bulunamadı.'}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
