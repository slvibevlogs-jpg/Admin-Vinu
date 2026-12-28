import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { extractMediaId, sanitizeHttpsUrl } from './format';
import {
  compressImageFileToDataUrl,
  type CompressedImageResult,
} from './imageUpload';
import {
  BOOTSTRAPPED_ADMIN_EMAILS,
  DEFAULT_STORE_SETTINGS,
  VALIDATION,
  type AccountFormInput,
  type AccountRecord,
  type AccountStatus,
  type AdminEmailEntry,
  type AdminEntry,
  type OrderRecord,
  type OrderStatus,
  type PaymentMethod,
  type StoreSettings,
} from './types';

const mediaDataUrlCache = new Map<string, string>();
const mediaInFlightCache = new Map<string, Promise<string>>();

export function getCachedMediaUrl(rawSrc: string): string | null {
  const trimmed = rawSrc.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('blob:')) {
    return trimmed;
  }
  if (trimmed.startsWith('https://')) {
    return sanitizeHttpsUrl(trimmed);
  }
  return mediaDataUrlCache.get(trimmed) ?? null;
}

export async function resolveMediaSource(rawSrc: string): Promise<string> {
  const trimmed = rawSrc.trim();
  if (!trimmed) return '';
  const cached = getCachedMediaUrl(trimmed);
  if (cached !== null) return cached;

  const mediaId = extractMediaId(trimmed);
  if (!mediaId) return '';

  const inFlight = mediaInFlightCache.get(trimmed);
  if (inFlight) return inFlight;

  const promise = (async () => {
    try {
      const snap = await getDoc(doc(db, 'media', mediaId));
      if (!snap.exists()) return '';
      const dataUrl = String(snap.data()?.dataUrl ?? '');
      if (!dataUrl.startsWith('data:image/')) return '';
      mediaDataUrlCache.set(trimmed, dataUrl);
      return dataUrl;
    } catch {
      return '';
    } finally {
      mediaInFlightCache.delete(trimmed);
    }
  })();

  mediaInFlightCache.set(trimmed, promise);
  return promise;
}

export async function uploadCompressedMedia(
  compressed: CompressedImageResult,
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('You must be signed in as admin to upload screenshots.');
  }
  if (compressed.dataUrl.length > VALIDATION.mediaDataUrlMax) {
    throw new Error('Compressed screenshot exceeds the maximum upload size.');
  }
  const colPath = 'media';
  try {
    const ref = await addDoc(collection(db, colPath), {
      dataUrl: compressed.dataUrl,
      mimeType: compressed.mimeType,
      createdBy: uid,
      createdAt: serverTimestamp(),
    });
    const mediaRef = `media://${ref.id}`;
    mediaDataUrlCache.set(mediaRef, compressed.dataUrl);
    return mediaRef;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, colPath);
  }
}

export async function uploadGalleryImageFile(file: File): Promise<string> {
  const compressed = await compressImageFileToDataUrl(file);
  return uploadCompressedMedia(compressed);
}

export async function deleteMediaByRef(rawSrc: string): Promise<void> {
  const mediaId = extractMediaId(rawSrc);
  if (!mediaId) return;
  try {
    mediaDataUrlCache.delete(rawSrc.trim());
    await deleteDoc(doc(db, 'media', mediaId));
  } catch {
    // Best-effort cleanup so listing updates/deletes are never blocked
  }
}

export async function cleanupMediaRefs(refs: string[]): Promise<void> {
  const uniqueIds = Array.from(
    new Set(refs.map((r) => r.trim()).filter((r) => Boolean(extractMediaId(r)))),
  );
  await Promise.allSettled(uniqueIds.map((ref) => deleteMediaByRef(ref)));
}

export function normalizeEmailKey(email: string): string {
  return email.trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
}

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function buildValidatedAccountPayload(input: AccountFormInput) {
  const title = clampString(input.title, VALIDATION.titleMax);
  if (title.length < VALIDATION.titleMin) {
    throw new Error(`Title must be at least ${VALIDATION.titleMin} characters.`);
  }
  const gameUid = input.gameUid.replace(/[^0-9]/g, '').slice(0, VALIDATION.gameUidMax);
  const priceLkr = Number(input.priceLkr);
  if (!Number.isFinite(priceLkr) || priceLkr < VALIDATION.priceMin || priceLkr > VALIDATION.priceMax) {
    throw new Error(`Price must be between Rs. ${VALIDATION.priceMin} and Rs. ${VALIDATION.priceMax.toLocaleString()}.`);
  }
  const originalPriceLkrRaw = Number(input.originalPriceLkr) || 0;
  const originalPriceLkr =
    originalPriceLkrRaw > 0 && originalPriceLkrRaw <= VALIDATION.priceMax
      ? Math.round(originalPriceLkrRaw)
      : 0;
  const level = Math.min(VALIDATION.levelMax, Math.max(VALIDATION.levelMin, Math.round(Number(input.level) || 1)));
  const likes = Math.min(VALIDATION.likesMax, Math.max(0, Math.round(Number(input.likes) || 0)));
  const evoCount = Math.min(VALIDATION.evoMax, Math.max(0, Math.round(Number(input.evoCount) || 0)));
  const imageUrl = clampString(input.imageUrl, VALIDATION.urlMax);
  if (imageUrl && !VALIDATION.mediaRefPattern.test(imageUrl)) {
    throw new Error('Cover image must be an uploaded screenshot or valid https:// link.');
  }
  const videoUrl = clampString(input.videoUrl ?? '', VALIDATION.urlMax);
  if (videoUrl && !VALIDATION.httpsPattern.test(videoUrl)) {
    throw new Error('Account showcase video URL must start with https://');
  }
  const galleryUrls = input.galleryUrls
    .map((u) => clampString(u, VALIDATION.urlMax))
    .filter((u) => u.length > 0)
    .slice(0, VALIDATION.galleryMax);
  for (const url of galleryUrls) {
    if (!VALIDATION.mediaRefPattern.test(url)) {
      throw new Error('All screenshots must be uploaded from gallery or valid https:// links.');
    }
  }

  return {
    title,
    gameUid,
    priceLkr,
    originalPriceLkr,
    region: input.region,
    level,
    likes,
    rank: input.rank,
    bindType: input.bindType,
    evoCount,
    evoHighlights: clampString(input.evoHighlights, VALIDATION.highlightsMax),
    bundlesHighlights: clampString(input.bundlesHighlights, VALIDATION.highlightsMax),
    description: clampString(input.description, VALIDATION.descriptionMax),
    coverTheme: input.coverTheme,
    imageUrl,
    videoUrl,
    galleryUrls,
    status: input.status,
    featured: Boolean(input.featured),
  };
}

export async function checkIsAdminUser(uid: string, email: string | null | undefined, emailVerified: boolean): Promise<boolean> {
  if (!uid || !emailVerified) return false;
  const normalizedEmail = email?.trim().toLowerCase() ?? '';
  if (BOOTSTRAPPED_ADMIN_EMAILS.some((adminEmail) => adminEmail.toLowerCase() === normalizedEmail)) {
    return true;
  }
  try {
    const uidSnap = await getDoc(doc(db, 'admins', uid));
    if (uidSnap.exists()) return true;
  } catch {
    // Continue checking email allowlist
  }
  if (!normalizedEmail || !VALIDATION.emailDocIdPattern.test(normalizedEmail)) return false;

  const key = normalizeEmailKey(normalizedEmail);
  const checks = [getDoc(doc(db, 'adminEmails', normalizedEmail))];
  if (key && VALIDATION.idPattern.test(key) && key !== normalizedEmail) {
    checks.push(getDoc(doc(db, 'adminEmails', key)));
  }

  const results = await Promise.allSettled(checks);

  const directResult = results[0];
  if (directResult?.status === 'fulfilled' && directResult.value.exists()) {
    const rawData = directResult.value.data();
    if (!rawData || typeof rawData.email !== 'string' || !rawData.email.trim()) {
      return true;
    }
    if (rawData.email.trim().toLowerCase() === normalizedEmail) {
      return true;
    }
  }

  const keyedResult = results[1];
  if (keyedResult?.status === 'fulfilled' && keyedResult.value.exists()) {
    const storedEmail = String(keyedResult.value.data()?.email ?? '').trim().toLowerCase();
    if (storedEmail === normalizedEmail) {
      return true;
    }
  }

  return false;
}

export function subscribePublicAccounts(
  onData: (accounts: AccountRecord[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const colPath = 'accounts';
  const q = query(collection(db, colPath), orderBy('createdAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: AccountRecord[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AccountRecord, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, colPath);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function fetchStoreSettings(): Promise<StoreSettings> {
  const path = 'settings/store';
  try {
    const snap = await getDoc(doc(db, 'settings', 'store'));
    if (!snap.exists()) return DEFAULT_STORE_SETTINGS;
    return {
      ...DEFAULT_STORE_SETTINGS,
      ...(snap.data() as Partial<StoreSettings>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveStoreSettings(settings: Omit<StoreSettings, 'updatedAt'>): Promise<void> {
  const path = 'settings/store';
  const storeName = clampString(settings.storeName, VALIDATION.storeNameMax);
  const sellerName = clampString(settings.sellerName, VALIDATION.sellerNameMax);
  const whatsappDisplay = clampString(settings.whatsappDisplay, VALIDATION.whatsappDisplayMax);
  const whatsappNumber = settings.whatsappNumber.replace(/[^0-9]/g, '').slice(0, VALIDATION.whatsappDigitsMax);
  if (storeName.length < VALIDATION.storeNameMin) {
    throw new Error('Store name must be at least 2 characters.');
  }
  if (sellerName.length < VALIDATION.sellerNameMin) {
    throw new Error('Seller name must be at least 2 characters.');
  }
  if (whatsappDisplay.length < VALIDATION.whatsappDisplayMin) {
    throw new Error('Please enter a valid display WhatsApp number.');
  }
  if (whatsappNumber.length < VALIDATION.whatsappDigitsMin || !VALIDATION.whatsappDigitsPattern.test(whatsappNumber)) {
    throw new Error('WhatsApp digits must contain 9 to 15 numbers (e.g., 94743766060).');
  }

  const whatsappChannelUrl = clampString(settings.whatsappChannelUrl ?? '', 300);
  const youtubeUrl = clampString(settings.youtubeUrl ?? '', 300);
  if (whatsappChannelUrl && !VALIDATION.httpsPattern.test(whatsappChannelUrl)) {
    throw new Error('WhatsApp Channel URL must start with https://');
  }
  if (youtubeUrl && !VALIDATION.httpsPattern.test(youtubeUrl)) {
    throw new Error('YouTube Channel URL must start with https://');
  }

  try {
    await setDoc(doc(db, 'settings', 'store'), {
      storeName,
      sellerName,
      tagline: clampString(settings.tagline, VALIDATION.taglineMax),
      whatsappDisplay,
      whatsappNumber,
      announcement: clampString(settings.announcement, VALIDATION.announcementMax),
      paymentInfo: clampString(settings.paymentInfo, VALIDATION.paymentInfoMax),
      whatsappChannelUrl,
      youtubeUrl,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createAccountListing(input: AccountFormInput): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in as admin to add an account.');
  const payload = buildValidatedAccountPayload(input);
  const colPath = 'accounts';
  try {
    const ref = await addDoc(collection(db, colPath), {
      ...payload,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, colPath);
  }
}

export async function updateAccountListing(accountId: string, input: AccountFormInput): Promise<void> {
  const payload = buildValidatedAccountPayload(input);
  const docPath = `accounts/${accountId}`;
  try {
    await updateDoc(doc(db, 'accounts', accountId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function updateAccountStatus(accountId: string, status: AccountStatus): Promise<void> {
  const docPath = `accounts/${accountId}`;
  try {
    await updateDoc(doc(db, 'accounts', accountId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteAccountListing(accountId: string): Promise<void> {
  const docPath = `accounts/${accountId}`;
  try {
    await deleteDoc(doc(db, 'accounts', accountId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function createPurchaseOrder(params: {
  account: AccountRecord;
  buyerName: string;
  buyerPhone: string;
  paymentMethod: PaymentMethod;
  buyerNote: string;
}): Promise<OrderRecord> {
  const user = auth.currentUser;
  if (!user || !user.email || !user.emailVerified) {
    throw new Error('Please sign in with your verified Google account to place an order.');
  }
  const buyerName = clampString(params.buyerName, VALIDATION.buyerNameMax);
  const buyerPhone = clampString(params.buyerPhone, VALIDATION.buyerPhoneMax);
  const buyerNote = clampString(params.buyerNote, VALIDATION.noteMax);
  if (buyerName.length < VALIDATION.buyerNameMin) {
    throw new Error('Please enter your name (at least 2 characters).');
  }
  if (buyerPhone.length < VALIDATION.buyerPhoneMin || !VALIDATION.phonePattern.test(buyerPhone)) {
    throw new Error('Please enter a valid phone or WhatsApp number.');
  }
  if (params.account.status === 'sold') {
    throw new Error('This account has already been sold.');
  }

  const colPath = 'orders';
  try {
    const ref = await addDoc(collection(db, colPath), {
      accountId: params.account.id,
      accountTitle: params.account.title,
      accountGameUid: params.account.gameUid,
      accountPriceLkr: params.account.priceLkr,
      buyerUid: user.uid,
      buyerEmail: user.email,
      buyerName,
      buyerPhone,
      paymentMethod: params.paymentMethod,
      buyerNote,
      status: 'pending',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: ref.id,
      accountId: params.account.id,
      accountTitle: params.account.title,
      accountGameUid: params.account.gameUid,
      accountPriceLkr: params.account.priceLkr,
      buyerUid: user.uid,
      buyerEmail: user.email,
      buyerName,
      buyerPhone,
      paymentMethod: params.paymentMethod,
      buyerNote,
      status: 'pending',
      adminNote: '',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, colPath);
  }
}

export async function fetchBuyerOrders(buyerUid: string): Promise<OrderRecord[]> {
  const colPath = 'orders';
  try {
    const q = query(
      collection(db, colPath),
      where('buyerUid', '==', buyerUid),
      limit(50),
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<OrderRecord, 'id'>),
    }));
    list.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function cancelBuyerOrder(orderId: string): Promise<void> {
  const docPath = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export function subscribeAllOrdersAdmin(
  onData: (orders: OrderRecord[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const colPath = 'orders';
  const q = query(collection(db, colPath), orderBy('createdAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: OrderRecord[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<OrderRecord, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, colPath);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function updateOrderAdmin(
  orderId: string,
  status: OrderStatus,
  adminNote: string,
): Promise<void> {
  const docPath = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      adminNote: clampString(adminNote, VALIDATION.noteMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function completeOrderAndMarkSold(order: OrderRecord, adminNote: string): Promise<void> {
  const path = `orders/${order.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', order.id), {
      status: 'completed',
      adminNote: clampString(adminNote, VALIDATION.noteMax),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'accounts', order.accountId), {
      status: 'sold',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function reserveOrderAccount(order: OrderRecord, adminNote: string): Promise<void> {
  const path = `orders/${order.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', order.id), {
      status: 'contacted',
      adminNote: clampString(adminNote, VALIDATION.noteMax),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'accounts', order.accountId), {
      status: 'reserved',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteOrderAdmin(orderId: string): Promise<void> {
  const docPath = `orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function fetchAdminsList(): Promise<AdminEntry[]> {
  const colPath = 'admins';
  try {
    const snap = await getDocs(query(collection(db, colPath), limit(50)));
    return snap.docs.map((d) => {
      const data = d.data() as Partial<Omit<AdminEntry, 'uid'>>;
      return {
        uid: d.id,
        email: typeof data.email === 'string' && data.email.trim() ? data.email.trim() : d.id,
        label: typeof data.label === 'string' ? data.label : '',
        grantedBy: typeof data.grantedBy === 'string' ? data.grantedBy : 'firebase-console',
        createdAt: data.createdAt ?? null,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function addAdminEntry(params: { uid: string; email: string; label: string }): Promise<void> {
  const actorUid = auth.currentUser?.uid;
  if (!actorUid) throw new Error('Admin authentication required.');
  const targetUid = params.uid.trim();
  const email = params.email.trim().slice(0, 150);
  const label = params.label.trim().slice(0, 80);
  if (!VALIDATION.idPattern.test(targetUid) || targetUid.length > 128) {
    throw new Error('Please enter a valid Firebase user UID.');
  }
  if (!email.includes('@')) {
    throw new Error('Please enter a valid admin email address.');
  }
  const path = `admins/${targetUid}`;
  try {
    await setDoc(doc(db, 'admins', targetUid), {
      email,
      label,
      grantedBy: actorUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminEntry(targetUid: string): Promise<void> {
  const path = `admins/${targetUid}`;
  try {
    await deleteDoc(doc(db, 'admins', targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAdminEmailsList(): Promise<AdminEmailEntry[]> {
  const colPath = 'adminEmails';
  try {
    const snap = await getDocs(query(collection(db, colPath), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data() as Partial<Omit<AdminEmailEntry, 'key'>>;
      return {
        key: d.id,
        email: typeof data.email === 'string' && data.email.trim() ? data.email.trim() : d.id,
        label: typeof data.label === 'string' ? data.label : '',
        grantedBy: typeof data.grantedBy === 'string' ? data.grantedBy : 'firebase-console',
        createdAt: data.createdAt ?? null,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function addAdminEmail(params: { email: string; label: string }): Promise<void> {
  const actorUid = auth.currentUser?.uid;
  if (!actorUid) throw new Error('Admin authentication required.');
  const email = params.email.trim().toLowerCase().slice(0, 150);
  const label = params.label.trim().slice(0, 80);
  if (email.length < 5 || !email.includes('@') || !email.includes('.')) {
    throw new Error('Please enter a valid Gmail or Google email address.');
  }
  if (!VALIDATION.emailDocIdPattern.test(email)) {
    throw new Error('This email address format cannot be added.');
  }
  const directRef = doc(db, 'adminEmails', email);
  const path = `adminEmails/${email}`;
  try {
    const existingSnap = await getDoc(directRef);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      if (typeof existingData?.grantedBy === 'string' && existingData?.createdAt) {
        await updateDoc(directRef, {
          email,
          label,
        });
      } else {
        await deleteDoc(directRef);
        await setDoc(directRef, {
          email,
          label,
          grantedBy: actorUid,
          createdAt: serverTimestamp(),
        });
      }
    } else {
      await setDoc(directRef, {
        email,
        label,
        grantedBy: actorUid,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeAdminEmail(emailKey: string): Promise<void> {
  const docId = emailKey.trim();
  if (!VALIDATION.emailDocIdPattern.test(docId)) {
    throw new Error('Invalid admin email record ID.');
  }
  const path = `adminEmails/${docId}`;
  try {
    await deleteDoc(doc(db, 'adminEmails', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
