import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Maximize2,
  MessageCircle,
  Play,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  PAYMENT_METHODS,
  type AccountRecord,
  type OrderRecord,
  type PaymentMethod,
  type StoreSettings,
} from '../lib/types';
import {
  buildAccountInquiryMessage,
  buildOrderConfirmMessage,
  buildWhatsAppUrl,
  extractErrorMessage,
  formatLkr,
  formatNumber,
  sanitizeHttpsUrl,
  sanitizeMediaSource,
} from '../lib/format';
import { createPurchaseOrder } from '../lib/storeService';
import { signInWithGoogle } from '../lib/firebase';
import { useResolvedMediaList } from '../hooks/useResolvedMedia';
import { AccountCover } from './AccountCover';

interface AccountDetailModalProps {
  account: AccountRecord;
  settings: StoreSettings;
  user: User | null;
  onClose: () => void;
  onOrderCreated: (order: OrderRecord) => void;
}

const STATUS_LABELS: Record<AccountRecord['status'], { label: string; className: string }> = {
  available: { label: 'Available', className: 'text-emerald-600 dark:text-emerald-400' },
  reserved: { label: 'Reserved', className: 'text-amber-600 dark:text-amber-400' },
  sold: { label: 'Sold', className: 'text-rose-600 dark:text-rose-400' },
};

export function AccountDetailModal({
  account,
  settings,
  user,
  onClose,
  onOrderCreated,
}: AccountDetailModalProps) {
  const mediaSources = useMemo(() => {
    const raw = [account.imageUrl, ...account.galleryUrls]
      .map((url) => sanitizeMediaSource(url))
      .filter(Boolean);
    return Array.from(new Set(raw));
  }, [account.galleryUrls, account.imageUrl]);

  const resolvedMedia = useResolvedMediaList(mediaSources);
  const safeVideoUrl = account.videoUrl ? sanitizeHttpsUrl(account.videoUrl) : '';
  const hasDiscount =
    typeof account.originalPriceLkr === 'number' &&
    account.originalPriceLkr > account.priceLkr;

  const [activeSlide, setActiveSlide] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [buyerName, setBuyerName] = useState(user?.displayName ?? '');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Bank Transfer');
  const [buyerNote, setBuyerNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [copiedUid, setCopiedUid] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxOpen) {
          setLightboxOpen(false);
        } else {
          onClose();
        }
      } else if (e.key === 'ArrowRight' && mediaSources.length > 1) {
        setActiveSlide((prev) => (prev + 1) % mediaSources.length);
      } else if (e.key === 'ArrowLeft' && mediaSources.length > 1) {
        setActiveSlide((prev) => (prev - 1 + mediaSources.length) % mediaSources.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, mediaSources.length, onClose]);

  const statusMeta = STATUS_LABELS[account.status];
  const canBuy = account.status !== 'sold';
  const safeIndex = mediaSources.length > 0 ? activeSlide % mediaSources.length : 0;
  const activeItem = resolvedMedia[safeIndex];
  const currentSource = activeItem?.source ?? '';
  const currentResolvedUrl = activeItem?.resolvedUrl ?? '';
  const shortCode = account.id.slice(0, 6).toUpperCase();
  const directWhatsAppUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    buildAccountInquiryMessage(account),
  );

  const handleCopyUid = () => {
    if (!account.gameUid) return;
    void navigator.clipboard.writeText(account.gameUid);
    setCopiedUid(true);
    setTimeout(() => setCopiedUid(false), 1800);
  };

  const handleShareLink = () => {
    const shareUrl = `${window.location.origin}/?account=${encodeURIComponent(account.id)}`;
    void navigator.clipboard.writeText(shareUrl);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 1800);
  };

  const handleSignIn = async () => {
    setError('');
    setSigningIn(true);
    try {
      const signedInUser = await signInWithGoogle();
      if (!buyerName && signedInUser?.displayName) {
        setBuyerName(signedInUser.displayName);
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!user) {
      setError('Please sign in with Google first to submit a tracked order, or buy directly on WhatsApp.');
      return;
    }
    setSubmitting(true);
    try {
      const order = await createPurchaseOrder({
        account,
        buyerName,
        buyerPhone,
        paymentMethod,
        buyerNote,
      });
      setConfirmedOrder(order);
      onOrderCreated(order);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-5xl bg-white dark:bg-[#0F1623] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col shadow-2xl">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0">
            <span className="font-mono text-slate-700 dark:text-slate-300">#{shortCode}</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">{account.region} Server</span>
            <span aria-hidden="true">·</span>
            <span className={`font-medium whitespace-nowrap ${statusMeta.className}`}>
              {statusMeta.label}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleShareLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 text-slate-700 dark:text-slate-200 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              {copiedShare ? (
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Share2 className="w-3.5 h-3.5" />
              )}
              <span>{copiedShare ? 'Link Copied' : 'Share'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close account details"
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto flex-1">
          {confirmedOrder ? (
            <div className="max-w-lg mx-auto px-6 py-12 text-center">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 dark:text-emerald-400 mx-auto mb-4" />
              <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white mb-2">
                Order Request Submitted
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-6 leading-relaxed">
                Your request for <span className="text-slate-900 dark:text-slate-100 font-medium">{confirmedOrder.accountTitle}</span> has been recorded. Send the confirmation message on WhatsApp to finalize payment and receive your login details.
              </p>

              <div className="bg-slate-50 dark:bg-[#080B12] border border-slate-200 dark:border-slate-800 rounded-xl p-5 text-left space-y-3 mb-7 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Order Reference</span>
                  <span className="font-mono text-slate-900 dark:text-white text-xs sm:text-sm truncate max-w-[200px]">
                    {confirmedOrder.id}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Amount</span>
                  <span className="font-mono font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                    {formatLkr(confirmedOrder.accountPriceLkr)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Payment Method</span>
                  <span className="text-slate-900 dark:text-slate-100">{confirmedOrder.paymentMethod}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Contact Number</span>
                  <span className="font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                    {confirmedOrder.buyerPhone}
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <a
                  href={buildWhatsAppUrl(
                    settings.whatsappNumber,
                    buildOrderConfirmMessage(confirmedOrder),
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  Confirm via WhatsApp
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-3 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 font-medium text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  Back to Catalog
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left Column: Gallery & Details */}
              <div className="lg:col-span-7 p-5 sm:p-6 space-y-6 lg:border-r border-slate-200 dark:border-slate-800">
                <div className="space-y-3">
                  <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#080B12]">
                    <AccountCover
                      imageUrl={currentSource}
                      title={account.title}
                      coverTheme={account.coverTheme}
                      region={account.region}
                      level={account.level}
                      rank={account.rank}
                      evoCount={account.evoCount}
                      aspectClass="aspect-[16/10]"
                    />

                    {mediaSources.length > 0 && currentResolvedUrl && (
                      <div className="absolute top-3 right-3 flex items-center gap-2">
                        {mediaSources.length > 1 && (
                          <span className="px-2 py-1 rounded-md bg-black/75 text-white text-[11px] font-mono tabular-nums">
                            {safeIndex + 1} / {mediaSources.length}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setLightboxOpen(true)}
                          aria-label="View screenshot full screen"
                          className="w-8 h-8 rounded-md bg-black/75 hover:bg-black/90 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Maximize2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    {mediaSources.length > 1 && (
                      <div className="absolute inset-x-3 top-1/2 -translate-y-1/2 flex justify-between pointer-events-none">
                        <button
                          type="button"
                          onClick={() =>
                            setActiveSlide((prev) => (prev - 1 + mediaSources.length) % mediaSources.length)
                          }
                          aria-label="Previous screenshot"
                          className="pointer-events-auto w-9 h-9 rounded-full bg-black/70 hover:bg-black/90 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveSlide((prev) => (prev + 1) % mediaSources.length)}
                          aria-label="Next screenshot"
                          className="pointer-events-auto w-9 h-9 rounded-full bg-black/70 hover:bg-black/90 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {resolvedMedia.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {resolvedMedia.map((item, idx) => (
                        <button
                          key={item.source + idx}
                          type="button"
                          onClick={() => setActiveSlide(idx)}
                          className={`relative w-20 h-14 rounded-lg overflow-hidden shrink-0 border transition-all cursor-pointer bg-slate-900 ${
                            idx === safeIndex
                              ? 'border-sky-500 dark:border-sky-400 ring-2 ring-sky-400/30'
                              : 'border-slate-200 dark:border-slate-800 opacity-70 hover:opacity-100'
                          }`}
                        >
                          {item.loading ? (
                            <div className="w-full h-full bg-slate-800 animate-pulse" />
                          ) : item.resolvedUrl ? (
                            <img
                              src={item.resolvedUrl}
                              alt={`${account.title} preview ${idx + 1}`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-slate-900" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}

                  {safeVideoUrl && (
                    <a
                      href={safeVideoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-50 dark:bg-[#080B12] border border-slate-300 dark:border-slate-700 hover:border-sky-500/70 dark:hover:border-sky-400/70 text-slate-800 dark:text-slate-100 hover:text-sky-600 dark:hover:text-sky-300 text-xs font-semibold rounded-lg transition-colors"
                    >
                      <Play className="w-3.5 h-3.5 text-sky-500 dark:text-sky-400 fill-sky-500 dark:fill-sky-400" aria-hidden="true" />
                      <span>Watch Account Showcase Video</span>
                    </a>
                  )}
                </div>

                {/* Spec Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 py-4 border-y border-slate-200 dark:border-slate-800">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Level</p>
                    <p className="font-mono text-base font-medium text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {account.level}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Likes</p>
                    <p className="font-mono text-base font-medium text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {formatNumber(account.likes)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Rank</p>
                    <p className="text-sm font-medium text-slate-900 dark:text-white mt-0.5">{account.rank}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Login Bind</p>
                    <p className="text-sm font-medium text-slate-900 dark:text-white mt-0.5">{account.bindType}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Evo Guns</p>
                    <p className="font-mono text-base font-medium text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {account.evoCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Game UID</p>
                    {account.gameUid ? (
                      <button
                        type="button"
                        onClick={handleCopyUid}
                        className="inline-flex items-center gap-1.5 font-mono text-sm font-medium text-sky-600 dark:text-sky-400 hover:text-sky-500 dark:hover:text-sky-300 mt-0.5 cursor-pointer tabular-nums"
                      >
                        <span>{account.gameUid}</span>
                        {copiedUid ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    ) : (
                      <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Shared on WhatsApp</p>
                    )}
                  </div>
                </div>

                {(account.evoHighlights || account.bundlesHighlights || account.description) && (
                  <div className="space-y-4 text-sm">
                    {account.evoHighlights && (
                      <div>
                        <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Evo Guns</h3>
                        <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                          {account.evoHighlights}
                        </p>
                      </div>
                    )}
                    {account.bundlesHighlights && (
                      <div>
                        <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Rare Bundles &amp; Vault</h3>
                        <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                          {account.bundlesHighlights}
                        </p>
                      </div>
                    )}
                    {account.description && (
                      <div>
                        <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Seller Notes</h3>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-line">
                          {account.description}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right Column: Contiguous Purchase Module */}
              <div className="lg:col-span-5 p-5 sm:p-6 flex flex-col gap-5">
                <div>
                  <h2
                    id="account-detail-title"
                    className="font-display text-3xl font-bold text-slate-900 dark:text-white leading-tight text-balance"
                  >
                    {account.title}
                  </h2>
                  <div className="flex flex-wrap items-baseline gap-3 mt-2">
                    <p className="font-mono text-2xl font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                      {formatLkr(account.priceLkr)}
                    </p>
                    {hasDiscount && (
                      <>
                        <p className="font-mono text-sm text-slate-400 dark:text-slate-500 line-through tabular-nums">
                          {formatLkr(account.originalPriceLkr!)}
                        </p>
                        <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                          Save {formatLkr(account.originalPriceLkr! - account.priceLkr)}
                        </p>
                      </>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                    {settings.paymentInfo}
                  </p>
                </div>

                {!canBuy ? (
                  <div className="py-8 border-t border-slate-200 dark:border-slate-800 space-y-4">
                    <p className="text-sm text-rose-600 dark:text-rose-400 font-medium">
                      This account has already been sold.
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Looking for a similar SG Region account? Message {settings.sellerName} directly on WhatsApp.
                    </p>
                    <a
                      href={buildWhatsAppUrl(
                        settings.whatsappNumber,
                        `Hi ${settings.storeName}, I saw "${account.title}" was sold. Do you have a similar account available?`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Ask for Similar Account
                    </a>
                  </div>
                ) : (
                  <div className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-4">
                    <a
                      href={directWhatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Quick Buy on WhatsApp ({settings.whatsappDisplay})
                    </a>

                    <div className="relative flex items-center py-1">
                      <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                      <span className="px-3 text-xs text-slate-500">or place a tracked order</span>
                      <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                    </div>

                    {!user ? (
                      <div className="space-y-3 bg-slate-50 dark:bg-[#080B12] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          Sign in with Google to submit a tracked order and check status anytime in <span className="text-slate-900 dark:text-white font-medium">My Orders</span>.
                        </p>
                        <button
                          type="button"
                          onClick={handleSignIn}
                          disabled={signingIn}
                          className="w-full px-4 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {signingIn ? 'Signing in...' : 'Sign in with Google to Order'}
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleSubmit} className="space-y-3.5">
                        <div>
                          <label htmlFor="buyer-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                            Your Name
                          </label>
                          <input
                            id="buyer-name"
                            type="text"
                            required
                            minLength={2}
                            maxLength={80}
                            value={buyerName}
                            onChange={(e) => setBuyerName(e.target.value)}
                            placeholder="Kamal Perera"
                            className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#080B12] border border-slate-300 dark:border-slate-700 focus:border-sky-500 dark:focus:border-sky-400 rounded-lg text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label htmlFor="buyer-phone" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                            WhatsApp / Phone Number
                          </label>
                          <input
                            id="buyer-phone"
                            type="tel"
                            required
                            minLength={7}
                            maxLength={20}
                            value={buyerPhone}
                            onChange={(e) => setBuyerPhone(e.target.value)}
                            placeholder="07X XXX XXXX"
                            className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#080B12] border border-slate-300 dark:border-slate-700 focus:border-sky-500 dark:focus:border-sky-400 rounded-lg text-sm text-slate-900 dark:text-white font-mono placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label htmlFor="payment-method" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                            Payment Method
                          </label>
                          <select
                            id="payment-method"
                            value={paymentMethod}
                            onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                            className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#080B12] border border-slate-300 dark:border-slate-700 focus:border-sky-500 dark:focus:border-sky-400 rounded-lg text-sm text-slate-900 dark:text-white focus:outline-none"
                          >
                            {PAYMENT_METHODS.map((method) => (
                              <option key={method} value={method}>
                                {method}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label htmlFor="buyer-note" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                            Note (Optional)
                          </label>
                          <textarea
                            id="buyer-note"
                            rows={2}
                            maxLength={400}
                            value={buyerNote}
                            onChange={(e) => setBuyerNote(e.target.value)}
                            placeholder="Preferred handover time or questions..."
                            className="w-full px-3.5 py-2 bg-slate-50 dark:bg-[#080B12] border border-slate-300 dark:border-slate-700 focus:border-sky-500 dark:focus:border-sky-400 rounded-lg text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none resize-none"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={submitting}
                          className="w-full px-4 py-3 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {submitting
                            ? 'Submitting Order...'
                            : `Place Buy Order · ${formatLkr(account.priceLkr)}`}
                        </button>
                      </form>
                    )}

                    {error && (
                      <p className="text-xs text-rose-600 dark:text-rose-400 leading-relaxed" role="alert">
                        {error}
                      </p>
                    )}

                    <div className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400 pt-1">
                      <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        Direct handover by {settings.sellerName}. Recovery email and password transfer verified before deal completion.
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Fullscreen Lightbox for Inspecting Screenshots */}
      {lightboxOpen && currentResolvedUrl && (
        <div
          className="fixed inset-0 z-[60] bg-black/95 flex flex-col items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxOpen(false);
          }}
        >
          <div className="w-full max-w-6xl flex items-center justify-between gap-4 pb-3">
            <span className="text-xs font-mono text-slate-300 tabular-nums">
              Screenshot {safeIndex + 1} of {mediaSources.length}
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close full-screen screenshot"
              className="w-10 h-10 rounded-lg bg-slate-900/90 hover:bg-slate-800 text-white inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="relative max-w-6xl w-full flex-1 flex items-center justify-center min-h-0">
            <img
              src={currentResolvedUrl}
              alt={`${account.title} full-screen screenshot ${safeIndex + 1}`}
              referrerPolicy="no-referrer"
              className="max-w-full max-h-[82vh] object-contain rounded-lg"
            />
            {mediaSources.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveSlide((prev) => (prev - 1 + mediaSources.length) % mediaSources.length)
                  }
                  aria-label="Previous screenshot"
                  className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/75 hover:bg-black text-white inline-flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSlide((prev) => (prev + 1) % mediaSources.length)}
                  aria-label="Next screenshot"
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/75 hover:bg-black text-white inline-flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
