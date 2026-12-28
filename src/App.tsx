import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from './lib/firebase';
import {
  checkIsAdminUser,
  fetchStoreSettings,
  subscribePublicAccounts,
} from './lib/storeService';
import {
  DEFAULT_STORE_SETTINGS,
  type AccountRecord,
  type AppRoute,
  type StoreSettings,
} from './lib/types';
import { extractErrorMessage } from './lib/format';
import { useTheme } from './hooks/useTheme';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StoreHeader } from './components/StoreHeader';
import { StoreFooter } from './components/StoreFooter';
import { PublicStore } from './components/PublicStore';
import { PaymentsPage } from './components/PaymentsPage';
import { AboutPage } from './components/AboutPage';
import { HowToBuyPage } from './components/HowToBuyPage';
import { ContactPage } from './components/ContactPage';
import { PrivacyPolicyPage, TermsPage } from './components/PolicyPages';
import { MyOrdersView } from './components/MyOrdersView';
import { AdminPanel } from './components/AdminPanel';
import { OfflineIndicator } from './components/OfflineIndicator';

const ROUTE_PATHS: Record<AppRoute, string> = {
  store: '/',
  accounts: '/accounts',
  payments: '/payments',
  about: '/about',
  'how-to-buy': '/how-to-buy',
  contact: '/contact',
  orders: '/orders',
  privacy: '/privacy',
  terms: '/terms',
  admin: '/admin',
};

function resolveRouteFromLocation(): AppRoute {
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (path === '/admin' || path.startsWith('/admin/') || hash === '#/admin') {
    return 'admin';
  }
  if (path === '/accounts' || path.startsWith('/accounts/') || hash === '#/accounts') {
    return 'accounts';
  }
  if (path === '/payments' || path.startsWith('/payments/') || hash === '#/payments') {
    return 'payments';
  }
  if (path === '/about' || path.startsWith('/about/') || hash === '#/about') {
    return 'about';
  }
  if (path === '/how-to-buy' || path.startsWith('/how-to-buy/') || hash === '#/how-to-buy') {
    return 'how-to-buy';
  }
  if (path === '/contact' || path.startsWith('/contact/') || hash === '#/contact') {
    return 'contact';
  }
  if (path === '/orders' || path.startsWith('/orders/') || hash === '#/orders') {
    return 'orders';
  }
  if (path === '/privacy' || path.startsWith('/privacy/') || hash === '#/privacy') {
    return 'privacy';
  }
  if (path === '/terms' || path.startsWith('/terms/') || hash === '#/terms') {
    return 'terms';
  }
  return 'store';
}

function StoreApp() {
  const { theme, toggleTheme } = useTheme();
  const [route, setRoute] = useState<AppRoute>(() => resolveRouteFromLocation());
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);

  const [accounts, setAccounts] = useState<AccountRecord[]>([]);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [accountsError, setAccountsError] = useState('');
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);

  useEffect(() => {
    const onPopState = () => setRoute(resolveRouteFromLocation());
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onPopState);
    };
  }, []);

  const recheckAdminAccess = useCallback(async (): Promise<boolean> => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      setIsAdmin(false);
      setCheckingAdmin(false);
      return false;
    }
    setCheckingAdmin(true);
    try {
      const allowed = await checkIsAdminUser(
        currentUser.uid,
        currentUser.email,
        currentUser.emailVerified,
      );
      setIsAdmin(allowed);
      return allowed;
    } finally {
      setCheckingAdmin(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        void recheckAdminAccess();
      } else {
        setIsAdmin(false);
        setCheckingAdmin(false);
      }
    });
    return unsub;
  }, [recheckAdminAccess]);

  useEffect(() => {
    void fetchStoreSettings()
      .then((loaded) => setSettings(loaded))
      .catch(() => {
        setSettings(DEFAULT_STORE_SETTINGS);
      });
  }, []);

  useEffect(() => {
    const unsub = subscribePublicAccounts(
      (list) => {
        setAccounts(list);
        setAccountsLoading(false);
        setAccountsError('');
      },
      (err) => {
        setAccountsError(extractErrorMessage(err));
        setAccountsLoading(false);
      },
    );
    return unsub;
  }, []);

  useEffect(() => {
    const titles: Record<AppRoute, string> = {
      admin: `Admin Panel — ${settings.storeName}`,
      accounts: `Free Fire Accounts — ${settings.storeName}`,
      payments: `Payment Methods — ${settings.storeName}`,
      about: `About Us — ${settings.storeName}`,
      'how-to-buy': `How to Buy & FAQ — ${settings.storeName}`,
      contact: `Contact — ${settings.storeName}`,
      orders: `My Orders — ${settings.storeName}`,
      privacy: `Privacy Policy — ${settings.storeName}`,
      terms: `Terms & Disclaimer — ${settings.storeName}`,
      store: `${settings.storeName} — Free Fire Account Store`,
    };
    document.title = titles[route];
  }, [route, settings.storeName]);

  const navigate = useCallback((nextRoute: AppRoute, sectionId?: string) => {
    const nextPath = ROUTE_PATHS[nextRoute] ?? '/';
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(nextRoute);

    if (sectionId) {
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  if (route === 'admin') {
    return (
      <>
        <AdminPanel
          user={user}
          authReady={authReady}
          isAdmin={isAdmin}
          checkingAdmin={checkingAdmin}
          accounts={accounts}
          settings={settings}
          onSettingsUpdated={(next) => setSettings(next)}
          onRecheckAdmin={recheckAdminAccess}
          onBackToStore={() => navigate('store')}
        />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#080B12] dark:text-slate-100 flex flex-col pb-14 md:pb-0 transition-colors">
      <StoreHeader
        settings={settings}
        activeRoute={route}
        theme={theme}
        onToggleTheme={toggleTheme}
        onNavigate={navigate}
      />

      <main className="flex-1 flex flex-col">
        {route === 'orders' ? (
          <MyOrdersView
            user={user}
            authReady={authReady}
            settings={settings}
            onBackToStore={() => navigate('store')}
          />
        ) : route === 'payments' ? (
          <PaymentsPage settings={settings} onNavigate={navigate} />
        ) : route === 'about' ? (
          <AboutPage
            settings={settings}
            accounts={accounts}
            loading={accountsLoading}
            onNavigate={navigate}
          />
        ) : route === 'how-to-buy' ? (
          <HowToBuyPage settings={settings} onNavigate={navigate} />
        ) : route === 'contact' ? (
          <ContactPage settings={settings} />
        ) : route === 'privacy' ? (
          <PrivacyPolicyPage settings={settings} />
        ) : route === 'terms' ? (
          <TermsPage settings={settings} />
        ) : (
          <PublicStore
            mode={route === 'accounts' ? 'catalog' : 'home'}
            accounts={accounts}
            loading={accountsLoading}
            error={accountsError}
            settings={settings}
            user={user}
            onNavigate={navigate}
            onOrderCreated={() => {
              // Confirmation is shown inside the purchase modal.
            }}
          />
        )}
      </main>

      <StoreFooter settings={settings} onNavigate={navigate} />
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreApp />
    </ErrorBoundary>
  );
}
