import React, { useState } from 'react';
import { FileText } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function ResilientImage({ src, alt, className = '', fallbackLabel }: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#E6D8C8] via-[#F5F0E8] to-[#E4DDD3] p-6 text-center dark:from-[#2C2520] dark:via-[#221D19] dark:to-[#191512] ${className}`}
        role="img"
        aria-label={alt}
      >
        <FileText className="h-7 w-7 text-[#B87555]" />
        <span className="mt-2 text-xs text-[#78685F] dark:text-[#B9ABA0]">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
