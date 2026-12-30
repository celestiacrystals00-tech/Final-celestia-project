import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import type { GameItem, StoreBanner, StoreOffer } from '../data/catalog';
import type { SupportMessageItem } from '../types/support';
import { auth, db } from './firebase';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function requireSignedInAdmin(): void {
  if (!auth.currentUser) {
    throw new Error('Administrator Google sign-in is required to save changes permanently to the cloud.');
  }
}

export function stripUrlQuery(url: string): string {
  return url.trim().replace(/[?#].*$/, '');
}

export function urlToMediaAssetId(url: string): string | null {
  const clean = stripUrlQuery(url);
  const match = clean.match(/^\/media\/uploads\/([^/?#]+)$/i);
  if (!match) return null;
  return match[1].replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
}

export interface SectionTimestamps {
  settings: number;
  content: number;
  games: number;
  banners: number;
  offers: number;
  paymentMethods: number;
  reviews: number;
}

export function zeroSectionTimestamps(): SectionTimestamps {
  return {
    settings: 0,
    content: 0,
    games: 0,
    banners: 0,
    offers: 0,
    paymentMethods: 0,
    reviews: 0,
  };
}

export interface CloudPaymentMethod {
  method: 'baridimob' | 'ccp' | 'binance';
  firstName?: string;
  lastName?: string;
  accountDetails: string;
  instructions: string;
  editable: boolean;
  updatedAt: string;
  updatedAtMs?: number;
}

export interface CloudReviewPhoto {
  id: string;
  url: string;
  approved: boolean;
}

export interface CloudReviewItem {
  id: string;
  rating: number;
  comment: string;
  name: string | null;
  orderReference: string | null;
  status: 'approved' | 'pending' | 'rejected';
  photos?: CloudReviewPhoto[];
  createdAt: string;
  updatedAtMs?: number;
}

export interface CloudCatalogMeta {
  settingsUpdatedAtMs: number;
  contentUpdatedAtMs: number;
  gamesUpdatedAtMs: number;
  bannersUpdatedAtMs: number;
  offersUpdatedAtMs: number;
  paymentMethodsUpdatedAtMs: number;
  reviewsUpdatedAtMs: number;
  deletedGameSlugs: string[];
}

export interface CloudStoreSnapshot {
  settingsUpdatedAtMs: number;
  contentUpdatedAtMs: number;
  maxGameMs: number;
  maxBannerMs: number;
  maxOfferMs: number;
  maxPaymentMethodMs: number;
  maxReviewMs: number;
  maxUpdatedAtMs: number;
  sectionTimestamps: SectionTimestamps;
  deletedGameSlugs: string[];
  settings: Record<string, unknown> | null;
  contentOverrides: Record<string, { en: string; ar: string; visible: boolean }> | null;
  games: GameItem[];
  banners: StoreBanner[];
  offers: StoreOffer[];
  paymentMethods: CloudPaymentMethod[];
  hasMetaDoc: boolean;
}

function firestoreTimestampToMs(val: unknown): number {
  if (!val || typeof val !== 'object') return 0;
  const v = val as { toMillis?: () => number; seconds?: number };
  if (typeof v.toMillis === 'function') {
    const ms = v.toMillis();
    return Number.isFinite(ms) ? Math.round(ms) : 0;
  }
  if (typeof v.seconds === 'number' && Number.isFinite(v.seconds)) {
    return Math.round(v.seconds * 1000);
  }
  return 0;
}

function safePositiveMs(val: unknown): number {
  const num = Number(val);
  return Number.isFinite(num) && num > 0 ? Math.round(num) : 0;
}

function normalizeDeletedSlugs(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string') {
      const slug = item.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
      if (slug && slug.length <= 100 && !seen.has(slug)) {
        seen.add(slug);
        out.push(slug);
      }
    }
    if (out.length >= 100) break;
  }
  return out;
}

let cachedMeta: CloudCatalogMeta = {
  settingsUpdatedAtMs: 0,
  contentUpdatedAtMs: 0,
  gamesUpdatedAtMs: 0,
  bannersUpdatedAtMs: 0,
  offersUpdatedAtMs: 0,
  paymentMethodsUpdatedAtMs: 0,
  reviewsUpdatedAtMs: 0,
  deletedGameSlugs: [],
};

function mergeMetaFromRaw(raw: Record<string, unknown> | null): CloudCatalogMeta {
  if (!raw) return cachedMeta;
  const merged: CloudCatalogMeta = {
    settingsUpdatedAtMs: Math.max(
      cachedMeta.settingsUpdatedAtMs,
      safePositiveMs(raw.settingsUpdatedAtMs)
    ),
    contentUpdatedAtMs: Math.max(
      cachedMeta.contentUpdatedAtMs,
      safePositiveMs(raw.contentUpdatedAtMs)
    ),
    gamesUpdatedAtMs: Math.max(cachedMeta.gamesUpdatedAtMs, safePositiveMs(raw.gamesUpdatedAtMs)),
    bannersUpdatedAtMs: Math.max(
      cachedMeta.bannersUpdatedAtMs,
      safePositiveMs(raw.bannersUpdatedAtMs)
    ),
    offersUpdatedAtMs: Math.max(
      cachedMeta.offersUpdatedAtMs,
      safePositiveMs(raw.offersUpdatedAtMs)
    ),
    paymentMethodsUpdatedAtMs: Math.max(
      cachedMeta.paymentMethodsUpdatedAtMs,
      safePositiveMs(raw.paymentMethodsUpdatedAtMs)
    ),
    reviewsUpdatedAtMs: Math.max(
      cachedMeta.reviewsUpdatedAtMs,
      safePositiveMs(raw.reviewsUpdatedAtMs)
    ),
    deletedGameSlugs: normalizeDeletedSlugs([
      ...cachedMeta.deletedGameSlugs,
      ...(Array.isArray(raw.deletedGameSlugs) ? raw.deletedGameSlugs : []),
    ]),
  };
  cachedMeta = merged;
  return merged;
}

export async function syncCatalogMetaToCloud(
  patch: Partial<CloudCatalogMeta>,
  options?: { replaceDeletedGameSlugs?: boolean }
): Promise<CloudCatalogMeta> {
  requireSignedInAdmin();
  const path = 'catalog_meta/main';
  try {
    const snap = await getDoc(doc(db, 'catalog_meta', 'main')).catch(() => null);
    const existing = snap?.exists() ? (snap.data() as Record<string, unknown>) : null;
    const base = mergeMetaFromRaw(existing);

    const nextDeleted = options?.replaceDeletedGameSlugs && Array.isArray(patch.deletedGameSlugs)
      ? normalizeDeletedSlugs(patch.deletedGameSlugs)
      : normalizeDeletedSlugs([
          ...base.deletedGameSlugs,
          ...(Array.isArray(patch.deletedGameSlugs) ? patch.deletedGameSlugs : []),
        ]);

    const next: CloudCatalogMeta = {
      settingsUpdatedAtMs: Math.max(
        base.settingsUpdatedAtMs,
        safePositiveMs(patch.settingsUpdatedAtMs)
      ),
      contentUpdatedAtMs: Math.max(
        base.contentUpdatedAtMs,
        safePositiveMs(patch.contentUpdatedAtMs)
      ),
      gamesUpdatedAtMs: Math.max(base.gamesUpdatedAtMs, safePositiveMs(patch.gamesUpdatedAtMs)),
      bannersUpdatedAtMs: Math.max(
        base.bannersUpdatedAtMs,
        safePositiveMs(patch.bannersUpdatedAtMs)
      ),
      offersUpdatedAtMs: Math.max(base.offersUpdatedAtMs, safePositiveMs(patch.offersUpdatedAtMs)),
      paymentMethodsUpdatedAtMs: Math.max(
        base.paymentMethodsUpdatedAtMs,
        safePositiveMs(patch.paymentMethodsUpdatedAtMs)
      ),
      reviewsUpdatedAtMs: Math.max(
        base.reviewsUpdatedAtMs,
        safePositiveMs(patch.reviewsUpdatedAtMs)
      ),
      deletedGameSlugs: nextDeleted,
    };

    await setDoc(doc(db, 'catalog_meta', 'main'), {
      ...next,
      updatedAt: serverTimestamp(),
    });
    cachedMeta = next;
    return next;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadCloudCatalogSnapshot(): Promise<CloudStoreSnapshot | null> {
  try {
    const [metaSnap, settingsSnap, contentSnap, gamesSnap, bannersSnap, offersSnap, methodsSnap] =
      await Promise.all([
        getDoc(doc(db, 'catalog_meta', 'main')).catch(() => null),
        getDoc(doc(db, 'store_settings', 'main')),
        getDoc(doc(db, 'store_content', 'main')),
        getDocs(query(collection(db, 'games'), limit(100))),
        getDocs(query(collection(db, 'banners'), limit(50))),
        getDocs(query(collection(db, 'offers'), limit(100))),
        getDocs(query(collection(db, 'payment_methods'), limit(10))),
      ]);

    const metaRaw = metaSnap && metaSnap.exists() ? (metaSnap.data() as Record<string, unknown>) : null;
    const meta = metaRaw ? mergeMetaFromRaw(metaRaw) : null;

    const settingsData = settingsSnap.exists() ? settingsSnap.data() : null;
    const contentData = contentSnap.exists() ? contentSnap.data() : null;

    const deletedSet = new Set(meta?.deletedGameSlugs || []);
    const games = gamesSnap.docs
      .map((d) => {
        const raw = d.data();
        const { updatedAt: _ts, updatedAtMs: _ms, ...rest } = raw;
        return rest as GameItem;
      })
      .filter((g) => g && g.slug && !deletedSet.has(g.slug))
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

    const banners = bannersSnap.docs.map((d) => {
      const { updatedAt: _ts, updatedAtMs: _ms, ...rest } = d.data();
      return rest as StoreBanner;
    });

    const offers = offersSnap.docs.map((d) => {
      const { updatedAt: _ts, updatedAtMs: _ms, ...rest } = d.data();
      return rest as StoreOffer;
    });

    const paymentMethods: CloudPaymentMethod[] = methodsSnap.docs.map((d) => {
      const raw = d.data();
      const updatedMs = safePositiveMs(raw.updatedAtMs) || firestoreTimestampToMs(raw.updatedAt);
      return {
        method: raw.method as 'baridimob' | 'ccp' | 'binance',
        ...(typeof raw.firstName === 'string' ? { firstName: raw.firstName } : {}),
        ...(typeof raw.lastName === 'string' ? { lastName: raw.lastName } : {}),
        accountDetails: String(raw.accountDetails ?? ''),
        instructions: String(raw.instructions ?? ''),
        editable: Boolean(raw.editable),
        updatedAt:
          raw.updatedAt && typeof raw.updatedAt.toDate === 'function'
            ? raw.updatedAt.toDate().toISOString()
            : updatedMs > 0
              ? new Date(updatedMs).toISOString()
              : new Date().toISOString(),
        updatedAtMs: updatedMs,
      };
    });

    const settingsDocMs = settingsData
      ? safePositiveMs(settingsData.updatedAtMs) || firestoreTimestampToMs(settingsData.updatedAt)
      : 0;
    const contentDocMs = contentData
      ? safePositiveMs(contentData.updatedAtMs) || firestoreTimestampToMs(contentData.updatedAt)
      : 0;

    let maxGameDocMs = 0;
    gamesSnap.docs.forEach((d) => {
      const raw = d.data();
      const ms = safePositiveMs(raw.updatedAtMs) || firestoreTimestampToMs(raw.updatedAt);
      if (ms > maxGameDocMs) maxGameDocMs = ms;
    });

    let maxBannerDocMs = 0;
    bannersSnap.docs.forEach((d) => {
      const raw = d.data();
      const ms = safePositiveMs(raw.updatedAtMs) || firestoreTimestampToMs(raw.updatedAt);
      if (ms > maxBannerDocMs) maxBannerDocMs = ms;
    });

    let maxOfferDocMs = 0;
    offersSnap.docs.forEach((d) => {
      const raw = d.data();
      const ms = safePositiveMs(raw.updatedAtMs) || firestoreTimestampToMs(raw.updatedAt);
      if (ms > maxOfferDocMs) maxOfferDocMs = ms;
    });

    let maxPaymentDocMs = 0;
    paymentMethods.forEach((m) => {
      const ms = m.updatedAtMs || 0;
      if (ms > maxPaymentDocMs) maxPaymentDocMs = ms;
    });

    const sectionTimestamps: SectionTimestamps = {
      settings: Math.max(settingsDocMs, meta?.settingsUpdatedAtMs || 0),
      content: Math.max(contentDocMs, meta?.contentUpdatedAtMs || 0),
      games: Math.max(maxGameDocMs, meta?.gamesUpdatedAtMs || 0),
      banners: Math.max(maxBannerDocMs, meta?.bannersUpdatedAtMs || 0),
      offers: Math.max(maxOfferDocMs, meta?.offersUpdatedAtMs || 0),
      paymentMethods: Math.max(maxPaymentDocMs, meta?.paymentMethodsUpdatedAtMs || 0),
      reviews: meta?.reviewsUpdatedAtMs || 0,
    };

    const settingsPayload = settingsData
      ? (() => {
          const { updatedAt: _ts, updatedAtMs: _ms, ...rest } = settingsData;
          return rest;
        })()
      : null;

    return {
      settingsUpdatedAtMs: sectionTimestamps.settings,
      contentUpdatedAtMs: sectionTimestamps.content,
      maxGameMs: sectionTimestamps.games,
      maxBannerMs: sectionTimestamps.banners,
      maxOfferMs: sectionTimestamps.offers,
      maxPaymentMethodMs: sectionTimestamps.paymentMethods,
      maxReviewMs: sectionTimestamps.reviews,
      maxUpdatedAtMs: Math.max(
        sectionTimestamps.settings,
        sectionTimestamps.content,
        sectionTimestamps.games,
        sectionTimestamps.banners,
        sectionTimestamps.offers,
        sectionTimestamps.paymentMethods,
        sectionTimestamps.reviews
      ),
      sectionTimestamps,
      deletedGameSlugs: meta?.deletedGameSlugs || [],
      settings: settingsPayload,
      contentOverrides:
        contentData && contentData.overrides
          ? (contentData.overrides as Record<string, { en: string; ar: string; visible: boolean }>)
          : null,
      games,
      banners,
      offers,
      paymentMethods,
      hasMetaDoc: Boolean(meta),
    };
  } catch (err) {
    console.warn('Cloud catalog read skipped:', err);
    return null;
  }
}

export async function loadCloudPaymentMethods(): Promise<{
  updatedAtMs: number;
  methods: CloudPaymentMethod[];
} | null> {
  try {
    const [metaSnap, methodsSnap] = await Promise.all([
      getDoc(doc(db, 'catalog_meta', 'main')).catch(() => null),
      getDocs(query(collection(db, 'payment_methods'), limit(10))),
    ]);
    const metaMs =
      metaSnap && metaSnap.exists()
        ? safePositiveMs(metaSnap.data()?.paymentMethodsUpdatedAtMs)
        : 0;
    const methods: CloudPaymentMethod[] = methodsSnap.docs.map((d) => {
      const raw = d.data();
      const updatedMs = safePositiveMs(raw.updatedAtMs) || firestoreTimestampToMs(raw.updatedAt);
      return {
        method: raw.method as 'baridimob' | 'ccp' | 'binance',
        ...(typeof raw.firstName === 'string' ? { firstName: raw.firstName } : {}),
        ...(typeof raw.lastName === 'string' ? { lastName: raw.lastName } : {}),
        accountDetails: String(raw.accountDetails ?? ''),
        instructions: String(raw.instructions ?? ''),
        editable: Boolean(raw.editable),
        updatedAt:
          raw.updatedAt && typeof raw.updatedAt.toDate === 'function'
            ? raw.updatedAt.toDate().toISOString()
            : updatedMs > 0
              ? new Date(updatedMs).toISOString()
              : new Date().toISOString(),
        updatedAtMs: updatedMs,
      };
    });
    const maxDocMs = methods.reduce((max, m) => Math.max(max, m.updatedAtMs || 0), 0);
    return {
      updatedAtMs: Math.max(metaMs, maxDocMs),
      methods,
    };
  } catch {
    return null;
  }
}

export async function loadCloudApprovedReviews(): Promise<{
  updatedAtMs: number;
  reviews: Array<{
    id: string;
    rating: number;
    comment: string;
    name: string | null;
    createdAt: string;
    photos?: Array<{ id: string; url: string }>;
  }>;
} | null> {
  try {
    const [metaSnap, reviewsSnap] = await Promise.all([
      getDoc(doc(db, 'catalog_meta', 'main')).catch(() => null),
      getDocs(query(collection(db, 'reviews'), where('status', '==', 'approved'), limit(100))),
    ]);
    const metaMs =
      metaSnap && metaSnap.exists() ? safePositiveMs(metaSnap.data()?.reviewsUpdatedAtMs) : 0;
    let maxDocMs = 0;
    const items = reviewsSnap.docs
      .map((d) => {
        const raw = d.data();
        const ms = safePositiveMs(raw.updatedAtMs) || firestoreTimestampToMs(raw.updatedAt);
        if (ms > maxDocMs) maxDocMs = ms;
        const photos = Array.isArray(raw.photos)
          ? raw.photos
              .filter(
                (p: unknown): p is { id: string; url: string; approved?: boolean } =>
                  Boolean(
                    p &&
                      typeof p === 'object' &&
                      typeof (p as { id?: unknown }).id === 'string' &&
                      typeof (p as { url?: unknown }).url === 'string' &&
                      (p as { approved?: unknown }).approved !== false
                  )
              )
              .slice(0, 5)
              .map((p) => ({ id: p.id, url: p.url }))
          : [];
        return {
          id: String(raw.id || d.id),
          rating: Number(raw.rating) || 5,
          comment: String(raw.comment || ''),
          name: typeof raw.name === 'string' && raw.name.trim() ? raw.name : null,
          createdAt: String(raw.createdAt || new Date().toISOString()),
          photos,
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return {
      updatedAtMs: Math.max(metaMs, maxDocMs),
      reviews: items,
    };
  } catch {
    return null;
  }
}

export async function loadAllCloudReviewsForAdmin(): Promise<{
  updatedAtMs: number;
  reviews: CloudReviewItem[];
} | null> {
  if (!auth.currentUser) return null;
  try {
    const [metaSnap, reviewsSnap] = await Promise.all([
      getDoc(doc(db, 'catalog_meta', 'main')).catch(() => null),
      getDocs(query(collection(db, 'reviews'), limit(200))),
    ]);
    const metaMs =
      metaSnap && metaSnap.exists() ? safePositiveMs(metaSnap.data()?.reviewsUpdatedAtMs) : 0;
    let maxDocMs = 0;
    const items: CloudReviewItem[] = reviewsSnap.docs.map((d) => {
      const raw = d.data();
      const ms = safePositiveMs(raw.updatedAtMs) || firestoreTimestampToMs(raw.updatedAt);
      if (ms > maxDocMs) maxDocMs = ms;
      const photos: CloudReviewPhoto[] = Array.isArray(raw.photos)
        ? raw.photos
            .filter(
              (p: unknown): p is { id: string; url: string; approved?: boolean } =>
                Boolean(
                  p &&
                    typeof p === 'object' &&
                    typeof (p as { id?: unknown }).id === 'string' &&
                    typeof (p as { url?: unknown }).url === 'string'
                )
            )
            .slice(0, 5)
            .map((p) => ({
              id: p.id,
              url: p.url,
              approved: p.approved !== false,
            }))
        : [];
      return {
        id: String(raw.id || d.id),
        rating: Number(raw.rating) || 5,
        comment: String(raw.comment || ''),
        name: typeof raw.name === 'string' && raw.name.trim() ? raw.name : null,
        orderReference:
          typeof raw.orderReference === 'string' && raw.orderReference.trim()
            ? raw.orderReference
            : null,
        status:
          raw.status === 'approved' || raw.status === 'pending' || raw.status === 'rejected'
            ? raw.status
            : 'pending',
        photos,
        createdAt: String(raw.createdAt || new Date().toISOString()),
        updatedAtMs: ms,
      };
    });
    return {
      updatedAtMs: Math.max(metaMs, maxDocMs),
      reviews: items,
    };
  } catch {
    return null;
  }
}

export async function fetchMediaAssetDataUrl(url: string): Promise<string | null> {
  const mediaId = urlToMediaAssetId(url);
  if (!mediaId) return null;
  try {
    const snap = await getDoc(doc(db, 'media_assets', mediaId));
    if (!snap.exists()) return null;
    const dataUrl = snap.data()?.dataUrl;
    return typeof dataUrl === 'string' && dataUrl.startsWith('data:image/') ? dataUrl : null;
  } catch {
    return null;
  }
}

export interface CloudMediaAsset {
  id: string;
  url: string;
  name: string;
  mimeType: string;
  dataUrl: string;
}

export async function listCloudMediaAssets(): Promise<CloudMediaAsset[]> {
  try {
    const snap = await getDocs(query(collection(db, 'media_assets'), limit(50)));
    return snap.docs
      .map((d) => {
        const raw = d.data();
        const url = typeof raw.url === 'string' ? stripUrlQuery(raw.url) : '';
        const dataUrl = typeof raw.dataUrl === 'string' ? raw.dataUrl : '';
        if (!url || !dataUrl.startsWith('data:image/')) return null;
        return {
          id: String(raw.id || d.id),
          url,
          name: String(raw.name || url.split('/').pop() || d.id),
          mimeType: String(raw.mimeType || 'image/webp'),
          dataUrl,
        };
      })
      .filter((item): item is CloudMediaAsset => item !== null);
  } catch {
    return [];
  }
}

export async function syncAdminProfileToCloud(): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) return;
  const path = `admins/${user.uid}`;
  try {
    await setDoc(doc(db, 'admins', user.uid), {
      email: user.email.trim().toLowerCase().slice(0, 120),
      name: (user.displayName || 'Celestia Crystals').slice(0, 80),
      role: 'admin',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncSettingsToCloud(
  settings: {
    storeName: string;
    currency: string;
    defaultCurrency: 'DZD' | 'USD';
    usdToDzdRate: number;
    siteImages: { logo: string; heroCard1: string; heroCard2: string; heroCard3: string };
    intro: {
      enabled: boolean;
      title: string;
      subtitle: string;
      durationMs: number;
      showMoon: boolean;
      showShootingStar: boolean;
    };
    whatsappNumber: string;
    whatsappDisplay: string;
    instagramUrl: string;
    facebookUrl: string;
    messengerUrl: string;
    contactEmail: string;
    maxQty: number;
  },
  updatedAtMs?: number
): Promise<number> {
  requireSignedInAdmin();
  const path = 'store_settings/main';
  const versionMs =
    typeof updatedAtMs === 'number' && updatedAtMs > 0 ? Math.round(updatedAtMs) : Date.now();
  const cleanOrFallback = (val: string | undefined, fb: string) => {
    const stripped = val ? stripUrlQuery(val) : '';
    return (stripped || fb).slice(0, 500);
  };
  try {
    await setDoc(doc(db, 'store_settings', 'main'), {
      storeName: String(settings.storeName || 'Celestia Store').slice(0, 80),
      currency: settings.defaultCurrency === 'USD' ? 'USD' : 'DZD',
      defaultCurrency: settings.defaultCurrency === 'USD' ? 'USD' : 'DZD',
      usdToDzdRate: Math.min(10000, Math.max(1, Number(settings.usdToDzdRate) || 250)),
      siteImages: {
        logo: cleanOrFallback(settings.siteImages?.logo, '/media/games/celestia-logo.png'),
        heroCard1: cleanOrFallback(settings.siteImages?.heroCard1, '/media/games/genshin.jpg'),
        heroCard2: cleanOrFallback(settings.siteImages?.heroCard2, '/media/games/lads.jpg'),
        heroCard3: cleanOrFallback(settings.siteImages?.heroCard3, '/media/games/hsr.jpg'),
      },
      intro: {
        enabled: settings.intro?.enabled !== false,
        title: String(settings.intro?.title || 'Celestia').slice(0, 40),
        subtitle: String(settings.intro?.subtitle || '').slice(0, 60),
        durationMs: Math.min(3500, Math.max(1800, Math.round(Number(settings.intro?.durationMs) || 2500))),
        showMoon: settings.intro?.showMoon !== false,
        showShootingStar: settings.intro?.showShootingStar !== false,
      },
      whatsappNumber: String(settings.whatsappNumber || '').slice(0, 30),
      whatsappDisplay: String(settings.whatsappDisplay || '').slice(0, 40),
      instagramUrl: String(settings.instagramUrl || '').slice(0, 300),
      facebookUrl: String(settings.facebookUrl || '').slice(0, 300),
      messengerUrl: String(settings.messengerUrl || '').slice(0, 300),
      contactEmail: String(settings.contactEmail || '').slice(0, 120),
      maxQty: Math.min(99, Math.max(1, Math.round(Number(settings.maxQty) || 10))),
      updatedAtMs: versionMs,
      updatedAt: serverTimestamp(),
    });
    await syncCatalogMetaToCloud({ settingsUpdatedAtMs: versionMs });
    return versionMs;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncContentToCloud(
  overrides: Record<string, { en: string; ar: string; visible: boolean }>,
  updatedAtMs?: number
): Promise<number> {
  requireSignedInAdmin();
  const path = 'store_content/main';
  const versionMs =
    typeof updatedAtMs === 'number' && updatedAtMs > 0 ? Math.round(updatedAtMs) : Date.now();
  try {
    await setDoc(doc(db, 'store_content', 'main'), {
      overrides,
      updatedAtMs: versionMs,
      updatedAt: serverTimestamp(),
    });
    await syncCatalogMetaToCloud({ contentUpdatedAtMs: versionMs });
    return versionMs;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncGameToCloud(
  game: GameItem,
  updatedAtMs?: number,
  options?: { deletedGameSlugs?: string[]; replaceDeletedGameSlugs?: boolean; skipMeta?: boolean }
): Promise<number> {
  requireSignedInAdmin();
  const path = `games/${game.slug}`;
  const versionMs =
    typeof updatedAtMs === 'number' && updatedAtMs > 0 ? Math.round(updatedAtMs) : Date.now();
  try {
    const cleanPackages = (game.packages || []).slice(0, 50).map((p) => ({
      ...p,
      image: p.image ? stripUrlQuery(String(p.image)).slice(0, 500) : p.image,
    }));
    const payload: Record<string, unknown> = {
      slug: game.slug,
      name: game.name.slice(0, 120),
      nameAr: (game.nameAr || game.name).slice(0, 120),
      category: String(game.category).slice(0, 40),
      image: stripUrlQuery(String(game.image)).slice(0, 500),
      featured: Boolean(game.featured),
      popular: Boolean(game.popular),
      visible: game.visible !== false,
      displayOrder: Math.round(Number(game.displayOrder ?? 0)),
      currency: game.currency,
      tagline: game.tagline,
      description: game.description,
      accountLabel: game.accountLabel,
      accountPlaceholder: game.accountPlaceholder,
      accountHint: game.accountHint,
      aliases: (game.aliases || []).slice(0, 30),
      packages: cleanPackages,
      updatedAtMs: versionMs,
      updatedAt: serverTimestamp(),
    };
    if (game.server) payload.server = game.server;
    if (game.platform) payload.platform = game.platform;
    if (game.note) payload.note = game.note;
    if (game.packageNote) payload.packageNote = game.packageNote;

    await setDoc(doc(db, 'games', game.slug), payload);
    if (!options?.skipMeta) {
      await syncCatalogMetaToCloud(
        {
          gamesUpdatedAtMs: versionMs,
          ...(options?.deletedGameSlugs ? { deletedGameSlugs: options.deletedGameSlugs } : {}),
        },
        { replaceDeletedGameSlugs: options?.replaceDeletedGameSlugs }
      );
    }
    return versionMs;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteGameFromCloud(
  slug: string,
  updatedAtMs?: number,
  deletedGameSlugs?: string[]
): Promise<number> {
  requireSignedInAdmin();
  const path = `games/${slug}`;
  const versionMs =
    typeof updatedAtMs === 'number' && updatedAtMs > 0 ? Math.round(updatedAtMs) : Date.now();
  try {
    await deleteDoc(doc(db, 'games', slug));
    await syncCatalogMetaToCloud({
      gamesUpdatedAtMs: versionMs,
      deletedGameSlugs: deletedGameSlugs ? [...deletedGameSlugs, slug] : [slug],
    });
    return versionMs;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncBannerToCloud(
  banner: StoreBanner,
  updatedAtMs?: number,
  options?: { skipMeta?: boolean }
): Promise<number> {
  requireSignedInAdmin();
  const path = `banners/${banner.id}`;
  const versionMs =
    typeof updatedAtMs === 'number' && updatedAtMs > 0 ? Math.round(updatedAtMs) : Date.now();
  try {
    await setDoc(doc(db, 'banners', banner.id), {
      id: banner.id,
      image: stripUrlQuery(banner.image).slice(0, 500),
      title: banner.title,
      subtitle: banner.subtitle ?? { en: '', ar: '' },
      destination: (banner.destination ?? '').slice(0, 200),
      updatedAtMs: versionMs,
      updatedAt: serverTimestamp(),
    });
    if (!options?.skipMeta) {
      await syncCatalogMetaToCloud({ bannersUpdatedAtMs: versionMs });
    }
    return versionMs;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteBannerFromCloud(
  bannerId: string,
  updatedAtMs?: number
): Promise<number> {
  requireSignedInAdmin();
  const path = `banners/${bannerId}`;
  const versionMs =
    typeof updatedAtMs === 'number' && updatedAtMs > 0 ? Math.round(updatedAtMs) : Date.now();
  try {
    await deleteDoc(doc(db, 'banners', bannerId));
    await syncCatalogMetaToCloud({ bannersUpdatedAtMs: versionMs });
    return versionMs;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncOfferToCloud(
  offer: StoreOffer,
  updatedAtMs?: number,
  options?: { skipMeta?: boolean }
): Promise<number> {
  requireSignedInAdmin();
  const path = `offers/${offer.id}`;
  const versionMs =
    typeof updatedAtMs === 'number' && updatedAtMs > 0 ? Math.round(updatedAtMs) : Date.now();
  try {
    await setDoc(doc(db, 'offers', offer.id), {
      id: offer.id,
      gameSlug: offer.gameSlug.slice(0, 100),
      packageId: offer.packageId.slice(0, 128),
      title: offer.title,
      detail: offer.detail,
      salePriceDzd: Number(offer.salePriceDzd),
      regularPriceDzd: offer.regularPriceDzd === null ? null : Number(offer.regularPriceDzd),
      updatedAtMs: versionMs,
      updatedAt: serverTimestamp(),
    });
    if (!options?.skipMeta) {
      await syncCatalogMetaToCloud({ offersUpdatedAtMs: versionMs });
    }
    return versionMs;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteOfferFromCloud(
  offerId: string,
  updatedAtMs?: number
): Promise<number> {
  requireSignedInAdmin();
  const path = `offers/${offerId}`;
  const versionMs =
    typeof updatedAtMs === 'number' && updatedAtMs > 0 ? Math.round(updatedAtMs) : Date.now();
  try {
    await deleteDoc(doc(db, 'offers', offerId));
    await syncCatalogMetaToCloud({ offersUpdatedAtMs: versionMs });
    return versionMs;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncPaymentMethodToCloud(
  method: {
    method: 'baridimob' | 'ccp' | 'binance';
    firstName?: string;
    lastName?: string;
    accountDetails: string;
    instructions: string;
    editable: boolean;
  },
  updatedAtMs?: number,
  options?: { skipMeta?: boolean }
): Promise<number> {
  requireSignedInAdmin();
  const path = `payment_methods/${method.method}`;
  const versionMs =
    typeof updatedAtMs === 'number' && updatedAtMs > 0 ? Math.round(updatedAtMs) : Date.now();
  try {
    const payload: Record<string, unknown> = {
      method: method.method,
      accountDetails: method.accountDetails.slice(0, 200),
      instructions: method.instructions.slice(0, 500),
      editable: Boolean(method.editable),
      updatedAtMs: versionMs,
      updatedAt: serverTimestamp(),
    };
    if (method.method === 'ccp') {
      payload.firstName = String(method.firstName ?? '').slice(0, 80);
      payload.lastName = String(method.lastName ?? '').slice(0, 80);
    }
    await setDoc(doc(db, 'payment_methods', method.method), payload);
    if (!options?.skipMeta) {
      await syncCatalogMetaToCloud({ paymentMethodsUpdatedAtMs: versionMs });
    }
    return versionMs;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncReviewToCloud(
  review: {
    id: string;
    rating: number;
    comment: string;
    name: string | null;
    orderReference?: string | null;
    status: 'approved' | 'pending' | 'rejected';
    photos?: CloudReviewPhoto[];
    createdAt: string;
  },
  updatedAtMs?: number,
  options?: { skipMeta?: boolean }
): Promise<number> {
  requireSignedInAdmin();
  const safeId = review.id.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `reviews/${safeId}`;
  const versionMs =
    typeof updatedAtMs === 'number' && updatedAtMs > 0 ? Math.round(updatedAtMs) : Date.now();
  const safePhotos = Array.isArray(review.photos)
    ? review.photos
        .filter((p) => p && typeof p.id === 'string' && typeof p.url === 'string')
        .slice(0, 5)
        .map((p) => ({
          id: p.id.slice(0, 128),
          url: p.url.slice(0, 300),
          approved: p.approved !== false,
        }))
    : [];
  try {
    await setDoc(doc(db, 'reviews', safeId), {
      id: safeId,
      rating: Math.min(5, Math.max(1, Math.round(Number(review.rating) || 5))),
      comment: String(review.comment || '').slice(0, 1000),
      name: review.name ? String(review.name).slice(0, 80) : null,
      orderReference: review.orderReference ? String(review.orderReference).slice(0, 40) : null,
      status: review.status,
      photos: safePhotos,
      createdAt: String(review.createdAt || new Date().toISOString()).slice(0, 60),
      updatedAtMs: versionMs,
      updatedAt: serverTimestamp(),
    });
    if (!options?.skipMeta) {
      await syncCatalogMetaToCloud({ reviewsUpdatedAtMs: versionMs });
    }
    return versionMs;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteReviewFromCloud(
  reviewId: string,
  updatedAtMs?: number
): Promise<number> {
  requireSignedInAdmin();
  const safeId = reviewId.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `reviews/${safeId}`;
  const versionMs =
    typeof updatedAtMs === 'number' && updatedAtMs > 0 ? Math.round(updatedAtMs) : Date.now();
  try {
    await deleteDoc(doc(db, 'reviews', safeId));
    await syncCatalogMetaToCloud({ reviewsUpdatedAtMs: versionMs });
    return versionMs;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncMediaAssetToCloud(asset: {
  id: string;
  url: string;
  name: string;
  mimeType: string;
  dataUrl: string;
}): Promise<void> {
  requireSignedInAdmin();
  const cleanId = asset.id.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `media_assets/${cleanId}`;
  if (asset.dataUrl.length > 740000) {
    throw new Error('Compressed image exceeded cloud storage limit.');
  }
  try {
    await setDoc(doc(db, 'media_assets', cleanId), {
      id: cleanId,
      url: stripUrlQuery(asset.url).slice(0, 300),
      name: asset.name.slice(0, 120),
      mimeType: asset.mimeType.slice(0, 40),
      dataUrl: asset.dataUrl,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteMediaAssetFromCloud(url: string): Promise<void> {
  requireSignedInAdmin();
  const cleanId = urlToMediaAssetId(url);
  if (!cleanId) return;
  const path = `media_assets/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'media_assets', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncSupportMessageToCloud(msg: SupportMessageItem): Promise<void> {
  if (!auth.currentUser || !msg.customerEmail) return;
  const safeId = msg.id.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `support_messages/${safeId}`;
  try {
    await setDoc(doc(db, 'support_messages', safeId), {
      id: safeId,
      reference: String(msg.reference).slice(0, 40),
      customerName: String(msg.customerName).slice(0, 80),
      customerEmail: String(msg.customerEmail).slice(0, 120),
      customerLanguage: msg.customerLanguage === 'ar' ? 'ar' : 'en',
      category: msg.category,
      subject: String(msg.subject).slice(0, 160),
      orderReference: msg.orderReference ? String(msg.orderReference).slice(0, 40) : null,
      message: String(msg.message).slice(0, 4000),
      status: msg.status,
      attachments: (msg.attachments || []).slice(0, 6).map((a) => ({
        id: a.id,
        fileName: String(a.fileName).slice(0, 120),
        mimeType: String(a.mimeType).slice(0, 40),
        sizeBytes: Number(a.sizeBytes) || 0,
      })),
      replies: (msg.replies || []).slice(0, 50).map((r) => ({
        id: r.id,
        sender: r.sender,
        senderName: String(r.senderName).slice(0, 80),
        body: String(r.body).slice(0, 4000),
        createdAt: String(r.createdAt).slice(0, 60),
        emailStatus: r.emailStatus || 'none',
        emailProvider: r.emailProvider || null,
      })),
      createdAt: String(msg.createdAt).slice(0, 60),
      updatedAtIso: String(msg.updatedAt).slice(0, 60),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSupportMessageFromCloud(messageId: string): Promise<void> {
  if (!auth.currentUser) return;
  const safeId = messageId.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `support_messages/${safeId}`;
  try {
    await deleteDoc(doc(db, 'support_messages', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
