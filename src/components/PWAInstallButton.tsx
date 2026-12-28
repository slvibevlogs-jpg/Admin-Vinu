import { useState } from 'react';
import { Check, Copy, Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'full' | 'subtle';
  label?: string;
}

export function PWAInstallButton({
  variant = 'compact',
  label = 'Install App',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (isInstalled) {
    return null;
  }

  const adminUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/admin` : '/admin';

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const handleCopyAdminUrl = () => {
    void navigator.clipboard.writeText(adminUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 1800);
  };

  const buttonClass =
    variant === 'full'
      ? 'w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-slate-700 hover:border-sky-400/60 bg-[#080B12] hover:bg-slate-800/70 text-slate-200 hover:text-white text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap'
      : variant === 'subtle'
        ? 'inline-flex items-center gap-2 text-xs text-sky-600 dark:text-sky-400 hover:text-sky-500 dark:hover:text-sky-300 font-medium transition-colors cursor-pointer whitespace-nowrap'
        : 'inline-flex items-center gap-1.5 px-3 py-2 border border-slate-700 hover:border-sky-400/60 text-slate-200 hover:text-white text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0';

  return (
    <>
      <button type="button" onClick={() => void handleClick()} className={buttonClass}>
        {isInstallable ? (
          <Download className={variant === 'subtle' ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 text-sky-400 shrink-0'} aria-hidden="true" />
        ) : (
          <Smartphone className={variant === 'subtle' ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 text-sky-400 shrink-0'} aria-hidden="true" />
        )}
        <span>{label}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-app-guide-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div className="w-full max-w-sm bg-white dark:bg-[#0F1623] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl text-left">
            <div className="flex items-start justify-between gap-4">
              <h3 id="install-app-guide-title" className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                Install Vinu Admin App
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="text-sm text-slate-600 dark:text-slate-300 space-y-2 leading-relaxed list-decimal list-inside">
                <li>Open the <span className="font-mono text-sky-600 dark:text-sky-400">/admin</span> link below in Safari.</li>
                <li>Tap the <span className="text-slate-900 dark:text-white font-medium">Share</span> button at the bottom.</li>
                <li>Choose <span className="text-slate-900 dark:text-white font-medium">Add to Home Screen</span>.</li>
                <li>Tap <span className="text-slate-900 dark:text-white font-medium">Add</span> to place the Vinu Admin icon on your phone.</li>
              </ol>
            ) : isAndroid ? (
              <ol className="text-sm text-slate-600 dark:text-slate-300 space-y-2 leading-relaxed list-decimal list-inside">
                <li>Open the <span className="font-mono text-sky-600 dark:text-sky-400">/admin</span> link below in <span className="text-slate-900 dark:text-white font-medium">Google Chrome</span> (not inside a preview/in-app browser).</li>
                <li>Tap the three-dot menu (<span className="text-slate-900 dark:text-white font-medium">⋮</span>) in the top-right corner.</li>
                <li>Tap <span className="text-slate-900 dark:text-white font-medium">Install app</span> or <span className="text-slate-900 dark:text-white font-medium">Add to Home screen</span>.</li>
                <li>Launch Vinu Admin directly from your home screen like a normal app.</li>
              </ol>
            ) : (
              <ol className="text-sm text-slate-600 dark:text-slate-300 space-y-2 leading-relaxed list-decimal list-inside">
                <li>Open the <span className="font-mono text-sky-600 dark:text-sky-400">/admin</span> URL in Chrome, Edge, or your Android phone browser.</li>
                <li>Click the install icon in the address bar or browser menu (<span className="text-slate-900 dark:text-white font-medium">Install app</span>).</li>
                <li>Vinu Admin opens in its own standalone app window using the Vinu Store logo.</li>
              </ol>
            )}

            <div className="bg-slate-100 dark:bg-[#080B12] border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 flex items-center justify-between gap-2">
              <span className="text-xs font-mono text-slate-700 dark:text-slate-300 truncate">
                {adminUrl}
              </span>
              <button
                type="button"
                onClick={handleCopyAdminUrl}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 text-xs font-medium rounded-lg shrink-0 cursor-pointer"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedUrl ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full px-4 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
