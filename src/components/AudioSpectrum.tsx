import React, { useEffect, useRef } from 'react';

interface AudioSpectrumProps {
  analyser: AnalyserNode | null;
  isPlaying: boolean;
  darkMode: boolean;
}

export function AudioSpectrum({ analyser, isPlaying, darkMode }: AudioSpectrumProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const barCount = 36;
    const data = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;
    let phase = 0;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      let hasLiveSignal = false;
      if (analyser && data && isPlaying) {
        analyser.getByteFrequencyData(data);
        for (let i = 0; i < Math.min(24, data.length); i++) {
          if (data[i] > 2) {
            hasLiveSignal = true;
            break;
          }
        }
      }

      phase += isPlaying ? 0.09 : 0.015;
      const gap = 3;
      const barW = Math.max(2, (w - gap * (barCount - 1)) / barCount);

      for (let i = 0; i < barCount; i++) {
        let norm = 0.08;
        if (hasLiveSignal && data) {
          const binIdx = Math.floor((i / barCount) * Math.min(data.length * 0.65, 64));
          norm = Math.max(0.08, (data[binIdx] || 0) / 255);
        } else if (isPlaying) {
          const wave =
            0.35 +
            0.3 * Math.sin(phase + i * 0.42) +
            0.22 * Math.cos(phase * 1.35 - i * 0.25);
          norm = Math.max(0.1, Math.min(0.92, wave));
        }

        const barH = Math.max(3, norm * (h - 4));
        const x = i * (barW + gap);
        const y = h - barH;

        ctx.fillStyle =
          norm > 0.55
            ? '#ff5500'
            : darkMode
              ? 'rgba(255,255,255,0.45)'
              : 'rgba(23,23,23,0.42)';
        ctx.beginPath();
        ctx.roundRect(x, y, barW, barH, 2);
        ctx.fill();
      }

      raf = window.requestAnimationFrame(draw);
    };

    raf = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(raf);
  }, [analyser, isPlaying, darkMode]);

  return (
    <canvas
      ref={canvasRef}
      width={360}
      height={38}
      aria-label="Canlı ses spektrumu"
      className="h-9 w-full rounded"
    />
  );
}
