import { useState, type ComponentType } from 'react';
import {
  BookOpen,
  Gamepad2,
  Headphones,
  Home,
  Menu,
  MessageCircle,
  Moon,
  ShieldCheck,
  Sun,
  Wallet,
  X,
} from 'lucide-react';
import { type AppRoute, type StoreSettings } from '../lib/types';
import { buildWhatsAppUrl } from '../lib/format';
import type { ThemeMode } from '../hooks/useTheme';
import { StoreLogo } from './StoreLogo';

interface StoreHeaderProps {
  settings: StoreSettings;
  activeRoute: AppRoute;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
}

type NavEntry = {
  route: AppRoute;
  label: string;
  shortLabel: string;
  icon: ComponentType<{ className?: string }>;
};

const NAV_ITEMS: NavEntry[] = [
  { route: 'store', label: 'Home', shortLabel: 'Home', icon: Home },
  { route: 'accounts', label: 'Accounts', shortLabel: 'Accounts', icon: Gamepad2 },
  { route: 'payments', label: 'Payments', shortLabel: 'Payments', icon: Wallet },
  { route: 'about', label: 'About', shortLabel: 'About', icon: ShieldCheck },
  { route: 'contact', label: 'Contact', shortLabel: 'Contact', icon: Headphones },
];

const MOBILE_BOTTOM_TABS: NavEntry[] = [
  { route: 'store', label: 'Home', shortLabel: 'Home', icon: Home },
  { route: 'accounts', label: 'Accounts', shortLabel: 'Accounts', icon: Gamepad2 },
  { route: 'payments', label: 'Payments', shortLabel: 'Payments', icon: Wallet },
  { route: 'how-to-buy', label: 'How to Buy', shortLabel: 'Guide', icon: BookOpen },
  { route: 'contact', label: 'Contact', shortLabel: 'Contact', icon: Headphones },
];

export function StoreHeader({
  settings,
  activeRoute,
  theme,
  onToggleTheme,
  onNavigate,
}: StoreHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const waHref = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hi ${settings.storeName}, I want to ask about available Free Fire accounts.`,
  );

  const handleNav = (route: AppRoute, sectionId?: string) => {
    setMobileOpen(false);
    onNavigate(route, sectionId);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-[#080B12]/92 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single-line brand wordmark with uploaded logo mark */}
          <button
            type="button"
            onClick={() => handleNav('store')}
            className="flex items-center gap-3 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-md"
          >
            <StoreLogo
              alt={settings.storeName}
              className="w-9 h-9 rounded-lg object-cover object-top border border-slate-300 dark:border-slate-700/80 shrink-0"
            />
            <span className="font-display text-2xl font-bold tracking-wide text-slate-900 dark:text-white whitespace-nowrap shrink-0">
              {settings.storeName}
            </span>
          </button>

          {/* Zone 2: 5 concise single-line navigation links with distinct icons (NO Orders icon) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1 lg:gap-2 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleNav(item.route)}
                  className={`relative inline-flex items-center gap-2 px-3 py-2 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'text-sky-700 dark:text-white bg-sky-500/10 dark:bg-sky-500/12'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active
                        ? 'text-sky-600 dark:text-sky-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
                  <span>{item.label}</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-3 right-3 -bottom-[11px] h-0.5 rounded-full bg-sky-500 dark:bg-sky-400"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Theme Toggle + Primary WhatsApp Action + Mobile Menu */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
              className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors cursor-pointer shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden w-10 h-10 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Navigation */}
        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B101A] px-4 py-3 flex flex-col gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleNav(item.route)}
                  className={`flex items-center gap-3 text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                    active
                      ? 'bg-sky-500/12 text-sky-700 dark:text-sky-300'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active
                        ? 'text-sky-600 dark:text-sky-400'
                        : 'text-slate-400'
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleNav('how-to-buy')}
              className={`flex items-center gap-3 text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                activeRoute === 'how-to-buy'
                  ? 'bg-sky-500/12 text-sky-700 dark:text-sky-300'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70'
              }`}
            >
              <BookOpen
                className={`w-4 h-4 shrink-0 ${
                  activeRoute === 'how-to-buy'
                    ? 'text-sky-600 dark:text-sky-400'
                    : 'text-slate-400'
                }`}
              />
              <span>How to Buy &amp; FAQ</span>
            </button>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-emerald-600 dark:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>WhatsApp Support ({settings.whatsappDisplay})</span>
            </a>
          </nav>
        )}
      </header>

      {/* Mobile Bottom App Tab Bar (Orders icon removed, Payments added) */}
      <nav
        aria-label="Quick mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-white/95 dark:bg-[#080B12]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800/90 grid grid-cols-5"
      >
        {MOBILE_BOTTOM_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeRoute === tab.route;
          return (
            <button
              key={tab.route}
              type="button"
              onClick={() => handleNav(tab.route)}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'text-sky-600 dark:text-sky-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-4 h-0.5 rounded-full bg-sky-500 dark:bg-sky-400"
                />
              )}
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate max-w-full px-1">{tab.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
