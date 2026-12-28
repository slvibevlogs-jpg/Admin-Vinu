import { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  Copy,
  Handshake,
  MessageCircle,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Wallet,
} from 'lucide-react';
import type { AppRoute, StoreSettings } from '../lib/types';
import { buildWhatsAppUrl } from '../lib/format';

interface PaymentsPageProps {
  settings: StoreSettings;
  onNavigate: (route: AppRoute) => void;
}

const BANK_ACCOUNT = {
  bankName: 'Commercial Bank',
  accountNumber: '8031922179',
  accountHolder: 'MR HMPGK',
};

const EZCASH_ACCOUNT = {
  serviceName: 'EzCash',
  displayNumber: '076 731 7481',
  rawNumber: '0767317481',
};

const PAYMENT_STEPS = [
  {
    num: '01',
    title: 'Select Account',
    text: 'Pick an available Free Fire account and note its code or share link.',
  },
  {
    num: '02',
    title: 'Confirm on WhatsApp',
    text: 'Message our official WhatsApp first to confirm the account is still available.',
  },
  {
    num: '03',
    title: 'Transfer & Send Slip',
    text: 'Pay the exact LKR amount using Commercial Bank or EzCash and share your slip in chat.',
  },
  {
    num: '04',
    title: 'Receive Full Access',
    text: 'Once payment is verified, login and recovery transfer are completed live with you.',
  },
];

export function PaymentsPage({ settings, onNavigate }: PaymentsPageProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const waHref = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hi ${settings.storeName}, I want to confirm availability and send my payment slip.`,
  );

  const handleCopy = (key: string, value: string) => {
    void navigator.clipboard.writeText(value);
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((current) => (current === key ? null : current));
    }, 1800);
  };

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-12">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl space-y-4">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </span>
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 tracking-wide uppercase">
              Official Payment Accounts
            </p>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 dark:text-white leading-[0.98]">
            Payment Details
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Transfer directly to our verified Commercial Bank account or EzCash number below. Tap any copy button to copy details accurately with zero typing mistakes.
          </p>
        </div>

        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Send Payment Slip</span>
        </a>
      </div>

      {/* Primary Verified Payment Accounts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Commercial Bank Card */}
        <article className="relative overflow-hidden bg-white dark:bg-[#0F1623] border border-sky-200 dark:border-sky-500/30 rounded-2xl shadow-sm dark:shadow-none flex flex-col">
          <div className="h-1.5 w-full bg-gradient-to-r from-sky-500 via-blue-600 to-sky-400" />
          <div className="p-6 sm:p-7 flex-1 flex flex-col gap-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <span className="w-12 h-12 rounded-xl bg-sky-500/12 border border-sky-500/25 flex items-center justify-center shrink-0">
                  <Building2 className="w-6 h-6 text-sky-600 dark:text-sky-400" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                    Bank Transfer / CDM
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white leading-tight">
                    {BANK_ACCOUNT.bankName}
                  </h2>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 shrink-0 pt-1">
                <ShieldCheck className="w-4 h-4" />
                Verified
              </span>
            </div>

            <div className="space-y-3.5">
              {/* Account Number */}
              <div className="bg-slate-50 dark:bg-[#080B12] border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Account Number
                  </p>
                  <p className="font-mono text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-wider tabular-nums mt-0.5 select-all">
                    {BANK_ACCOUNT.accountNumber}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('bank-no', BANK_ACCOUNT.accountNumber)}
                  aria-label="Copy Commercial Bank account number"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  {copiedKey === 'bank-no' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>

              {/* Account Holder Name */}
              <div className="bg-slate-50 dark:bg-[#080B12] border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Account Holder Name
                  </p>
                  <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-wide mt-0.5 truncate select-all">
                    {BANK_ACCOUNT.accountHolder}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('bank-name', BANK_ACCOUNT.accountHolder)}
                  aria-label="Copy account holder name"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:border-sky-500 dark:hover:border-sky-400 text-slate-700 dark:text-slate-200 font-medium text-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  {copiedKey === 'bank-name' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="mt-auto pt-3 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span>Online banking, mobile app &amp; CDM deposit supported</span>
              <span className="font-mono font-medium text-slate-700 dark:text-slate-300 shrink-0">LKR</span>
            </div>
          </div>
        </article>

        {/* EzCash Card */}
        <article className="relative overflow-hidden bg-white dark:bg-[#0F1623] border border-amber-200 dark:border-amber-500/30 rounded-2xl shadow-sm dark:shadow-none flex flex-col">
          <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 via-orange-500 to-amber-400" />
          <div className="p-6 sm:p-7 flex-1 flex flex-col gap-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <span className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
                  <Smartphone className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                    Mobile Wallet
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white leading-tight">
                    {EZCASH_ACCOUNT.serviceName}
                  </h2>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 shrink-0 pt-1">
                <ShieldCheck className="w-4 h-4" />
                Instant
              </span>
            </div>

            <div className="space-y-3.5">
              {/* EzCash Number */}
              <div className="bg-slate-50 dark:bg-[#080B12] border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    EzCash Number
                  </p>
                  <p className="font-mono text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-wider tabular-nums mt-0.5 select-all">
                    {EZCASH_ACCOUNT.displayNumber}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('ezcash-no', EZCASH_ACCOUNT.rawNumber)}
                  aria-label="Copy EzCash number"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  {copiedKey === 'ezcash-no' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>

              {/* Payment Note */}
              <div className="bg-slate-50 dark:bg-[#080B12] border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3.5">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Payment Confirmation
                </p>
                <p className="text-sm text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">
                  After sending via EzCash, take a screenshot of the confirmation message and send it to our official WhatsApp (<span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">{settings.whatsappDisplay}</span>).
                </p>
              </div>
            </div>

            <div className="mt-auto pt-3 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span>Fast mobile transfer for immediate reservation</span>
              <span className="font-mono font-medium text-slate-700 dark:text-slate-300 shrink-0">LKR</span>
            </div>
          </div>
        </article>
      </section>

      {/* Direct Meet Banner */}
      <section className="bg-white dark:bg-[#0F1623] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-sm dark:shadow-none">
        <div className="flex items-start gap-4">
          <span className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center shrink-0 mt-0.5">
            <Handshake className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </span>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Direct Meet Handover Also Available
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
              Prefer paying face-to-face? Contact {settings.sellerName} on WhatsApp to arrange an in-person account check and handover.
            </p>
          </div>
        </div>
        <a
          href={buildWhatsAppUrl(
            settings.whatsappNumber,
            `Hi ${settings.storeName}, I would like to arrange a Direct Meet payment.`,
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-emerald-500/40 hover:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-semibold text-xs rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Arrange on WhatsApp</span>
        </a>
      </section>

      {/* Safety Alert */}
      <section className="bg-amber-50 dark:bg-[#0F1623] border border-amber-300 dark:border-amber-500/30 rounded-2xl p-5 sm:p-6 flex items-start gap-3.5">
        <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Important Safety Notice
          </h2>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            Never transfer money to any account number or wallet other than the verified details shown on this page (<span className="font-mono font-semibold">Commercial Bank 8031922179</span> or <span className="font-mono font-semibold">EzCash 0767317481</span>). Always confirm stock first on our official WhatsApp line <span className="font-mono font-semibold text-slate-900 dark:text-white">{settings.whatsappDisplay}</span>.
          </p>
        </div>
      </section>

      {/* Optional Admin Custom Note */}
      {settings.paymentInfo && (
        <section className="bg-white dark:bg-[#0F1623] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-2 shadow-sm dark:shadow-none">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Handover Note
          </h2>
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
            {settings.paymentInfo}
          </p>
        </section>
      )}

      {/* 4-step payment flow */}
      <section className="pt-8 border-t border-slate-200 dark:border-slate-800/80 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
            Payment Confirmation Flow
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('accounts')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
          >
            <span>Browse Accounts</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {PAYMENT_STEPS.map((step) => (
            <div key={step.num} className="space-y-2">
              <p className="font-mono text-xs text-sky-600 dark:text-sky-400">{step.num}</p>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">{step.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{step.text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
