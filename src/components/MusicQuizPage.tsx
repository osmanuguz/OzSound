import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Flame,
  Headphones,
  Play,
  RotateCcw,
  SkipForward,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import type { Track } from '../types/music';
import type { AppLang } from '../lib/i18n';

interface MusicQuizPageProps {
  tracks: Track[];
  darkMode: boolean;
  lang: AppLang;
  onPlaySnippet: (track: Track, startSec: number) => void;
  onStopSnippet: () => void;
  onPlayFullTrack: (track: Track) => void;
  onBack?: () => void;
}

const SNIPPET_SECONDS = 5;
const BEST_STREAK_KEY = 'ozsound-quiz-best-streak-v1';

interface QuizRound {
  answer: Track;
  options: Track[];
  startSec: number;
}

function buildQuizRound(pool: Track[], excludeId?: string): QuizRound | null {
  if (pool.length < 4) return null;
  const candidates = excludeId ? pool.filter((t) => t.id !== excludeId) : pool;
  const answer = candidates[Math.floor(Math.random() * candidates.length)] || pool[0];
  const distractors = pool
    .filter((t) => t.id !== answer.id)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);
  const options = [answer, ...distractors].sort(() => Math.random() - 0.5);
  const dur = Math.max(25, answer.durationSec || 120);
  const startSec = Math.max(5, Math.min(Math.floor(dur * 0.35), Math.floor(dur - 12)));
  return { answer, options, startSec };
}

export const MusicQuizPage: React.FC<MusicQuizPageProps> = ({
  tracks,
  darkMode,
  lang,
  onPlaySnippet,
  onStopSnippet,
  onPlayFullTrack,
  onBack,
}) => {
  const isEn = lang === 'en';
  const playablePool = useMemo(() => tracks.filter((t) => !t.isUnlistedDemo), [tracks]);
  const [round, setRound] = useState<QuizRound | null>(() => buildQuizRound(playablePool));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [playedCount, setPlayedCount] = useState(0);
  const [bestStreak, setBestStreak] = useState<number>(() => {
    try {
      return Number(window.localStorage.getItem(BEST_STREAK_KEY) || '0') || 0;
    } catch {
      return 0;
    }
  });
  const [snippetLeftMs, setSnippetLeftMs] = useState<number>(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!round && playablePool.length >= 4) {
      setRound(buildQuizRound(playablePool));
    }
  }, [playablePool, round]);

  const stopTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setSnippetLeftMs(0);
  };

  useEffect(() => {
    return () => {
      stopTimer();
      onStopSnippet();
    };
  }, []);

  const triggerSnippet = (targetRound: QuizRound) => {
    stopTimer();
    onPlaySnippet(targetRound.answer, targetRound.startSec);
    const endsAt = Date.now() + SNIPPET_SECONDS * 1000;
    setSnippetLeftMs(SNIPPET_SECONDS * 1000);
    timerRef.current = window.setInterval(() => {
      const remaining = endsAt - Date.now();
      if (remaining <= 0) {
        stopTimer();
        onStopSnippet();
      } else {
        setSnippetLeftMs(remaining);
      }
    }, 80);
  };

  const handleSelectOption = (option: Track) => {
    if (!round || selectedId !== null) return;
    stopTimer();
    onStopSnippet();
    setSelectedId(option.id);
    setPlayedCount((c) => c + 1);
    if (option.id === round.answer.id) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setScore((s) => s + 1);
      if (nextStreak > bestStreak) {
        setBestStreak(nextStreak);
        try {
          window.localStorage.setItem(BEST_STREAK_KEY, String(nextStreak));
        } catch {
          // ignore
        }
      }
    } else {
      setStreak(0);
    }
  };

  const handleNextRound = () => {
    stopTimer();
    onStopSnippet();
    const next = buildQuizRound(playablePool, round?.answer.id);
    setRound(next);
    setSelectedId(null);
    if (next) {
      window.setTimeout(() => triggerSnippet(next), 120);
    }
  };

  const isListening = snippetLeftMs > 0;
  const progressPct = Math.max(
    0,
    Math.min(100, ((SNIPPET_SECONDS * 1000 - snippetLeftMs) / (SNIPPET_SECONDS * 1000)) * 100)
  );
  const isCorrect = selectedId !== null && round && selectedId === round.answer.id;

  const cardCls = darkMode
    ? 'border-[#242429] bg-[#131316] text-neutral-100'
    : 'border-neutral-200 bg-white text-neutral-900';
  const subCardCls = darkMode
    ? 'border-[#242429] bg-[#0B0B0D]'
    : 'border-neutral-200 bg-neutral-50';
  const mutedCls = darkMode ? 'text-neutral-400' : 'text-neutral-500';

  return (
    <section className="mx-auto max-w-3xl space-y-6 pb-8">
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
            <Headphones className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">
              {isEn ? 'Guess in 5 Seconds' : '5 Saniyede Bil'}
            </h1>
            <p className={`text-xs ${mutedCls}`}>
              {isEn
                ? 'Listen to a 5-second OzSound snippet and pick the right track.'
                : '5 saniyelik OzSound kesitini dinle, doğru şarkıyı bul ve serini büyüt.'}
            </p>
          </div>
        </div>

        {/* Seri & Rekor */}
        <div className="flex items-center gap-2">
          <div
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${cardCls}`}
          >
            <Flame className="h-3.5 w-3.5 text-[#ff5500]" />
            <span>
              {isEn ? 'Streak' : 'Seri'}: {streak}
            </span>
          </div>
          <div
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${cardCls}`}
          >
            <Trophy className="h-3.5 w-3.5 text-[#ff5500]" />
            <span>
              {isEn ? 'Best' : 'Rekor'}: {bestStreak}
            </span>
          </div>
        </div>
      </div>

      {!round ? (
        <div className={`rounded-2xl border p-8 text-center text-xs ${cardCls}`}>
          {isEn
            ? 'At least 4 approved tracks are required to play the 5-Second Quiz.'
            : '5 Saniyede Bil oyunu için en az 4 onaylı parça gerekiyor.'}
        </div>
      ) : (
        <div className={`space-y-5 rounded-2xl border p-5 sm:p-6 ${cardCls}`}>
          {/* 5 Saniye Oynatıcı Kartı */}
          <div className={`flex flex-col items-center gap-4 rounded-2xl border p-6 text-center ${subCardCls}`}>
            {selectedId !== null ? (
              <div className="flex flex-col items-center gap-2">
                <div className="h-24 w-24 overflow-hidden rounded-xl border border-[#242429] bg-[#131316]">
                  {round.answer.coverImageUrl ? (
                    <img
                      src={round.answer.coverImageUrl}
                      alt={round.answer.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#ff5500] to-[#131316] text-2xl font-black text-white">
                      {round.answer.title.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                </div>
                <div
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                    isCorrect
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-red-500/15 text-red-400'
                  }`}
                >
                  {isCorrect ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                  {isCorrect
                    ? isEn
                      ? 'Correct!'
                      : 'Doğru Bildin!'
                    : isEn
                      ? 'Not quite!'
                      : 'Yanlış Cevap'}
                </div>
                <div className="text-base font-extrabold">{round.answer.title}</div>
                <div className={`text-xs ${mutedCls}`}>
                  {round.answer.artist} · {round.answer.genre}
                </div>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => triggerSnippet(round)}
                  className="flex h-20 w-20 cursor-pointer items-center justify-center rounded-full bg-[#ff5500] text-white shadow-[0_10px_30px_rgba(255,85,0,0.45)] transition hover:scale-105 hover:brightness-110"
                  aria-label={isEn ? 'Play 5-second snippet' : '5 saniyelik kesiti çal'}
                >
                  {isListening ? (
                    <Volume2 className="h-8 w-8 animate-pulse" />
                  ) : (
                    <Play className="ml-1 h-8 w-8 fill-current" />
                  )}
                </button>
                <div className="space-y-1">
                  <div className="text-sm font-bold">
                    {isListening
                      ? isEn
                        ? `Listening... ${(snippetLeftMs / 1000).toFixed(1)}s`
                        : `Dinleniyor... ${(snippetLeftMs / 1000).toFixed(1)} sn`
                      : isEn
                        ? 'Tap to Play 5-Second Clip'
                        : '5 Saniyelik Kesiti Dinlemek İçin Bas'}
                  </div>
                  <p className={`text-xs ${mutedCls}`}>
                    {isEn
                      ? 'You can replay the clip as many times as needed.'
                      : 'Kesiti istediğin kadar tekrar dinleyebilirsin.'}
                  </p>
                </div>
                <div
                  className={`h-1.5 w-full max-w-xs overflow-hidden rounded-full ${
                    darkMode ? 'bg-[#1E1E22]' : 'bg-neutral-200'
                  }`}
                >
                  <div
                    className="h-full rounded-full bg-[#ff5500] transition-all duration-75"
                    style={{ width: `${isListening ? progressPct : 0}%` }}
                  />
                </div>
              </>
            )}
          </div>

          {/* 4 Seçenek */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {round.options.map((opt, idx) => {
              const revealed = selectedId !== null;
              const isAnswer = opt.id === round.answer.id;
              const isPicked = opt.id === selectedId;
              let stateCls = darkMode
                ? 'border-[#242429] bg-[#0B0B0D] text-neutral-100 hover:border-[#ff5500]/70'
                : 'border-neutral-200 bg-neutral-50 text-neutral-900 hover:border-[#ff5500]';
              if (revealed) {
                if (isAnswer) {
                  stateCls = 'border-emerald-500 bg-emerald-500/15 text-emerald-300';
                } else if (isPicked) {
                  stateCls = 'border-red-500 bg-red-500/15 text-red-300';
                } else {
                  stateCls = darkMode
                    ? 'border-[#1E1E22] bg-[#0B0B0D]/60 text-neutral-500'
                    : 'border-neutral-200 bg-neutral-50/60 text-neutral-400';
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={revealed}
                  onClick={() => handleSelectOption(opt)}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-left transition disabled:cursor-default ${stateCls}`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black ${
                      revealed && isAnswer
                        ? 'bg-emerald-500 text-white'
                        : revealed && isPicked
                          ? 'bg-red-500 text-white'
                          : darkMode
                            ? 'bg-[#18181C] text-neutral-300'
                            : 'bg-neutral-200 text-neutral-700'
                    }`}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold">{opt.title}</div>
                    <div className="truncate text-xs opacity-75">{opt.artist}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Alt Aksiyonlar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className={`text-xs ${mutedCls}`}>
              {isEn ? 'Score' : 'Skor'}: {score}/{playedCount}
            </span>
            <div className="flex items-center gap-2">
              {selectedId === null ? (
                <button
                  type="button"
                  onClick={() => triggerSnippet(round)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                    darkMode
                      ? 'border-[#242429] bg-[#0B0B0D] text-neutral-200 hover:border-[#ff5500]'
                      : 'border-neutral-300 bg-white text-neutral-800 hover:border-[#ff5500]'
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#ff5500]" />
                  {isEn ? 'Replay Clip' : 'Tekrar Dinle'}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onPlayFullTrack(round.answer)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition ${
                      darkMode
                        ? 'border-[#242429] bg-[#0B0B0D] text-neutral-100 hover:border-[#ff5500] hover:text-[#ff5500]'
                        : 'border-neutral-300 bg-white text-neutral-800 hover:border-[#ff5500] hover:text-[#ff5500]'
                    }`}
                  >
                    <Play className="h-3.5 w-3.5 fill-current text-[#ff5500]" />
                    {isEn ? 'Listen Full Track' : 'Şarkıyı Tam Dinle'}
                  </button>
                  <button
                    type="button"
                    onClick={handleNextRound}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#ff5500] px-5 py-2 text-xs font-bold text-white transition hover:brightness-110"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                    {isEn ? 'Next Question' : 'Sonraki Soru'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
