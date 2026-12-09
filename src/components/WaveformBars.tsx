import React from 'react';

interface WaveformBarsProps {
  bars: number[];
  progressRatio: number; // 0..1
  isActive: boolean;
  onSeek?: (ratio: number) => void;
  height?: number;
}

export function WaveformBars({
  bars,
  progressRatio,
  isActive,
  onSeek,
  height = 48,
}: WaveformBarsProps) {
  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onSeek) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
    onSeek(ratio);
  };

  return (
    <div
      role="slider"
      aria-label="Şarkı dalga formu"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progressRatio * 100)}
      tabIndex={0}
      onClick={handleClick}
      style={{ height }}
      className="group flex w-full cursor-pointer items-end gap-[2px] select-none"
    >
      {bars.map((val, idx) => {
        const barRatio = idx / bars.length;
        const played = isActive && barRatio <= progressRatio;
        return (
          <div
            key={idx}
            style={{ height: `${Math.max(18, Math.round(val * 100))}%` }}
            className={`flex-1 rounded-full transition-all duration-150 ${
              played
                ? 'bg-gradient-to-t from-orange-500 to-amber-300'
                : 'bg-zinc-700/80 group-hover:bg-zinc-500'
            }`}
          />
        );
      })}
    </div>
  );
}
