import { useState } from 'react';
import { ArrowRight, BookOpen, ChevronDown, MessageCircle, ShieldCheck } from 'lucide-react';
import type { AppRoute, StoreSettings } from '../lib/types';
import { buildWhatsAppUrl } from '../lib/format';

interface HowToBuyPageProps {
  settings: StoreSettings;
  onNavigate: (route: AppRoute) => void;
}

const STEPS = [
  {
    num: '01',
    title: 'Pick Your Free Fire Account',
    body: 'Browse our live Accounts page and filter by budget, region (SG, IND, etc.), rank, or Evo guns. Open any listing to check UID, screenshots, bind type, and showcase video.',
  },
  {
    num: '02',
    title: 'Confirm Stock & Reserve',
    body: 'Tap Quick Buy on WhatsApp or place a tracked order with your Google account. We verify live availability and reserve the account exclusively for you.',
  },
  {
    num: '03',
    title: 'Complete Payment',
    body: 'Pay safely in LKR via Bank Transfer, EzCash, mCash, or Direct Meet (as confirmed over WhatsApp). Share your payment slip directly inside the chat.',
  },
  {
    num: '04',
    title: 'Secure Login & Recovery Handover',
    body: 'Once payment is confirmed, we transfer the account login and assist you live while changing the recovery email, phone number, and password to yours.',
  },
];

const PAYMENT_METHODS = [
  {
    title: 'Bank Transfer / Deposit',
    detail: 'Online banking or CDM deposit to our verified local bank account shared via official WhatsApp.',
  },
  {
    title: 'EzCash & mCash',
    detail: 'Fast mobile wallet transfers supported for instant reservation and quick account delivery.',
  },
  {
    title: 'Direct Meet',
    detail: 'In-person verification and handover available where arranged directly with our admin.',
  },
];

const FAQS = [
  {
    q: 'Are accounts checked before they are listed?',
    a: 'Yes. Every listing is posted exclusively by our admin after confirming level, rank, Evo gun highlights, bundles, and login bind type.',
  },
  {
    q: 'How do I know the official WhatsApp number?',
    a: 'Always message only the official number shown on this website. Never transfer money to unknown numbers claiming to represent Vinu Store.',
  },
  {
    q: 'Does the website store my bank or card details?',
    a: 'No. This website never asks for or stores debit/credit card numbers or banking passwords. Payments are handled directly after confirming on WhatsApp.',
  },
  {
    q: 'Can I track my order on the website?',
    a: 'Yes. When you submit a buy request using your Google account, you can view live status updates (Pending, Contacted, Completed) under My Orders.',
  },
  {
    q: 'What happens if someone buys the account before me?',
    a: 'Once a buyer confirms and pays, the admin marks the account as Reserved or Sold. If an account is taken before your payment is confirmed, we never accept payment for it.',
  },
];

export function HowToBuyPage({ settings, onNavigate }: HowToBuyPageProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const waHref = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hi ${settings.storeName}, I have a question about buying and payment methods.`,
  );

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-16">
      {/* Header */}
      <div className="max-w-2xl space-y-4">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          </span>
          <p className="text-xs font-medium text-amber-600 dark:text-amber-400 tracking-wide">Buying Guide</p>
        </div>
        <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 dark:text-white leading-[0.98]">
          How to Buy Safely
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          Clear, step-by-step instructions from selecting your account to completing full recovery transfer with {settings.sellerName}.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('accounts')}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer"
          >
            <span>Browse Accounts</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 border border-slate-300 dark:border-slate-700 hover:border-emerald-500/60 dark:hover:border-emerald-400/60 text-slate-800 dark:text-slate-100 hover:text-emerald-700 dark:hover:text-emerald-300 font-medium text-sm rounded-lg transition-colors"
          >
            <MessageCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Ask on WhatsApp</span>
          </a>
        </div>
      </div>

      {/* 4 Steps */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pt-10 border-t border-slate-200 dark:border-slate-800/80">
        {STEPS.map((step) => (
          <div key={step.num} className="space-y-2.5">
            <p className="font-mono text-xs text-sky-600 dark:text-sky-400">{step.num}</p>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{step.title}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{step.body}</p>
          </div>
        ))}
      </section>

      {/* Payment Methods & Live Instructions */}
      <section className="bg-white dark:bg-[#0F1623] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm dark:shadow-none">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Accepted Payment Methods</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Official WhatsApp for payment confirmation: <span className="font-mono text-emerald-600 dark:text-emerald-400">{settings.whatsappDisplay}</span>
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="w-4 h-4" />
            No cards stored on site
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-slate-200 dark:border-slate-800/80">
          {PAYMENT_METHODS.map((m) => (
            <div key={m.title} className="space-y-1.5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{m.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{m.detail}</p>
            </div>
          ))}
        </div>

        {settings.paymentInfo && (
          <div className="pt-5 border-t border-slate-200 dark:border-slate-800/80">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Store Handover Note</p>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-line">
              {settings.paymentInfo}
            </p>
          </div>
        )}
      </section>

      {/* FAQ Accordion */}
      <section className="max-w-3xl space-y-5">
        <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
          Frequently Asked Questions
        </h2>
        <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full py-4 flex items-center justify-between gap-4 text-left text-sm font-semibold text-slate-900 dark:text-white hover:text-sky-600 dark:hover:text-sky-300 transition-colors cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-sky-600 dark:text-sky-400' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="pb-4 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{item.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
