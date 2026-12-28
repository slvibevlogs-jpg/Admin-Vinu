import { buildWhatsAppUrl } from '../lib/format';
import { StoreLogo } from './StoreLogo';

interface AdminLogoShowcaseProps {
  storeName: string;
  sellerName: string;
  whatsappNumber: string;
  whatsappDisplay: string;
  size?: 'hero' | 'compact';
}

function WhatsAppIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.86 9.86 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2Zm5.78 14.01c-.24.68-1.42 1.31-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.38-.14-.2-1.18-1.57-1.18-3 0-1.42.75-2.12 1.02-2.41.27-.29.59-.36.79-.36h.56c.18 0 .42-.07.66.5.24.58.83 2.02.9 2.17.07.14.12.31.02.5-.1.2-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.29-.12.58.17.29.74 1.22 1.59 1.98 1.09.97 2.02 1.27 2.31 1.42.29.14.46.12.63-.07.17-.2.72-.84.91-1.13.2-.29.39-.24.65-.14.27.1 1.69.8 1.98.94.29.14.48.22.55.34.07.12.07.7-.17 1.38Z" />
    </svg>
  );
}

export function AdminLogoShowcase({
  storeName,
  sellerName,
  whatsappNumber,
  whatsappDisplay,
  size = 'hero',
}: AdminLogoShowcaseProps) {
  const isCompact = size === 'compact';
  const waHref = buildWhatsAppUrl(
    whatsappNumber,
    `Hi ${storeName} (${sellerName}), I want to buy a Free Fire account!`,
  );

  return (
    <div
      className={`relative mx-auto flex flex-col items-center select-none ${
        isCompact ? 'w-32' : 'w-full max-w-[400px]'
      }`}
    >
      {/* Ambient glowing halo */}
      <div
        aria-hidden="true"
        className={`vinu-halo pointer-events-none absolute inset-4 rounded-full blur-3xl ${
          isCompact
            ? 'bg-gradient-to-tr from-sky-500/35 via-transparent to-amber-500/35'
            : 'bg-gradient-to-tr from-sky-500/25 via-emerald-500/15 to-amber-500/25'
        }`}
      />

      {/* Levitating unobstructed logo emblem */}
      <div className="relative w-full aspect-square vinu-float">
        {/* Outer rotating segmented orbital ring */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute rounded-full border border-dashed border-sky-500/35 dark:border-sky-400/25 vinu-spin-reverse ${
            isCompact ? '-inset-2' : '-inset-4'
          }`}
        />

        {/* Animated conic-gradient energy rim */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 overflow-hidden shadow-2xl shadow-slate-900/20 dark:shadow-sky-950/50 ${
            isCompact ? 'rounded-full p-[3px]' : 'rounded-[2rem] p-[3px]'
          }`}
        >
          <div className="vinu-spin-slow vinu-orbit-border absolute -inset-[55%]" />
        </div>

        {/* Inner masked logo frame — clean, unobstructed uploaded logo */}
        <div
          className={`relative w-full h-full overflow-hidden bg-white dark:bg-[#0A101B] ${
            isCompact ? 'rounded-full p-1' : 'rounded-[1.85rem] p-1.5'
          }`}
        >
          <div
            className={`group relative w-full h-full overflow-hidden ${
              isCompact ? 'rounded-full' : 'rounded-[1.55rem]'
            }`}
          >
            <StoreLogo
              alt={`${storeName} — ${sellerName}`}
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />

            {/* Subtle diagonal shimmer sweep */}
            <div
              aria-hidden="true"
              className="vinu-shine pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent"
            />

            {/* Tactical corner brackets (hero only) */}
            {!isCompact && (
              <>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-3 left-3 w-5 h-5 border-t-2 border-l-2 border-sky-400/85 rounded-tl-md"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-3 right-3 w-5 h-5 border-t-2 border-r-2 border-amber-400/85 rounded-tr-md"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-3 left-3 w-5 h-5 border-b-2 border-l-2 border-amber-400/85 rounded-bl-md"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-3 right-3 w-5 h-5 border-b-2 border-r-2 border-sky-400/85 rounded-br-md"
                />
              </>
            )}
          </div>
        </div>
      </div>

      {/* Centered standout WhatsApp action button BELOW the logo (no overlap) */}
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open WhatsApp chat with ${sellerName} (${whatsappDisplay})`}
        className={`relative z-10 inline-flex items-center justify-center rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold shadow-xl shadow-emerald-600/35 ring-4 ring-slate-50 dark:ring-[#080B12] transition-all duration-200 ease-out hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-400 ${
          isCompact
            ? '-mt-4 w-10 h-10'
            : '-mt-7 gap-2.5 px-6 py-3 text-sm whitespace-nowrap'
        }`}
      >
        <span
          aria-hidden="true"
          className="vinu-wp-ripple pointer-events-none absolute inset-0 rounded-full border-2 border-emerald-400/70"
        />
        <WhatsAppIcon className={isCompact ? 'w-5 h-5' : 'w-5 h-5 shrink-0'} />
        {!isCompact && (
          <span className="font-mono tabular-nums tracking-tight">
            Chat · {whatsappDisplay}
          </span>
        )}
      </a>
    </div>
  );
}
