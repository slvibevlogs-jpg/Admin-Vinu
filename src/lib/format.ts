import type { Timestamp } from 'firebase/firestore';
import type { AccountRecord, OrderRecord } from './types';

export function formatLkr(amount: number): string {
  if (!Number.isFinite(amount)) return 'Rs. 0';
  return `Rs. ${Math.round(amount).toLocaleString('en-LK')}`;
}

export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return '0';
  return Math.round(n).toLocaleString('en-US');
}

export function formatTimestamp(ts?: Timestamp | null): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Just now';
  const date = ts.toDate();
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function sanitizeHttpsUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (!trimmed.startsWith('https://')) return '';
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

const MEDIA_REF_PREFIX = 'media://';
const VALID_MEDIA_ID = /^[a-zA-Z0-9_-]{1,128}$/;

export function extractMediaId(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith(MEDIA_REF_PREFIX)) return null;
  const id = trimmed.slice(MEDIA_REF_PREFIX.length);
  return VALID_MEDIA_ID.test(id) ? id : null;
}

export function sanitizeMediaSource(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (extractMediaId(trimmed)) return trimmed;
  return sanitizeHttpsUrl(trimmed);
}

export function normalizeWhatsAppDigits(input: string): string {
  const digits = input.replace(/[^0-9]/g, '');
  if (digits.startsWith('0') && digits.length === 10) {
    return `94${digits.slice(1)}`;
  }
  return digits;
}

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  const cleanDigits = normalizeWhatsAppDigits(phoneDigits || '94743766060');
  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(message)}`;
}

export function buildAccountInquiryMessage(account: AccountRecord): string {
  const lines = [
    `Hi Vinu Store, I'm interested in buying this Free Fire account:`,
    `Account: ${account.title}`,
    account.gameUid ? `UID: ${account.gameUid}` : null,
    `Region: ${account.region} | Lv.${account.level} | ${account.rank}`,
    `Bind: ${account.bindType} | Price: ${formatLkr(account.priceLkr)}`,
    `Please confirm availability and payment details.`,
  ].filter(Boolean);
  return lines.join('\n');
}

export function buildOrderConfirmMessage(order: OrderRecord): string {
  return [
    `Hi Vinu Store, I just placed a buy order on the website!`,
    `Order ID: ${order.id}`,
    `Account: ${order.accountTitle}`,
    order.accountGameUid ? `UID: ${order.accountGameUid}` : null,
    `Price: ${formatLkr(order.accountPriceLkr)}`,
    `Name: ${order.buyerName}`,
    `Phone: ${order.buyerPhone}`,
    `Payment: ${order.paymentMethod}`,
    order.buyerNote ? `Note: ${order.buyerNote}` : null,
  ]
    .filter(Boolean)
    .join('\n');
}

export function extractErrorMessage(err: unknown): string {
  if (!err) return 'An unexpected error occurred.';
  const raw = err instanceof Error ? err.message : String(err);
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed && typeof parsed.error === 'string') {
      if (parsed.error.toLowerCase().includes('quota exceeded')) {
        return 'Daily database quota exceeded. Please try again after midnight Pacific.';
      }
      if (parsed.error.toLowerCase().includes('missing or insufficient permissions')) {
        return 'Permission denied. Please verify you are signed in with an authorized account.';
      }
      return parsed.error;
    }
  } catch {
    // plain message
  }
  if (raw.toLowerCase().includes('auth/unauthorized-domain') || raw.toLowerCase().includes('unauthorized-domain')) {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `Domain "${host}" is not authorized for Google Sign-In yet (auth/unauthorized-domain). Add "${host}" in Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (raw.toLowerCase().includes('popup-closed-by-user')) {
    return 'Sign-in popup was closed before completing.';
  }
  if (raw.toLowerCase().includes('popup-blocked')) {
    return 'Sign-in popup was blocked by your browser. Please allow popups and try again.';
  }
  return raw;
}
