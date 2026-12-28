import { FileText, Lock } from 'lucide-react';
import type { StoreSettings } from '../lib/types';

interface PolicyPageProps {
  settings: StoreSettings;
}

export function PrivacyPolicyPage({ settings }: PolicyPageProps) {
  return (
    <article className="max-w-3xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-8">
      <header className="space-y-3 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/25 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5 text-sky-600 dark:text-sky-400" />
          </span>
          <p className="text-xs font-medium text-sky-600 dark:text-sky-400 tracking-wide">Legal</p>
        </div>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-slate-900 dark:text-white">Privacy Policy</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Applies to {settings.storeName} website, order tracking, and direct support channels.
        </p>
      </header>

      <section className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">1. Information We Collect</h2>
        <p className="text-slate-600 dark:text-slate-400">
          When you place a tracked buy request on {settings.storeName}, we collect only the details needed to fulfill your order: your name, WhatsApp/phone number, selected payment method, optional note, and the verified Google account email used to sign in.
        </p>
      </section>

      <section className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">2. Payment Information</h2>
        <p className="text-slate-600 dark:text-slate-400">
          This website does not process credit/debit card payments and never stores card numbers, CVV codes, or bank passwords. All payment confirmations and receipts are shared directly through our official WhatsApp number ({settings.whatsappDisplay}).
        </p>
      </section>

      <section className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">3. How Your Data Is Used</h2>
        <p className="text-slate-600 dark:text-slate-400">
          Order contact details are visible strictly to you (under My Orders) and to authorized {settings.storeName} admins solely to verify availability, complete handover, and provide support. We do not sell or share your personal details with third-party marketers.
        </p>
      </section>

      <section className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">4. Questions or Removal Requests</h2>
        <p className="text-slate-600 dark:text-slate-400">
          If you want your past order details removed or updated, contact {settings.sellerName} directly on WhatsApp at <span className="font-mono text-slate-900 dark:text-white">{settings.whatsappDisplay}</span>.
        </p>
      </section>
    </article>
  );
}

export function TermsPage({ settings }: PolicyPageProps) {
  return (
    <article className="max-w-3xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-8">
      <header className="space-y-3 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          </span>
          <p className="text-xs font-medium text-amber-600 dark:text-amber-400 tracking-wide">Legal</p>
        </div>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-slate-900 dark:text-white">
          Terms &amp; Disclaimer
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Please review these terms before reserving or purchasing any account on {settings.storeName}.
        </p>
      </header>

      <section className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">1. Independent Marketplace</h2>
        <p className="text-slate-600 dark:text-slate-400">
          {settings.storeName} is an independent platform and is not affiliated with, sponsored by, or endorsed by Garena International or Free Fire. Buyers acknowledge that third-party game publishers maintain their own terms of service.
        </p>
      </section>

      <section className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">2. Availability &amp; Reservation</h2>
        <p className="text-slate-600 dark:text-slate-400">
          Submitting a buy request does not automatically lock an account until our admin confirms availability over WhatsApp. Never send payment without first receiving confirmation from our official number ({settings.whatsappDisplay}).
        </p>
      </section>

      <section className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">3. Handover &amp; Security Responsibility</h2>
        <p className="text-slate-600 dark:text-slate-400">
          During handover, buyers must inspect the account and immediately update all linked recovery options (email, phone number, two-factor authentication, and password). Once transfer is verified and accepted, account security becomes the buyer&apos;s responsibility.
        </p>
      </section>

      <section className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">4. Listing Accuracy</h2>
        <p className="text-slate-600 dark:text-slate-400">
          We review each account carefully before posting, including region, level, rank, bind type, and featured items. If you spot any discrepancy before completing payment, contact us immediately via WhatsApp before transferring funds.
        </p>
      </section>
    </article>
  );
}
