import React from 'react';

interface VerifiedBadgeProps {
  size?: number;
  title?: string;
  className?: string;
}

/** OzSound Doğrulanmış Hesap Rozeti — Seçenek 1: Platin Gümüş Daire */
export const VerifiedBadge: React.FC<VerifiedBadgeProps> = ({
  size = 15,
  title = 'Doğrulanmış OzSound Hesabı',
  className = '',
}) => {
  const gradId = `oz-silver-${size}`;
  return (
    <span
      title={title}
      aria-label={title}
      className={`inline-flex shrink-0 items-center justify-center align-middle ${className}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={gradId} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="45%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#64748B" />
          </linearGradient>
        </defs>
        <circle
          cx="32"
          cy="32"
          r="29"
          fill={`url(#${gradId})`}
          stroke="rgba(255,255,255,0.7)"
          strokeWidth="1.5"
        />
        <rect x="13.5" y="25" width="3.8" height="14" rx="1.9" fill="#09090B" />
        <rect x="19.5" y="20.5" width="3.8" height="23" rx="1.9" fill="#09090B" />
        <rect x="25.5" y="15.5" width="3.8" height="33" rx="1.9" fill="#09090B" />
        <rect x="31.5" y="19.5" width="3.8" height="25" rx="1.9" fill="#09090B" />
        <rect x="37.5" y="14" width="3.8" height="36" rx="1.9" fill="#09090B" />
        <rect x="43.5" y="18.5" width="3.8" height="27" rx="1.9" fill="#09090B" />
        <rect x="49.5" y="23.5" width="3.8" height="17" rx="1.9" fill="#09090B" />
      </svg>
    </span>
  );
};
