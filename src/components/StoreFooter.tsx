import {
  BookOpen,
  ExternalLink,
  FileText,
  Gamepad2,
  Headphones,
  Home,
  KeyRound,
  Lock,
  MessageCircle,
  Play,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { type AppRoute, type StoreSettings } from '../lib/types';
import { buildWhatsAppUrl, sanitizeHttpsUrl } from '../lib/format';
import { PWAInstallButton } from './PWAInstallButton';
import { StoreLogo } from './StoreLogo';

interface StoreFooterProps {
  settings: StoreSettings;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
}

export function StoreFooter({ settings, onNavigate }: StoreFooterProps) {
  const waHref = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hi ${settings.storeName}, I want to ask about Free Fire accounts.`,
  );
  const safeWaChannel = settings.whatsappChannelUrl
    ? sanitizeHttpsUrl(settings.whatsappChannelUrl)
    : '';
  const safeYoutube = settings.youtubeUrl ? sanitizeHttpsUrl(settings.youtubeUrl) : '';

  return (
    <footer className="mt-auto border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#080B12] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-1 space-y-3">
            <button
              type="button"
              onClick={() => onNavigate('store')}
              className="flex items-center gap-3 cursor-pointer"
            >
              <StoreLogo
                alt={settings.storeName}
                className="w-9 h-9 rounded-lg object-cover object-top border border-slate-200 dark:border-slate-800 shrink-0"
              />
              <span className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-wide">
                {settings.storeName}
              </span>
            </button>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-xs">
              {settings.tagline}. Hand-checked Free Fire accounts with direct WhatsApp verification and full recovery transfer by {settings.sellerName}.
            </p>
          </div>

          {/* Store Pages */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-white tracking-wide">Store Pages</h3>
            <ul className="space-y-2.5 text-xs text-slate-600 dark:text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('store')}
                  className="inline-flex items-center gap-2 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <Home className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                  <span>Home</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('accounts')}
                  className="inline-flex items-center gap-2 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <Gamepad2 className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                  <span>All Accounts</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('payments')}
                  className="inline-flex items-center gap-2 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <Wallet className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                  <span>Payments</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="inline-flex items-center gap-2 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                  <span>About Us</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('how-to-buy')}
                  className="inline-flex items-center gap-2 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                  <span>How to Buy &amp; FAQ</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Customer Support */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-white tracking-wide">Support</h3>
            <ul className="space-y-2.5 text-xs text-slate-600 dark:text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="inline-flex items-center gap-2 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <Headphones className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                  <span>Contact Us</span>
                </button>
              </li>
              <li>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-emerald-600 dark:text-emerald-400 hover:text-emerald-500 dark:hover:text-emerald-300 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{settings.whatsappDisplay}</span>
                </a>
              </li>
              {safeWaChannel && (
                <li>
                  <a
                    href={safeWaChannel}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 hover:text-slate-900 dark:hover:text-white transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                    <span>WhatsApp Stock Channel</span>
                  </a>
                </li>
              )}
              {safeYoutube && (
                <li>
                  <a
                    href={safeYoutube}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 hover:text-slate-900 dark:hover:text-white transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                    <span>YouTube Channel</span>
                  </a>
                </li>
              )}
            </ul>
          </div>

          {/* Legal & Access */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-white tracking-wide">Legal</h3>
            <ul className="space-y-2.5 text-xs text-slate-600 dark:text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('privacy')}
                  className="inline-flex items-center gap-2 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                  <span>Privacy Policy</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('terms')}
                  className="inline-flex items-center gap-2 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                  <span>Terms &amp; Disclaimer</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-900 dark:hover:text-slate-200 transition-colors cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Admin Panel</span>
                </button>
              </li>
              <li>
                <PWAInstallButton variant="subtle" label="Install Admin App" />
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] text-slate-500">
          <p>
            © {new Date().getFullYear()} {settings.storeName}. All rights reserved.
          </p>
          <p>
            Independent reseller platform. Not affiliated with, endorsed by, or sponsored by Garena Free Fire.
          </p>
        </div>
      </div>
    </footer>
  );
}
