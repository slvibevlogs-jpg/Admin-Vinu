import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, MessageCircle, ShoppingBag } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { OrderRecord, OrderStatus, StoreSettings } from '../lib/types';
import {
  buildOrderConfirmMessage,
  buildWhatsAppUrl,
  extractErrorMessage,
  formatLkr,
  formatTimestamp,
} from '../lib/format';
import { cancelBuyerOrder, fetchBuyerOrders } from '../lib/storeService';
import { signInWithGoogle, signOutUser } from '../lib/firebase';

interface MyOrdersViewProps {
  user: User | null;
  authReady: boolean;
  settings: StoreSettings;
  onBackToStore: () => void;
}

const ORDER_STATUS_STYLE: Record<OrderStatus, { label: string; className: string }> = {
  pending: { label: 'Pending Confirmation', className: 'text-amber-600 dark:text-amber-400' },
  contacted: { label: 'In Progress', className: 'text-sky-600 dark:text-sky-400' },
  completed: { label: 'Completed', className: 'text-emerald-600 dark:text-emerald-400' },
  cancelled: { label: 'Cancelled', className: 'text-slate-500 dark:text-slate-400' },
};

export function MyOrdersView({
  user,
  authReady,
  settings,
  onBackToStore,
}: MyOrdersViewProps) {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const list = await fetchBuyerOrders(user.uid);
      setOrders(list);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authReady && user) {
      void loadOrders();
    } else {
      setOrders([]);
    }
  }, [authReady, user, loadOrders]);

  const handleCancel = async (orderId: string) => {
    setCancellingId(orderId);
    setError('');
    try {
      await cancelBuyerOrder(orderId);
      setConfirmCancelId(null);
      await loadOrders();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 min-h-[70vh]">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors mb-3 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Store
          </button>
          <div className="flex items-center gap-3.5">
            <span className="w-11 h-11 rounded-xl bg-sky-500/15 border border-sky-500/25 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            </span>
            <div>
              <h1 className="font-display text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
                My Orders
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                Track buy requests placed with your Google account.
              </p>
            </div>
          </div>
        </div>

        {user && (
          <div className="flex items-center gap-4 text-sm">
            <span className="text-slate-600 dark:text-slate-400 truncate max-w-[200px]">{user.email}</span>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="px-3.5 py-2 border border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 text-slate-800 dark:text-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              Sign out
            </button>
          </div>
        )}
      </div>

      {!authReady ? (
        <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">Checking sign-in status...</div>
      ) : !user ? (
        <div className="max-w-md mx-auto py-16 text-center space-y-5">
          <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Sign in to view your orders</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Your buy requests and contact numbers are kept private and visible only to you and {settings.sellerName}.
          </p>
          <button
            type="button"
            onClick={() => {
              setError('');
              void signInWithGoogle().catch((err) => setError(extractErrorMessage(err)));
            }}
            className="px-6 py-3 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer"
          >
            Sign in with Google
          </button>
          {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
        </div>
      ) : loading ? (
        <div className="py-12 space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-white dark:bg-[#0F1623] border border-slate-200 dark:border-slate-800 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="py-8 space-y-4">
          {error && (
            <p className="text-sm text-rose-600 dark:text-rose-400 pb-2" role="alert">
              {error}
            </p>
          )}

          {orders.length === 0 ? (
            <div className="py-16 text-center border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-[#0F1623] px-6 space-y-4 shadow-sm dark:shadow-none">
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">No orders yet</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                When you place a buy request for an account in {settings.storeName}, it will appear here for tracking.
              </p>
              <button
                type="button"
                onClick={onBackToStore}
                className="px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer"
              >
                Browse Accounts
              </button>
            </div>
          ) : (
            orders.map((order) => {
              const statusInfo = ORDER_STATUS_STYLE[order.status];
              return (
                <div
                  key={order.id}
                  className="bg-white dark:bg-[#0F1623] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-sm dark:shadow-none"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className={`font-semibold ${statusInfo.className}`}>
                        {statusInfo.label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatTimestamp(order.createdAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono truncate max-w-[140px]">Ref {order.id.slice(0, 8)}</span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white truncate">
                      {order.accountTitle}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono text-amber-600 dark:text-amber-400 font-medium tabular-nums">
                        {formatLkr(order.accountPriceLkr)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{order.paymentMethod}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{order.buyerPhone}</span>
                    </div>
                    {order.adminNote && (
                      <p className="text-xs text-slate-700 dark:text-slate-300 pt-1">
                        Seller note: {order.adminNote}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <a
                      href={buildWhatsAppUrl(
                        settings.whatsappNumber,
                        buildOrderConfirmMessage(order),
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-medium rounded-lg transition-colors whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp Seller
                    </a>

                    {order.status === 'pending' && (
                      confirmCancelId === order.id ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={cancellingId === order.id}
                            onClick={() => void handleCancel(order.id)}
                            className="px-3 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-60"
                          >
                            {cancellingId === order.id ? 'Cancelling...' : 'Confirm Cancel'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(null)}
                            className="px-2.5 py-2 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                          >
                            Keep
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(order.id)}
                          className="px-3.5 py-2 border border-slate-300 dark:border-slate-700 hover:border-rose-500/50 text-slate-700 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-300 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Cancel
                        </button>
                      )
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </main>
  );
}
