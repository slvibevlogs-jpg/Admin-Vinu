import { useState } from 'react';
import { Crosshair, ShieldCheck } from 'lucide-react';
import {
  COVER_THEME_STYLES,
  type AccountRank,
  type AccountRegion,
  type CoverTheme,
} from '../lib/types';
import { useResolvedMediaUrl } from '../hooks/useResolvedMedia';

interface AccountCoverProps {
  imageUrl?: string;
  title: string;
  coverTheme: CoverTheme;
  region: AccountRegion;
  level: number;
  rank: AccountRank;
  evoCount: number;
  aspectClass?: string;
  compact?: boolean;
}

export function AccountCover({
  imageUrl,
  title,
  coverTheme,
  region,
  level,
  rank,
  evoCount,
  aspectClass = 'aspect-[16/10]',
  compact = false,
}: AccountCoverProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const { resolvedUrl, loading } = useResolvedMediaUrl(imageUrl);
  const showImage = Boolean(resolvedUrl) && failedUrl !== resolvedUrl;
  const theme = COVER_THEME_STYLES[coverTheme] ?? COVER_THEME_STYLES['obsidian-cyan'];

  return (
    <div
      className={`relative w-full overflow-hidden bg-gradient-to-br ${theme.gradient} ${aspectClass} select-none`}
    >
      {showImage ? (
        <>
          <img
            src={resolvedUrl}
            alt={title}
            referrerPolicy="no-referrer"
            onError={() => setFailedUrl(resolvedUrl)}
            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            loading="lazy"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#080B12]/70 via-transparent to-transparent"
          />
        </>
      ) : loading ? (
        <div className="w-full h-full cover-grid animate-pulse flex items-center justify-center">
          <div className="w-10 h-10 rounded-full border-2 border-slate-600/40 border-t-sky-400/80 animate-spin" />
        </div>
      ) : compact ? (
        <div className="relative w-full h-full cover-grid flex items-center justify-center p-1.5">
          <span className="font-display text-sm font-bold text-white tracking-tight tabular-nums">
            LV.{level}
          </span>
        </div>
      ) : (
        <div className="relative w-full h-full cover-grid flex flex-col justify-between p-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full blur-3xl"
            style={{ backgroundColor: theme.glowColor }}
          />
          <div className="relative flex items-center justify-between text-xs text-slate-300">
            <span className="font-mono font-medium tracking-wider">{region} SERVER</span>
            <span className={`inline-flex items-center gap-1 font-medium ${theme.accentText}`}>
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Verified
            </span>
          </div>

          <div className="relative flex items-end justify-between gap-3">
            <div>
              <p className="text-xs text-slate-400 mb-0.5">{rank}</p>
              <p className="font-display font-bold tracking-tight text-white tabular-nums leading-none text-4xl">
                LV. {level}
              </p>
            </div>
            <div className="text-right">
              <div className="inline-flex items-center gap-1.5 text-slate-300">
                <Crosshair className={`w-4 h-4 ${theme.accentText}`} aria-hidden="true" />
                <span className="font-mono text-sm font-medium tabular-nums">
                  {evoCount} Evo
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
