import { useState } from 'react';
import { STORE_LOGO_FALLBACK_PATH, STORE_LOGO_PATH } from '../lib/types';

interface StoreLogoProps {
  alt: string;
  className?: string;
}

export function StoreLogo({ alt, className = '' }: StoreLogoProps) {
  const [stage, setStage] = useState<'primary' | 'fallback' | 'monogram'>('primary');

  if (stage === 'monogram') {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-gradient-to-br from-sky-500/20 via-[#0F1623] to-amber-500/20 text-white font-display font-bold tracking-wider select-none ${className}`}
      >
        <span className="text-[1.1em] leading-none">VS</span>
      </div>
    );
  }

  const src = stage === 'primary' ? STORE_LOGO_PATH : STORE_LOGO_FALLBACK_PATH;

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => {
        setStage((prev) => (prev === 'primary' ? 'fallback' : 'monogram'));
      }}
      className={className}
    />
  );
}
