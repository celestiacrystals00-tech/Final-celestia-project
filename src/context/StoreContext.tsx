import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  BANNERS,
  CONTENT_OVERRIDES,
  GAMES,
  OFFERS,
  STORE_SETTINGS,
  repairCatalogGames,
  type GameItem,
  type GamePackage,
  type IntroSettings,
  type SiteImagesSettings,
  type StoreBanner,
  type StoreOffer,
} from '../data/catalog';
import {
  formatCurrencyAmount,
  formatPackagePrice,
  type CurrencyCode,
  type Lang,
  type Translations,
} from '../data/i18n';
import { auth, googleProvider } from '../lib/firebase';
import {
  fetchMediaAssetDataUrl,
  listCloudMediaAssets,
  loadAllCloudReviewsForAdmin,
  loadCloudCatalogSnapshot,
  stripUrlQuery,
  syncAdminProfileToCloud,
  syncBannerToCloud,
  syncCatalogMetaToCloud,
  syncContentToCloud,
  syncGameToCloud,
  syncOfferToCloud,
  syncPaymentMethodToCloud,
  syncReviewToCloud,
  syncSettingsToCloud,
  zeroSectionTimestamps,
  type CloudPaymentMethod,
  type CloudReviewItem,
  type SectionTimestamps,
} from '../lib/firestoreStore';
import { getSavedOrders } from '../lib/savedOrders';
import { getSavedSupportTickets } from '../lib/savedSupportTickets';

const CURRENCY_STORAGE_KEY = 'celestia-currency';
const CATALOG_CACHE_STORAGE_KEY = 'celestia-catalog-cache-v2';

export interface StoreSettingsState {
  storeName: string;
  currency: string;
  defaultCurrency: CurrencyCode;
  usdToDzdRate: number;
  siteImages: SiteImagesSettings;
  intro: IntroSettings;
  whatsappNumber: string;
  whatsappDisplay: string;
  instagramUrl: string;
  facebookUrl: string;
  messengerUrl: string;
  contactEmail: string;
  maxQty: number;
}

export type ContentOverridesMap = Record<string, { en: string; ar: string; visible: boolean }>;

export interface AdminProfile {
  name: string;
  email: string;
  verified: boolean;
}

export interface CustomerNotificationItem {
  id: string;
  type?: 'order' | 'support';
  orderReference: string;
  supportTicketId?: string | null;
  supportReference?: string | null;
  supportStatus?: 'unread' | 'read' | 'pending' | 'resolved' | null;
  trackingToken: string;
  status: 'pending' | 'accepted' | 'processing' | 'completed' | 'rejected';
  orderStatus: 'pending' | 'accepted' | 'processing' | 'completed' | 'rejected';
  title: string;
  titleAr: string;
  body: string;
  bodyAr: string;
  rejectionReason?: string | null;
  read: boolean;
  createdAt: string;
}

interface StoreContextValue {
  games: GameItem[];
  visibleGames: GameItem[];
  offers: StoreOffer[];
  banners: StoreBanner[];
  contentOverrides: ContentOverridesMap;
  settings: StoreSettingsState;
  currency: CurrencyCode;
  setCurrency: (next: CurrencyCode) => void;
  formatMoney: (amountDzd: number, lang: Lang) => string;
  formatPkgPrice: (priceDzd: number | null, lang: Lang, t: Translations) => string;
  getGameBySlug: (slug: string) => GameItem | undefined;
  getPackageById: (game: GameItem, pkgId: string) => GamePackage | undefined;
  getContentText: (key: string, fallback: string, lang: Lang) => string;
  isSectionVisible: (section: string) => boolean;
  getWhatsAppLink: (text?: string) => string;
  refreshCatalog: () => Promise<void>;
  catalogReady: boolean;
  catalogVersion: number;
  cloudHydrated: boolean;
  syncAllCurrentDataToCloud: () => Promise<{ ok: boolean; synced: string[]; error?: string }>;
  applySettingsImmediate: (nextSettings: StoreSettingsState, updatedAtMs?: number) => void;
  applyGamesImmediate: (nextGames: GameItem[], updatedAtMs?: number, deletedSlugs?: string[]) => void;
  applyBannersImmediate: (nextBanners: StoreBanner[], updatedAtMs?: number) => void;
  applyContentImmediate: (nextContent: ContentOverridesMap, updatedAtMs?: number) => void;
  applyOffersImmediate: (nextOffers: StoreOffer[], updatedAtMs?: number) => void;
  introPreviewNonce: number;
  introPreviewOverride: IntroSettings | null;
  triggerIntroPreview: (override?: IntroSettings) => void;

  resolveImageSrc: (url: string | null | undefined, fallback?: string) => string;
  handleImageError: (url: string | null | undefined) => void;
  registerMediaAsset: (url: string, dataUrl: string) => void;

  unreadAdminCount: number;
  unreadSupportCount: number;
  unreadSupportNotifs: number;
  unreadCustomerCount: number;
  unreadCustomerSupportCount: number;
  customerNotifications: CustomerNotificationItem[];
  refreshNotifications: () => Promise<void>;
  markCustomerNotificationRead: (notificationId?: string) => Promise<void>;

  adminProfile: AdminProfile | null;
  isAdmin: boolean;
  authChecked: boolean;
  authError: string;
  loginWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  logoutAdmin: () => Promise<void>;
  adminFetch: (url: string, init?: RequestInit) => Promise<Response>;
}

const DEFAULT_SETTINGS: StoreSettingsState = {
  storeName: STORE_SETTINGS.storeName,
  currency: STORE_SETTINGS.currency,
  defaultCurrency: STORE_SETTINGS.defaultCurrency,
  usdToDzdRate: STORE_SETTINGS.usdToDzdRate,
  siteImages: { ...STORE_SETTINGS.siteImages },
  intro: { ...STORE_SETTINGS.intro },
  whatsappNumber: STORE_SETTINGS.whatsappNumber,
  whatsappDisplay: STORE_SETTINGS.whatsappDisplay,
  instagramUrl: STORE_SETTINGS.instagramUrl,
  facebookUrl: STORE_SETTINGS.facebookUrl,
  messengerUrl: STORE_SETTINGS.messengerUrl,
  contactEmail: STORE_SETTINGS.contactEmail,
  maxQty: STORE_SETTINGS.maxQty,
};

function readStoredCurrency(): CurrencyCode | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
    if (val === 'DZD' || val === 'USD') return val;
  } catch {
    // ignore storage errors
  }
  return null;
}

interface CachedCatalogSnapshot {
  updatedAtMs: number;
  sectionTimestamps: SectionTimestamps;
  deletedGameSlugs: string[];
  games: GameItem[];
  offers: StoreOffer[];
  banners: StoreBanner[];
  contentOverrides: ContentOverridesMap;
  settings: StoreSettingsState;
}

function normalizeSectionTs(raw: Partial<SectionTimestamps> | undefined, fallback = 0): SectionTimestamps {
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : fallback);
  return {
    settings: num(raw?.settings),
    content: num(raw?.content),
    games: num(raw?.games),
    banners: num(raw?.banners),
    offers: num(raw?.offers),
    paymentMethods: num(raw?.paymentMethods),
    reviews: num(raw?.reviews),
  };
}

function maxTs(ts: SectionTimestamps): number {
  return Math.max(
    ts.settings,
    ts.content,
    ts.games,
    ts.banners,
    ts.offers,
    ts.paymentMethods,
    ts.reviews
  );
}

function normalizeSettingsSnapshot(raw: Partial<StoreSettingsState> | null | undefined): StoreSettingsState {
  const rate = Number(raw?.usdToDzdRate);
  const rawEmail = typeof raw?.contactEmail === 'string' ? raw.contactEmail.trim() : '';
  const contactEmail =
    !rawEmail || rawEmail.toLowerCase() === 'antar.fatima.zohra1213@gmail.com'
      ? 'celestia.crystals00@gmail.com'
      : rawEmail;
  return {
    ...DEFAULT_SETTINGS,
    ...(raw || {}),
    contactEmail,
    usdToDzdRate:
      Number.isFinite(rate) && rate >= 1 && rate <= 10000
        ? Math.round(rate * 100) / 100
        : DEFAULT_SETTINGS.usdToDzdRate,
    siteImages: {
      ...DEFAULT_SETTINGS.siteImages,
      ...(raw?.siteImages || {}),
    },
    intro: {
      ...DEFAULT_SETTINGS.intro,
      ...(raw?.intro || {}),
    },
  };
}

function readCachedCatalogSnapshot(): CachedCatalogSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CATALOG_CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedCatalogSnapshot>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (!Array.isArray(parsed.games) || parsed.games.length === 0) return null;
    const legacyMs = Number(parsed.updatedAtMs) || 0;
    const sectionTimestamps = normalizeSectionTs(parsed.sectionTimestamps, legacyMs);
    const deletedGameSlugs = Array.isArray(parsed.deletedGameSlugs)
      ? parsed.deletedGameSlugs.filter((s): s is string => typeof s === 'string')
      : [];
    const deletedSet = new Set(deletedGameSlugs);
    return {
      updatedAtMs: Math.max(legacyMs, maxTs(sectionTimestamps)),
      sectionTimestamps,
      deletedGameSlugs,
      games: repairCatalogGames(parsed.games.filter((g) => g && !deletedSet.has(g.slug))),
      offers: Array.isArray(parsed.offers) ? parsed.offers : [],
      banners: Array.isArray(parsed.banners) ? parsed.banners : [],
      contentOverrides:
        parsed.contentOverrides && typeof parsed.contentOverrides === 'object'
          ? { ...CONTENT_OVERRIDES, ...parsed.contentOverrides }
          : { ...CONTENT_OVERRIDES },
      settings: normalizeSettingsSnapshot(parsed.settings),
    };
  } catch {
    return null;
  }
}

function writeCachedCatalogSnapshot(snapshot: CachedCatalogSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CATALOG_CACHE_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore quota errors
  }
}

function collectUploadUrls(
  siteImages: SiteImagesSettings | undefined,
  gamesList: GameItem[],
  bannersList: StoreBanner[]
): string[] {
  const urls = new Set<string>();
  const add = (u?: string | null) => {
    if (typeof u === 'string' && u.trim().startsWith('/media/uploads/')) {
      urls.add(u.trim());
    }
  };
  if (siteImages) {
    add(siteImages.logo);
    add(siteImages.heroCard1);
    add(siteImages.heroCard2);
    add(siteImages.heroCard3);
  }
  for (const g of gamesList) {
    add(g.image);
    for (const p of g.packages || []) {
      add(p.image);
    }
  }
  for (const b of bannersList) {
    add(b.image);
  }
  return [...urls];
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const initialCacheRef = useRef<CachedCatalogSnapshot | null | undefined>(undefined);
  if (initialCacheRef.current === undefined) {
    initialCacheRef.current = readCachedCatalogSnapshot();
  }
  const initialCache = initialCacheRef.current;

  const [games, setGames] = useState<GameItem[]>(() =>
    initialCache?.games?.length
      ? initialCache.games
      : GAMES.map((g) => ({ ...g, visible: g.visible ?? true }))
  );
  const [offers, setOffers] = useState<StoreOffer[]>(() =>
    initialCache ? [...initialCache.offers] : [...OFFERS]
  );
  const [banners, setBanners] = useState<StoreBanner[]>(() =>
    initialCache ? [...initialCache.banners] : [...BANNERS]
  );
  const [contentOverrides, setContentOverrides] = useState<ContentOverridesMap>(() =>
    initialCache ? { ...initialCache.contentOverrides } : { ...CONTENT_OVERRIDES }
  );
  const [settings, setSettings] = useState<StoreSettingsState>(() =>
    initialCache ? initialCache.settings : DEFAULT_SETTINGS
  );
  const [catalogReady, setCatalogReady] = useState<boolean>(() => Boolean(initialCache));
  const [catalogVersion, setCatalogVersion] = useState<number>(() => initialCache?.updatedAtMs || 0);
  const [cloudHydrated, setCloudHydrated] = useState<boolean>(false);
  const [currency, setCurrencyState] = useState<CurrencyCode>(
    () => readStoredCurrency() ?? initialCache?.settings.defaultCurrency ?? DEFAULT_SETTINGS.defaultCurrency
  );

  const [mediaFallbackMap, setMediaFallbackMap] = useState<Record<string, string>>({});
  const fetchedMediaRef = useRef<Set<string>>(new Set());
  const lastCatalogRefreshRef = useRef<number>(0);

  // Keep latest catalog snapshot and per-section timestamps accessible synchronously
  const catalogSnapshotRef = useRef<CachedCatalogSnapshot>({
    updatedAtMs: initialCache?.updatedAtMs || 0,
    sectionTimestamps: initialCache?.sectionTimestamps || zeroSectionTimestamps(),
    deletedGameSlugs: initialCache?.deletedGameSlugs || [],
    games: initialCache?.games?.length
      ? initialCache.games
      : GAMES.map((g) => ({ ...g, visible: g.visible ?? true })),
    offers: initialCache ? initialCache.offers : [...OFFERS],
    banners: initialCache ? initialCache.banners : [...BANNERS],
    contentOverrides: initialCache ? initialCache.contentOverrides : { ...CONTENT_OVERRIDES },
    settings: initialCache ? initialCache.settings : DEFAULT_SETTINGS,
  });

  const [unreadAdminCount, setUnreadAdminCount] = useState<number>(0);
  const [unreadSupportCount, setUnreadSupportCount] = useState<number>(0);
  const [unreadSupportNotifs, setUnreadSupportNotifs] = useState<number>(0);
  const [unreadCustomerCount, setUnreadCustomerCount] = useState<number>(0);
  const [unreadCustomerSupportCount, setUnreadCustomerSupportCount] = useState<number>(0);
  const [customerNotifications, setCustomerNotifications] = useState<CustomerNotificationItem[]>(
    []
  );

  const [adminProfile, setAdminProfile] = useState<AdminProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [authError, setAuthError] = useState('');
  const [introPreviewNonce, setIntroPreviewNonce] = useState(0);
  const [introPreviewOverride, setIntroPreviewOverride] = useState<IntroSettings | null>(null);

  const triggerIntroPreview = useCallback((override?: IntroSettings) => {
    setIntroPreviewOverride(override ?? null);
    setIntroPreviewNonce((n) => n + 1);
  }, []);

  const setCurrency = useCallback((next: CurrencyCode) => {
    setCurrencyState(next);
    try {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const registerMediaAsset = useCallback((url: string, dataUrl: string) => {
    const clean = stripUrlQuery(url);
    if (!clean || !dataUrl.startsWith('data:image/')) return;
    fetchedMediaRef.current.add(clean);
    setMediaFallbackMap((prev) => ({ ...prev, [clean]: dataUrl }));
  }, []);

  const preloadUploadFallbacks = useCallback((urls: string[]) => {
    const missing = urls
      .map((u) => stripUrlQuery(u))
      .filter((u) => u.startsWith('/media/uploads/') && !fetchedMediaRef.current.has(u));
    if (missing.length === 0) return;
    missing.forEach((u) => fetchedMediaRef.current.add(u));
    void Promise.all(
      missing.map(async (u) => {
        const dataUrl = await fetchMediaAssetDataUrl(u);
        if (dataUrl) {
          setMediaFallbackMap((prev) => ({ ...prev, [u]: dataUrl }));
        }
      })
    );
  }, []);

  const handleImageError = useCallback((url: string | null | undefined) => {
    const clean = typeof url === 'string' ? stripUrlQuery(url) : '';
    if (!clean || !clean.startsWith('/media/uploads/')) return;
    if (fetchedMediaRef.current.has(clean)) return;
    fetchedMediaRef.current.add(clean);
    void fetchMediaAssetDataUrl(clean).then((dataUrl) => {
      if (dataUrl) {
        setMediaFallbackMap((prev) => ({ ...prev, [clean]: dataUrl }));
      }
    });
  }, []);

  const resolveImageSrc = useCallback(
    (url: string | null | undefined, fallback = '/media/games/celestia-logo.png') => {
      const raw = typeof url === 'string' ? url.trim() : '';
      const clean = raw ? stripUrlQuery(raw) : stripUrlQuery(fallback);
      if (!clean) return fallback;
      if (mediaFallbackMap[clean]) return mediaFallbackMap[clean];
      if (clean.startsWith('/media/') && catalogVersion > 0) {
        return `${clean}?v=${catalogVersion}`;
      }
      return raw || fallback;
    },
    [catalogVersion, mediaFallbackMap]
  );

  const commitCatalogSnapshot = useCallback(
    (next: CachedCatalogSnapshot) => {
      const deletedSet = new Set(next.deletedGameSlugs);
      const filteredGames = next.games.filter((g) => g && !deletedSet.has(g.slug));
      const repairedGames =
        filteredGames.length > 0 ? repairCatalogGames(filteredGames) : filteredGames;
      const versionMs = Math.max(next.updatedAtMs, maxTs(next.sectionTimestamps));
      const sanitizedNext: CachedCatalogSnapshot = {
        ...next,
        updatedAtMs: versionMs,
        games: repairedGames,
      };
      catalogSnapshotRef.current = sanitizedNext;
      if (repairedGames.length > 0 || deletedSet.size > 0) setGames(repairedGames);
      setOffers(sanitizedNext.offers);
      setBanners(sanitizedNext.banners);
      setContentOverrides(sanitizedNext.contentOverrides);
      setSettings(sanitizedNext.settings);
      setCatalogVersion((prev) => (versionMs > prev ? versionMs : prev || versionMs));
      setCatalogReady(true);
      writeCachedCatalogSnapshot(sanitizedNext);
      preloadUploadFallbacks(
        collectUploadUrls(sanitizedNext.settings.siteImages, repairedGames, sanitizedNext.banners)
      );
    },
    [preloadUploadFallbacks]
  );

  const applySettingsImmediate = useCallback(
    (nextSettings: StoreSettingsState, updatedAtMs?: number) => {
      const prevTs = catalogSnapshotRef.current.sectionTimestamps;
      const versionMs = Math.max(
        prevTs.settings + 1,
        typeof updatedAtMs === 'number' && updatedAtMs > 0 ? Math.round(updatedAtMs) : Date.now()
      );
      const normalized = normalizeSettingsSnapshot(nextSettings);
      commitCatalogSnapshot({
        ...catalogSnapshotRef.current,
        updatedAtMs: Math.max(catalogSnapshotRef.current.updatedAtMs, versionMs),
        sectionTimestamps: { ...prevTs, settings: versionMs },
        settings: normalized,
      });
    },
    [commitCatalogSnapshot]
  );

  const applyGamesImmediate = useCallback(
    (nextGames: GameItem[], updatedAtMs?: number, deletedSlugs?: string[]) => {
      const prevTs = catalogSnapshotRef.current.sectionTimestamps;
      const versionMs = Math.max(
        prevTs.games + 1,
        typeof updatedAtMs === 'number' && updatedAtMs > 0 ? Math.round(updatedAtMs) : Date.now()
      );
      commitCatalogSnapshot({
        ...catalogSnapshotRef.current,
        updatedAtMs: Math.max(catalogSnapshotRef.current.updatedAtMs, versionMs),
        sectionTimestamps: { ...prevTs, games: versionMs },
        deletedGameSlugs: deletedSlugs ?? catalogSnapshotRef.current.deletedGameSlugs,
        games: nextGames,
      });
    },
    [commitCatalogSnapshot]
  );

  const applyBannersImmediate = useCallback(
    (nextBanners: StoreBanner[], updatedAtMs?: number) => {
      const prevTs = catalogSnapshotRef.current.sectionTimestamps;
      const versionMs = Math.max(
        prevTs.banners + 1,
        typeof updatedAtMs === 'number' && updatedAtMs > 0 ? Math.round(updatedAtMs) : Date.now()
      );
      commitCatalogSnapshot({
        ...catalogSnapshotRef.current,
        updatedAtMs: Math.max(catalogSnapshotRef.current.updatedAtMs, versionMs),
        sectionTimestamps: { ...prevTs, banners: versionMs },
        banners: nextBanners,
      });
    },
    [commitCatalogSnapshot]
  );

  const applyContentImmediate = useCallback(
    (nextContent: ContentOverridesMap, updatedAtMs?: number) => {
      const prevTs = catalogSnapshotRef.current.sectionTimestamps;
      const versionMs = Math.max(
        prevTs.content + 1,
        typeof updatedAtMs === 'number' && updatedAtMs > 0 ? Math.round(updatedAtMs) : Date.now()
      );
      commitCatalogSnapshot({
        ...catalogSnapshotRef.current,
        updatedAtMs: Math.max(catalogSnapshotRef.current.updatedAtMs, versionMs),
        sectionTimestamps: { ...prevTs, content: versionMs },
        contentOverrides: nextContent,
      });
    },
    [commitCatalogSnapshot]
  );

  const applyOffersImmediate = useCallback(
    (nextOffers: StoreOffer[], updatedAtMs?: number) => {
      const prevTs = catalogSnapshotRef.current.sectionTimestamps;
      const versionMs = Math.max(
        prevTs.offers + 1,
        typeof updatedAtMs === 'number' && updatedAtMs > 0 ? Math.round(updatedAtMs) : Date.now()
      );
      commitCatalogSnapshot({
        ...catalogSnapshotRef.current,
        updatedAtMs: Math.max(catalogSnapshotRef.current.updatedAtMs, versionMs),
        sectionTimestamps: { ...prevTs, offers: versionMs },
        offers: nextOffers,
      });
    },
    [commitCatalogSnapshot]
  );

  const refreshCatalog = useCallback(async () => {
    lastCatalogRefreshRef.current = Date.now();
    try {
      const [data, cloudSnap] = await Promise.all([
        fetch('/api/catalog', { cache: 'no-store' })
          .then(async (res) => (res.ok ? res.json() : null))
          .catch(() => null),
        Promise.race([
          loadCloudCatalogSnapshot().catch(() => null),
          new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 6000)),
        ]),
      ]);

      const cur = catalogSnapshotRef.current;
      const curTs = cur.sectionTimestamps;

      const serverLegacyMs = Number(data?.updatedAtMs) || 0;
      const serverTs = data
        ? normalizeSectionTs(data.sectionTimestamps, serverLegacyMs)
        : zeroSectionTimestamps();
      const cloudTs = cloudSnap ? cloudSnap.sectionTimestamps : zeroSectionTimestamps();

      let nextSettings = cur.settings;
      let nextContent = cur.contentOverrides;
      let nextGames = cur.games;
      let nextBanners = cur.banners;
      let nextOffers = cur.offers;
      let nextDeletedSlugs = cur.deletedGameSlugs;
      const nextTs: SectionTimestamps = { ...curTs };

      // Helper: pick the strictly newest source among (current cache, server, cloud)
      // Never let a hardcoded server seed (ts === 0) overwrite saved cloud or cache data!
      const pickBest = (
        cloudValAvailable: boolean,
        cloudValMs: number,
        serverValAvailable: boolean,
        serverValMs: number,
        currentMs: number
      ): 'cloud' | 'server' | 'current' => {
        const cScore = cloudValAvailable ? cloudValMs : -1;
        const sScore = serverValAvailable ? serverValMs : -1;
        if (cScore > sScore && cScore >= currentMs && (cScore > 0 || !serverValAvailable)) {
          return 'cloud';
        }
        if (sScore >= currentMs && sScore > 0) {
          return 'server';
        }
        if (currentMs === 0) {
          if (cloudValAvailable && cScore > 0) return 'cloud';
          if (serverValAvailable) return 'server';
        }
        return 'current';
      };

      // 1. Settings (including usdToDzdRate, defaultCurrency, siteImages, intro, contact links)
      const settingsWinner = pickBest(
        Boolean(cloudSnap?.settings),
        cloudTs.settings,
        Boolean(data?.settings),
        serverTs.settings,
        curTs.settings
      );
      if (settingsWinner === 'cloud' && cloudSnap?.settings) {
        const cs = cloudSnap.settings as Partial<StoreSettingsState>;
        nextSettings = normalizeSettingsSnapshot({
          ...DEFAULT_SETTINGS,
          ...(data?.settings || {}),
          ...cs,
          siteImages: {
            ...DEFAULT_SETTINGS.siteImages,
            ...(data?.settings?.siteImages || {}),
            ...(cs.siteImages || {}),
          },
          intro: {
            ...DEFAULT_SETTINGS.intro,
            ...(data?.settings?.intro || {}),
            ...(cs.intro || {}),
          },
        });
        nextTs.settings = cloudTs.settings;
      } else if (settingsWinner === 'server' && data?.settings) {
        nextSettings = normalizeSettingsSnapshot(data.settings);
        nextTs.settings = serverTs.settings;
      }

      // 2. Content overrides & section visibility
      const contentWinner = pickBest(
        Boolean(cloudSnap?.contentOverrides),
        cloudTs.content,
        Boolean(data?.contentOverrides),
        serverTs.content,
        curTs.content
      );
      if (contentWinner === 'cloud' && cloudSnap?.contentOverrides) {
        nextContent = { ...CONTENT_OVERRIDES, ...cloudSnap.contentOverrides };
        nextTs.content = cloudTs.content;
      } else if (contentWinner === 'server' && data?.contentOverrides) {
        nextContent = { ...CONTENT_OVERRIDES, ...data.contentOverrides };
        nextTs.content = serverTs.content;
      }

      // 3. Games & deletion tombstones
      const gamesWinner = pickBest(
        Boolean(cloudSnap && (cloudSnap.games.length > 0 || cloudSnap.deletedGameSlugs.length > 0)),
        cloudTs.games,
        Boolean(data && Array.isArray(data.games) && data.games.length > 0),
        serverTs.games,
        curTs.games
      );
      if (gamesWinner === 'cloud' && cloudSnap) {
        nextDeletedSlugs = cloudSnap.deletedGameSlugs;
        const delSet = new Set(nextDeletedSlugs);
        const baseGames = Array.isArray(data?.games) ? (data.games as GameItem[]) : cur.games;
        const merged = new Map<string, GameItem>(
          baseGames.filter((g) => g && !delSet.has(g.slug)).map((g) => [g.slug, g])
        );
        for (const cg of cloudSnap.games) {
          if (cg && cg.slug && !delSet.has(cg.slug)) {
            merged.set(cg.slug, cg);
          }
        }
        nextGames = Array.from(merged.values()).sort(
          (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
        );
        nextTs.games = cloudTs.games;
      } else if (gamesWinner === 'server' && Array.isArray(data?.games)) {
        nextDeletedSlugs = Array.isArray(data.deletedGameSlugs)
          ? data.deletedGameSlugs.filter((s: unknown): s is string => typeof s === 'string')
          : [];
        const delSet = new Set(nextDeletedSlugs);
        nextGames = (data.games as GameItem[]).filter((g) => g && !delSet.has(g.slug));
        nextTs.games = serverTs.games;
      }

      // 4. Banners (allow empty array when authoritative timestamp > 0!)
      const bannersWinner = pickBest(
        Boolean(cloudSnap && (cloudSnap.banners.length > 0 || cloudTs.banners > 0)),
        cloudTs.banners,
        Boolean(data && Array.isArray(data.banners)),
        serverTs.banners,
        curTs.banners
      );
      if (bannersWinner === 'cloud' && cloudSnap) {
        nextBanners = cloudSnap.banners;
        nextTs.banners = cloudTs.banners;
      } else if (bannersWinner === 'server' && Array.isArray(data?.banners)) {
        nextBanners = data.banners;
        nextTs.banners = serverTs.banners;
      }

      // 5. Offers (allow empty array when authoritative timestamp > 0!)
      const offersWinner = pickBest(
        Boolean(cloudSnap && (cloudSnap.offers.length > 0 || cloudTs.offers > 0)),
        cloudTs.offers,
        Boolean(data && Array.isArray(data.offers)),
        serverTs.offers,
        curTs.offers
      );
      if (offersWinner === 'cloud' && cloudSnap) {
        nextOffers = cloudSnap.offers;
        nextTs.offers = cloudTs.offers;
      } else if (offersWinner === 'server' && Array.isArray(data?.offers)) {
        nextOffers = data.offers;
        nextTs.offers = serverTs.offers;
      }

      // 6. Track paymentMethods & reviews timestamps
      nextTs.paymentMethods = Math.max(curTs.paymentMethods, serverTs.paymentMethods, cloudTs.paymentMethods);
      nextTs.reviews = Math.max(curTs.reviews, serverTs.reviews, cloudTs.reviews);

      if (data || cloudSnap) {
        commitCatalogSnapshot({
          updatedAtMs: maxTs(nextTs),
          sectionTimestamps: nextTs,
          deletedGameSlugs: nextDeletedSlugs,
          games: nextGames,
          offers: nextOffers,
          banners: nextBanners,
          contentOverrides: nextContent,
          settings: nextSettings,
        });
        if (
          !readStoredCurrency() &&
          (nextSettings.defaultCurrency === 'DZD' || nextSettings.defaultCurrency === 'USD')
        ) {
          setCurrencyState(nextSettings.defaultCurrency);
        }
      } else {
        setCatalogReady(true);
      }
    } catch {
      setCatalogReady(true);
    }
  }, [commitCatalogSnapshot]);

  const adminFetch = useCallback(async (url: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    const user = auth.currentUser;
    if (user) {
      const idToken = await user.getIdToken();
      headers.set('Authorization', `Bearer ${idToken}`);
    }
    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    const res = await fetch(url, { ...init, headers });
    if (res.status === 401 || res.status === 403) {
      await signOut(auth).catch(() => {});
      setIsAdmin(false);
      setAdminProfile(null);
      setUnreadAdminCount(0);
      setUnreadSupportCount(0);
      setUnreadSupportNotifs(0);
      setCloudHydrated(false);
    }
    return res;
  }, []);

  const refreshNotifications = useCallback(async () => {
    const savedTickets = getSavedSupportTickets();
    try {
      const saved = getSavedOrders();
      if (saved.length > 0 || savedTickets.length > 0) {
        const res = await fetch('/api/customer/notifications', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orders: saved,
            tickets: savedTickets.map((t) => ({ id: t.id, token: t.token })),
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            notifications?: CustomerNotificationItem[];
            unreadCount?: number;
          };
          setCustomerNotifications(Array.isArray(data.notifications) ? data.notifications : []);
          setUnreadCustomerCount(Number(data.unreadCount) || 0);
        }
      } else {
        setCustomerNotifications([]);
        setUnreadCustomerCount(0);
      }
    } catch {
      // ignore transient network errors
    }

    try {
      if (savedTickets.length > 0) {
        const res = await fetch('/api/support/my-tickets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tickets: savedTickets.map((t) => ({ id: t.id, token: t.token })),
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { unreadReplyCount?: number };
          setUnreadCustomerSupportCount(Number(data.unreadReplyCount) || 0);
        }
      } else {
        setUnreadCustomerSupportCount(0);
      }
    } catch {
      // ignore transient network errors
    }

    if (isAdmin && auth.currentUser) {
      try {
        const res = await adminFetch('/api/admin/notifications/summary');
        if (res.ok) {
          const data = (await res.json()) as {
            unreadCount?: number;
            unreadSupportCount?: number;
            unreadSupportNotifs?: number;
          };
          setUnreadAdminCount(Number(data.unreadCount) || 0);
          setUnreadSupportCount(Number(data.unreadSupportCount) || 0);
          setUnreadSupportNotifs(Number(data.unreadSupportNotifs) || 0);
        }
      } catch {
        // ignore transient network errors
      }
    } else {
      setUnreadAdminCount(0);
      setUnreadSupportCount(0);
      setUnreadSupportNotifs(0);
    }
  }, [adminFetch, isAdmin]);

  const markCustomerNotificationRead = useCallback(
    async (notificationId?: string) => {
      const saved = getSavedOrders();
      const savedTickets = getSavedSupportTickets();
      if (saved.length === 0 && savedTickets.length === 0) return;
      try {
        const res = await fetch('/api/customer/notifications/read', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orders: saved,
            tickets: savedTickets.map((t) => ({ id: t.id, token: t.token })),
            notificationId,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { unreadCount?: number };
          setCustomerNotifications((prev) =>
            prev.map((n) =>
              !notificationId || n.id === notificationId ? { ...n, read: true } : n
            )
          );
          if (typeof data.unreadCount === 'number') {
            setUnreadCustomerCount(data.unreadCount);
          }
          if (savedTickets.length > 0) {
            void refreshNotifications();
          }
        }
      } catch {
        // ignore
      }
    },
    [refreshNotifications]
  );

  // Sync all current server data to Firestore (used for manual backup and repair of stranded writes)
  const syncAllCurrentDataToCloud = useCallback(async () => {
    const user = auth.currentUser;
    if (!user) {
      return {
        ok: false,
        synced: [],
        error: 'Please sign in as administrator first.',
      };
    }
    try {
      const token = await user.getIdToken();
      const overviewRes = await fetch('/api/admin/overview', {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!overviewRes.ok) {
        return {
          ok: false,
          synced: [],
          error: 'Failed to read current store data from server.',
        };
      }
      const overview = await overviewRes.json();
      const now = Date.now();
      const serverTs = normalizeSectionTs(overview.sectionTimestamps, Number(overview.updatedAtMs) || 0);
      const synced: string[] = [];

      const settingsMs = Math.max(now, serverTs.settings);
      if (overview.settings) {
        await syncSettingsToCloud(overview.settings, settingsMs);
        synced.push('settings');
      }

      const contentMs = Math.max(now, serverTs.content);
      if (overview.contentOverrides) {
        await syncContentToCloud(overview.contentOverrides, contentMs);
        synced.push('content');
      }

      const gamesMs = Math.max(now, serverTs.games);
      const gamesList: GameItem[] = Array.isArray(overview.games) ? overview.games : [];
      const delSlugs: string[] = Array.isArray(overview.deletedGameSlugs)
        ? overview.deletedGameSlugs
        : [];
      for (const g of gamesList) {
        await syncGameToCloud(g, gamesMs, { skipMeta: true });
      }
      if (gamesList.length > 0 || delSlugs.length > 0) synced.push('games');

      const bannersMs = Math.max(now, serverTs.banners);
      const bannersList: StoreBanner[] = Array.isArray(overview.banners) ? overview.banners : [];
      for (const b of bannersList) {
        await syncBannerToCloud(b, bannersMs, { skipMeta: true });
      }
      synced.push('banners');

      const offersMs = Math.max(now, serverTs.offers);
      const offersList: StoreOffer[] = Array.isArray(overview.offers) ? overview.offers : [];
      for (const o of offersList) {
        await syncOfferToCloud(o, offersMs, { skipMeta: true });
      }
      synced.push('offers');

      const payMs = Math.max(now, serverTs.paymentMethods);
      const methodsList: CloudPaymentMethod[] = Array.isArray(overview.methods)
        ? overview.methods
        : [];
      for (const m of methodsList) {
        await syncPaymentMethodToCloud(m, payMs, { skipMeta: true });
      }
      if (methodsList.length > 0) synced.push('paymentMethods');

      const reviewsMs = Math.max(now, serverTs.reviews);
      const reviewsList: CloudReviewItem[] = Array.isArray(overview.reviews)
        ? overview.reviews
        : [];
      for (const r of reviewsList) {
        await syncReviewToCloud(r, reviewsMs, { skipMeta: true });
      }
      synced.push('reviews');

      await syncCatalogMetaToCloud(
        {
          settingsUpdatedAtMs: settingsMs,
          contentUpdatedAtMs: contentMs,
          gamesUpdatedAtMs: gamesMs,
          bannersUpdatedAtMs: bannersMs,
          offersUpdatedAtMs: offersMs,
          paymentMethodsUpdatedAtMs: payMs,
          reviewsUpdatedAtMs: reviewsMs,
          deletedGameSlugs: delSlugs,
        },
        { replaceDeletedGameSlugs: true }
      );

      await refreshCatalog();
      return { ok: true, synced };
    } catch (err) {
      return {
        ok: false,
        synced: [],
        error: err instanceof Error ? err.message : 'Cloud backup failed.',
      };
    }
  }, [refreshCatalog]);

  const hydrateServerFromCloudIfNeeded = useCallback(
    async (user: User) => {
      try {
        const token = await user.getIdToken();
        const [cloud, cloudReviews, cloudMedia, serverOverviewRes, serverMediaRes] =
          await Promise.all([
            loadCloudCatalogSnapshot(),
            loadAllCloudReviewsForAdmin(),
            listCloudMediaAssets(),
            fetch('/api/admin/overview', {
              cache: 'no-store',
              headers: { Authorization: `Bearer ${token}` },
            })
              .then((r) => (r.ok ? r.json() : null))
              .catch(() => null),
            fetch('/api/admin/media', {
              cache: 'no-store',
              headers: { Authorization: `Bearer ${token}` },
            })
              .then((r) => (r.ok ? r.json() : null))
              .catch(() => null),
          ]);

        const serverTs = normalizeSectionTs(
          serverOverviewRes?.sectionTimestamps,
          Number(serverOverviewRes?.updatedAtMs) || 0
        );

        // 1. Restore uploaded media files missing on ephemeral container disk
        if (cloudMedia.length > 0) {
          setMediaFallbackMap((prev) => {
            const next = { ...prev };
            for (const asset of cloudMedia) {
              fetchedMediaRef.current.add(asset.url);
              next[asset.url] = asset.dataUrl;
            }
            return next;
          });

          const serverFiles = new Set<string>(
            Array.isArray(serverMediaRes?.files)
              ? serverMediaRes.files.map((f: { url?: string }) => stripUrlQuery(String(f.url || '')))
              : []
          );
          const missingOnDisk = cloudMedia.filter((asset) => !serverFiles.has(asset.url));
          if (missingOnDisk.length > 0) {
            await fetch('/api/admin/restore-media', {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ items: missingOnDisk }),
            }).catch(() => {});
          }
        }

        // 2. Hydrate server from Firestore independently for EVERY section where cloud is newer
        const cloudTs = cloud?.sectionTimestamps || zeroSectionTimestamps();
        const cloudReviewsMs = cloudReviews?.updatedAtMs || 0;
        const needsHydrate =
          Boolean(cloud?.settings && cloudTs.settings > serverTs.settings) ||
          Boolean(cloud?.contentOverrides && cloudTs.content > serverTs.content) ||
          Boolean(cloud && cloudTs.games > serverTs.games) ||
          Boolean(cloud && cloudTs.banners > serverTs.banners) ||
          Boolean(cloud && cloudTs.offers > serverTs.offers) ||
          Boolean(
            cloud &&
              cloud.paymentMethods.length > 0 &&
              cloudTs.paymentMethods > serverTs.paymentMethods
          ) ||
          Boolean(cloudReviews && cloudReviewsMs > serverTs.reviews);

        if (needsHydrate && cloud) {
          const res = await fetch('/api/admin/hydrate-from-cloud', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              updatedAtMs: Math.max(cloud.maxUpdatedAtMs, cloudReviewsMs),
              settingsUpdatedAtMs: cloudTs.settings,
              contentUpdatedAtMs: cloudTs.content,
              maxGameMs: cloudTs.games,
              maxBannerMs: cloudTs.banners,
              maxOfferMs: cloudTs.offers,
              maxPaymentMethodMs: cloudTs.paymentMethods,
              maxReviewMs: cloudReviewsMs,
              deletedGameSlugs: cloud.deletedGameSlugs,
              settings: cloud.settings,
              contentOverrides: cloud.contentOverrides,
              games: cloud.games,
              banners: cloud.banners,
              offers: cloud.offers,
              paymentMethods: cloud.paymentMethods,
              reviews: cloudReviews?.reviews || [],
              reviewsAuthoritative: Boolean(cloudReviews && cloudReviews.reviews.length === 0 && cloudReviewsMs > 0),
            }),
          });
          if (res.ok) {
            const json = await res.json().catch(() => null);
            if (json?.hydrated) {
              await refreshCatalog();
            }
          }
        }

        // 3. Auto-backfill missed cloud writes: ONLY when server has a real saved timestamp > 0
        //    strictly newer than Firestore! Never push hardcoded seed defaults (ts === 0).
        if (serverOverviewRes) {
          const metaPatch: Record<string, unknown> = {};
          let shouldBackfillMeta = false;

          if (serverTs.settings > 0 && serverTs.settings > cloudTs.settings && serverOverviewRes.settings) {
            await syncSettingsToCloud(serverOverviewRes.settings, serverTs.settings).catch(() => {});
          }
          if (serverTs.content > 0 && serverTs.content > cloudTs.content && serverOverviewRes.contentOverrides) {
            await syncContentToCloud(serverOverviewRes.contentOverrides, serverTs.content).catch(() => {});
          }
          if (serverTs.games > 0 && serverTs.games > cloudTs.games && Array.isArray(serverOverviewRes.games)) {
            for (const g of serverOverviewRes.games as GameItem[]) {
              await syncGameToCloud(g, serverTs.games, { skipMeta: true }).catch(() => {});
            }
            metaPatch.gamesUpdatedAtMs = serverTs.games;
            metaPatch.deletedGameSlugs = serverOverviewRes.deletedGameSlugs || [];
            shouldBackfillMeta = true;
          }
          if (serverTs.banners > 0 && serverTs.banners > cloudTs.banners && Array.isArray(serverOverviewRes.banners)) {
            for (const b of serverOverviewRes.banners as StoreBanner[]) {
              await syncBannerToCloud(b, serverTs.banners, { skipMeta: true }).catch(() => {});
            }
            metaPatch.bannersUpdatedAtMs = serverTs.banners;
            shouldBackfillMeta = true;
          }
          if (serverTs.offers > 0 && serverTs.offers > cloudTs.offers && Array.isArray(serverOverviewRes.offers)) {
            for (const o of serverOverviewRes.offers as StoreOffer[]) {
              await syncOfferToCloud(o, serverTs.offers, { skipMeta: true }).catch(() => {});
            }
            metaPatch.offersUpdatedAtMs = serverTs.offers;
            shouldBackfillMeta = true;
          }
          if (
            serverTs.paymentMethods > 0 &&
            serverTs.paymentMethods > cloudTs.paymentMethods &&
            Array.isArray(serverOverviewRes.methods)
          ) {
            for (const m of serverOverviewRes.methods as CloudPaymentMethod[]) {
              await syncPaymentMethodToCloud(m, serverTs.paymentMethods, { skipMeta: true }).catch(() => {});
            }
            metaPatch.paymentMethodsUpdatedAtMs = serverTs.paymentMethods;
            shouldBackfillMeta = true;
          }
          if (serverTs.reviews > 0 && serverTs.reviews > cloudReviewsMs && Array.isArray(serverOverviewRes.reviews)) {
            for (const r of serverOverviewRes.reviews as CloudReviewItem[]) {
              await syncReviewToCloud(r, serverTs.reviews, { skipMeta: true }).catch(() => {});
            }
            metaPatch.reviewsUpdatedAtMs = serverTs.reviews;
            shouldBackfillMeta = true;
          }
          if (shouldBackfillMeta) {
            await syncCatalogMetaToCloud(metaPatch).catch(() => {});
          }
        }
      } catch (err) {
        console.warn('Cloud hydration warning:', err);
      } finally {
        setCloudHydrated(true);
      }
    },
    [refreshCatalog]
  );

  const verifyUserAsAdmin = useCallback(
    async (user: User): Promise<{ ok: boolean; error?: string }> => {
      try {
        const idToken = await user.getIdToken();
        const res = await fetch('/api/admin/verify-google', {
          method: 'POST',
          headers: { Authorization: `Bearer ${idToken}` },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          const msg =
            data.error || 'Only the authorized administrator Google account can access this site.';
          await signOut(auth).catch(() => {});
          setIsAdmin(false);
          setAdminProfile(null);
          setUnreadAdminCount(0);
          setUnreadSupportCount(0);
          setUnreadSupportNotifs(0);
          setCloudHydrated(false);
          setAuthError(msg);
          return { ok: false, error: msg };
        }
        // Wait for per-section cloud hydration before opening the Admin dashboard drafts
        await Promise.race([
          hydrateServerFromCloudIfNeeded(user),
          new Promise<void>((resolve) => window.setTimeout(resolve, 12000)),
        ]);
        setIsAdmin(true);
        setAdminProfile(
          data.admin || {
            name: 'Celestia Crystals',
            email: user.email || '',
            verified: true,
          }
        );
        setAuthError('');
        void syncAdminProfileToCloud().catch(() => {});
        return { ok: true };
      } catch {
        return { ok: false, error: 'Unable to verify Google account.' };
      }
    },
    [hydrateServerFromCloudIfNeeded]
  );

  useEffect(() => {
    void refreshCatalog();
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setIsAdmin(false);
        setAdminProfile(null);
        setUnreadAdminCount(0);
        setUnreadSupportCount(0);
        setUnreadSupportNotifs(0);
        setCloudHydrated(false);
        setAuthChecked(true);
        return;
      }
      await verifyUserAsAdmin(user);
      setAuthChecked(true);
    });
    return () => unsub();
  }, [refreshCatalog, verifyUserAsAdmin]);

  // Live notification & catalog synchronization across tabs/focus
  useEffect(() => {
    void refreshNotifications();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshNotifications();
      }
    }, 18000);
    const onFocus = () => {
      void refreshNotifications();
      if (Date.now() - lastCatalogRefreshRef.current > 4000) {
        void refreshCatalog();
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void refreshNotifications();
        if (Date.now() - lastCatalogRefreshRef.current > 4000) {
          void refreshCatalog();
        }
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'celestia-saved-orders-v1' || e.key === 'celestia-support-tickets-v1') {
        void refreshNotifications();
      }
      if (e.key === CATALOG_CACHE_STORAGE_KEY && e.newValue) {
        const cached = readCachedCatalogSnapshot();
        if (cached && cached.updatedAtMs >= catalogSnapshotRef.current.updatedAtMs) {
          commitCatalogSnapshot(cached);
        }
      }
    };
    const onSupportUpdated = () => {
      void refreshNotifications();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('storage', onStorage);
    window.addEventListener('celestia-support-updated', onSupportUpdated);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('celestia-support-updated', onSupportUpdated);
    };
  }, [commitCatalogSnapshot, refreshCatalog, refreshNotifications]);

  const loginWithGoogle = useCallback(async () => {
    setAuthError('');
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      return await verifyUserAsAdmin(cred.user);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: string }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return { ok: false, error: '' };
      }
      const message =
        code === 'auth/popup-blocked'
          ? 'Please allow the Google sign-in pop-up and try again.'
          : 'Google sign-in failed. Please try again.';
      setAuthError(message);
      return { ok: false, error: message };
    }
  }, [verifyUserAsAdmin]);

  const logoutAdmin = useCallback(async () => {
    await signOut(auth).catch(() => {});
    setIsAdmin(false);
    setAdminProfile(null);
    setUnreadAdminCount(0);
    setUnreadSupportCount(0);
    setUnreadSupportNotifs(0);
    setCloudHydrated(false);
    setAuthError('');
  }, []);

  useEffect(() => {
    const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    const logoSrc = resolveImageSrc(settings.siteImages?.logo, '/media/games/celestia-logo.png');
    if (icon && logoSrc) {
      icon.href = logoSrc;
    }
  }, [resolveImageSrc, settings.siteImages?.logo]);

  const visibleGames = games
    .filter((g) => g.visible !== false)
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

  const formatMoney = useCallback(
    (amountDzd: number, lang: Lang) =>
      formatCurrencyAmount(amountDzd, currency, lang, settings.usdToDzdRate),
    [currency, settings.usdToDzdRate]
  );

  const formatPkgPrice = useCallback(
    (priceDzd: number | null, lang: Lang, t: Translations) =>
      formatPackagePrice(priceDzd, lang, t, currency, settings.usdToDzdRate),
    [currency, settings.usdToDzdRate]
  );

  const getGameBySlug = useCallback(
    (slug: string) => games.find((g) => g.slug === slug),
    [games]
  );

  const getPackageById = useCallback(
    (game: GameItem, pkgId: string) => game.packages.find((p) => p.id === pkgId),
    []
  );

  const getContentText = useCallback(
    (key: string, fallback: string, lang: Lang) => {
      const entry = contentOverrides[key];
      if (!entry) return fallback;
      const val = entry[lang]?.trim() || entry.en?.trim() || '';
      return val || fallback;
    },
    [contentOverrides]
  );

  const isSectionVisible = useCallback(
    (section: string) => contentOverrides[`section.${section}`]?.visible ?? true,
    [contentOverrides]
  );

  const getWhatsAppLink = useCallback(
    (text?: string) => {
      const base = `https://wa.me/${settings.whatsappNumber}`;
      if (text && text.trim()) {
        return `${base}?text=${encodeURIComponent(text)}`;
      }
      return base;
    },
    [settings.whatsappNumber]
  );

  return (
    <StoreContext.Provider
      value={{
        games,
        visibleGames,
        offers,
        banners,
        contentOverrides,
        settings,
        currency,
        setCurrency,
        formatMoney,
        formatPkgPrice,
        getGameBySlug,
        getPackageById,
        getContentText,
        isSectionVisible,
        getWhatsAppLink,
        refreshCatalog,
        catalogReady,
        catalogVersion,
        cloudHydrated,
        syncAllCurrentDataToCloud,
        applySettingsImmediate,
        applyGamesImmediate,
        applyBannersImmediate,
        applyContentImmediate,
        applyOffersImmediate,
        introPreviewNonce,
        introPreviewOverride,
        triggerIntroPreview,
        resolveImageSrc,
        handleImageError,
        registerMediaAsset,
        unreadAdminCount,
        unreadSupportCount,
        unreadSupportNotifs,
        unreadCustomerCount,
        unreadCustomerSupportCount,
        customerNotifications,
        refreshNotifications,
        markCustomerNotificationRead,
        adminProfile,
        isAdmin,
        authChecked,
        authError,
        loginWithGoogle,
        logoutAdmin,
        adminFetch,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
