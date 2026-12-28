import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  BOOTSTRAPPED_ADMIN_EMAILS,
  type AccountFormInput,
  type AccountRecord,
  type AccountStatus,
  type AdminEmailEntry,
  type AdminEntry,
  type OrderRecord,
  type OrderStatus,
  type StoreSettings,
} from '../lib/types';
import {
  buildWhatsAppUrl,
  extractErrorMessage,
  formatLkr,
  formatTimestamp,
} from '../lib/format';
import {
  addAdminEmail,
  addAdminEntry,
  cleanupMediaRefs,
  completeOrderAndMarkSold,
  createAccountListing,
  deleteAccountListing,
  deleteOrderAdmin,
  fetchAdminEmailsList,
  fetchAdminsList,
  removeAdminEmail,
  removeAdminEntry,
  reserveOrderAccount,
  saveStoreSettings,
  subscribeAllOrdersAdmin,
  updateAccountListing,
  updateAccountStatus,
  updateOrderAdmin,
} from '../lib/storeService';
import {
  fetchAdminAuthStatus,
  loginAdminCredentials,
  logoutAdminSession,
  setupAdminCredentials,
  type AdminAuthStatus,
} from '../lib/adminAuthApi';
import { signInWithGoogle, signOutUser } from '../lib/firebase';
import firebaseConfig from '../../firebase-applet-config.json';
import { AccountCover } from './AccountCover';
import { AdminAccountFormModal } from './AdminAccountFormModal';
import { PWAInstallButton } from './PWAInstallButton';
import { AdminLogoShowcase } from './AdminLogoShowcase';
import { StoreLogo } from './StoreLogo';

interface AdminPanelProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  checkingAdmin: boolean;
  accounts: AccountRecord[];
  settings: StoreSettings;
  onSettingsUpdated: (next: StoreSettings) => void;
  onRecheckAdmin?: () => Promise<boolean>;
  onBackToStore: () => void;
}

type AdminTab = 'overview' | 'accounts' | 'orders' | 'settings' | 'admins';

const ACCOUNT_STATUS_STYLE: Record<AccountStatus, string> = {
  available: 'text-emerald-400',
  reserved: 'text-amber-400',
  sold: 'text-rose-400',
};

const ORDER_STATUS_STYLE: Record<OrderStatus, string> = {
  pending: 'text-amber-400',
  contacted: 'text-sky-400',
  completed: 'text-emerald-400',
  cancelled: 'text-slate-400',
};

export function AdminPanel({
  user,
  authReady,
  isAdmin,
  checkingAdmin,
  accounts,
  settings,
  onSettingsUpdated,
  onRecheckAdmin,
  onBackToStore,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Server-verified username/password gate (Bearer token kept in React memory only)
  const [appToken, setAppToken] = useState<string | null>(null);
  const [appStatus, setAppStatus] = useState<AdminAuthStatus | null>(null);
  const [appStatusLoading, setAppStatusLoading] = useState(true);
  const [appUsername, setAppUsername] = useState('');
  const [appPassword, setAppPassword] = useState('');
  const [appPasswordConfirm, setAppPasswordConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [copiedHost, setCopiedHost] = useState(false);
  const [appAuthBusy, setAppAuthBusy] = useState(false);
  const [appAuthError, setAppAuthError] = useState('');

  // Accounts state
  const [accountSearch, setAccountSearch] = useState('');
  const [accountStatusFilter, setAccountStatusFilter] = useState<'all' | AccountStatus>('all');
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<AccountRecord | null>(null);
  const [confirmDeleteAccountId, setConfirmDeleteAccountId] = useState<string | null>(null);

  // Orders state
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<string | null>(null);

  // Settings form state
  const [settingsForm, setSettingsForm] = useState({
    storeName: settings.storeName,
    sellerName: settings.sellerName,
    tagline: settings.tagline,
    whatsappDisplay: settings.whatsappDisplay,
    whatsappNumber: settings.whatsappNumber,
    announcement: settings.announcement,
    paymentInfo: settings.paymentInfo,
    whatsappChannelUrl: settings.whatsappChannelUrl ?? '',
    youtubeUrl: settings.youtubeUrl ?? '',
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // Admins roster state
  const [adminEmails, setAdminEmails] = useState<AdminEmailEntry[]>([]);
  const [newAllowedEmail, setNewAllowedEmail] = useState('');
  const [newAllowedLabel, setNewAllowedLabel] = useState('');
  const [addingAllowedEmail, setAddingAllowedEmail] = useState(false);
  const [admins, setAdmins] = useState<AdminEntry[]>([]);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminLabel, setNewAdminLabel] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedDeniedEmail, setCopiedDeniedEmail] = useState(false);
  const [copiedDbId, setCopiedDbId] = useState(false);
  const [copiedColName, setCopiedColName] = useState(false);
  const [recheckingAccess, setRecheckingAccess] = useState(false);
  const [recheckFeedback, setRecheckFeedback] = useState('');

  // Shared feedback
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const loadAppAuthStatus = useCallback(async (token: string | null) => {
    setAppStatusLoading(true);
    try {
      const status = await fetchAdminAuthStatus(token);
      setAppStatus(status);
      if (token && !status.authenticated) {
        setAppToken(null);
      }
    } catch (err) {
      setAppAuthError(extractErrorMessage(err));
    } finally {
      setAppStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAppAuthStatus(null);
  }, [loadAppAuthStatus]);

  useEffect(() => {
    setSettingsForm({
      storeName: settings.storeName,
      sellerName: settings.sellerName,
      tagline: settings.tagline,
      whatsappDisplay: settings.whatsappDisplay,
      whatsappNumber: settings.whatsappNumber,
      announcement: settings.announcement,
      paymentInfo: settings.paymentInfo,
      whatsappChannelUrl: settings.whatsappChannelUrl ?? '',
      youtubeUrl: settings.youtubeUrl ?? '',
    });
  }, [settings]);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  }, []);

  // Detect whether /api/admin backend exists (false on static Netlify deploys -> use persistent Firebase Google Auth directly)
  const isStaticHost = appStatus?.mode === 'static';
  const serverGatePassed = isStaticHost || Boolean(appToken && appStatus?.authenticated);
  const fullyUnlocked = Boolean(serverGatePassed && authReady && user && isAdmin);

  useEffect(() => {
    if (!fullyUnlocked) {
      setOrders([]);
      setOrdersLoading(false);
      return;
    }
    setOrdersLoading(true);
    const unsub = subscribeAllOrdersAdmin(
      (list) => {
        setOrders(list);
        setOrdersLoading(false);
      },
      (err) => {
        showToast('error', extractErrorMessage(err));
        setOrdersLoading(false);
      },
    );
    return unsub;
  }, [fullyUnlocked, showToast]);

  const loadAdmins = useCallback(async () => {
    if (!fullyUnlocked) return;
    try {
      const [emailList, uidList] = await Promise.all([
        fetchAdminEmailsList(),
        fetchAdminsList(),
      ]);
      setAdminEmails(emailList);
      setAdmins(uidList);
    } catch (err) {
      showToast('error', extractErrorMessage(err));
    }
  }, [fullyUnlocked, showToast]);

  useEffect(() => {
    if (activeTab === 'admins' && fullyUnlocked) {
      void loadAdmins();
    }
  }, [activeTab, fullyUnlocked, loadAdmins]);

  const kpis = useMemo(() => {
    const available = accounts.filter((a) => a.status === 'available');
    const sold = accounts.filter((a) => a.status === 'sold');
    const pendingOrders = orders.filter((o) => o.status === 'pending');
    const activeValue = available.reduce((sum, a) => sum + a.priceLkr, 0);
    return {
      availableCount: available.length,
      soldCount: sold.length,
      pendingOrdersCount: pendingOrders.length,
      activeValue,
    };
  }, [accounts, orders]);

  const filteredAccounts = useMemo(() => {
    const q = accountSearch.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (accountStatusFilter !== 'all' && acc.status !== accountStatusFilter) return false;
      if (!q) return true;
      return (
        acc.title.toLowerCase().includes(q) ||
        acc.gameUid.toLowerCase().includes(q) ||
        acc.region.toLowerCase().includes(q) ||
        acc.rank.toLowerCase().includes(q)
      );
    });
  }, [accounts, accountSearch, accountStatusFilter]);

  const filteredOrders = useMemo(() => {
    return orders.filter(
      (o) => orderStatusFilter === 'all' || o.status === orderStatusFilter,
    );
  }, [orders, orderStatusFilter]);

  const handleAppLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAppAuthError('');
    setAppAuthBusy(true);
    try {
      const result = await loginAdminCredentials(appUsername, appPassword);
      setAppToken(result.token);
      setAppStatus({
        mode: 'server',
        configured: true,
        source: appStatus?.source ?? 'claimed',
        authenticated: true,
        username: result.username,
      });
      setAppPassword('');
    } catch (err) {
      setAppAuthError(extractErrorMessage(err));
    } finally {
      setAppAuthBusy(false);
    }
  };

  const handleAppSetup = async (e: FormEvent) => {
    e.preventDefault();
    setAppAuthError('');
    if (appPassword !== appPasswordConfirm) {
      setAppAuthError('Passwords do not match.');
      return;
    }
    setAppAuthBusy(true);
    try {
      const result = await setupAdminCredentials(appUsername, appPassword);
      setAppToken(result.token);
      setAppStatus({
        mode: 'server',
        configured: true,
        source: 'claimed',
        authenticated: true,
        username: result.username,
      });
      setAppPassword('');
      setAppPasswordConfirm('');
    } catch (err) {
      setAppAuthError(extractErrorMessage(err));
    } finally {
      setAppAuthBusy(false);
    }
  };

  const handleLockAndSignOut = async () => {
    await logoutAdminSession(appToken);
    setAppToken(null);
    setAppStatus((prev) =>
      prev
        ? prev.mode === 'static'
          ? prev
          : { ...prev, authenticated: false, username: null }
        : prev,
    );
    if (user) {
      await signOutUser();
    }
  };

  const currentHostname =
    typeof window !== 'undefined' ? window.location.hostname : '';
  const firebaseAuthSettingsUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;
  const isUnauthorizedDomainError = authError
    .toLowerCase()
    .includes('unauthorized-domain');

  const handleCopyHostname = () => {
    if (!currentHostname) return;
    void navigator.clipboard.writeText(currentHostname);
    setCopiedHost(true);
    setTimeout(() => setCopiedHost(false), 1800);
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(extractErrorMessage(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleSaveAccount = async (data: AccountFormInput) => {
    if (editingAccount) {
      await updateAccountListing(editingAccount.id, data);
      showToast('success', 'Account listing updated.');
    } else {
      await createAccountListing(data);
      showToast('success', 'New account published to Vinu Store.');
    }
  };

  const handleStatusChange = async (accountId: string, status: AccountStatus) => {
    try {
      await updateAccountStatus(accountId, status);
      showToast('success', `Account status set to ${status}.`);
    } catch (err) {
      showToast('error', extractErrorMessage(err));
    }
  };

  const handleDeleteAccount = async (accountId: string) => {
    const target = accounts.find((a) => a.id === accountId);
    try {
      await deleteAccountListing(accountId);
      if (target) {
        void cleanupMediaRefs([target.imageUrl, ...target.galleryUrls]);
      }
      setConfirmDeleteAccountId(null);
      showToast('success', 'Account deleted.');
    } catch (err) {
      showToast('error', extractErrorMessage(err));
    }
  };

  const handleOrderStatus = async (order: OrderRecord, nextStatus: OrderStatus) => {
    const note = noteDrafts[order.id] ?? order.adminNote;
    try {
      await updateOrderAdmin(order.id, nextStatus, note);
      showToast('success', `Order marked as ${nextStatus}.`);
    } catch (err) {
      showToast('error', extractErrorMessage(err));
    }
  };

  const handleReserveOrder = async (order: OrderRecord) => {
    const note = noteDrafts[order.id] ?? order.adminNote;
    try {
      await reserveOrderAccount(order, note || 'Account reserved for buyer.');
      showToast('success', 'Order contacted and linked account marked reserved.');
    } catch (err) {
      showToast('error', extractErrorMessage(err));
    }
  };

  const handleCompleteOrder = async (order: OrderRecord) => {
    const note = noteDrafts[order.id] ?? order.adminNote;
    try {
      await completeOrderAndMarkSold(order, note || 'Payment verified and account delivered.');
      showToast('success', 'Order completed and linked account marked sold.');
    } catch (err) {
      showToast('error', extractErrorMessage(err));
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    try {
      await deleteOrderAdmin(orderId);
      setConfirmDeleteOrderId(null);
      showToast('success', 'Order removed.');
    } catch (err) {
      showToast('error', extractErrorMessage(err));
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await saveStoreSettings(settingsForm);
      onSettingsUpdated(settingsForm);
      showToast('success', 'Store settings saved.');
    } catch (err) {
      showToast('error', extractErrorMessage(err));
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddAdminEmail = async (e: FormEvent) => {
    e.preventDefault();
    setAddingAllowedEmail(true);
    try {
      await addAdminEmail({
        email: newAllowedEmail,
        label: newAllowedLabel,
      });
      setNewAllowedEmail('');
      setNewAllowedLabel('');
      showToast('success', 'Gmail account approved for Admin Panel.');
      await loadAdmins();
    } catch (err) {
      showToast('error', extractErrorMessage(err));
    } finally {
      setAddingAllowedEmail(false);
    }
  };

  const handleRemoveAdminEmail = async (emailKey: string) => {
    try {
      await removeAdminEmail(emailKey);
      showToast('success', 'Gmail admin access removed.');
      await loadAdmins();
    } catch (err) {
      showToast('error', extractErrorMessage(err));
    }
  };

  const handleAddAdmin = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await addAdminEntry({
        uid: newAdminUid,
        email: newAdminEmail,
        label: newAdminLabel,
      });
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminLabel('');
      showToast('success', 'Admin access granted.');
      await loadAdmins();
    } catch (err) {
      showToast('error', extractErrorMessage(err));
    }
  };

  const handleRemoveAdmin = async (uid: string) => {
    try {
      await removeAdminEntry(uid);
      showToast('success', 'Admin access revoked.');
      await loadAdmins();
    } catch (err) {
      showToast('error', extractErrorMessage(err));
    }
  };

  const handleCopyAdminUrl = () => {
    const url = `${window.location.origin}/admin`;
    void navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleCopyDeniedEmail = () => {
    if (!user?.email) return;
    void navigator.clipboard.writeText(user.email.trim().toLowerCase());
    setCopiedDeniedEmail(true);
    setTimeout(() => setCopiedDeniedEmail(false), 1800);
  };

  const handleCopyDatabaseId = () => {
    void navigator.clipboard.writeText(firebaseConfig.firestoreDatabaseId);
    setCopiedDbId(true);
    setTimeout(() => setCopiedDbId(false), 1800);
  };

  const handleCopyCollectionName = () => {
    void navigator.clipboard.writeText('adminEmails');
    setCopiedColName(true);
    setTimeout(() => setCopiedColName(false), 1800);
  };

  const handleRecheckAccess = async () => {
    if (!onRecheckAdmin) return;
    setRecheckingAccess(true);
    setRecheckFeedback('');
    try {
      const allowed = await onRecheckAdmin();
      if (!allowed) {
        setRecheckFeedback(
          'Not approved yet. In Firebase Console, make sure the Document ID in adminEmails matches your lowercase Gmail.',
        );
      }
    } finally {
      setRecheckingAccess(false);
    }
  };

  const firestoreAdminEmailsUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data/~2FadminEmails`;

  // Loading initial server auth status
  if (appStatusLoading) {
    return (
      <div className="min-h-screen bg-[#080B12] flex items-center justify-center p-6">
        <p className="text-sm text-slate-400">Loading Admin App...</p>
      </div>
    );
  }

  // Gate 1: Server-verified Username & Password Login (skipped on static Netlify deploys where /api/admin is absent)
  if (!isStaticHost && (!appToken || !appStatus?.authenticated)) {
    const needsSetup = appStatus?.configured === false;
    return (
      <div className="min-h-screen bg-[#080B12] flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-[#0F1623] border border-slate-800 rounded-2xl p-7 sm:p-8 space-y-6">
          <div className="text-center space-y-4">
            <AdminLogoShowcase
              storeName={settings.storeName}
              sellerName={settings.sellerName}
              whatsappNumber={settings.whatsappNumber}
              whatsappDisplay={settings.whatsappDisplay}
              size="compact"
            />
            <div>
              <h1 className="font-display text-3xl font-bold text-white">
                {needsSetup ? 'Set Up Admin Login' : 'Vinu Admin'}
              </h1>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                {needsSetup
                  ? 'Create your admin username and password for first-time setup. It is securely hashed on the server.'
                  : `Sign in to manage ${settings.storeName} accounts and buyer orders.`}
              </p>
            </div>
          </div>

          <form onSubmit={needsSetup ? handleAppSetup : handleAppLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-username" className="block text-xs font-medium text-slate-300 mb-1.5">
                Username
              </label>
              <input
                id="admin-username"
                type="text"
                autoComplete="username"
                required
                minLength={3}
                maxLength={40}
                value={appUsername}
                onChange={(e) => setAppUsername(e.target.value)}
                placeholder="Enter username"
                className="w-full px-3.5 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={needsSetup ? 'new-password' : 'current-password'}
                  required
                  minLength={6}
                  maxLength={128}
                  value={appPassword}
                  onChange={(e) => setAppPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-3.5 pr-10 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {needsSetup && (
              <div>
                <label htmlFor="admin-password-confirm" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Confirm Password
                </label>
                <input
                  id="admin-password-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={6}
                  maxLength={128}
                  value={appPasswordConfirm}
                  onChange={(e) => setAppPasswordConfirm(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-3.5 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={appAuthBusy}
              className="w-full px-5 py-3 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              {appAuthBusy
                ? needsSetup
                  ? 'Saving...'
                  : 'Signing in...'
                : needsSetup
                  ? 'Save & Open Admin Panel'
                  : 'Sign In'}
            </button>
          </form>

          {appAuthError && (
            <p className="text-xs text-rose-400 text-center leading-relaxed" role="alert">
              {appAuthError}
            </p>
          )}

          <div className="space-y-3 pt-2 border-t border-slate-800">
            <PWAInstallButton variant="full" label="Install Admin App" />
            <button
              type="button"
              onClick={onBackToStore}
              className="w-full inline-flex items-center justify-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer py-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Return to Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Gate 2: Checking Firebase Google Auth for database writes
  if (!authReady || (user && checkingAdmin)) {
    return (
      <div className="min-h-screen bg-[#080B12] flex items-center justify-center p-6">
        <p className="text-sm text-slate-400">Connecting to store database...</p>
      </div>
    );
  }

  // Gate 2: Connect authorized Google account for Firestore rules
  if (!user) {
    return (
      <div className="min-h-screen bg-[#080B12] flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-[#0F1623] border border-slate-800 rounded-2xl p-8 text-center space-y-5">
          <StoreLogo
            alt="Vinu Store"
            className="w-16 h-16 rounded-xl object-cover object-top mx-auto border border-slate-700"
          />
          <div>
            <h1 className="font-display text-3xl font-bold text-white">
              Connect Database
            </h1>
            <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">
              {isStaticHost
                ? `Sign in with your approved Google account to manage ${settings.storeName} listings and orders. Your login stays saved on this device.`
                : (
                  <>
                    Signed in as <span className="text-white font-medium">{appStatus?.username}</span>. Connect your authorized Google account to load orders and edit store listings securely.
                  </>
                )}
            </p>
          </div>
          <button
            type="button"
            disabled={signingIn}
            onClick={() => void handleGoogleSignIn()}
            className="w-full px-5 py-3 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer disabled:opacity-60"
          >
            {signingIn ? 'Connecting...' : 'Connect with Google'}
          </button>
          {authError && (
            <div className="space-y-3" role="alert">
              <p className="text-xs text-rose-400 leading-relaxed">{authError}</p>
              {isUnauthorizedDomainError && currentHostname && (
                <div className="bg-[#080B12] border border-amber-500/35 rounded-xl p-3.5 text-left space-y-2.5">
                  <p className="text-xs font-semibold text-amber-300">
                    Add this domain to Firebase Authorized domains
                  </p>
                  <div className="flex items-center justify-between gap-2 bg-[#0F1623] border border-slate-700 rounded-lg px-2.5 py-2">
                    <span className="font-mono text-xs text-white truncate">
                      {currentHostname}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyHostname}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-100 text-[11px] font-medium rounded-md shrink-0 cursor-pointer"
                    >
                      {copiedHost ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      {copiedHost ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Open Firebase Auth Settings → <span className="text-slate-200">Authorized domains</span> → click <span className="text-slate-200">Add domain</span>, paste the domain above, and save.
                  </p>
                  <a
                    href={firebaseAuthSettingsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open Firebase Auth Settings
                  </a>
                </div>
              )}
            </div>
          )}

          <div className="pt-2 border-t border-slate-800 space-y-3">
            <PWAInstallButton variant="full" label="Install Admin App" />
            <div className="flex items-center justify-between text-xs text-slate-400">
              <button
                type="button"
                onClick={() => void handleLockAndSignOut()}
                className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                {isStaticHost ? 'Reset' : 'Lock Panel'}
              </button>
              <button
                type="button"
                onClick={onBackToStore}
                className="hover:text-white cursor-pointer"
              >
                View Store
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#080B12] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#0F1623] border border-slate-800 rounded-2xl p-7 sm:p-8 text-center space-y-5">
          <Shield className="w-10 h-10 text-rose-400 mx-auto" />
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-bold text-white">Gmail Not Approved Yet</h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              For security (to protect your listings and buyers&apos; phone numbers &amp; order details), only approved Gmail accounts can edit {settings.storeName}.
            </p>
          </div>

          <div className="bg-[#080B12] border border-slate-800 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0 text-left">
              <p className="text-[11px] uppercase tracking-wider text-slate-500">Signed-in Gmail (Document ID)</p>
              <p className="text-sm font-mono text-white truncate">{user.email?.toLowerCase()}</p>
            </div>
            <button
              type="button"
              onClick={handleCopyDeniedEmail}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg shrink-0 cursor-pointer"
            >
              {copiedDeniedEmail ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedDeniedEmail ? 'Copied' : 'Copy'}
            </button>
          </div>

          <div className="text-xs text-slate-300 leading-relaxed bg-sky-500/10 border border-sky-500/20 rounded-xl px-3.5 py-3 text-left space-y-2">
            <p className="font-semibold text-sky-300">Add Directly in Firebase Console (No App Update Needed):</p>
            <ol className="list-decimal list-inside space-y-1 text-slate-300">
              <li>
                Open Firestore collection <span className="font-mono text-white">adminEmails</span>
              </li>
              <li>
                Click <span className="text-white font-medium">+ Add document</span> and set <span className="text-white font-medium">Document ID</span> to your lowercase Gmail above
              </li>
              <li>
                Save, then tap <span className="text-emerald-300 font-medium">Refresh Access</span> below
              </li>
            </ol>
            <p className="text-[11px] text-slate-400 pt-1">
              Or sign in with <span className="text-sky-300">{BOOTSTRAPPED_ADMIN_EMAIL}</span> and add it inside Admins → Allow Any Gmail.
            </p>
          </div>

          {recheckFeedback && (
            <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2 text-left">
              {recheckFeedback}
            </p>
          )}

          <div className="space-y-2.5 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={recheckingAccess}
                onClick={() => void handleRecheckAccess()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 ${recheckingAccess ? 'animate-spin' : ''}`} />
                {recheckingAccess ? 'Checking...' : 'Refresh Access'}
              </button>
              <a
                href={firestoreAdminEmailsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 font-semibold text-sm rounded-lg transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                Firebase Console
              </a>
            </div>
            <PWAInstallButton variant="full" label="Install Admin App" />
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="flex-1 px-4 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer"
              >
                Switch Google Account
              </button>
              <button
                type="button"
                onClick={() => void handleLockAndSignOut()}
                className="flex-1 px-4 py-2.5 border border-slate-700 hover:border-slate-500 text-slate-200 text-sm font-medium rounded-lg transition-colors cursor-pointer"
              >
                {isStaticHost ? 'Back to Login' : 'Lock Panel'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard; count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'accounts', label: 'Accounts', icon: Package, count: accounts.length },
    { id: 'orders', label: 'Orders', icon: ShoppingBag, count: kpis.pendingOrdersCount || undefined },
    { id: 'settings', label: 'Store Settings', icon: Settings },
    { id: 'admins', label: 'Admins', icon: Shield },
  ];

  const tabTitle = navItems.find((item) => item.id === activeTab)?.label ?? 'Overview';

  return (
    <div className="min-h-screen bg-[#080B12] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col border-r border-slate-800 bg-[#0B101A] shrink-0">
        <div className="h-16 px-5 border-b border-slate-800 flex items-center gap-3">
          <StoreLogo
            alt={settings.storeName}
            className="w-8 h-8 rounded-lg object-cover object-top border border-slate-700 shrink-0"
          />
          <span className="font-display text-2xl font-bold text-white whitespace-nowrap truncate">
            {settings.storeName}
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-sky-500/15 text-sky-300'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {item.count !== undefined && (
                  <span className="font-mono text-xs tabular-nums text-slate-400">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800 space-y-2">
          <PWAInstallButton variant="full" label="Install Admin App" />
          <button
            type="button"
            onClick={onBackToStore}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ExternalLink className="w-4 h-4" />
            View Public Store
          </button>
          <div className="px-3.5 py-1.5">
            <p className="text-xs text-white font-medium truncate">
              {appStatus?.source === 'firebase' ? 'Google Admin' : appStatus?.username}
            </p>
            <p className="text-xs text-slate-500 truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => void handleLockAndSignOut()}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-lg text-sm text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            {appStatus?.source === 'firebase' ? 'Sign Out' : 'Lock & Sign Out'}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/75 flex"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileNavOpen(false);
          }}
        >
          <aside className="w-64 bg-[#0B101A] border-r border-slate-800 flex flex-col h-full">
            <div className="h-16 px-4 border-b border-slate-800 flex items-center justify-between">
              <span className="font-display text-2xl font-bold text-white">
                {settings.storeName}
              </span>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileNavOpen(false)}
                className="p-2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                      active
                        ? 'bg-sky-500/15 text-sky-300'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </span>
                    {item.count !== undefined && (
                      <span className="font-mono text-xs tabular-nums">{item.count}</span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-800 space-y-2">
              <PWAInstallButton variant="full" label="Install Admin App" />
              <button
                type="button"
                onClick={onBackToStore}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-lg text-sm text-slate-300 hover:bg-slate-800/60 cursor-pointer"
              >
                <ExternalLink className="w-4 h-4" />
                View Public Store
              </button>
              <button
                type="button"
                onClick={() => void handleLockAndSignOut()}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-lg text-sm text-rose-300 hover:bg-rose-500/10 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Lock & Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 px-4 sm:px-6 lg:px-8 border-b border-slate-800 bg-[#080B12]/90 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open admin navigation"
              className="lg:hidden p-2 -ml-2 text-slate-400 hover:text-white cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline">Admin</span>
              <span className="text-slate-600 hidden sm:inline">/</span>
              <span className="font-semibold text-white truncate">{tabTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="compact" label="Install" />
            <button
              type="button"
              onClick={() => {
                setEditingAccount(null);
                setShowAccountModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Account
            </button>
          </div>
        </header>

        {notice && (
          <div
            role="status"
            className={`mx-4 sm:mx-6 lg:mx-8 mt-4 px-4 py-3 rounded-lg text-sm border ${
              notice.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            {notice.text}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-[#0F1623] border border-slate-800 rounded-xl p-5">
                  <p className="text-xs text-slate-400">Available Accounts</p>
                  <p className="font-mono text-3xl font-semibold text-emerald-400 tabular-nums mt-2">
                    {kpis.availableCount}
                  </p>
                </div>
                <div className="bg-[#0F1623] border border-slate-800 rounded-xl p-5">
                  <p className="text-xs text-slate-400">Sold Accounts</p>
                  <p className="font-mono text-3xl font-semibold text-white tabular-nums mt-2">
                    {kpis.soldCount}
                  </p>
                </div>
                <div className="bg-[#0F1623] border border-slate-800 rounded-xl p-5">
                  <p className="text-xs text-slate-400">Pending Orders</p>
                  <p className="font-mono text-3xl font-semibold text-amber-400 tabular-nums mt-2">
                    {kpis.pendingOrdersCount}
                  </p>
                </div>
                <div className="bg-[#0F1623] border border-slate-800 rounded-xl p-5">
                  <p className="text-xs text-slate-400">Active Stock Value</p>
                  <p className="font-mono text-2xl sm:text-3xl font-semibold text-sky-400 tabular-nums mt-2 truncate">
                    {formatLkr(kpis.activeValue)}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-display text-2xl font-bold text-white">Recent Buy Orders</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs font-medium text-sky-400 hover:text-sky-300 cursor-pointer"
                  >
                    View all orders
                  </button>
                </div>

                {ordersLoading ? (
                  <div className="h-32 bg-[#0F1623] border border-slate-800 rounded-xl animate-pulse" />
                ) : orders.length === 0 ? (
                  <div className="bg-[#0F1623] border border-slate-800 rounded-xl p-8 text-center">
                    <p className="text-sm text-slate-400">
                      No buyer orders yet. Once buyers place orders on the public store, they will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="bg-[#0F1623] border border-slate-800 rounded-xl overflow-x-auto">
                    <table className="w-full text-left text-sm min-w-[600px]">
                      <thead className="border-b border-slate-800 text-xs text-slate-400">
                        <tr>
                          <th className="py-3 px-4 font-medium">Buyer</th>
                          <th className="py-3 px-4 font-medium">Account</th>
                          <th className="py-3 px-4 font-medium text-right">Amount</th>
                          <th className="py-3 px-4 font-medium">Status</th>
                          <th className="py-3 px-4 font-medium text-right">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80">
                        {orders.slice(0, 5).map((order) => (
                          <tr key={order.id} className="hover:bg-slate-800/30">
                            <td className="py-3 px-4 text-white font-medium">{order.buyerName}</td>
                            <td className="py-3 px-4 text-slate-300 truncate max-w-[240px]">
                              {order.accountTitle}
                            </td>
                            <td className="py-3 px-4 font-mono text-amber-400 text-right tabular-nums whitespace-nowrap">
                              {formatLkr(order.accountPriceLkr)}
                            </td>
                            <td className={`py-3 px-4 text-xs font-medium capitalize ${ORDER_STATUS_STYLE[order.status]}`}>
                              {order.status}
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-400 text-right tabular-nums whitespace-nowrap">
                              {formatTimestamp(order.createdAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ACCOUNTS */}
          {activeTab === 'accounts' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={accountSearch}
                    onChange={(e) => setAccountSearch(e.target.value)}
                    placeholder="Search title, UID, region..."
                    className="w-full pl-9 pr-3.5 py-2 bg-[#0F1623] border border-slate-800 focus:border-sky-400 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none"
                  />
                </div>

                <div className="inline-flex items-center gap-1 p-1 bg-[#0F1623] border border-slate-800 rounded-lg self-start">
                  {(['all', 'available', 'reserved', 'sold'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setAccountStatusFilter(status)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer whitespace-nowrap ${
                        accountStatusFilter === status
                          ? 'bg-sky-500 text-slate-950 font-semibold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {filteredAccounts.length === 0 ? (
                <div className="bg-[#0F1623] border border-slate-800 rounded-xl py-16 px-6 text-center space-y-4">
                  <h2 className="font-display text-2xl font-bold text-white">No accounts found</h2>
                  <p className="text-sm text-slate-400 max-w-sm mx-auto">
                    {accounts.length === 0
                      ? 'Publish your first Free Fire account to display it in the public storefront.'
                      : 'Adjust your search or status filter to view more listings.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAccount(null);
                      setShowAccountModal(true);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Add First Account
                  </button>
                </div>
              ) : (
                <div className="bg-[#0F1623] border border-slate-800 rounded-xl overflow-x-auto">
                  <table className="w-full text-left text-sm min-w-[780px]">
                    <thead className="border-b border-slate-800 text-xs text-slate-400">
                      <tr>
                        <th className="py-3 px-4 font-medium">Account</th>
                        <th className="py-3 px-4 font-medium">Specs</th>
                        <th className="py-3 px-4 font-medium text-right">Price</th>
                        <th className="py-3 px-4 font-medium">Status</th>
                        <th className="py-3 px-4 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {filteredAccounts.map((acc) => (
                        <tr key={acc.id} className="hover:bg-slate-800/30">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-16 rounded-lg overflow-hidden border border-slate-800 shrink-0">
                                <AccountCover
                                  imageUrl={acc.imageUrl}
                                  title={acc.title}
                                  coverTheme={acc.coverTheme}
                                  region={acc.region}
                                  level={acc.level}
                                  rank={acc.rank}
                                  evoCount={acc.evoCount}
                                  compact
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="font-medium text-white truncate max-w-[220px]">
                                  {acc.title}
                                </div>
                                <div className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                                  {acc.gameUid ? `UID: ${acc.gameUid}` : 'UID hidden'}
                                  {acc.galleryUrls.length > 0 ? ` · ${acc.galleryUrls.length} SS` : ''}
                                  {acc.featured ? ' · Featured' : ''}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-300 whitespace-nowrap tabular-nums">
                            {acc.region} · Lv.{acc.level} · {acc.bindType} · {acc.evoCount} Evo
                          </td>
                          <td className="py-3 px-4 font-mono text-amber-400 font-medium text-right tabular-nums whitespace-nowrap">
                            {formatLkr(acc.priceLkr)}
                          </td>
                          <td className="py-3 px-4">
                            <select
                              aria-label={`Change status for ${acc.title}`}
                              value={acc.status}
                              onChange={(e) =>
                                void handleStatusChange(acc.id, e.target.value as AccountStatus)
                              }
                              className={`bg-[#080B12] border border-slate-700 rounded-md px-2.5 py-1.5 text-xs font-medium capitalize focus:outline-none focus:border-sky-400 cursor-pointer ${ACCOUNT_STATUS_STYLE[acc.status]}`}
                            >
                              <option value="available">Available</option>
                              <option value="reserved">Reserved</option>
                              <option value="sold">Sold</option>
                            </select>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            {confirmDeleteAccountId === acc.id ? (
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteAccount(acc.id)}
                                  className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium rounded-md cursor-pointer"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteAccountId(null)}
                                  className="px-2 py-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  aria-label={`Edit ${acc.title}`}
                                  onClick={() => {
                                    setEditingAccount(acc);
                                    setShowAccountModal(true);
                                  }}
                                  className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-md cursor-pointer"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete ${acc.title}`}
                                  onClick={() => setConfirmDeleteAccountId(acc.id)}
                                  className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-md cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-5">
              <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#0F1623] border border-slate-800 rounded-lg">
                {(['all', 'pending', 'contacted', 'completed', 'cancelled'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderStatusFilter(st)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer whitespace-nowrap ${
                      orderStatusFilter === st
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {ordersLoading ? (
                <div className="space-y-3">
                  {[1, 2].map((i) => (
                    <div key={i} className="h-32 bg-[#0F1623] border border-slate-800 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : filteredOrders.length === 0 ? (
                <div className="bg-[#0F1623] border border-slate-800 rounded-xl py-16 px-6 text-center">
                  <p className="text-sm text-slate-400">No orders match this filter.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((order) => {
                    const noteValue = noteDrafts[order.id] ?? order.adminNote;
                    const buyerWaUrl = buildWhatsAppUrl(
                      order.buyerPhone,
                      `Hi ${order.buyerName}, regarding your ${settings.storeName} order for "${order.accountTitle}" (${formatLkr(order.accountPriceLkr)}).`,
                    );
                    return (
                      <div
                        key={order.id}
                        className="bg-[#0F1623] border border-slate-800 rounded-xl p-5 space-y-4"
                      >
                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className={`font-semibold capitalize ${ORDER_STATUS_STYLE[order.status]}`}>
                                {order.status}
                              </span>
                              <span className="text-slate-600">·</span>
                              <span className="text-slate-400 tabular-nums">
                                {formatTimestamp(order.createdAt)}
                              </span>
                              <span className="text-slate-600">·</span>
                              <span className="font-mono text-slate-500">
                                {order.id.slice(0, 10)}
                              </span>
                            </div>
                            <h3 className="text-base font-semibold text-white">
                              {order.accountTitle}
                            </h3>
                            <p className="text-xs text-slate-300">
                              <span className="font-medium text-white">{order.buyerName}</span>
                              {' · '}
                              <span className="font-mono tabular-nums">{order.buyerPhone}</span>
                              {' · '}
                              <span>{order.buyerEmail}</span>
                              {' · '}
                              <span>{order.paymentMethod}</span>
                            </p>
                            {order.buyerNote && (
                              <p className="text-xs text-slate-400 pt-1">
                                Buyer note: {order.buyerNote}
                              </p>
                            )}
                          </div>

                          <div className="text-left md:text-right shrink-0">
                            <p className="font-mono text-xl font-semibold text-amber-400 tabular-nums">
                              {formatLkr(order.accountPriceLkr)}
                            </p>
                            <a
                              href={buyerWaUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:text-emerald-300 mt-1"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              Chat Buyer
                            </a>
                          </div>
                        </div>

                        <div className="flex flex-col lg:flex-row lg:items-center gap-3 pt-3 border-t border-slate-800/80">
                          <input
                            type="text"
                            maxLength={400}
                            value={noteValue}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({ ...prev, [order.id]: e.target.value }))
                            }
                            placeholder="Internal / buyer-visible status note..."
                            className="flex-1 px-3 py-2 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-xs text-white placeholder:text-slate-500 focus:outline-none"
                          />

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {order.status === 'pending' && (
                              <button
                                type="button"
                                onClick={() => void handleReserveOrder(order)}
                                className="px-3 py-2 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap"
                              >
                                Reserve Account
                              </button>
                            )}
                            {order.status !== 'completed' && order.status !== 'cancelled' && (
                              <button
                                type="button"
                                onClick={() => void handleCompleteOrder(order)}
                                className="px-3 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                              >
                                Complete & Mark Sold
                              </button>
                            )}
                            <select
                              aria-label="Update order status"
                              value={order.status}
                              onChange={(e) =>
                                void handleOrderStatus(order, e.target.value as OrderStatus)
                              }
                              className="px-2.5 py-2 bg-[#080B12] border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-sky-400 cursor-pointer"
                            >
                              <option value="pending">Pending</option>
                              <option value="contacted">Contacted</option>
                              <option value="completed">Completed</option>
                              <option value="cancelled">Cancelled</option>
                            </select>

                            {confirmDeleteOrderId === order.id ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteOrder(order.id)}
                                  className="px-2.5 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium rounded-lg cursor-pointer"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteOrderId(null)}
                                  className="px-2 py-2 text-xs text-slate-400 hover:text-white cursor-pointer"
                                >
                                  No
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                aria-label="Delete order"
                                onClick={() => setConfirmDeleteOrderId(order.id)}
                                className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SETTINGS */}
          {activeTab === 'settings' && (
            <form
              onSubmit={handleSaveSettings}
              className="max-w-2xl bg-[#0F1623] border border-slate-800 rounded-xl p-6 space-y-5"
            >
              <div>
                <h2 className="font-display text-2xl font-bold text-white">Store Settings</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Changes apply immediately to the public storefront and WhatsApp checkout links.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="set-store-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Store Name
                  </label>
                  <input
                    id="set-store-name"
                    type="text"
                    required
                    value={settingsForm.storeName}
                    onChange={(e) => setSettingsForm({ ...settingsForm, storeName: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="set-seller-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Seller Name
                  </label>
                  <input
                    id="set-seller-name"
                    type="text"
                    required
                    value={settingsForm.sellerName}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, sellerName: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm text-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="set-tagline" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Store Tagline
                </label>
                <input
                  id="set-tagline"
                  type="text"
                  maxLength={140}
                  value={settingsForm.tagline}
                  onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm text-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="set-wa-display" className="block text-xs font-medium text-slate-300 mb-1.5">
                    WhatsApp Display Number
                  </label>
                  <input
                    id="set-wa-display"
                    type="text"
                    required
                    value={settingsForm.whatsappDisplay}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, whatsappDisplay: e.target.value })
                    }
                    placeholder="074 376 6060"
                    className="w-full px-3.5 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm font-mono text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="set-wa-digits" className="block text-xs font-medium text-slate-300 mb-1.5">
                    WhatsApp Country Digits (for links)
                  </label>
                  <input
                    id="set-wa-digits"
                    type="text"
                    required
                    value={settingsForm.whatsappNumber}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        whatsappNumber: e.target.value.replace(/[^0-9]/g, ''),
                      })
                    }
                    placeholder="94743766060"
                    className="w-full px-3.5 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm font-mono text-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="set-notice" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Optional Announcement Bar (leave empty to hide)
                </label>
                <input
                  id="set-notice"
                  type="text"
                  maxLength={160}
                  value={settingsForm.announcement}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, announcement: e.target.value })
                  }
                  placeholder="New SG Grandmaster stock dropped today."
                  className="w-full px-3.5 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="set-payment" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Payment & Handover Instructions
                </label>
                <textarea
                  id="set-payment"
                  rows={3}
                  maxLength={500}
                  value={settingsForm.paymentInfo}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, paymentInfo: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm text-white focus:outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="set-wa-channel" className="block text-xs font-medium text-slate-300 mb-1.5">
                    WhatsApp Channel URL (Optional)
                  </label>
                  <input
                    id="set-wa-channel"
                    type="url"
                    maxLength={300}
                    value={settingsForm.whatsappChannelUrl}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, whatsappChannelUrl: e.target.value })
                    }
                    placeholder="https://whatsapp.com/channel/..."
                    className="w-full px-3.5 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="set-yt-channel" className="block text-xs font-medium text-slate-300 mb-1.5">
                    YouTube Channel URL (Optional)
                  </label>
                  <input
                    id="set-yt-channel"
                    type="url"
                    maxLength={300}
                    value={settingsForm.youtubeUrl}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, youtubeUrl: e.target.value })
                    }
                    placeholder="https://youtube.com/@..."
                    className="w-full px-3.5 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-6 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                >
                  {savingSettings ? 'Saving...' : 'Save Settings'}
                </button>
              </div>
            </form>
          )}

          {/* ADMINS */}
          {activeTab === 'admins' && (
            <div className="max-w-2xl space-y-6">
              {/* Primary easy flow: Approve any Gmail address without needing a UID */}
              <form
                onSubmit={handleAddAdminEmail}
                className="bg-[#0F1623] border border-sky-500/30 rounded-xl p-6 space-y-4"
              >
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-sky-500/15 border border-sky-500/25 flex items-center justify-center shrink-0 mt-0.5">
                    <Mail className="w-4 h-4 text-sky-400" />
                  </div>
                  <div>
                    <h2 className="font-display text-2xl font-bold text-white">Allow Any Gmail</h2>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                      Add any Gmail address below so it can sign in to the Admin Panel or APK directly. No Firebase UID required.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="adm-allow-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Gmail Address
                    </label>
                    <input
                      id="adm-allow-email"
                      type="email"
                      required
                      value={newAllowedEmail}
                      onChange={(e) => setNewAllowedEmail(e.target.value)}
                      placeholder="yourname@gmail.com"
                      className="w-full px-3.5 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="adm-allow-label" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Label (Optional)
                    </label>
                    <input
                      id="adm-allow-label"
                      type="text"
                      maxLength={80}
                      value={newAllowedLabel}
                      onChange={(e) => setNewAllowedLabel(e.target.value)}
                      placeholder="My Backup Gmail / Co-Admin"
                      className="w-full px-3.5 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={addingAllowedEmail}
                  className="px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg cursor-pointer disabled:opacity-60"
                >
                  {addingAllowedEmail ? 'Approving...' : 'Approve Gmail'}
                </button>
              </form>

              {/* Direct Firebase Console method (zero app update or redeploy required) */}
              <div className="bg-[#0F1623] border border-emerald-500/30 rounded-xl p-6 space-y-4">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center shrink-0 mt-0.5">
                      <Database className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div>
                      <h2 className="font-display text-2xl font-bold text-white">Add Directly from Firebase Console</h2>
                      <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                        You can approve any new Gmail directly inside Firestore without updating or redeploying this app.
                      </p>
                    </div>
                  </div>
                  <a
                    href={firestoreAdminEmailsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold rounded-lg transition-colors shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open Firestore adminEmails
                  </a>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="bg-[#080B12] border border-slate-800 rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">Collection Name</p>
                      <p className="font-mono text-white truncate">adminEmails</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyCollectionName}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md cursor-pointer shrink-0"
                    >
                      {copiedColName ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      {copiedColName ? 'Copied' : 'Copy'}
                    </button>
                  </div>

                  <div className="bg-[#080B12] border border-slate-800 rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">Database ID</p>
                      <p className="font-mono text-white truncate">{firebaseConfig.firestoreDatabaseId}</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyDatabaseId}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md cursor-pointer shrink-0"
                    >
                      {copiedDbId ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      {copiedDbId ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>

                <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-300 bg-[#080B12] border border-slate-800 rounded-lg p-3.5">
                  <li>
                    Open the <span className="font-mono text-emerald-300">adminEmails</span> collection in Firebase Firestore (check the Database ID above).
                  </li>
                  <li>
                    Click <span className="text-white font-medium">+ Add document</span> and set the <span className="text-white font-medium">Document ID</span> to the exact lowercase Gmail (example: <span className="font-mono text-sky-300">example@gmail.com</span>). Do not use Auto-ID.
                  </li>
                  <li>
                    Add field <span className="font-mono text-white">email</span> (type <span className="text-slate-200">string</span>) = <span className="font-mono text-sky-300">example@gmail.com</span> (optional) and click <span className="text-white font-medium">Save</span>. Access activates immediately!
                  </li>
                </ol>
              </div>

              {/* Current app + approved Gmail list */}
              <div className="bg-[#0F1623] border border-slate-800 rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-white">
                      Admin App & Access
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                      Install this Admin Panel on your phone using the button below or copy the direct link.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <PWAInstallButton variant="compact" label="Install App" />
                    <button
                      type="button"
                      onClick={handleCopyAdminUrl}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-700 hover:border-slate-500 text-slate-200 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedLink ? 'Copied' : 'Copy /admin URL'}
                    </button>
                  </div>
                </div>

                <div className="border-t border-slate-800 pt-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-white font-medium">
                        {appStatus?.source === 'firebase'
                          ? 'Persistent Google Admin Login'
                          : `App Login: ${appStatus?.username}`}
                      </p>
                      <p className="text-xs text-slate-400">
                        {appStatus?.source === 'firebase'
                          ? 'Protected by Google Sign-In & Firestore Rules (stays signed in on Netlify)'
                          : appStatus?.source === 'env'
                            ? 'Managed by server environment secrets'
                            : 'Secured by server-side scrypt password hash'}
                      </p>
                    </div>
                    <span className="text-xs text-sky-400 font-medium">Active</span>
                  </div>

                  <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-800/70">
                    <div>
                      <p className="text-white font-medium">{BOOTSTRAPPED_ADMIN_EMAIL}</p>
                      <p className="text-xs text-slate-400">Primary Database Owner</p>
                    </div>
                    <span className="text-xs text-emerald-400 font-medium">Owner</span>
                  </div>

                  {BOOTSTRAPPED_ADMIN_EMAILS.filter(
                    (email) => email.toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase(),
                  ).map((email) => (
                    <div
                      key={email}
                      className="flex items-center justify-between gap-4 pt-3 border-t border-slate-800/70"
                    >
                      <div className="min-w-0">
                        <p className="text-white font-medium truncate">{email}</p>
                        <p className="text-xs text-slate-400">Built-in Approved Admin Gmail</p>
                      </div>
                      <span className="text-xs text-sky-400 font-medium shrink-0">Built-in</span>
                    </div>
                  ))}

                  {adminEmails.map((entry) => (
                    <div
                      key={entry.key}
                      className="flex items-center justify-between gap-4 pt-3 border-t border-slate-800/70"
                    >
                      <div className="min-w-0">
                        <p className="text-white font-medium truncate">{entry.email}</p>
                        <p className="text-xs text-slate-400 truncate">
                          {entry.label ? `${entry.label} · ` : ''}Approved Gmail
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleRemoveAdminEmail(entry.key)}
                        className="px-3 py-1.5 text-xs text-rose-400 hover:bg-rose-500/10 rounded-md cursor-pointer shrink-0"
                      >
                        Remove
                      </button>
                    </div>
                  ))}

                  {admins.map((admin) => (
                    <div
                      key={admin.uid}
                      className="flex items-center justify-between gap-4 pt-3 border-t border-slate-800/70"
                    >
                      <div className="min-w-0">
                        <p className="text-white font-medium truncate">{admin.email}</p>
                        <p className="text-xs text-slate-400 font-mono truncate">
                          {admin.label ? `${admin.label} · ` : ''}
                          UID: {admin.uid}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleRemoveAdmin(admin.uid)}
                        className="px-3 py-1.5 text-xs text-rose-400 hover:bg-rose-500/10 rounded-md cursor-pointer shrink-0"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Secondary / optional UID grant */}
              <details className="bg-[#0F1623] border border-slate-800 rounded-xl p-6 group">
                <summary className="text-sm font-semibold text-slate-300 hover:text-white cursor-pointer select-none">
                  Advanced: Grant by Firebase User UID
                </summary>
                <form onSubmit={handleAddAdmin} className="space-y-4 pt-4 mt-4 border-t border-slate-800">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="adm-uid" className="block text-xs font-medium text-slate-300 mb-1.5">
                        Firebase User UID
                      </label>
                      <input
                        id="adm-uid"
                        type="text"
                        required
                        value={newAdminUid}
                        onChange={(e) => setNewAdminUid(e.target.value)}
                        placeholder="User UID"
                        className="w-full px-3.5 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm font-mono text-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="adm-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                        Google Email
                      </label>
                      <input
                        id="adm-email"
                        type="email"
                        required
                        value={newAdminEmail}
                        onChange={(e) => setNewAdminEmail(e.target.value)}
                        placeholder="staff@example.com"
                        className="w-full px-3.5 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm text-white focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="adm-label" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Label (Optional)
                    </label>
                    <input
                      id="adm-label"
                      type="text"
                      maxLength={80}
                      value={newAdminLabel}
                      onChange={(e) => setNewAdminLabel(e.target.value)}
                      placeholder="Order Manager"
                      className="w-full px-3.5 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm text-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 border border-slate-700 hover:border-slate-500 text-slate-200 font-semibold text-sm rounded-lg cursor-pointer"
                  >
                    Add by UID
                  </button>
                </form>
              </details>
            </div>
          )}
        </main>
      </div>

      {showAccountModal && (
        <AdminAccountFormModal
          initial={editingAccount}
          onSave={handleSaveAccount}
          onClose={() => {
            setShowAccountModal(false);
            setEditingAccount(null);
          }}
        />
      )}
    </div>
  );
}
