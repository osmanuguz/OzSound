import React from 'react';

interface WaveformBarsProps {
  bars: number[];
  progressRatio: number;
  isActive: boolean;
  darkMode?: boolean;
  onSeek?: (ratio: number) => void;
  height?: number;
}

export function WaveformBars({
  bars,
  progressRatio,
  isActive,
  darkMode = true,
  onSeek,
  height = 36,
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
            style={{ height: `${Math.max(16, Math.round(val * 100))}%` }}
            className={`flex-1 rounded-[1px] transition-colors ${
              played
                ? 'bg-[#ff5500]'
                : darkMode
                ? 'bg-neutral-700 group-hover:bg-neutral-500'
                : 'bg-neutral-300 group-hover:bg-neutral-400'
            }`}
          />
        );
      })}
    </div>
  );
}
