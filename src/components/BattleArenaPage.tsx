import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Crown, Pause, Play, Swords, Trophy } from 'lucide-react';
import type { Track } from '../types/music';
import type { AppLang } from '../lib/i18n';
import {
  castBattleVote,
  getCurrentWeekKey,
  subscribeBattleVotes,
  type BattleVote,
} from '../lib/cloudSync';

interface BattleArenaPageProps {
  tracks: Track[];
  activeTrackId: string | null;
  isPlaying: boolean;
  currentUserUid?: string;
  darkMode: boolean;
  lang: AppLang;
  onPlayTrack: (track: Track) => void;
  onSelectArtist: (artist: string) => void;
  onRequireSignIn: () => void;
  onShowToast: (type: 'success' | 'error', message: string) => void;
  onBack?: () => void;
}

interface BattleMatchup {
  matchId: string;
  label: string;
  trackA: Track;
  trackB: Track;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const BattleArenaPage: React.FC<BattleArenaPageProps> = ({
  tracks,
  activeTrackId,
  isPlaying,
  currentUserUid,
  darkMode,
  lang,
  onPlayTrack,
  onSelectArtist,
  onRequireSignIn,
  onShowToast,
  onBack,
}) => {
  const isEn = lang === 'en';
  const weekKey = useMemo(() => getCurrentWeekKey(), []);
  const [votes, setVotes] = useState<BattleVote[]>([]);
  const [votingMatchId, setVotingMatchId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeBattleVotes(weekKey, setVotes);
    return () => unsub();
  }, [weekKey]);

  const matchups = useMemo<BattleMatchup[]>(() => {
    const eligible = tracks.filter((t) => !t.isUnlistedDemo);
    if (eligible.length < 2) return [];
    const ordered = [...eligible].sort((a, b) => {
      const ha = hashSeed(`${weekKey}::${a.id}`);
      const hb = hashSeed(`${weekKey}::${b.id}`);
      return ha - hb;
    });
    const pairs: BattleMatchup[] = [];
    const maxMatches = Math.min(4, Math.floor(ordered.length / 2));
    for (let i = 0; i < maxMatches; i++) {
      const trackA = ordered[i * 2];
      const trackB = ordered[i * 2 + 1];
      if (!trackA || !trackB) continue;
      pairs.push({
        matchId: `m${i + 1}`,
        label: isEn ? `Match #${i + 1}` : `Eşleşme #${i + 1}`,
        trackA,
        trackB,
      });
    }
    return pairs;
  }, [tracks, weekKey, isEn]);

  const leaderboard = useMemo(() => {
    const counts = new Map<string, number>();
    for (const v of votes) {
      if (!v.trackId) continue;
      counts.set(v.trackId, (counts.get(v.trackId) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([trackId, count]) => ({
        track: tracks.find((t) => t.id === trackId),
        count,
      }))
      .filter((x): x is { track: Track; count: number } => Boolean(x.track))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);
  }, [votes, tracks]);

  const handleVote = async (match: BattleMatchup, choice: 'A' | 'B') => {
    if (!currentUserUid) {
      onRequireSignIn();
      onShowToast(
        'error',
        isEn ? 'Sign in to vote in the Battle Arena.' : 'Düelloda oy vermek için giriş yap.'
      );
      return;
    }
    const chosen = choice === 'A' ? match.trackA : match.trackB;
    setVotingMatchId(match.matchId);
    try {
      await castBattleVote({
        weekKey,
        matchId: match.matchId,
        choice,
        trackId: chosen.id,
      });
      onShowToast(
        'success',
        isEn ? `Voted for "${chosen.title}"!` : `"${chosen.title}" için oyun kaydedildi!`
      );
    } catch (err) {
      onShowToast(
        'error',
        err instanceof Error ? err.message : isEn ? 'Could not submit vote.' : 'Oy kaydedilemedi.'
      );
    } finally {
      setVotingMatchId(null);
    }
  };

  const cardCls = darkMode
    ? 'border-[#242429] bg-[#131316] text-neutral-100'
    : 'border-neutral-200 bg-white text-neutral-900';
  const subCardCls = darkMode
    ? 'border-[#242429] bg-[#0B0B0D]'
    : 'border-neutral-200 bg-neutral-50';
  const mutedCls = darkMode ? 'text-neutral-400' : 'text-neutral-500';

  return (
    <section className="mx-auto max-w-5xl space-y-6 pb-8">
      {/* Başlık */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label={isEn ? 'Back' : 'Geri'}
              className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition ${
                darkMode
                  ? 'border-[#242429] bg-[#131316] text-neutral-300 hover:border-[#ff5500] hover:text-white'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:text-neutral-950'
              }`}
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#ff5500]/40 bg-[#ff5500]/15 text-[#ff5500]">
            <Swords className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold tracking-tight">
                {isEn ? 'Weekly 1v1 Battle Arena' : 'Haftalık 1v1 Şarkı & Beat Düellosu'}
              </h1>
              <span className="rounded-full border border-[#ff5500]/35 bg-[#ff5500]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#ff5500]">
                {weekKey}
              </span>
            </div>
            <p className={`text-xs ${mutedCls}`}>
              {isEn
                ? 'Listen to both tracks head-to-head and vote for your winner of the week.'
                : 'İki parçayı karşılaştırarak dinle, haftanın kazananını canlı oylamayla belirle.'}
            </p>
          </div>
        </div>
        <div
          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${cardCls}`}
        >
          <Trophy className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>
            {votes.length} {isEn ? 'total votes' : 'toplam oy'}
          </span>
        </div>
      </div>

      {/* Haftanın Şampiyonu Liderlik Tablosu */}
      {leaderboard.length > 0 && (
        <div className={`rounded-2xl border p-4 sm:p-5 ${cardCls}`}>
          <div className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#ff5500]">
            <Crown className="h-4 w-4" />
            {isEn ? 'Weekly Champions' : 'Haftanın Şampiyonları'}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {leaderboard.map((item, idx) => {
              const isCurr = activeTrackId === item.track.id && isPlaying;
              return (
                <div
                  key={`champ-${item.track.id}`}
                  className={`flex items-center gap-3 rounded-xl border p-3 ${subCardCls}`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black ${
                      idx === 0
                        ? 'bg-[#ff5500] text-white'
                        : darkMode
                          ? 'bg-[#18181C] text-neutral-300'
                          : 'bg-neutral-200 text-neutral-700'
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => onPlayTrack(item.track)}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-bold hover:text-[#ff5500]">
                        {item.track.title}
                      </div>
                      <div className={`truncate text-[11px] ${mutedCls}`}>{item.track.artist}</div>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#ff5500]/15 px-2 py-0.5 text-[11px] font-bold tabular-nums text-[#ff5500]">
                      {item.count} {isEn ? 'votes' : 'oy'}
                    </span>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#ff5500] text-white">
                      {isCurr ? (
                        <Pause className="h-3.5 w-3.5 fill-current" />
                      ) : (
                        <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                      )}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Eşleşmeler */}
      {matchups.length === 0 ? (
        <div className={`rounded-2xl border p-8 text-center text-xs ${cardCls}`}>
          {isEn
            ? 'At least 2 approved tracks are needed to start a battle.'
            : 'Düello başlatmak için en az 2 onaylı parça gerekiyor.'}
        </div>
      ) : (
        <div className="space-y-4">
          {matchups.map((match) => {
            const matchVotes = votes.filter((v) => v.matchId === match.matchId);
            const votesA = matchVotes.filter((v) => v.choice === 'A').length;
            const votesB = matchVotes.filter((v) => v.choice === 'B').length;
            const total = votesA + votesB;
            const pctA = total > 0 ? Math.round((votesA / total) * 100) : 50;
            const pctB = total > 0 ? 100 - pctA : 50;
            const myVote = currentUserUid
              ? matchVotes.find((v) => v.uid === currentUserUid)?.choice || null
              : null;

            const renderContender = (side: 'A' | 'B', tr: Track, voteCount: number, pct: number) => {
              const isCurr = activeTrackId === tr.id && isPlaying;
              const selected = myVote === side;
              return (
                <div
                  className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition ${
                    selected
                      ? 'border-[#ff5500] bg-[#ff5500]/[0.08]'
                      : `${subCardCls} hover:border-[#3F3F46]`
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#242429] bg-[#131316]">
                      {tr.coverImageUrl ? (
                        <img src={tr.coverImageUrl} alt={tr.title} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#2a150b] via-[#17171b] to-[#0b0b0d] text-base font-black text-white">
                          {tr.title.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => onPlayTrack(tr)}
                        aria-label={isCurr ? 'Duraklat' : 'Oynat'}
                        className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/45 text-white transition hover:bg-black/60"
                      >
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ff5500]">
                          {isCurr ? (
                            <Pause className="h-4 w-4 fill-current" />
                          ) : (
                            <Play className="ml-0.5 h-4 w-4 fill-current" />
                          )}
                        </span>
                      </button>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-[#18181C] px-1.5 py-0.5 text-[10px] font-black text-[#ff5500]">
                          {side}
                        </span>
                        <span className={`truncate text-[11px] ${mutedCls}`}>{tr.genre}</span>
                      </div>
                      <div className="mt-0.5 truncate text-sm font-bold">{tr.title}</div>
                      <button
                        type="button"
                        onClick={() => onSelectArtist(tr.artist)}
                        className={`truncate text-xs hover:text-[#ff5500] hover:underline ${mutedCls}`}
                      >
                        {tr.artist}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className={`text-xs font-bold tabular-nums ${selected ? 'text-[#ff5500]' : mutedCls}`}>
                      %{pct} · {voteCount} {isEn ? 'votes' : 'oy'}
                    </span>
                    <button
                      type="button"
                      disabled={votingMatchId === match.matchId}
                      onClick={() => handleVote(match, side)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition disabled:opacity-50 ${
                        selected
                          ? 'bg-[#ff5500] text-white'
                          : darkMode
                            ? 'border border-[#242429] bg-[#131316] text-neutral-200 hover:border-[#ff5500] hover:text-white'
                            : 'border border-neutral-300 bg-white text-neutral-800 hover:border-[#ff5500] hover:text-[#ff5500]'
                      }`}
                    >
                      {selected ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          {isEn ? 'Voted' : 'Oylandı'}
                        </>
                      ) : isEn ? (
                        `Vote ${side}`
                      ) : (
                        `${side} Tarafına Oy Ver`
                      )}
                    </button>
                  </div>
                </div>
              );
            };

            return (
              <div key={match.matchId} className={`space-y-3 rounded-2xl border p-4 sm:p-5 ${cardCls}`}>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#ff5500]">
                    <Swords className="h-3.5 w-3.5" />
                    {match.label}
                  </span>
                  <span className={`text-xs tabular-nums ${mutedCls}`}>
                    {total} {isEn ? 'votes' : 'oy'}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {renderContender('A', match.trackA, votesA, pctA)}
                  {renderContender('B', match.trackB, votesB, pctB)}
                </div>

                {/* Canlı Oran Çubuğu */}
                <div
                  className={`flex h-2 w-full overflow-hidden rounded-full ${
                    darkMode ? 'bg-[#1E1E22]' : 'bg-neutral-200'
                  }`}
                >
                  <div
                    className="h-full bg-[#ff5500] transition-all duration-300"
                    style={{ width: `${pctA}%` }}
                  />
                  <div
                    className={`h-full transition-all duration-300 ${
                      darkMode ? 'bg-neutral-500' : 'bg-neutral-700'
                    }`}
                    style={{ width: `${pctB}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
