import type { Timestamp } from 'firebase/firestore';
import storeLogoUrl from '../assets/vinu-logo.jpg?inline';

export const STORE_LOGO_PATH = storeLogoUrl;
export const STORE_LOGO_FALLBACK_PATH = '/pwa-192x192.png';
export const BOOTSTRAPPED_ADMIN_EMAIL = 'slvibevlogs@gmail.com';
export const BOOTSTRAPPED_ADMIN_EMAILS = [
  BOOTSTRAPPED_ADMIN_EMAIL,
  'pasindugilhara40@gmail.com',
  'kenujapasandul24@gmail.com',
] as const;

export const REGIONS = ['SG', 'IND', 'BD', 'ME', 'TH', 'ID', 'Other'] as const;
export type AccountRegion = (typeof REGIONS)[number];

export const RANKS = [
  'Grandmaster',
  'Master',
  'Heroic',
  'Diamond',
  'Platinum',
  'Gold',
  'Unranked',
] as const;
export type AccountRank = (typeof RANKS)[number];

export const BIND_TYPES = ['Facebook', 'Google', 'VK', 'Twitter'] as const;
export type AccountBindType = (typeof BIND_TYPES)[number];

export const ACCOUNT_STATUSES = ['available', 'reserved', 'sold'] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const COVER_THEMES = [
  'obsidian-cyan',
  'molten-gold',
  'crimson-blaze',
  'frost-blue',
  'emerald-venom',
] as const;
export type CoverTheme = (typeof COVER_THEMES)[number];

export const PAYMENT_METHODS = [
  'Bank Transfer',
  'EzCash',
  'mCash',
  'Direct Meet',
] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const ORDER_STATUSES = [
  'pending',
  'contacted',
  'completed',
  'cancelled',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Validation constants mirrored verbatim from firebase-blueprint.json & firestore.rules */
export const VALIDATION = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  emailDocIdPattern: /^[a-zA-Z0-9_.@+-]{3,150}$/,
  uidDigitsPattern: /^[0-9]*$/,
  phonePattern: /^[0-9+\-\s]+$/,
  whatsappDigitsPattern: /^[0-9]+$/,
  httpsPattern: /^https:\/\/.+/,
  mediaRefPattern: /^(https:\/\/.+|media:\/\/[a-zA-Z0-9_-]+)$/,
  mediaDataUrlMax: 200_000,
  titleMin: 3,
  titleMax: 120,
  gameUidMax: 24,
  priceMin: 1,
  priceMax: 10_000_000,
  levelMin: 1,
  levelMax: 100,
  likesMax: 10_000_000,
  evoMax: 50,
  highlightsMax: 400,
  descriptionMax: 1500,
  urlMax: 500,
  galleryMax: 8,
  buyerNameMin: 2,
  buyerNameMax: 80,
  buyerPhoneMin: 7,
  buyerPhoneMax: 20,
  noteMax: 400,
  storeNameMin: 2,
  storeNameMax: 60,
  sellerNameMin: 2,
  sellerNameMax: 60,
  taglineMax: 140,
  whatsappDisplayMin: 7,
  whatsappDisplayMax: 24,
  whatsappDigitsMin: 9,
  whatsappDigitsMax: 15,
  announcementMax: 160,
  paymentInfoMax: 500,
} as const;

export interface AccountRecord {
  id: string;
  title: string;
  gameUid: string;
  priceLkr: number;
  originalPriceLkr?: number;
  region: AccountRegion;
  level: number;
  likes: number;
  rank: AccountRank;
  bindType: AccountBindType;
  evoCount: number;
  evoHighlights: string;
  bundlesHighlights: string;
  description: string;
  coverTheme: CoverTheme;
  imageUrl: string;
  videoUrl?: string;
  galleryUrls: string[];
  status: AccountStatus;
  featured: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AccountFormInput {
  title: string;
  gameUid: string;
  priceLkr: number;
  originalPriceLkr: number;
  region: AccountRegion;
  level: number;
  likes: number;
  rank: AccountRank;
  bindType: AccountBindType;
  evoCount: number;
  evoHighlights: string;
  bundlesHighlights: string;
  description: string;
  coverTheme: CoverTheme;
  imageUrl: string;
  videoUrl: string;
  galleryUrls: string[];
  status: AccountStatus;
  featured: boolean;
}

export interface OrderRecord {
  id: string;
  accountId: string;
  accountTitle: string;
  accountGameUid: string;
  accountPriceLkr: number;
  buyerUid: string;
  buyerEmail: string;
  buyerName: string;
  buyerPhone: string;
  paymentMethod: PaymentMethod;
  buyerNote: string;
  status: OrderStatus;
  adminNote: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface StoreSettings {
  storeName: string;
  sellerName: string;
  tagline: string;
  whatsappDisplay: string;
  whatsappNumber: string;
  announcement: string;
  paymentInfo: string;
  whatsappChannelUrl?: string;
  youtubeUrl?: string;
  updatedAt?: Timestamp | null;
}

export interface AdminEntry {
  uid: string;
  email: string;
  label: string;
  grantedBy: string;
  createdAt?: Timestamp | null;
}

export interface AdminEmailEntry {
  key: string;
  email: string;
  label: string;
  grantedBy: string;
  createdAt?: Timestamp | null;
}

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'Vinu Store',
  sellerName: 'Admin Vinu',
  tagline: 'SG Region Trusted Account Seller',
  whatsappDisplay: '074 376 6060',
  whatsappNumber: '94743766060',
  announcement: '',
  paymentInfo:
    'Commercial Bank: 8031922179 (MR HMPGK) | EzCash: 0767317481. Always confirm account availability on WhatsApp before sending payment and share your slip in chat for full recovery handover.',
  whatsappChannelUrl: '',
  youtubeUrl: '',
};

export const COVER_THEME_STYLES: Record<
  CoverTheme,
  {
    label: string;
    gradient: string;
    accentText: string;
    glowColor: string;
    borderTint: string;
  }
> = {
  'obsidian-cyan': {
    label: 'Electric Cyan',
    gradient: 'from-[#091828] via-[#0c1422] to-[#080b12]',
    accentText: 'text-sky-400',
    glowColor: 'rgba(56, 189, 248, 0.22)',
    borderTint: 'border-sky-500/20',
  },
  'molten-gold': {
    label: 'Molten Gold',
    gradient: 'from-[#221808] via-[#131217] to-[#080b12]',
    accentText: 'text-amber-400',
    glowColor: 'rgba(245, 158, 11, 0.22)',
    borderTint: 'border-amber-500/20',
  },
  'crimson-blaze': {
    label: 'Crimson Blaze',
    gradient: 'from-[#240b0f] via-[#140e16] to-[#080b12]',
    accentText: 'text-rose-400',
    glowColor: 'rgba(244, 63, 94, 0.22)',
    borderTint: 'border-rose-500/20',
  },
  'frost-blue': {
    label: 'Arctic Blue',
    gradient: 'from-[#0a1a2a] via-[#10192b] to-[#080b12]',
    accentText: 'text-cyan-300',
    glowColor: 'rgba(34, 211, 238, 0.2)',
    borderTint: 'border-cyan-500/20',
  },
  'emerald-venom': {
    label: 'Emerald Strike',
    gradient: 'from-[#071f18] via-[#0c1619] to-[#080b12]',
    accentText: 'text-emerald-400',
    glowColor: 'rgba(16, 185, 129, 0.2)',
    borderTint: 'border-emerald-500/20',
  },
};

export type AppRoute =
  | 'store'
  | 'accounts'
  | 'payments'
  | 'about'
  | 'how-to-buy'
  | 'contact'
  | 'orders'
  | 'privacy'
  | 'terms'
  | 'admin';
