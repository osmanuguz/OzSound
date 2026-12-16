import React from 'react';
import type { TrackComment } from '../types/music';
import { formatTime } from '../store/useMusicStore';

interface WaveformBarsProps {
  bars: number[];
  progressRatio: number;
  isActive: boolean;
  darkMode?: boolean;
  durationSec?: number;
  comments?: TrackComment[];
  onSeek?: (ratio: number) => void;
  height?: number;
  mirrored?: boolean;
}

export function WaveformBars({
  bars,
  progressRatio,
  isActive,
  darkMode = true,
  durationSec = 180,
  comments = [],
  onSeek,
  height = 36,
  mirrored = false,
}: WaveformBarsProps) {
  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onSeek) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
    onSeek(ratio);
  };

  return (
    <div className="relative w-full">
      <div
        role="slider"
        aria-label="Şarkı dalga formu"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progressRatio * 100)}
        tabIndex={0}
        onClick={handleClick}
        style={{ height }}
        className={`group flex w-full cursor-pointer gap-[2px] select-none ${
          mirrored ? 'items-center' : 'items-end'
        }`}
      >
        {bars.map((val, idx) => {
          const barRatio = idx / bars.length;
          const played = isActive && barRatio <= progressRatio;
          return (
            <div
              key={idx}
              style={{ height: `${Math.max(14, Math.round(val * 100))}%` }}
              className={`flex-1 transition-colors ${
                mirrored ? 'rounded-full' : 'rounded-[1px]'
              } ${
                played
                  ? 'bg-[#ff5500]'
                  : mirrored
                    ? darkMode
                      ? 'bg-[#ff5500]/35 group-hover:bg-[#ff5500]/65'
                      : 'bg-[#ff5500]/30 group-hover:bg-[#ff5500]/55'
                    : darkMode
                      ? 'bg-neutral-700 group-hover:bg-neutral-500'
                      : 'bg-neutral-300 group-hover:bg-neutral-400'
              }`}
            />
          );
        })}
      </div>

      {/* Zaman damgalı yorum işaretçileri */}
      {comments.length > 0 && durationSec > 0 && (
        <div className="pointer-events-none relative mt-0.5 h-2 w-full">
          {comments.slice(0, 12).map((c) => {
            const leftPct = Math.min(98, Math.max(1, (c.timestampSec / durationSec) * 100));
            return (
              <button
                key={c.id}
                type="button"
                title={`${c.author} (${formatTime(c.timestampSec)}): ${c.text}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onSeek?.(c.timestampSec / durationSec);
                }}
                style={{ left: `${leftPct}%` }}
                className="pointer-events-auto absolute top-0 h-1.5 w-1.5 -translate-x-1/2 cursor-pointer rounded-full bg-[#ff5500]/80 hover:scale-150 hover:bg-[#ff5500]"
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
