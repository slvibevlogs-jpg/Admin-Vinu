import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  Gamepad2,
  Headphones,
  Images,
  MessageCircle,
  Play,
  Search,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  type AccountRecord,
  type AppRoute,
  type OrderRecord,
  type StoreSettings,
} from '../lib/types';
import { buildWhatsAppUrl, formatLkr, formatNumber, sanitizeHttpsUrl } from '../lib/format';
import { AccountCover } from './AccountCover';
import { AccountDetailModal } from './AccountDetailModal';
import { AdminLogoShowcase } from './AdminLogoShowcase';

interface PublicStoreProps {
  mode?: 'home' | 'catalog';
  accounts: AccountRecord[];
  loading: boolean;
  error: string;
  settings: StoreSettings;
  user: User | null;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
  onOrderCreated: (order: OrderRecord) => void;
}

type CatalogFilter = 'all' | 'available' | 'sg' | 'evo' | 'grandmaster' | 'high-level';
type BudgetFilter = 'all' | 'under-10k' | '10k-25k' | '25k-50k' | 'over-50k';
type SortOption = 'featured' | 'newest' | 'price-asc' | 'price-desc' | 'level-desc';

const FILTER_TABS: { id: CatalogFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'available', label: 'Available' },
  { id: 'sg', label: 'SG Region' },
  { id: 'evo', label: 'Evo Guns' },
  { id: 'grandmaster', label: 'Grandmaster' },
  { id: 'high-level', label: 'Lv. 65+' },
];

const BUDGET_OPTIONS: { id: BudgetFilter; label: string }[] = [
  { id: 'all', label: 'All Budgets' },
  { id: 'under-10k', label: 'Under Rs. 10k' },
  { id: '10k-25k', label: 'Rs. 10k – 25k' },
  { id: '25k-50k', label: 'Rs. 25k – 50k' },
  { id: 'over-50k', label: 'Rs. 50k+' },
];

const STATUS_DISPLAY: Record<AccountRecord['status'], { text: string; className: string }> = {
  available: { text: 'Available', className: 'text-emerald-600 dark:text-emerald-400' },
  reserved: { text: 'Reserved', className: 'text-amber-600 dark:text-amber-400' },
  sold: { text: 'Sold', className: 'text-rose-600 dark:text-rose-400' },
};

export function PublicStore({
  mode = 'home',
  accounts,
  loading,
  error,
  settings,
  user,
  onNavigate,
  onOrderCreated,
}: PublicStoreProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<CatalogFilter>('all');
  const [budgetFilter, setBudgetFilter] = useState<BudgetFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [selectedAccount, setSelectedAccount] = useState<AccountRecord | null>(null);
  const [dismissNotice, setDismissNotice] = useState(false);

  // Support direct shared account links: /?account=<id>
  useEffect(() => {
    if (accounts.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const sharedId = params.get('account');
    if (sharedId) {
      const match = accounts.find((acc) => acc.id === sharedId);
      if (match) setSelectedAccount(match);
    }
  }, [accounts]);

  const handleCloseModal = () => {
    setSelectedAccount(null);
    const url = new URL(window.location.href);
    if (url.searchParams.has('account')) {
      url.searchParams.delete('account');
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    }
  };

  const liveStats = useMemo(() => {
    const available = accounts.filter((a) => a.status === 'available').length;
    const sold = accounts.filter((a) => a.status === 'sold').length;
    const regions = new Set(accounts.map((a) => a.region)).size;
    return { available, sold, regions };
  }, [accounts]);

  const filteredAccounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = accounts.filter((acc) => {
      if (activeFilter === 'available' && acc.status !== 'available') return false;
      if (activeFilter === 'sg' && acc.region !== 'SG') return false;
      if (activeFilter === 'evo' && acc.evoCount < 1) return false;
      if (activeFilter === 'grandmaster' && acc.rank !== 'Grandmaster') return false;
      if (activeFilter === 'high-level' && acc.level < 65) return false;

      if (budgetFilter === 'under-10k' && acc.priceLkr >= 10000) return false;
      if (budgetFilter === '10k-25k' && (acc.priceLkr < 10000 || acc.priceLkr > 25000)) return false;
      if (budgetFilter === '25k-50k' && (acc.priceLkr < 25000 || acc.priceLkr > 50000)) return false;
      if (budgetFilter === 'over-50k' && acc.priceLkr <= 50000) return false;

      if (!q) return true;
      return (
        acc.title.toLowerCase().includes(q) ||
        acc.gameUid.toLowerCase().includes(q) ||
        acc.id.toLowerCase().includes(q) ||
        acc.region.toLowerCase().includes(q) ||
        acc.rank.toLowerCase().includes(q) ||
        acc.bindType.toLowerCase().includes(q) ||
        acc.evoHighlights.toLowerCase().includes(q) ||
        acc.bundlesHighlights.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return a.priceLkr - b.priceLkr;
      if (sortBy === 'price-desc') return b.priceLkr - a.priceLkr;
      if (sortBy === 'level-desc') return b.level - a.level;
      if (sortBy === 'newest') {
        return (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0);
      }
      const availScore = (s: AccountRecord['status']) =>
        s === 'available' ? 2 : s === 'reserved' ? 1 : 0;
      const diffAvail = availScore(b.status) - availScore(a.status);
      if (diffAvail !== 0) return diffAvail;
      if (b.featured !== a.featured) return b.featured ? 1 : -1;
      return (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0);
    });
  }, [accounts, activeFilter, budgetFilter, searchQuery, sortBy]);

  const generalWhatsAppUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hi ${settings.storeName}, I want to check available Free Fire accounts.`,
  );
  const safeWaChannel = settings.whatsappChannelUrl
    ? sanitizeHttpsUrl(settings.whatsappChannelUrl)
    : '';
  const safeYoutube = settings.youtubeUrl ? sanitizeHttpsUrl(settings.youtubeUrl) : '';

  const hasActiveFilters =
    searchQuery.trim() !== '' || activeFilter !== 'all' || budgetFilter !== 'all';

  return (
    <div className="flex flex-col min-h-[calc(100vh-4rem)]">
      {/* Optional slim announcement banner (<= 40px) */}
      {settings.announcement && !dismissNotice && (
        <div className="bg-sky-500/10 border-b border-sky-500/20 px-4 h-10 flex items-center justify-center relative">
          <p className="text-xs font-medium text-sky-800 dark:text-sky-200 truncate pr-8">
            {settings.announcement}
          </p>
          <button
            type="button"
            onClick={() => setDismissNotice(true)}
            aria-label="Dismiss announcement"
            className="absolute right-3 text-sky-700/80 hover:text-sky-950 dark:text-sky-300/80 dark:hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {mode === 'home' ? (
        /* Section 1: Flagship Hero + Full-Width Live Store Snapshot */
        <section className="relative border-b border-slate-200 dark:border-slate-800/80 overflow-hidden bg-slate-50 dark:bg-transparent">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(100,116,139,0.18)_1px,transparent_1px)] dark:bg-[radial-gradient(rgba(148,163,184,0.12)_1px,transparent_1px)] [background-size:28px_28px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_25%,#000_40%,transparent_100%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-1/4 w-[520px] h-[380px] rounded-full bg-sky-500/12 blur-[120px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 w-[340px] h-[220px] rounded-full bg-amber-500/8 dark:bg-amber-500/6 blur-[100px]"
          />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 lg:pt-20 pb-10 sm:pb-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-7 flex flex-col justify-center vinu-fade-up">
                <p className="text-xs font-medium text-sky-600 dark:text-sky-400 tracking-wide mb-3">
                  {settings.tagline} · {settings.sellerName}
                </p>
                <h1 className="font-display text-5xl sm:text-6xl lg:text-[4.5rem] font-extrabold text-slate-900 dark:text-white leading-[0.96] tracking-tight text-balance">
                  Trusted SG Region Free Fire Accounts
                </h1>
                <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl mt-5">
                  Hand-checked gaming IDs listed exclusively by {settings.sellerName}. Inspect screenshots, UID, Evo guns, and recovery bind details before ordering directly via WhatsApp.
                </p>

                <div className="flex flex-wrap items-center gap-3.5 mt-8">
                  <button
                    type="button"
                    onClick={() => onNavigate('accounts')}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Browse Accounts</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <a
                    href={generalWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 border border-slate-300 dark:border-slate-700 hover:border-emerald-500/70 bg-white dark:bg-transparent text-slate-900 dark:text-slate-100 hover:text-emerald-700 dark:hover:text-emerald-300 font-medium text-sm rounded-lg transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                    <span>{settings.whatsappDisplay}</span>
                  </a>
                </div>
              </div>

              {/* Animated Admin Logo Showcase with Centered WhatsApp Chat Trigger */}
              <div className="lg:col-span-5 flex items-center justify-center py-4 lg:py-0">
                <AdminLogoShowcase
                  storeName={settings.storeName}
                  sellerName={settings.sellerName}
                  whatsappNumber={settings.whatsappNumber}
                  whatsappDisplay={settings.whatsappDisplay}
                  size="hero"
                />
              </div>
            </div>

            {/* Live 4-Column Store Snapshot Strip (100% real Firestore data) */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 mt-12 pt-8 border-t border-slate-200 dark:border-slate-800/80">
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
                  {loading ? '—' : liveStats.available}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Available Now</p>
              </div>
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
                  {loading ? '—' : liveStats.sold}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Completed Sales</p>
              </div>
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
                  {loading ? '—' : liveStats.regions || 'SG'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {liveStats.regions === 1 ? 'Active Server Region' : 'Server Regions'}
                </p>
              </div>
              <div>
                <p className="inline-flex items-center gap-1.5 text-sm sm:text-base font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Verified Handover
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Full recovery transfer</p>
              </div>
            </div>

            {/* Quick Page Navigation Cards with Distinct Icons */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-8">
              <button
                type="button"
                onClick={() => onNavigate('accounts')}
                className="group text-left p-4 rounded-xl bg-white dark:bg-[#0F1623]/90 border border-slate-200 dark:border-slate-800 hover:border-sky-400/60 shadow-sm dark:shadow-none transition-all duration-200 hover:-translate-y-0.5 flex items-center gap-3.5 cursor-pointer"
              >
                <span className="w-10 h-10 rounded-lg bg-sky-500/12 border border-sky-500/25 flex items-center justify-center shrink-0">
                  <Gamepad2 className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-slate-900 dark:text-white group-hover:text-sky-600 dark:group-hover:text-sky-300 truncate">
                    Accounts
                  </span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    Live verified stock
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('payments')}
                className="group text-left p-4 rounded-xl bg-white dark:bg-[#0F1623]/90 border border-slate-200 dark:border-slate-800 hover:border-amber-400/60 shadow-sm dark:shadow-none transition-all duration-200 hover:-translate-y-0.5 flex items-center gap-3.5 cursor-pointer"
              >
                <span className="w-10 h-10 rounded-lg bg-amber-500/12 border border-amber-500/25 flex items-center justify-center shrink-0">
                  <Wallet className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-300 truncate">
                    Payments
                  </span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    Bank · EzCash · mCash
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="group text-left p-4 rounded-xl bg-white dark:bg-[#0F1623]/90 border border-slate-200 dark:border-slate-800 hover:border-indigo-400/60 shadow-sm dark:shadow-none transition-all duration-200 hover:-translate-y-0.5 flex items-center gap-3.5 cursor-pointer"
              >
                <span className="w-10 h-10 rounded-lg bg-indigo-500/12 border border-indigo-500/25 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-300 truncate">
                    About Us
                  </span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    Verification process
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="group text-left p-4 rounded-xl bg-white dark:bg-[#0F1623]/90 border border-slate-200 dark:border-slate-800 hover:border-emerald-400/60 shadow-sm dark:shadow-none transition-all duration-200 hover:-translate-y-0.5 flex items-center gap-3.5 cursor-pointer"
              >
                <span className="w-10 h-10 rounded-lg bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center shrink-0">
                  <Headphones className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-300 truncate">
                    Contact
                  </span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {settings.whatsappDisplay}
                  </span>
                </span>
              </button>
            </div>
          </div>
        </section>
      ) : (
        /* Dedicated Accounts Page Header */
        <section className="border-b border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0B101A]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-sky-500/12 border border-sky-500/25 flex items-center justify-center shrink-0 mt-0.5">
                <Gamepad2 className="w-6 h-6 text-sky-600 dark:text-sky-400" />
              </div>
              <div>
                <p className="text-xs font-medium text-sky-600 dark:text-sky-400 tracking-wide mb-1.5">
                  {settings.storeName} · Live Inventory
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  Free Fire Accounts
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 max-w-xl">
                  Filter verified listings by server region, rank, Evo gun count, or budget. Open any card to inspect full specs, UID, and showcase video.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-6 text-xs text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
              <span>
                <strong className="font-mono text-lg text-emerald-600 dark:text-emerald-400 font-semibold mr-1.5">
                  {loading ? '—' : liveStats.available}
                </strong>
                Available
              </span>
              <span>
                <strong className="font-mono text-lg text-slate-900 dark:text-white font-semibold mr-1.5">
                  {loading ? '—' : liveStats.sold}
                </strong>
                Sold
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Section 2: Pro Account Catalog */}
      <section id="catalog" className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-7">
          <div>
            <h2 className="font-display text-4xl sm:text-5xl font-bold text-slate-900 dark:text-white tracking-tight">
              Account Catalog
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {loading
                ? 'Loading live stock...'
                : `${filteredAccounts.length} of ${accounts.length} listings shown`}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search rank, evo, UID, code..."
                aria-label="Search accounts"
                className="w-full pl-9 pr-3.5 py-2.5 bg-white dark:bg-[#0F1623] border border-slate-300 dark:border-slate-800 focus:border-sky-500 rounded-lg text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
              />
            </div>

            <select
              value={budgetFilter}
              onChange={(e) => setBudgetFilter(e.target.value as BudgetFilter)}
              aria-label="Filter by budget"
              className="px-3.5 py-2.5 bg-white dark:bg-[#0F1623] border border-slate-300 dark:border-slate-800 focus:border-sky-500 rounded-lg text-sm text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
            >
              {BUDGET_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort accounts"
              className="px-3.5 py-2.5 bg-white dark:bg-[#0F1623] border border-slate-300 dark:border-slate-800 focus:border-sky-500 rounded-lg text-sm text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="featured">Sort: Featured</option>
              <option value="newest">Sort: Newest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="level-desc">Level: Highest</option>
            </select>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div
            role="tablist"
            aria-label="Filter accounts"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-[#0F1623] border border-slate-300/70 dark:border-slate-800/80 rounded-xl"
          >
            {FILTER_TABS.map((tab) => {
              const active = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setActiveFilter(tab.id)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveFilter('all');
                setBudgetFilter('all');
              }}
              className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:text-sky-500 dark:hover:text-sky-300 cursor-pointer whitespace-nowrap"
            >
              Reset all filters
            </button>
          )}
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-[#0F1623] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[16/10] bg-slate-200 dark:bg-slate-800/60" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-1/2 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-5 w-4/5 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-4 w-1/3 bg-slate-200 dark:bg-slate-800 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredAccounts.length === 0 ? (
          <div className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-[#0F1623] py-16 px-6 text-center space-y-4">
            <h3 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
              {accounts.length === 0 ? 'New stock dropping soon' : 'No matching accounts'}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
              {accounts.length === 0
                ? `${settings.sellerName} has not listed accounts in the store yet. Message us on WhatsApp or join our update channel to catch new SG Region drops first.`
                : 'Try clearing your search term, changing the budget range, or picking another filter.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {accounts.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveFilter('all');
                    setBudgetFilter('all');
                  }}
                  className="px-4 py-2.5 border border-slate-300 dark:border-slate-700 hover:border-slate-500 text-slate-700 dark:text-slate-200 text-sm font-medium rounded-lg transition-colors cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
              <a
                href={generalWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Ask on WhatsApp
              </a>
              {safeWaChannel && (
                <a
                  href={safeWaChannel}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 border border-slate-300 dark:border-slate-700 hover:border-emerald-500/60 text-slate-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-300 font-medium text-sm rounded-lg transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  Join Stock Channel
                </a>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAccounts.map((account) => {
              const statusMeta = STATUS_DISPLAY[account.status];
              const hasDiscount =
                typeof account.originalPriceLkr === 'number' &&
                account.originalPriceLkr > account.priceLkr;
              const hasVideo = Boolean(account.videoUrl && sanitizeHttpsUrl(account.videoUrl));
              const shortCode = account.id.slice(0, 6).toUpperCase();

              return (
                <article
                  key={account.id}
                  className="group bg-white dark:bg-[#0F1623] border border-slate-200 dark:border-slate-800 hover:border-sky-400/60 shadow-sm hover:shadow-lg dark:shadow-none dark:hover:shadow-sky-950/30 rounded-xl overflow-hidden flex flex-col transition-all duration-200 ease-out hover:-translate-y-1"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedAccount(account)}
                    className="text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-400"
                  >
                    <AccountCover
                      imageUrl={account.imageUrl}
                      title={account.title}
                      coverTheme={account.coverTheme}
                      region={account.region}
                      level={account.level}
                      rank={account.rank}
                      evoCount={account.evoCount}
                    />
                  </button>

                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
                      <span className="truncate font-mono">
                        #{shortCode} · {account.region} · Lv.{account.level}
                      </span>
                      <span className={`font-medium shrink-0 ${statusMeta.className}`}>
                        {statusMeta.text}
                      </span>
                    </div>

                    <h3 className="text-base font-semibold text-slate-900 dark:text-white leading-snug line-clamp-2 min-h-[2.75rem]">
                      <button
                        type="button"
                        onClick={() => setSelectedAccount(account)}
                        className="text-left hover:text-sky-600 dark:hover:text-sky-300 transition-colors cursor-pointer"
                      >
                        {account.title}
                      </button>
                    </h3>

                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mt-2 tabular-nums">
                      <span className="truncate">
                        {account.bindType} · {account.evoCount} Evo · {formatNumber(account.likes)} likes
                      </span>
                      <div className="flex items-center gap-2.5 shrink-0">
                        {account.galleryUrls.length > 0 && (
                          <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                            <Images className="w-3 h-3" aria-hidden="true" />
                            {account.galleryUrls.length + (account.imageUrl ? 1 : 0)}
                          </span>
                        )}
                        {hasVideo && (
                          <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400">
                            <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                            Video
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-auto pt-4 flex items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800/80">
                      <div className="min-w-0">
                        <span className="font-mono text-lg font-semibold text-amber-600 dark:text-amber-400 tabular-nums whitespace-nowrap block">
                          {formatLkr(account.priceLkr)}
                        </span>
                        {hasDiscount && (
                          <span className="font-mono text-xs text-slate-400 dark:text-slate-500 line-through tabular-nums block">
                            {formatLkr(account.originalPriceLkr!)}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedAccount(account)}
                        className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          account.status === 'sold'
                            ? 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200'
                            : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                        }`}
                      >
                        {account.status === 'sold' ? 'View Details' : 'View & Buy'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {mode === 'home' && (
        /* Section 3: Buying Guide, Payments & Official Channels */
        <section
          id="how-to-buy"
          className="border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0B101A]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <h2 className="font-display text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
                  How Buying Works
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-lg">
                  Simple, transparent direct handover managed personally by {settings.sellerName}.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-5 text-sm font-semibold">
                <button
                  type="button"
                  onClick={() => onNavigate('payments')}
                  className="inline-flex items-center gap-1.5 text-sky-600 dark:text-sky-400 hover:text-sky-500 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>Payment Methods</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('how-to-buy')}
                  className="text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  Full Guide &amp; FAQ
                </button>
                {safeYoutube && (
                  <a
                    href={safeYoutube}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
                  >
                    <Play className="w-4 h-4" />
                    YouTube Reviews
                  </a>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-12 pt-8 border-t border-slate-200 dark:border-slate-800/80">
              <div>
                <p className="font-mono text-xs text-sky-600 dark:text-sky-400 mb-2">01</p>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                  Inspect &amp; Pick Account
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Check screenshots, showcase video, UID, server region, login bind, Evo guns, and vault highlights before deciding.
                </p>
              </div>

              <div>
                <p className="font-mono text-xs text-sky-600 dark:text-sky-400 mb-2">02</p>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                  Confirm Availability
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Tap Quick Buy to send the account code straight to {settings.whatsappDisplay} and confirm live stock before paying.
                </p>
              </div>

              <div>
                <p className="font-mono text-xs text-sky-600 dark:text-sky-400 mb-2">03</p>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                  Safe Payment &amp; Transfer
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Pay via Bank Transfer, EzCash, mCash, or Direct Meet. Recovery email, phone number, and password are updated live with you.
                </p>
              </div>
            </div>

            <div className="pt-8 border-t border-slate-200 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span>Accepted payments: Bank Transfer · EzCash · mCash · Direct Meet</span>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-500 font-medium cursor-pointer"
              >
                Official Contact · {settings.whatsappDisplay}
              </button>
            </div>
          </div>
        </section>
      )}

      {selectedAccount && (
        <AccountDetailModal
          account={selectedAccount}
          settings={settings}
          user={user}
          onClose={handleCloseModal}
          onOrderCreated={(order) => {
            onOrderCreated(order);
          }}
        />
      )}
    </div>
  );
}
