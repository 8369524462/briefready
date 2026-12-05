import React from 'react';

interface BrandMarkProps {
  inverted?: boolean;
}

export function BrandMark({ inverted = false }: BrandMarkProps) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="24"
        height="24"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="28"
          height="28"
          rx="7"
          fill={inverted ? '#F5F0E8' : '#55443B'}
        />
        <path
          d="M8.5 9.5H16.5M8.5 14H19.5M8.5 18.5H14"
          stroke={inverted ? '#55443B' : '#F5F0E8'}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="19" cy="18.5" r="2.2" fill="#B87555" />
      </svg>
      <span
        className={`font-display text-xl tracking-tight ${
          inverted ? 'text-[#F5F0E8]' : 'text-[#55443B] dark:text-[#F5F0E8]'
        }`}
      >
        BriefReady
      </span>
    </span>
  );
}
