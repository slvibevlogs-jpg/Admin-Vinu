import { ArrowRight, CheckCircle2, MessageCircle, ShieldCheck } from 'lucide-react';
import type { AccountRecord, AppRoute, StoreSettings } from '../lib/types';
import { buildWhatsAppUrl } from '../lib/format';
import { AdminLogoShowcase } from './AdminLogoShowcase';

interface AboutPageProps {
  settings: StoreSettings;
  accounts: AccountRecord[];
  loading: boolean;
  onNavigate: (route: AppRoute) => void;
}

const VERIFICATION_POINTS = [
  {
    title: 'Manual Account Inspection',
    body: 'Every ID is reviewed for level, rank history, likes, Evo gun skins, rare bundles, and server region before it appears on the store.',
  },
  {
    title: 'Bind & Recovery Check',
    body: 'We clearly display the login platform (Facebook, Google, VK, or Twitter) so you know what recovery details are transferred on purchase.',
  },
  {
    title: 'Direct Owner Handover',
    body: 'No anonymous middlemen. Every order, payment check, and email/password update is handled personally by our admin over WhatsApp.',
  },
  {
    title: 'Transparent Availability',
    body: 'Listings update in real time as Available, Reserved, or Sold so you always see accurate live stock before reaching out.',
  },
];

export function AboutPage({ settings, accounts, loading, onNavigate }: AboutPageProps) {
  const availableCount = accounts.filter((a) => a.status === 'available').length;
  const soldCount = accounts.filter((a) => a.status === 'sold').length;
  const regionsCount = new Set(accounts.map((a) => a.region)).size;

  const waHref = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hi ${settings.storeName}, I would like to know more about buying a verified Free Fire account.`,
  );

  return (
    <div className="flex flex-col">
      {/* Hero Split */}
      <section className="border-b border-slate-200 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/25 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                </span>
                <p className="text-xs font-medium text-sky-600 dark:text-sky-400 tracking-wide">
                  About {settings.storeName}
                </p>
              </div>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 dark:text-white leading-[0.98] text-balance">
                Built for Safe, Transparent Free Fire Account Trading
              </h1>
              <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                {settings.storeName} is run by {settings.sellerName} ({settings.tagline}) to give Sri Lankan and regional Free Fire players a reliable way to browse verified accounts without dealing with fake screenshots or risky private messages.
              </p>
              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('accounts')}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer"
                >
                  <span>Browse Accounts</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 border border-slate-300 dark:border-slate-700 hover:border-emerald-500/60 dark:hover:border-emerald-400/60 text-slate-800 dark:text-slate-100 hover:text-emerald-700 dark:hover:text-emerald-300 font-medium text-sm rounded-lg transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Message {settings.whatsappDisplay}</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 flex justify-center">
              <AdminLogoShowcase
                storeName={settings.storeName}
                sellerName={settings.sellerName}
                whatsappNumber={settings.whatsappNumber}
                whatsappDisplay={settings.whatsappDisplay}
                size="hero"
              />
            </div>
          </div>

          {/* Live Stats Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 mt-14 pt-8 border-t border-slate-200 dark:border-slate-800/80">
            <div>
              <p className="font-mono text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
                {loading ? '—' : availableCount}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Available Now</p>
            </div>
            <div>
              <p className="font-mono text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
                {loading ? '—' : soldCount}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Marked Sold</p>
            </div>
            <div>
              <p className="font-mono text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
                {loading ? '—' : regionsCount || 'SG'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {regionsCount === 1 ? 'Server Region' : 'Server Regions'}
              </p>
            </div>
            <div>
              <p className="inline-flex items-center gap-1.5 text-base font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                Direct Support
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Personal WhatsApp handover</p>
            </div>
          </div>
        </div>
      </section>

      {/* Verification Standards */}
      <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-10">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
            How We Verify Every Listing
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
            Before any account goes live on {settings.storeName}, we confirm key inventory and ownership details so buyers know exactly what they are purchasing.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-slate-200 dark:border-slate-800/80">
          {VERIFICATION_POINTS.map((item) => (
            <div key={item.title} className="space-y-2">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                <span>{item.title}</span>
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed pl-6">{item.body}</p>
            </div>
          ))}
        </div>

        <div className="bg-white dark:bg-[#0F1623] border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-sm text-slate-700 dark:text-slate-300 leading-relaxed shadow-sm dark:shadow-none">
          <p className="font-semibold text-slate-900 dark:text-white mb-1">Independent Reseller Notice</p>
          <p className="text-slate-600 dark:text-slate-400">
            {settings.storeName} is an independent community marketplace and is not affiliated with, endorsed by, or officially connected to Garena International or Free Fire. All game trademarks and assets belong to their respective owners.
          </p>
        </div>
      </section>
    </div>
  );
}
