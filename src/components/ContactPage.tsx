import { ExternalLink, Headphones, MessageCircle, Play, ShieldAlert } from 'lucide-react';
import type { StoreSettings } from '../lib/types';
import { buildWhatsAppUrl, sanitizeHttpsUrl } from '../lib/format';
import { AdminLogoShowcase } from './AdminLogoShowcase';

interface ContactPageProps {
  settings: StoreSettings;
}

export function ContactPage({ settings }: ContactPageProps) {
  const waHref = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hi ${settings.storeName}, I want to contact support regarding a Free Fire account.`,
  );
  const safeWaChannel = settings.whatsappChannelUrl
    ? sanitizeHttpsUrl(settings.whatsappChannelUrl)
    : '';
  const safeYoutube = settings.youtubeUrl ? sanitizeHttpsUrl(settings.youtubeUrl) : '';

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center shrink-0">
                <Headphones className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </span>
              <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 tracking-wide">Official Support</p>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 dark:text-white leading-[0.98]">
              Contact {settings.storeName}
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Tap the WhatsApp button below our logo or use the official channels below to check stock, reserve an account, or get support with your payment.
            </p>
          </div>

          <div className="space-y-3">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-4 p-5 bg-white dark:bg-[#0F1623] border border-emerald-500/35 hover:border-emerald-500/70 dark:hover:border-emerald-400/70 rounded-xl transition-colors shadow-sm dark:shadow-none"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/15 flex items-center justify-center shrink-0">
                  <MessageCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">Official WhatsApp Chat</p>
                  <p className="text-xs font-mono text-emerald-600 dark:text-emerald-400 mt-0.5 truncate">
                    {settings.whatsappDisplay} · {settings.sellerName}
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap shrink-0">
                Open Chat
              </span>
            </a>

            {safeWaChannel && (
              <a
                href={safeWaChannel}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-4 p-5 bg-white dark:bg-[#0F1623] border border-slate-200 dark:border-slate-800 hover:border-sky-500/50 dark:hover:border-sky-400/50 rounded-xl transition-colors shadow-sm dark:shadow-none"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-sky-500/15 flex items-center justify-center shrink-0">
                    <ExternalLink className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">WhatsApp Stock Channel</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      New account drops, sold proofs &amp; buyer updates
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-sky-600 dark:text-sky-400 whitespace-nowrap shrink-0">
                  Join Channel
                </span>
              </a>
            )}

            {safeYoutube && (
              <a
                href={safeYoutube}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-4 p-5 bg-white dark:bg-[#0F1623] border border-slate-200 dark:border-slate-800 hover:border-rose-500/50 dark:hover:border-rose-400/50 rounded-xl transition-colors shadow-sm dark:shadow-none"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-rose-500/15 flex items-center justify-center shrink-0">
                    <Play className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">Official YouTube Channel</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      Account showcase videos &amp; vault reviews
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0">
                  Watch Videos
                </span>
              </a>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 flex justify-center py-4 lg:py-0">
          <AdminLogoShowcase
            storeName={settings.storeName}
            sellerName={settings.sellerName}
            whatsappNumber={settings.whatsappNumber}
            whatsappDisplay={settings.whatsappDisplay}
            size="hero"
          />
        </div>
      </div>

      {/* Scam Safety Reminder */}
      <div className="bg-amber-50 dark:bg-[#0F1623] border border-amber-300 dark:border-amber-500/25 rounded-xl p-6 flex items-start gap-3.5 max-w-3xl">
        <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Safety Reminder</h2>
          <p className="text-xs text-slate-700 dark:text-slate-400 leading-relaxed">
            Always verify that you are messaging our official number (<span className="font-mono text-slate-900 dark:text-white">{settings.whatsappDisplay}</span>). Do not share your payment slip or account login with anyone outside our official WhatsApp chat.
          </p>
        </div>
      </div>
    </div>
  );
}
