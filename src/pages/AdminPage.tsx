import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  Box,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Image as ImageIcon,
  LayoutGrid,
  LogOut,
  MessageSquare,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Save,
  Send,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  Trash2,
  TrendingUp,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import { AdminCustomerMessages } from '../components/AdminCustomerMessages';
import { PriceDisplay } from '../components/PriceDisplay';
import { useI18n } from '../context/I18nContext';
import { useRouter } from '../context/RouterContext';
import { useStore, type ContentOverridesMap, type StoreSettingsState } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import {
  CATEGORIES,
  type GameCategory,
  type GameItem,
  type GamePackage,
  type SiteImagesSettings,
  type StoreBanner,
  type StoreOffer,
} from '../data/catalog';
import {
  AR,
  EN,
  convertDzdToUsd,
  formatNumberSpace,
  formatPkgLabel,
  formatUsdAmount,
  type CurrencyCode,
} from '../data/i18n';
import { HEARTOPIA_FIELDS, ROBLOX_FIELDS } from '../lib/orderValidation';
import { ReviewPhotoLightbox, type LightboxPhoto } from '../components/ReviewPhotoLightbox';
import {
  deleteBannerFromCloud,
  deleteGameFromCloud,
  deleteMediaAssetFromCloud,
  deleteOfferFromCloud,
  deleteReviewFromCloud,
  stripUrlQuery,
  syncBannerToCloud,
  syncContentToCloud,
  syncGameToCloud,
  syncMediaAssetToCloud,
  syncOfferToCloud,
  syncPaymentMethodToCloud,
  syncReviewToCloud,
  syncSettingsToCloud,
  urlToMediaAssetId,
} from '../lib/firestoreStore';
import { prepareImageForUpload } from '../lib/imageUpload';
import {
  getPushBrowserStatus,
  subscribeBrowserToWebPush,
  unsubscribeBrowserFromWebPush,
  type PushBrowserStatus,
} from '../lib/pushClient';
import { STATUS_COLORS, type PublicOrderDetails } from './OrderTrackingPage';
import type { SupportEmailConfig, SupportMessageItem } from '../types/support';

type AdminTab =
  | 'overview'
  | 'products'
  | 'orders'
  | 'messages'
  | 'notifications'
  | 'reviews'
  | 'content'
  | 'discounts'
  | 'settings';

interface AdminReviewPhoto {
  id: string;
  url: string;
  approved: boolean;
}

interface AdminReview {
  id: string;
  rating: number;
  comment: string;
  name: string | null;
  orderReference: string | null;
  status: 'approved' | 'pending' | 'rejected';
  photos?: AdminReviewPhoto[];
  createdAt: string;
}

interface AdminPaymentMethod {
  method: 'baridimob' | 'ccp' | 'binance';
  firstName?: string;
  lastName?: string;
  accountDetails: string;
  instructions: string;
  editable: boolean;
  updatedAt: string;
}

interface AdminNotification {
  id: string;
  type: 'order' | 'review' | 'support' | 'system';
  title: string;
  titleAr: string;
  body: string;
  bodyAr: string;
  orderReference?: string | null;
  supportTicketId?: string | null;
  read: boolean;
  createdAt: string;
}

interface MediaFileOption {
  name: string;
  url: string;
  source: 'games' | 'uploads';
}

interface PushServerStatus {
  configured: boolean;
  publicKey: string;
  subscriptionCount: number;
  subscriptions: Array<{
    endpointHost: string;
    endpointTail: string;
    createdAt: string;
    userAgent: string;
  }>;
}

interface PushTestResult {
  ok: boolean;
  reason: string;
  message?: string;
  sent: number;
  failed: number;
  totalSubscriptions: number;
  results: Array<{ endpointHost: string; ok: boolean; statusCode?: number; error?: string }>;
}

const TAB_PATHS: Record<AdminTab, string> = {
  overview: '/admin',
  products: '/admin/products',
  orders: '/admin/orders',
  messages: '/admin/messages',
  notifications: '/admin/notifications',
  reviews: '/admin/reviews',
  content: '/admin/content',
  discounts: '/admin/discounts',
  settings: '/admin/settings',
};

const CATEGORY_DISPLAY: Record<GameCategory, { en: string; ar: string }> = {
  moba: { en: 'MOBA', ar: 'MOBA' },
  rpg: { en: 'RPG', ar: 'RPG' },
  'battle-royale': { en: 'Battle Royale', ar: 'باتل رويال' },
  romance: { en: 'Romance', ar: 'رومانسية' },
  sandbox: { en: 'Sandbox', ar: 'عالم مفتوح' },
  action: { en: 'Action', ar: 'أكشن' },
};

const METHOD_DISPLAY_NAME: Record<AdminPaymentMethod['method'], string> = {
  baridimob: 'BaridiMob',
  ccp: 'CCP',
  binance: 'Binance',
};

const HOMEPAGE_SECTIONS: Array<{ key: string; label: string; labelAr: string }> = [
  { key: 'banners', label: 'Show “Promotional banners”', labelAr: 'إظهار «البنرات الترويجية»' },
  { key: 'featured', label: 'Show “Featured games”', labelAr: 'إظهار «الألعاب المميزة»' },
  { key: 'popular', label: 'Show “Popular games”', labelAr: 'إظهار «الألعاب الشائعة»' },
  { key: 'offers', label: 'Show “Offers”', labelAr: 'إظهار «العروض»' },
  { key: 'reviews', label: 'Show “Customer reviews”', labelAr: 'إظهار «آراء العملاء»' },
  { key: 'categories', label: 'Show “Categories”', labelAr: 'إظهار «الفئات»' },
  { key: 'faq', label: 'Show “FAQ”', labelAr: 'إظهار «الأسئلة الشائعة»' },
  { key: 'statement', label: 'Show “Statement & social links”', labelAr: 'إظهار «التعريف وروابط التواصل»' },
];

const ALLOWED_UPLOAD_MIME = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const MAX_UPLOAD_BYTES = 6 * 1024 * 1024;

function tabFromPath(pathname: string): AdminTab {
  if (pathname.startsWith('/admin/products')) return 'products';
  if (pathname.startsWith('/admin/orders')) return 'orders';
  if (pathname.startsWith('/admin/messages')) return 'messages';
  if (pathname.startsWith('/admin/notifications')) return 'notifications';
  if (pathname.startsWith('/admin/reviews')) return 'reviews';
  if (pathname.startsWith('/admin/content')) return 'content';
  if (pathname.startsWith('/admin/discounts')) return 'discounts';
  if (pathname.startsWith('/admin/settings')) return 'settings';
  return 'overview';
}

export function AdminPage() {
  const { t, lang } = useI18n();
  const { pathname, navigate } = useRouter();
  const { toast } = useToast();
  const {
    isAdmin,
    authChecked,
    authError: storeAuthError,
    settings: liveSettings,
    resolveImageSrc,
    handleImageError,
    registerMediaAsset,
    loginWithGoogle,
    logoutAdmin,
    adminFetch,
    refreshCatalog,
    cloudHydrated,
    syncAllCurrentDataToCloud,
    applySettingsImmediate,
    applyGamesImmediate,
    applyBannersImmediate,
    applyContentImmediate,
    applyOffersImmediate,
    refreshNotifications,
    triggerIntroPreview,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>(() => tabFromPath(pathname));
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [orders, setOrders] = useState<PublicOrderDetails[]>([]);
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [methods, setMethods] = useState<AdminPaymentMethod[]>([]);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [supportMessages, setSupportMessages] = useState<SupportMessageItem[]>([]);
  const [supportEmailConfig, setSupportEmailConfig] = useState<SupportEmailConfig | null>(null);
  const [selectedSupportId, setSelectedSupportId] = useState<string | null>(null);
  const [games, setGames] = useState<GameItem[]>([]);
  const [originalSlugs, setOriginalSlugs] = useState<Record<string, string>>({});
  const [offers, setOffers] = useState<StoreOffer[]>([]);
  const [banners, setBanners] = useState<StoreBanner[]>([]);
  const [mediaFiles, setMediaFiles] = useState<MediaFileOption[]>([]);
  const [contentDraft, setContentDraft] = useState<ContentOverridesMap>({});
  const [settingsDraft, setSettingsDraft] = useState<StoreSettingsState | null>(null);
  const settingsDraftRef = useRef<StoreSettingsState | null>(null);
  const gamesRef = useRef<GameItem[]>([]);
  useEffect(() => {
    settingsDraftRef.current = settingsDraft;
  }, [settingsDraft]);
  useEffect(() => {
    gamesRef.current = games;
  }, [games]);
  const [settingsNumInputs, setSettingsNumInputs] = useState<{
    usdToDzdRate: string;
    maxQty: string;
  }>({ usdToDzdRate: '250', maxQty: '10' });
  const [gameOrderInputs, setGameOrderInputs] = useState<Record<string, string>>({});
  const [pkgOrderInputs, setPkgOrderInputs] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(false);
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const [savingKeys, setSavingKeys] = useState<Record<string, boolean>>({});
  const [sectionFeedback, setSectionFeedback] = useState<
    Record<string, { kind: 'success' | 'error'; text: string }>
  >({});

  // Web Push state
  const [pushBrowser, setPushBrowser] = useState<PushBrowserStatus>({
    supported: false,
    permission: 'unsupported',
    subscribed: false,
    endpoint: null,
  });
  const [pushServer, setPushServer] = useState<PushServerStatus | null>(null);
  const [pushTestForm, setPushTestForm] = useState({ title: '', body: '' });
  const [pushTestResult, setPushTestResult] = useState<PushTestResult | null>(null);

  // Products & Prices state
  const [showAddGame, setShowAddGame] = useState(false);
  const [newGame, setNewGame] = useState({
    name: '',
    nameAr: '',
    slug: '',
    category: 'rpg' as GameCategory,
    currencyEn: 'Coins',
    currencyAr: 'عملات',
    image: '',
    taglineEn: '',
    taglineAr: '',
    descriptionEn: '',
    descriptionAr: '',
    displayOrder: '0',
    featured: false,
    popular: false,
    visible: true,
  });
  const [expandedGameSlug, setExpandedGameSlug] = useState<string | null>(null);
  const [confirmDeleteGameSlug, setConfirmDeleteGameSlug] = useState<string | null>(null);
  const [newPkgByGame, setNewPkgByGame] = useState<
    Record<
      string,
      {
        nameEn: string;
        nameAr: string;
        amount: string;
        priceDzd: string;
        regularPriceDzd: string;
        order: string;
        image: string;
      }
    >
  >({});

  // Orders filter, search & rejection note
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<'all' | PublicOrderDetails['status']>('all');
  const [rejectionNotes, setRejectionNotes] = useState<Record<string, string>>({});

  // Notifications details expansion & category filter
  const [expandedNotifIds, setExpandedNotifIds] = useState<Record<string, boolean>>({});
  const [notifFilter, setNotifFilter] = useState<'all' | 'support' | 'order' | 'review' | 'system'>('all');

  // Reviews filter
  const [reviewFilter, setReviewFilter] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [reviewLightbox, setReviewLightbox] = useState<{
    photos: LightboxPhoto[];
    index: number;
  } | null>(null);

  // Banners creation form
  const [showNewBanner, setShowNewBanner] = useState(false);
  const [newBanner, setNewBanner] = useState({
    image: '',
    titleEn: '',
    titleAr: '',
    subtitleEn: '',
    subtitleAr: '',
    destination: '',
  });

  // Discounts form & edit state
  const [offerForm, setOfferForm] = useState({
    gameSlug: '',
    packageId: '',
    salePriceDzd: '',
    regularPriceDzd: '',
    titleEn: '',
    titleAr: '',
    detailEn: '',
    detailAr: '',
  });
  const [editingOfferId, setEditingOfferId] = useState<string | null>(null);
  const [editOfferForm, setEditOfferForm] = useState({
    gameSlug: '',
    packageId: '',
    salePriceDzd: '',
    regularPriceDzd: '',
    titleEn: '',
    titleAr: '',
    detailEn: '',
    detailAr: '',
  });

  useEffect(() => {
    setTab(tabFromPath(pathname));
  }, [pathname]);

  const switchTab = (next: AdminTab) => {
    setTab(next);
    navigate(TAB_PATHS[next]);
  };

  const setFeedback = useCallback(
    (key: string, kind: 'success' | 'error', text: string) => {
      setSectionFeedback((prev) => ({ ...prev, [key]: { kind, text } }));
    },
    []
  );

  const runSaving = useCallback(async <T,>(key: string, fn: () => Promise<T>): Promise<T> => {
    setSavingKeys((prev) => ({ ...prev, [key]: true }));
    try {
      return await fn();
    } finally {
      setSavingKeys((prev) => ({ ...prev, [key]: false }));
    }
  }, []);

  const loadPushStatus = useCallback(async () => {
    if (!isAdmin) return;
    const [browserStatus, serverRes] = await Promise.all([
      getPushBrowserStatus(),
      adminFetch('/api/admin/push/status').catch(() => null),
    ]);
    setPushBrowser(browserStatus);
    if (serverRes && serverRes.ok) {
      const json = (await serverRes.json().catch(() => null)) as PushServerStatus | null;
      if (json) setPushServer(json);
    }
  }, [adminFetch, isAdmin]);

  const loadMedia = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const res = await adminFetch('/api/admin/media', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.files)) {
        setMediaFiles(data.files);
      }
    } catch {
      // ignore media load error
    }
  }, [adminFetch, isAdmin]);

  const loadOverview = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [res] = await Promise.all([
        adminFetch('/api/admin/overview', { cache: 'no-store' }),
        loadMedia(),
        loadPushStatus(),
      ]);
      if (!res.ok) throw new Error('failed');
      const data = await res.json();
      setOrders(Array.isArray(data.orders) ? data.orders : []);
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
      setMethods(Array.isArray(data.methods) ? data.methods : []);
      setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
      setSupportMessages(Array.isArray(data.supportMessages) ? data.supportMessages : []);
      if (data.supportEmailConfig) {
        setSupportEmailConfig(data.supportEmailConfig as SupportEmailConfig);
      }
      const loadedGames: GameItem[] = Array.isArray(data.games) ? data.games : [];
      gamesRef.current = loadedGames;
      setGames(loadedGames);
      const slugMap: Record<string, string> = {};
      const gOrders: Record<string, string> = {};
      const pOrders: Record<string, string> = {};
      for (const g of loadedGames) {
        slugMap[g.slug] = g.slug;
        gOrders[g.slug] = String(g.displayOrder ?? 0);
        for (const p of g.packages || []) {
          pOrders[p.id] = String(p.order ?? 0);
        }
      }
      setOriginalSlugs(slugMap);
      setGameOrderInputs(gOrders);
      setPkgOrderInputs(pOrders);
      setOffers(Array.isArray(data.offers) ? data.offers : []);
      setBanners(Array.isArray(data.banners) ? data.banners : []);
      if (data.contentOverrides) setContentDraft(data.contentOverrides);
      if (data.settings) {
        settingsDraftRef.current = data.settings;
        setSettingsDraft(data.settings);
        setSettingsNumInputs({
          usdToDzdRate: String(data.settings.usdToDzdRate ?? 250),
          maxQty: String(data.settings.maxQty ?? 10),
        });
      }
    } catch {
      toast({ title: lang === 'ar' ? 'تعذر التحميل' : 'Failed to load dashboard data' });
    } finally {
      setLoading(false);
    }
  }, [adminFetch, isAdmin, lang, loadMedia, loadPushStatus, toast]);

  useEffect(() => {
    if (isAdmin && cloudHydrated) {
      void loadOverview();
    }
  }, [isAdmin, cloudHydrated, loadOverview]);

  const uploadImageFile = async (file: File, targetKey: string): Promise<string | null> => {
    if (!ALLOWED_UPLOAD_MIME.has(file.type)) {
      toast({
        title:
          lang === 'ar'
            ? 'صيغة الصورة غير مدعومة (PNG/JPG/WEBP/GIF)'
            : 'Unsupported image format (use PNG, JPG, WEBP, or GIF)',
      });
      return null;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      toast({
        title: lang === 'ar' ? 'حجم الصورة يتجاوز 6 ميجابايت' : 'Image must be 6 MB or smaller',
      });
      return null;
    }
    setUploadingTarget(targetKey);
    try {
      const prepared = await prepareImageForUpload(file);
      const res = await adminFetch('/api/admin/upload-image', {
        method: 'POST',
        body: JSON.stringify({
          fileName: prepared.fileName,
          mimeType: prepared.mimeType,
          dataBase64: prepared.dataUrl,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        toast({ title: data.error || (lang === 'ar' ? 'فشل رفع الصورة' : 'Image upload failed') });
        return null;
      }
      const url = stripUrlQuery(String(data.url));
      registerMediaAsset(url, prepared.dataUrl);
      try {
        await syncMediaAssetToCloud({
          id: String(data.id || url.split('/').pop() || 'asset'),
          url,
          name: String(data.name || prepared.fileName),
          mimeType: String(data.mimeType || prepared.mimeType),
          dataUrl: prepared.dataUrl,
        });
      } catch (cloudErr) {
        console.warn('Firestore media sync error:', cloudErr);
        toast({
          title:
            lang === 'ar'
              ? 'تعذر حفظ نسخة الصورة الدائمة في السحابة. يرجى إعادة المحاولة.'
              : 'Could not back up image permanently to the cloud. Please retry uploading.',
        });
        return null;
      }
      setMediaFiles((prev) => {
        const nextItem: MediaFileOption = {
          name: String(data.name || url.split('/').pop() || 'upload'),
          url,
          source: 'uploads',
        };
        return [nextItem, ...prev.filter((m) => m.url !== url)];
      });
      await loadMedia();
      return url;
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : lang === 'ar'
            ? 'فشل رفع الصورة'
            : 'Image upload failed';
      toast({ title: msg });
      return null;
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleDeleteMediaFile = async (file: MediaFileOption) => {
    if (file.source !== 'uploads') return;
    await runSaving(`media-del-${file.url}`, async () => {
      const res = await adminFetch(`/api/admin/media/${encodeURIComponent(file.name)}`, {
        method: 'DELETE',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast({ title: data.error || (lang === 'ar' ? 'تعذر حذف الصورة' : 'Failed to delete image') });
        return;
      }
      await deleteMediaAssetFromCloud(file.url).catch(() => {});
      setMediaFiles((prev) => prev.filter((m) => m.url !== file.url));
      toast({ title: lang === 'ar' ? 'تم حذف الصورة' : 'Uploaded image deleted' });
    });
  };

  const handleGoogleSignIn = async () => {
    setAuthSubmitting(true);
    await loginWithGoogle();
    setAuthSubmitting(false);
  };

  // Game & package handlers
  const handleAddGame = async (e: React.FormEvent) => {
    e.preventDefault();
    const orderNum = Number(newGame.displayOrder);
    if (!Number.isFinite(orderNum)) {
      const msg = lang === 'ar' ? 'ترتيب العرض يجب أن يكون رقمًا صحيحًا' : 'Display order must be a valid number.';
      setFeedback('add-game', 'error', msg);
      toast({ title: msg });
      return;
    }
    await runSaving('add-game', async () => {
      const res = await adminFetch('/api/admin/games', {
        method: 'POST',
        body: JSON.stringify({
          name: newGame.name,
          nameAr: newGame.nameAr,
          slug: newGame.slug,
          category: newGame.category,
          currencyEn: newGame.currencyEn,
          currencyAr: newGame.currencyAr,
          image: newGame.image,
          taglineEn: newGame.taglineEn,
          taglineAr: newGame.taglineAr,
          descriptionEn: newGame.descriptionEn,
          descriptionAr: newGame.descriptionAr,
          displayOrder: Math.round(orderNum),
          featured: newGame.featured,
          popular: newGame.popular,
          visible: newGame.visible,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error || (lang === 'ar' ? 'فشل إضافة اللعبة' : 'Failed to add game');
        setFeedback('add-game', 'error', msg);
        toast({ title: msg });
        return;
      }
      const created: GameItem = data;
      const versionMs =
        Number(res.headers.get('X-Section-Updated-At')) ||
        Number(res.headers.get('X-Catalog-Updated-At')) ||
        Date.now();
      const nextList = [...gamesRef.current, created].sort(
        (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
      );
      gamesRef.current = nextList;
      setGames(nextList);
      applyGamesImmediate(nextList, versionMs);
      try {
        await syncGameToCloud(created, versionMs);
      } catch (err) {
        console.warn('Cloud game sync error:', err);
        const warnMsg =
          lang === 'ar'
            ? 'تمت إضافة اللعبة على الخادم لكن تعذر الحفظ الدائم في السحابة. يرجى إعادة المحاولة.'
            : 'Game added on server, but permanent cloud save failed. Please try saving again.';
        setFeedback('add-game', 'error', warnMsg);
        toast({ title: warnMsg });
        return;
      }
      setOriginalSlugs((prev) => ({ ...prev, [created.slug]: created.slug }));
      setGameOrderInputs((prev) => ({
        ...prev,
        [created.slug]: String(created.displayOrder ?? 0),
      }));
      setExpandedGameSlug(created.slug);
      setShowAddGame(false);
      setNewGame({
        name: '',
        nameAr: '',
        slug: '',
        category: 'rpg',
        currencyEn: 'Coins',
        currencyAr: 'عملات',
        image: '',
        taglineEn: '',
        taglineAr: '',
        descriptionEn: '',
        descriptionAr: '',
        displayOrder: '0',
        featured: false,
        popular: false,
        visible: true,
      });
      const okMsg = lang === 'ar' ? 'تمت إضافة اللعبة وحفظها نهائيًا' : 'Game added & saved permanently';
      setFeedback('add-game', 'success', okMsg);
      toast({ title: okMsg });
    });
  };

  const handleSaveGame = async (
    game: GameItem,
    serverSlug: string,
    overrideFields?: Partial<{ image: string }>
  ) => {
    const orderKey = serverSlug;
    const rawOrder = gameOrderInputs[orderKey] ?? String(game.displayOrder ?? 0);
    const parsedOrder = rawOrder.trim() === '' ? 0 : Number(rawOrder);
    if (!Number.isFinite(parsedOrder)) {
      const msg = lang === 'ar' ? 'ترتيب العرض يجب أن يكون رقمًا' : 'Display order must be a valid number.';
      setFeedback(`game-${serverSlug}`, 'error', msg);
      toast({ title: msg });
      return;
    }

    await runSaving(`game-${serverSlug}`, async () => {
      const res = await adminFetch(`/api/admin/games/${encodeURIComponent(serverSlug)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: game.name,
          nameAr: game.nameAr,
          slug: game.slug,
          category: game.category,
          image: overrideFields?.image ?? game.image,
          displayOrder: Math.round(parsedOrder),
          featured: game.featured,
          popular: game.popular,
          visible: game.visible !== false,
          currencyEn: game.currency.en,
          currencyAr: game.currency.ar,
          taglineEn: game.tagline.en,
          taglineAr: game.tagline.ar,
          descriptionEn: game.description.en,
          descriptionAr: game.description.ar,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error || (lang === 'ar' ? 'فشل الحفظ' : 'Save failed');
        setFeedback(`game-${serverSlug}`, 'error', msg);
        toast({ title: msg });
        return;
      }
      const updated: GameItem = data;
      const versionMs =
        Number(res.headers.get('X-Section-Updated-At')) ||
        Number(res.headers.get('X-Catalog-Updated-At')) ||
        Date.now();
      const nextGames = gamesRef.current
        .map((g) =>
          g.slug === serverSlug || g.slug === updated.slug
            ? { ...updated, packages: g.packages }
            : g
        )
        .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
      gamesRef.current = nextGames;
      setGames(nextGames);
      const mergedForCloud: GameItem =
        nextGames.find((g) => g.slug === updated.slug) || { ...updated, packages: updated.packages || [] };
      try {
        await syncGameToCloud(
          mergedForCloud,
          versionMs,
          serverSlug !== updated.slug ? { deletedGameSlugs: [serverSlug] } : undefined
        );
        if (serverSlug !== updated.slug) {
          await deleteGameFromCloud(serverSlug, versionMs);
        }
      } catch (err) {
        console.warn('Cloud game sync error:', err);
        const warnMsg =
          lang === 'ar'
            ? 'تم الحفظ على الخادم لكن تعذرت المزامنة مع السحابة. يرجى إعادة المحاولة.'
            : 'Saved on server, but permanent cloud save failed. Please click Save again.';
        setFeedback(`game-${serverSlug}`, 'error', warnMsg);
        toast({ title: warnMsg });
        return;
      }
      applyGamesImmediate(nextGames, versionMs);
      setOriginalSlugs((prev) => {
        const next = { ...prev };
        delete next[serverSlug];
        next[updated.slug] = updated.slug;
        return next;
      });
      setGameOrderInputs((prev) => {
        const next = { ...prev };
        delete next[serverSlug];
        next[updated.slug] = String(updated.displayOrder ?? 0);
        return next;
      });
      setExpandedGameSlug(updated.slug);
      const okMsg = lang === 'ar' ? 'تم حفظ تعديلات اللعبة نهائيًا' : 'Game saved permanently';
      setFeedback(`game-${updated.slug}`, 'success', okMsg);
      toast({ title: okMsg });
    });
  };

  const handleDeleteGame = async (slug: string) => {
    await runSaving(`del-game-${slug}`, async () => {
      const res = await adminFetch(`/api/admin/games/${encodeURIComponent(slug)}`, {
        method: 'DELETE',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast({ title: data.error || (lang === 'ar' ? 'فشل الحذف' : 'Delete failed') });
        return;
      }
      const versionMs =
        Number(res.headers.get('X-Section-Updated-At')) ||
        Number(res.headers.get('X-Catalog-Updated-At')) ||
        Date.now();
      const deletedSlugs: string[] = Array.isArray(data.deletedGameSlugs)
        ? data.deletedGameSlugs
        : [slug];
      try {
        await deleteGameFromCloud(slug, versionMs, deletedSlugs);
      } catch (err) {
        console.warn('Cloud game delete error:', err);
        toast({
          title:
            lang === 'ar'
              ? 'تم الحذف محليًا لكن تعذر تحديث السحابة. يرجى إعادة المحاولة.'
              : 'Deleted on server, but cloud sync failed. Please retry.',
        });
        return;
      }
      const nextGames = gamesRef.current.filter((g) => g.slug !== slug);
      gamesRef.current = nextGames;
      setGames(nextGames);
      const nextOffers = offers.filter((o) => o.gameSlug !== slug);
      setOffers(nextOffers);
      applyGamesImmediate(nextGames, versionMs, deletedSlugs);
      applyOffersImmediate(nextOffers, versionMs);
      setConfirmDeleteGameSlug(null);
      setExpandedGameSlug(null);
      toast({ title: lang === 'ar' ? 'تم حذف اللعبة نهائيًا' : 'Game deleted permanently' });
    });
  };

  const handleAddPackage = async (gameSlug: string) => {
    const draft = newPkgByGame[gameSlug] ?? {
      nameEn: '',
      nameAr: '',
      amount: '',
      priceDzd: '',
      regularPriceDzd: '',
      order: '0',
      image: '',
    };
    await runSaving(`add-pkg-${gameSlug}`, async () => {
      const res = await adminFetch(`/api/admin/games/${encodeURIComponent(gameSlug)}/packages`, {
        method: 'POST',
        body: JSON.stringify({
          nameEn: draft.nameEn,
          nameAr: draft.nameAr,
          amount: draft.amount.trim() === '' ? null : Number(draft.amount),
          priceDzd: draft.priceDzd.trim() === '' ? null : Number(draft.priceDzd),
          regularPriceDzd:
            draft.regularPriceDzd.trim() === '' ? null : Number(draft.regularPriceDzd),
          order: Number(draft.order) || 0,
          available: true,
          image: draft.image || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error || (lang === 'ar' ? 'تعذرت إضافة الباقة' : 'Failed to add package');
        setFeedback(`add-pkg-${gameSlug}`, 'error', msg);
        toast({ title: msg });
        return;
      }
      const pkg: GamePackage = data;
      const versionMs =
        Number(res.headers.get('X-Section-Updated-At')) ||
        Number(res.headers.get('X-Catalog-Updated-At')) ||
        Date.now();
      let updatedParentGame: GameItem | null = null;
      const nextGames = gamesRef.current.map((g) => {
        if (g.slug !== gameSlug) return g;
        const nextGame: GameItem = {
          ...g,
          packages: [...g.packages, pkg].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
        };
        updatedParentGame = nextGame;
        return nextGame;
      });
      gamesRef.current = nextGames;
      setGames(nextGames);
      applyGamesImmediate(nextGames, versionMs);
      setPkgOrderInputs((prev) => ({ ...prev, [pkg.id]: String(pkg.order ?? 0) }));
      if (updatedParentGame) {
        try {
          await syncGameToCloud(updatedParentGame, versionMs);
        } catch (err) {
          console.warn('Cloud package sync error:', err);
          const warnMsg =
            lang === 'ar'
              ? 'تمت إضافة الباقة محليًا لكن تعذر الحفظ الدائم في السحابة. يرجى إعادة المحاولة.'
              : 'Package added on server, but permanent cloud save failed. Please try saving again.';
          setFeedback(`add-pkg-${gameSlug}`, 'error', warnMsg);
          toast({ title: warnMsg });
          return;
        }
      }
      setNewPkgByGame((prev) => ({
        ...prev,
        [gameSlug]: {
          nameEn: '',
          nameAr: '',
          amount: '',
          priceDzd: '',
          regularPriceDzd: '',
          order: String(updatedParentGame?.packages.length ?? 0),
          image: '',
        },
      }));
      const okMsg = lang === 'ar' ? 'تمت إضافة الباقة وحفظها نهائيًا' : 'Package added & saved permanently';
      setFeedback(`add-pkg-${gameSlug}`, 'success', okMsg);
      toast({ title: okMsg });
    });
  };

  const handleSavePackage = async (
    gameSlug: string,
    pkg: GamePackage,
    overrides?: Partial<{ image: string | null }>
  ) => {
    const rawOrder = pkgOrderInputs[pkg.id] ?? String(pkg.order ?? 0);
    const parsedOrder = rawOrder.trim() === '' ? 0 : Number(rawOrder);
    if (!Number.isFinite(parsedOrder)) {
      const msg = lang === 'ar' ? 'ترتيب الباقة غير صالح' : 'Package order must be a valid number.';
      setFeedback(`pkg-${pkg.id}`, 'error', msg);
      toast({ title: msg });
      return;
    }

    await runSaving(`pkg-${pkg.id}`, async () => {
      const payload = {
        nameEn: pkg.name?.en ?? '',
        nameAr: pkg.name?.ar ?? '',
        amount: pkg.amount,
        priceDzd: pkg.priceDzd,
        regularPriceDzd: pkg.regularPriceDzd,
        order: Math.round(parsedOrder),
        available: pkg.available !== false,
        ...(overrides && 'image' in overrides ? { image: overrides.image } : {}),
      };
      const res = await adminFetch(
        `/api/admin/games/${encodeURIComponent(gameSlug)}/packages/${encodeURIComponent(pkg.id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error || (lang === 'ar' ? 'فشل تحديث الباقة' : 'Failed to update package');
        setFeedback(`pkg-${pkg.id}`, 'error', msg);
        toast({ title: msg });
        return;
      }
      const updated: GamePackage = data;
      const versionMs =
        Number(res.headers.get('X-Section-Updated-At')) ||
        Number(res.headers.get('X-Catalog-Updated-At')) ||
        Date.now();
      let updatedParentGame: GameItem | null = null;
      const nextGames = gamesRef.current.map((g) => {
        if (g.slug !== gameSlug) return g;
        const nextGame: GameItem = {
          ...g,
          packages: g.packages
            .map((p) => (p.id === pkg.id ? updated : p))
            .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
        };
        updatedParentGame = nextGame;
        return nextGame;
      });
      gamesRef.current = nextGames;
      setGames(nextGames);
      applyGamesImmediate(nextGames, versionMs);
      setPkgOrderInputs((prev) => ({ ...prev, [pkg.id]: String(updated.order ?? 0) }));
      if (updatedParentGame) {
        try {
          await syncGameToCloud(updatedParentGame, versionMs);
        } catch (err) {
          console.warn('Cloud package sync error:', err);
          const warnMsg =
            lang === 'ar'
              ? 'تم الحفظ على الخادم لكن تعذرت المزامنة الدائمة مع السحابة. يرجى إعادة المحاولة.'
              : 'Saved on server, but permanent cloud save failed. Please click Save again.';
          setFeedback(`pkg-${pkg.id}`, 'error', warnMsg);
          toast({ title: warnMsg });
          return;
        }
      }
      const okMsg = lang === 'ar' ? 'تم حفظ الباقة نهائيًا' : 'Package saved permanently';
      setFeedback(`pkg-${pkg.id}`, 'success', okMsg);
      toast({ title: okMsg });
    });
  };

  const handleDeletePackage = async (gameSlug: string, pkgId: string) => {
    await runSaving(`del-pkg-${pkgId}`, async () => {
      const res = await adminFetch(
        `/api/admin/games/${encodeURIComponent(gameSlug)}/packages/${encodeURIComponent(pkgId)}`,
        { method: 'DELETE' }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast({ title: data.error || (lang === 'ar' ? 'فشل الحذف' : 'Delete failed') });
        return;
      }
      const versionMs =
        Number(res.headers.get('X-Section-Updated-At')) ||
        Number(res.headers.get('X-Catalog-Updated-At')) ||
        Date.now();
      let updatedParentGame: GameItem | null = null;
      const nextGames = gamesRef.current.map((g) => {
        if (g.slug !== gameSlug) return g;
        const nextGame = { ...g, packages: g.packages.filter((p) => p.id !== pkgId) };
        updatedParentGame = nextGame;
        return nextGame;
      });
      gamesRef.current = nextGames;
      setGames(nextGames);
      if (updatedParentGame) {
        try {
          await syncGameToCloud(updatedParentGame, versionMs);
        } catch (err) {
          console.warn('Cloud package delete sync error:', err);
          toast({
            title:
              lang === 'ar'
                ? 'تم حذف الباقة محليًا لكن تعذر تحديث السحابة. يرجى إعادة المحاولة.'
                : 'Package removed on server, but cloud sync failed. Please retry.',
          });
          return;
        }
      }
      applyGamesImmediate(nextGames, versionMs);
      toast({ title: lang === 'ar' ? 'تم حذف الباقة نهائيًا' : 'Package removed permanently' });
    });
  };

  // Orders handlers
  const updateOrderStatus = async (reference: string, status: PublicOrderDetails['status']) => {
    await runSaving(`order-${reference}`, async () => {
      const res = await adminFetch(`/api/admin/orders/${encodeURIComponent(reference)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          rejectionReason: status === 'rejected' ? rejectionNotes[reference] ?? '' : null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast({ title: data.error || (lang === 'ar' ? 'فشل التحديث' : 'Update failed') });
        return;
      }
      const updated: PublicOrderDetails = data;
      setOrders((prev) => prev.map((o) => (o.reference === reference ? updated : o)));
      await refreshNotifications();
      toast({ title: lang === 'ar' ? 'تم تحديث حالة الطلب' : 'Order updated' });
    });
  };

  // Reviews handlers
  const backupReviewPhotosToCloud = async (photos?: AdminReviewPhoto[]) => {
    if (!photos || photos.length === 0) return;
    for (const photo of photos) {
      if (photo.approved === false || !photo.url.startsWith('/media/uploads/')) continue;
      const assetId = urlToMediaAssetId(photo.url);
      if (!assetId) continue;
      try {
        const res = await fetch(photo.url, { cache: 'no-store' });
        if (!res.ok) continue;
        const blob = await res.blob();
        const dataUrl = await new Promise<string | null>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(blob);
        });
        if (!dataUrl || dataUrl.length > 740000) continue;
        await syncMediaAssetToCloud({
          id: assetId,
          url: stripUrlQuery(photo.url),
          name: photo.url.split('/').pop() || assetId,
          mimeType: blob.type || 'image/webp',
          dataUrl,
        });
      } catch (err) {
        console.warn('Review photo cloud backup skipped:', err);
      }
    }
  };

  const setReviewStatus = async (id: string, status: AdminReview['status']) => {
    await runSaving(`rev-${id}`, async () => {
      const res = await adminFetch(`/api/admin/reviews/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        toast({ title: lang === 'ar' ? 'فشل التحديث' : 'Update failed' });
        return;
      }
      const data = await res.json();
      const updated = data as AdminReview & { updatedAtMs?: number };
      const versionMs =
        Number(updated.updatedAtMs) ||
        Number(res.headers.get('X-Section-Updated-At')) ||
        Date.now();
      setReviews((prev) => prev.map((r) => (r.id === id ? updated : r)));
      if (status === 'approved' && updated.photos?.length) {
        await backupReviewPhotosToCloud(updated.photos);
      }
      try {
        await syncReviewToCloud(updated, versionMs);
      } catch (err) {
        console.warn('Cloud review sync error:', err);
        toast({
          title:
            lang === 'ar'
              ? 'تم تحديث التقييم محليًا لكن تعذر الحفظ الدائم في السحابة.'
              : 'Review updated on server, but cloud backup failed. Please retry.',
        });
        return;
      }
      toast({ title: lang === 'ar' ? 'تم تحديث التقييم نهائيًا' : 'Review updated permanently' });
    });
  };

  const setReviewPhotoApproved = async (
    reviewId: string,
    photoId: string,
    approved: boolean,
  ) => {
    await runSaving(`rev-photo-${reviewId}-${photoId}`, async () => {
      const res = await adminFetch(
        `/api/admin/reviews/${encodeURIComponent(reviewId)}/photos/${encodeURIComponent(photoId)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ approved }),
        },
      );
      if (!res.ok) {
        toast({ title: lang === 'ar' ? 'فشل تحديث الصورة' : 'Photo update failed' });
        return;
      }
      const data = await res.json();
      const updated = data as AdminReview & { updatedAtMs?: number };
      const versionMs =
        Number(updated.updatedAtMs) ||
        Number(res.headers.get('X-Section-Updated-At')) ||
        Date.now();
      setReviews((prev) => prev.map((r) => (r.id === reviewId ? updated : r)));
      if (approved) {
        const target = updated.photos?.find((p) => p.id === photoId);
        if (target) await backupReviewPhotosToCloud([target]);
      }
      try {
        await syncReviewToCloud(updated, versionMs);
      } catch (err) {
        console.warn('Cloud review photo sync error:', err);
        toast({
          title:
            lang === 'ar'
              ? 'تم تحديث الصورة محليًا لكن تعذر الحفظ الدائم في السحابة.'
              : 'Photo updated on server, but cloud backup failed. Please retry.',
        });
        return;
      }
      toast({
        title: approved
          ? lang === 'ar'
            ? 'تم اعتماد الصورة'
            : 'Photo approved'
          : lang === 'ar'
            ? 'تم رفض الصورة وإخفاؤها'
            : 'Photo rejected and hidden',
      });
    });
  };

  const deleteReview = async (id: string) => {
    await runSaving(`rev-del-${id}`, async () => {
      const existingPhotos = reviews.find((r) => r.id === id)?.photos ?? [];
      const res = await adminFetch(`/api/admin/reviews/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        toast({ title: lang === 'ar' ? 'فشل الحذف' : 'Delete failed' });
        return;
      }
      const data = await res.json().catch(() => ({}));
      const versionMs =
        Number(data.updatedAtMs) ||
        Number(res.headers.get('X-Section-Updated-At')) ||
        Date.now();
      try {
        await deleteReviewFromCloud(id, versionMs);
      } catch (err) {
        console.warn('Cloud review delete error:', err);
        toast({
          title:
            lang === 'ar'
              ? 'تم حذف التقييم محليًا لكن تعذر تحديث السحابة.'
              : 'Review deleted on server, but cloud sync failed. Please retry.',
        });
        return;
      }
      for (const photo of existingPhotos) {
        if (photo.url.startsWith('/media/uploads/')) {
          await deleteMediaAssetFromCloud(photo.url).catch(() => {});
        }
      }
      setReviews((prev) => prev.filter((r) => r.id !== id));
      toast({ title: lang === 'ar' ? 'تم حذف التقييم نهائيًا' : 'Review deleted permanently' });
    });
  };

  // Notifications & Web Push handlers
  const markSingleRead = async (id: string) => {
    const res = await adminFetch(`/api/admin/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
    });
    if (res.ok) {
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      await refreshNotifications();
    }
  };

  const markAllRead = async () => {
    await runSaving('notif-read-all', async () => {
      const res = await adminFetch('/api/admin/notifications/read-all', { method: 'POST' });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
        await refreshNotifications();
        toast({ title: lang === 'ar' ? 'تم تحديد الكل كمقروء' : 'All notifications marked as read' });
      }
    });
  };

  const handleEnableWebPush = async () => {
    await runSaving('push-enable', async () => {
      const result = await subscribeBrowserToWebPush();
      if (!result.ok) {
        setFeedback('push', 'error', result.error);
        toast({ title: result.error });
        await loadPushStatus();
        return;
      }
      const res = await adminFetch('/api/admin/push/subscribe', {
        method: 'POST',
        body: JSON.stringify({
          subscription: result.subscription,
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error || (lang === 'ar' ? 'فشل حفظ اشتراك الإشعارات' : 'Failed to save push subscription');
        setFeedback('push', 'error', msg);
        toast({ title: msg });
        return;
      }
      await loadPushStatus();
      const okMsg =
        lang === 'ar'
          ? 'تم تفعيل إشعارات الويب الفعلية على هذا الجهاز بنجاح'
          : 'Web Push enabled on this device successfully';
      setFeedback('push', 'success', okMsg);
      toast({ title: okMsg });
    });
  };

  const handleDisableWebPush = async () => {
    await runSaving('push-disable', async () => {
      const endpoint = await unsubscribeBrowserFromWebPush();
      if (endpoint) {
        await adminFetch('/api/admin/push/subscribe', {
          method: 'DELETE',
          body: JSON.stringify({ endpoint }),
        });
      }
      await loadPushStatus();
      toast({
        title:
          lang === 'ar'
            ? 'تم إيقاف إشعارات الويب على هذا الجهاز'
            : 'Web Push disabled on this device',
      });
    });
  };

  const handleSendTestPush = async (e: React.FormEvent) => {
    e.preventDefault();
    await runSaving('push-test', async () => {
      setPushTestResult(null);
      const res = await adminFetch('/api/admin/push/test', {
        method: 'POST',
        body: JSON.stringify({
          lang,
          title: pushTestForm.title.trim() || undefined,
          body: pushTestForm.body.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error || (lang === 'ar' ? 'فشل إرسال إشعار الاختبار' : 'Test notification failed');
        setFeedback('push-test', 'error', msg);
        toast({ title: msg });
        return;
      }
      if (data.notification) {
        setNotifications((prev) => [data.notification as AdminNotification, ...prev]);
      }
      setPushTestResult({
        ok: Boolean(data.ok),
        reason: String(data.reason || ''),
        message: typeof data.message === 'string' ? data.message : undefined,
        sent: Number(data.sent) || 0,
        failed: Number(data.failed) || 0,
        totalSubscriptions: Number(data.totalSubscriptions) || 0,
        results: Array.isArray(data.results) ? data.results : [],
      });
      await Promise.all([refreshNotifications(), loadPushStatus()]);
      if (data.ok) {
        toast({
          title:
            lang === 'ar'
              ? `تم إرسال إشعار الاختبار (${data.sent} جهاز)`
              : `Test push delivered (${data.sent} device)`,
        });
      } else {
        toast({
          title:
            data.message ||
            (lang === 'ar'
              ? 'تم حفظ التنبيه لكن لم يتم إرسال إشعار دفع بعد'
              : 'Notification recorded; no active Web Push device subscribed yet'),
        });
      }
    });
  };

  // Content overrides & Banners
  const handleSaveContent = async (feedbackKey: string, successMsg?: string) => {
    await runSaving(feedbackKey, async () => {
      const res = await adminFetch('/api/admin/content', {
        method: 'PATCH',
        body: JSON.stringify({ overrides: contentDraft }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error || (lang === 'ar' ? 'فشل الحفظ' : 'Save failed');
        setFeedback(feedbackKey, 'error', msg);
        toast({ title: msg });
        return;
      }
      const savedOverrides = data.contentOverrides || contentDraft;
      const versionMs =
        Number(data.updatedAtMs) ||
        Number(res.headers.get('X-Section-Updated-At')) ||
        Date.now();
      try {
        await syncContentToCloud(savedOverrides, versionMs);
      } catch (err) {
        console.warn('Cloud content sync error:', err);
        const warnMsg =
          lang === 'ar'
            ? 'تم الحفظ على الخادم لكن تعذرت المزامنة الدائمة مع السحابة. يرجى إعادة المحاولة.'
            : 'Saved on server, but permanent cloud save failed. Please click Save again.';
        setFeedback(feedbackKey, 'error', warnMsg);
        toast({ title: warnMsg });
        return;
      }
      applyContentImmediate(savedOverrides, versionMs);
      const okMsg =
        successMsg || (lang === 'ar' ? 'تم حفظ محتوى الموقع نهائيًا' : 'Website content saved permanently');
      setFeedback(feedbackKey, 'success', okMsg);
      toast({ title: okMsg });
    });
  };

  const handleAddBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    await runSaving('add-banner', async () => {
      const res = await adminFetch('/api/admin/banners', {
        method: 'POST',
        body: JSON.stringify(newBanner),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error || (lang === 'ar' ? 'فشل إضافة البنر' : 'Failed to create banner');
        setFeedback('banners', 'error', msg);
        toast({ title: msg });
        return;
      }
      const created: StoreBanner = data;
      const versionMs =
        Number(res.headers.get('X-Section-Updated-At')) ||
        Number(res.headers.get('X-Catalog-Updated-At')) ||
        Date.now();
      try {
        await syncBannerToCloud(created, versionMs);
      } catch (err) {
        console.warn('Cloud banner sync error:', err);
        const warnMsg =
          lang === 'ar'
            ? 'تمت إضافة البنر محليًا لكن تعذر الحفظ الدائم في السحابة.'
            : 'Banner added on server, but permanent cloud save failed. Please retry.';
        setFeedback('banners', 'error', warnMsg);
        toast({ title: warnMsg });
        return;
      }
      const nextBanners = [created, ...banners];
      setBanners(nextBanners);
      applyBannersImmediate(nextBanners, versionMs);
      setNewBanner({
        image: '',
        titleEn: '',
        titleAr: '',
        subtitleEn: '',
        subtitleAr: '',
        destination: '',
      });
      setShowNewBanner(false);
      const okMsg = lang === 'ar' ? 'تمت إضافة البنر وحفظه نهائيًا' : 'Banner added & saved permanently';
      setFeedback('banners', 'success', okMsg);
      toast({ title: okMsg });
    });
  };

  const handleDeleteBanner = async (id: string) => {
    await runSaving(`del-banner-${id}`, async () => {
      const res = await adminFetch(`/api/admin/banners/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast({ title: data.error || (lang === 'ar' ? 'فشل حذف البنر' : 'Failed to remove banner') });
        return;
      }
      const versionMs =
        Number(data.updatedAtMs) ||
        Number(res.headers.get('X-Section-Updated-At')) ||
        Date.now();
      try {
        await deleteBannerFromCloud(id, versionMs);
      } catch (err) {
        console.warn('Cloud banner delete error:', err);
        toast({
          title:
            lang === 'ar'
              ? 'تم حذف البنر محليًا لكن تعذر تحديث السحابة.'
              : 'Banner deleted on server, but cloud sync failed. Please retry.',
        });
        return;
      }
      const nextBanners = banners.filter((b) => b.id !== id);
      setBanners(nextBanners);
      applyBannersImmediate(nextBanners, versionMs);
      toast({ title: lang === 'ar' ? 'تم حذف البنر نهائيًا' : 'Banner removed permanently' });
    });
  };

  // Discounts (completely independent from games & package prices)
  const selectedOfferGame = useMemo(
    () => games.find((g) => g.slug === offerForm.gameSlug) ?? games[0],
    [games, offerForm.gameSlug]
  );

  const selectedEditOfferGame = useMemo(
    () => games.find((g) => g.slug === editOfferForm.gameSlug) ?? games[0],
    [games, editOfferForm.gameSlug]
  );

  const handleAddOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    const gSlug = offerForm.gameSlug || selectedOfferGame?.slug || '';
    const pkgId = offerForm.packageId || selectedOfferGame?.packages[0]?.id || '';
    const salePrice = Number(offerForm.salePriceDzd);
    if (!Number.isFinite(salePrice) || salePrice <= 0) {
      const msg = lang === 'ar' ? 'أدخل سعر عرض صالحًا أكبر من 0' : 'Enter a valid sale price above 0.';
      setFeedback('offer', 'error', msg);
      toast({ title: msg });
      return;
    }

    const regPriceRaw = offerForm.regularPriceDzd.trim();
    const regPriceVal = regPriceRaw === '' ? undefined : Number(regPriceRaw);
    if (regPriceVal !== undefined && (!Number.isFinite(regPriceVal) || regPriceVal <= 0)) {
      const msg = lang === 'ar' ? 'أدخل السعر الأصلي الصحيح أو اتركه فارغًا' : 'Enter a valid regular price or leave it empty.';
      setFeedback('offer', 'error', msg);
      toast({ title: msg });
      return;
    }

    await runSaving('add-offer', async () => {
      const payload: Record<string, unknown> = {
        gameSlug: gSlug,
        packageId: pkgId,
        salePriceDzd: salePrice,
        titleEn: offerForm.titleEn,
        titleAr: offerForm.titleAr,
        detailEn: offerForm.detailEn,
        detailAr: offerForm.detailAr,
      };
      if (regPriceVal !== undefined) payload.regularPriceDzd = regPriceVal;

      const res = await adminFetch('/api/admin/offers', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error || (lang === 'ar' ? 'فشل إضافة العرض' : 'Failed to add discount');
        setFeedback('offer', 'error', msg);
        toast({ title: msg });
        return;
      }
      const created: StoreOffer = data;
      const versionMs =
        Number(res.headers.get('X-Section-Updated-At')) ||
        Number(res.headers.get('X-Catalog-Updated-At')) ||
        Date.now();
      try {
        await syncOfferToCloud(created, versionMs);
      } catch (err) {
        console.warn('Cloud offer sync error:', err);
        const warnMsg =
          lang === 'ar'
            ? 'تمت إضافة العرض محليًا لكن تعذر الحفظ الدائم في السحابة.'
            : 'Offer added on server, but permanent cloud save failed. Please retry.';
        setFeedback('offer', 'error', warnMsg);
        toast({ title: warnMsg });
        return;
      }
      const nextOffers = [created, ...offers];
      setOffers(nextOffers);
      applyOffersImmediate(nextOffers, versionMs);
      setOfferForm({
        gameSlug: '',
        packageId: '',
        salePriceDzd: '',
        regularPriceDzd: '',
        titleEn: '',
        titleAr: '',
        detailEn: '',
        detailAr: '',
      });
      const okMsg = lang === 'ar' ? 'تمت إضافة العرض وحفظه نهائيًا' : 'Discount offer added & saved permanently';
      setFeedback('offer', 'success', okMsg);
      toast({ title: okMsg });
    });
  };

  const startEditingOffer = (offer: StoreOffer) => {
    setEditingOfferId(offer.id);
    setEditOfferForm({
      gameSlug: offer.gameSlug,
      packageId: offer.packageId,
      salePriceDzd: String(offer.salePriceDzd),
      regularPriceDzd: offer.regularPriceDzd !== null ? String(offer.regularPriceDzd) : '',
      titleEn: offer.title.en || '',
      titleAr: offer.title.ar || '',
      detailEn: offer.detail.en || '',
      detailAr: offer.detail.ar || '',
    });
  };

  const handleUpdateOffer = async (e: React.FormEvent, offerId: string) => {
    e.preventDefault();
    const salePrice = Number(editOfferForm.salePriceDzd);
    if (!Number.isFinite(salePrice) || salePrice <= 0) {
      const msg = lang === 'ar' ? 'أدخل سعر عرض صالحًا أكبر من 0' : 'Enter a valid sale price above 0.';
      setFeedback(`edit-offer-${offerId}`, 'error', msg);
      toast({ title: msg });
      return;
    }

    const regPriceRaw = editOfferForm.regularPriceDzd.trim();
    const regularPriceDzd = regPriceRaw === '' ? null : Number(regPriceRaw);
    if (regularPriceDzd !== null && (!Number.isFinite(regularPriceDzd) || regularPriceDzd <= 0)) {
      const msg = lang === 'ar' ? 'أدخل السعر الأصلي الصحيح أو اتركه فارغًا' : 'Enter a valid regular price or leave it empty.';
      setFeedback(`edit-offer-${offerId}`, 'error', msg);
      toast({ title: msg });
      return;
    }

    const gSlug = editOfferForm.gameSlug || selectedEditOfferGame?.slug || '';
    const pkgId = editOfferForm.packageId || selectedEditOfferGame?.packages[0]?.id || '';

    await runSaving(`edit-offer-${offerId}`, async () => {
      const res = await adminFetch(`/api/admin/offers/${encodeURIComponent(offerId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          gameSlug: gSlug,
          packageId: pkgId,
          salePriceDzd: salePrice,
          regularPriceDzd,
          titleEn: editOfferForm.titleEn,
          titleAr: editOfferForm.titleAr,
          detailEn: editOfferForm.detailEn,
          detailAr: editOfferForm.detailAr,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error || (lang === 'ar' ? 'فشل تحديث العرض' : 'Failed to update offer');
        setFeedback(`edit-offer-${offerId}`, 'error', msg);
        toast({ title: msg });
        return;
      }
      const updated: StoreOffer = data;
      const versionMs =
        Number(res.headers.get('X-Section-Updated-At')) ||
        Number(res.headers.get('X-Catalog-Updated-At')) ||
        Date.now();
      try {
        await syncOfferToCloud(updated, versionMs);
      } catch (err) {
        console.warn('Cloud offer sync error:', err);
        const warnMsg =
          lang === 'ar'
            ? 'تم تحديث العرض محليًا لكن تعذر الحفظ الدائم في السحابة.'
            : 'Offer updated on server, but permanent cloud save failed. Please retry.';
        setFeedback(`edit-offer-${offerId}`, 'error', warnMsg);
        toast({ title: warnMsg });
        return;
      }
      const nextOffers = offers.map((o) => (o.id === offerId ? updated : o));
      setOffers(nextOffers);
      applyOffersImmediate(nextOffers, versionMs);
      setEditingOfferId(null);
      const okMsg = lang === 'ar' ? 'تم تحديث العرض وحفظه نهائيًا' : 'Offer updated & saved permanently';
      setFeedback('offer', 'success', okMsg);
      toast({ title: okMsg });
    });
  };

  const handleDeleteOffer = async (id: string) => {
    await runSaving(`del-offer-${id}`, async () => {
      const res = await adminFetch(`/api/admin/offers/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast({ title: data.error || (lang === 'ar' ? 'فشل حذف العرض' : 'Failed to remove offer') });
        return;
      }
      const versionMs =
        Number(data.updatedAtMs) ||
        Number(res.headers.get('X-Section-Updated-At')) ||
        Date.now();
      try {
        await deleteOfferFromCloud(id, versionMs);
      } catch (err) {
        console.warn('Cloud offer delete error:', err);
        toast({
          title:
            lang === 'ar'
              ? 'تم حذف العرض محليًا لكن تعذر تحديث السحابة.'
              : 'Offer deleted on server, but cloud sync failed. Please retry.',
        });
        return;
      }
      const nextOffers = offers.filter((o) => o.id !== id);
      setOffers(nextOffers);
      if (editingOfferId === id) setEditingOfferId(null);
      applyOffersImmediate(nextOffers, versionMs);
      toast({ title: lang === 'ar' ? 'تمت إزالة العرض نهائيًا' : 'Offer removed permanently' });
    });
  };

  // Settings & Payment methods
  const persistPartialSettings = async (
    patch: Partial<StoreSettingsState>,
    feedbackKey: string,
    successText: string
  ) => {
    await runSaving(feedbackKey, async () => {
      const res = await adminFetch('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        const msg =
          (data && typeof data.error === 'string' && data.error) ||
          (lang === 'ar' ? 'فشل الحفظ' : 'Save failed');
        setFeedback(feedbackKey, 'error', msg);
        toast({ title: msg });
        return;
      }
      const { updatedAtMs: rawMs, sectionTimestamps: _secTs, ...cleanSettings } = data;
      const versionMs =
        Number(rawMs) ||
        Number(res.headers.get('X-Section-Updated-At')) ||
        Number(res.headers.get('X-Catalog-Updated-At')) ||
        Date.now();
      const savedSettings = cleanSettings as StoreSettingsState;
      settingsDraftRef.current = savedSettings;
      setSettingsDraft(savedSettings);
      if ('usdToDzdRate' in patch || 'maxQty' in patch) {
        setSettingsNumInputs({
          usdToDzdRate: String(savedSettings.usdToDzdRate),
          maxQty: String(savedSettings.maxQty),
        });
      }

      try {
        await syncSettingsToCloud(savedSettings, versionMs);
      } catch (cloudErr) {
        console.warn('Cloud settings sync error:', cloudErr);
        const warnMsg =
          lang === 'ar'
            ? 'تم الحفظ على الخادم، لكن تعذر الحفظ الدائم في السحابة. يرجى إعادة المحاولة.'
            : 'Saved on server, but permanent cloud save failed. Please check connection and click Save again.';
        setFeedback(feedbackKey, 'error', warnMsg);
        toast({ title: warnMsg });
        return;
      }

      applySettingsImmediate(savedSettings, versionMs);
      setFeedback(feedbackKey, 'success', successText);
      toast({ title: successText });
    });
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsDraft) return;
    const rate = Number(settingsNumInputs.usdToDzdRate);
    if (!Number.isFinite(rate) || rate < 1 || rate > 10000) {
      const msg =
        lang === 'ar'
          ? 'سعر الصرف يجب أن يكون بين 1 و 10000 د.ج.'
          : 'USD to DZD rate must be between 1 and 10000.';
      setFeedback('settings', 'error', msg);
      toast({ title: msg });
      return;
    }
    const maxQty = Number(settingsNumInputs.maxQty);
    if (!Number.isInteger(maxQty) || maxQty < 1 || maxQty > 99) {
      const msg =
        lang === 'ar'
          ? 'الحد الأقصى للكمية يجب أن يكون عددًا صحيحًا بين 1 و 99.'
          : 'Max quantity must be a whole number between 1 and 99.';
      setFeedback('settings', 'error', msg);
      toast({ title: msg });
      return;
    }

    await persistPartialSettings(
      {
        ...settingsDraft,
        usdToDzdRate: Math.round(rate * 100) / 100,
        maxQty,
      },
      'settings',
      lang === 'ar' ? 'تم حفظ الإعدادات بنجاح' : 'Settings saved permanently'
    );
  };

  const savePaymentMethod = async (m: AdminPaymentMethod) => {
    await runSaving(`pay-${m.method}`, async () => {
      const res = await adminFetch('/api/admin/payment-methods', {
        method: 'PATCH',
        body: JSON.stringify({
          method: m.method,
          ...(m.method === 'ccp'
            ? {
                firstName: m.firstName ?? '',
                lastName: m.lastName ?? '',
              }
            : {}),
          accountDetails: m.accountDetails,
          instructions: m.instructions,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        const msg =
          (data && typeof data.error === 'string' && data.error) ||
          (lang === 'ar' ? 'فشل الحفظ' : 'Save failed');
        setFeedback(`pay-${m.method}`, 'error', msg);
        toast({ title: msg });
        return;
      }
      const { updatedAtMs: rawMs, sectionTimestamps: _secTs, ...cleanMethod } = data as AdminPaymentMethod & {
        updatedAtMs?: number;
        sectionTimestamps?: unknown;
      };
      const updated = cleanMethod as AdminPaymentMethod;
      const versionMs =
        Number(rawMs) ||
        Number(res.headers.get('X-Section-Updated-At')) ||
        Date.now();
      try {
        await syncPaymentMethodToCloud(
          {
            method: updated.method,
            ...(updated.method === 'ccp'
              ? {
                  firstName: updated.firstName ?? '',
                  lastName: updated.lastName ?? '',
                }
              : {}),
            accountDetails: updated.accountDetails,
            instructions: updated.instructions,
            editable: updated.editable,
          },
          versionMs
        );
      } catch (err) {
        console.warn('Cloud payment method sync error:', err);
        const warnMsg =
          lang === 'ar'
            ? 'تم الحفظ على الخادم، لكن تعذر الحفظ الدائم في السحابة. يرجى إعادة المحاولة.'
            : 'Saved on server, but permanent cloud save failed. Please click Save again.';
        setFeedback(`pay-${m.method}`, 'error', warnMsg);
        toast({ title: warnMsg });
        return;
      }
      setMethods((prev) => prev.map((item) => (item.method === m.method ? updated : item)));
      const okMsg = lang === 'ar' ? 'تم حفظ بيانات الدفع نهائيًا' : 'Payment details saved permanently';
      setFeedback(`pay-${m.method}`, 'success', okMsg);
      toast({ title: okMsg });
    });
  };

  const handleBackupAllToCloud = async () => {
    await runSaving('cloud-backup', async () => {
      const result = await syncAllCurrentDataToCloud();
      if (!result.ok) {
        const msg =
          result.error ||
          (lang === 'ar'
            ? 'تعذرت مزامنة جميع البيانات مع السحابة.'
            : 'Could not back up all data to the cloud.');
        setFeedback('cloud-backup', 'error', msg);
        toast({ title: msg });
        return;
      }
      const okMsg =
        lang === 'ar'
          ? 'تم حفظ ومزامنة جميع البيانات نهائيًا في قاعدة البيانات السحابية.'
          : 'All store data is backed up and synced permanently to the cloud database.';
      setFeedback('cloud-backup', 'success', okMsg);
      toast({ title: okMsg });
    });
  };

  // Overview KPI calculations
  const overviewMetrics = useMemo(() => {
    const pendingOrders = orders.filter((o) => o.status === 'pending').length;
    const completedSalesDzd = orders
      .filter((o) => o.status === 'completed')
      .reduce((sum, o) => sum + (o.requestedTotalDzd ?? o.knownSubtotalDzd ?? 0), 0);
    const openOrderValueDzd = orders
      .filter((o) => o.status === 'pending' || o.status === 'accepted' || o.status === 'processing')
      .reduce((sum, o) => sum + (o.requestedTotalDzd ?? o.knownSubtotalDzd ?? 0), 0);
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recentOrders = orders.filter((o) => new Date(o.createdAt).getTime() >= sevenDaysAgo).length;
    return {
      totalOrders: orders.length,
      pendingOrders,
      completedSalesDzd,
      openOrderValueDzd,
      recentOrders,
    };
  }, [orders]);

  // Filtered orders
  const filteredOrders = useMemo(() => {
    const needle = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderFilter !== 'all' && o.status !== orderFilter) return false;
      if (needle && !o.reference.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [orders, orderFilter, orderSearch]);

  const renderFeedback = (key: string) => {
    const item = sectionFeedback[key];
    if (!item) return null;
    return (
      <p
        role={item.kind === 'error' ? 'alert' : 'status'}
        className={`mt-2 rounded-2xl px-3.5 py-2 text-xs font-bold ${
          item.kind === 'error'
            ? 'bg-destructive/10 text-destructive'
            : 'bg-emerald-100 text-emerald-900'
        }`}
      >
        {item.text}
      </p>
    );
  };

  // Unauthenticated gate
  if (!authChecked) {
    return (
      <div className="mx-auto max-w-md px-5 py-16 text-center text-sm text-muted-foreground">
        {t.orders.loading}
      </div>
    );
  }

  if (!isAdmin) {
    const rawLogo = liveSettings.siteImages?.logo || '/media/games/celestia-logo.png';
    return (
      <div className="mx-auto max-w-md px-5 py-12 sm:py-16">
        <div className="soft-card rounded-[2rem] p-7 sm:p-9">
          <img
            src={resolveImageSrc(rawLogo, '/media/games/celestia-logo.png')}
            alt="Celestia"
            referrerPolicy="no-referrer"
            onError={() => handleImageError(rawLogo)}
            className="mx-auto h-14 w-14 rounded-2xl object-cover shadow-sm"
          />

          <h1 className="mt-5 text-center text-4xl leading-tight text-[hsl(var(--wine))]">
            {lang === 'ar' ? 'تسجيل دخول الإدارة' : 'Administrator sign-in'}
          </h1>
          <p className="mt-2.5 text-center text-sm leading-relaxed text-muted-foreground">
            {lang === 'ar'
              ? 'يمكن لحساب المسؤول المصرح له فقط الوصول إلى إدارة الموقع.'
              : 'Only the authorized administrator account can access website management.'}
          </p>

          <button
            type="button"
            disabled={authSubmitting}
            onClick={() => void handleGoogleSignIn()}
            data-testid="button-google-signin"
            className="mt-7 flex h-12 w-full items-center justify-center gap-3 rounded-full border border-border bg-card px-5 text-sm font-bold text-[hsl(var(--wine))] transition hover:bg-secondary/60 disabled:opacity-60"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>
              {authSubmitting
                ? lang === 'ar'
                  ? 'جارٍ تسجيل الدخول...'
                  : 'Signing in...'
                : lang === 'ar'
                  ? 'المتابعة عبر Google'
                  : 'Continue with Google'}
            </span>
          </button>

          {storeAuthError && (
            <p
              role="alert"
              className="mt-4 rounded-2xl bg-destructive/10 px-4 py-3 text-center text-xs font-semibold text-destructive"
            >
              {storeAuthError}
            </p>
          )}
        </div>
      </div>
    );
  }

  const unreadNotifs = notifications.filter((n) => !n.read).length;
  const unreadSupportCount = supportMessages.filter((m) => m.status === 'unread').length;
  const unreadSupportNotifs = notifications.filter((n) => n.type === 'support' && !n.read).length;
  const unreadOrderNotifs = notifications.filter((n) => n.type === 'order' && !n.read).length;
  const unreadReviewNotifs = notifications.filter((n) => n.type === 'review' && !n.read).length;
  const unreadSystemNotifs = notifications.filter((n) => n.type === 'system' && !n.read).length;
  const filteredNotifications =
    notifFilter === 'all' ? notifications : notifications.filter((n) => n.type === notifFilter);
  const pendingReviewsCount = reviews.filter((r) => r.status === 'pending').length;
  const filteredReviews = reviews.filter((r) => r.status === reviewFilter);
  const parsedDraftRate = Number(settingsNumInputs.usdToDzdRate);
  const activeRate =
    Number.isFinite(parsedDraftRate) && parsedDraftRate > 0
      ? parsedDraftRate
      : settingsDraft?.usdToDzdRate || liveSettings.usdToDzdRate || 250;

  const customUploadedFiles = mediaFiles.filter((m) => m.source === 'uploads');

  const tabs: Array<{
    id: AdminTab;
    label: string;
    labelAr: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'overview', label: 'Overview', labelAr: 'نظرة عامة', icon: LayoutGrid },
    { id: 'products', label: 'Products & Prices', labelAr: 'المنتجات والأسعار', icon: Box },
    {
      id: 'orders',
      label: 'Orders',
      labelAr: 'الطلبات',
      icon: ShoppingBag,
      badge: orders.filter((o) => o.status === 'pending').length,
    },
    {
      id: 'messages',
      label: 'Customer Messages',
      labelAr: 'رسائل العملاء',
      icon: MessageSquare,
      badge: unreadSupportCount,
    },
    { id: 'notifications', label: 'Notifications', labelAr: 'الإشعارات', icon: Bell, badge: unreadNotifs },
    { id: 'reviews', label: 'Reviews', labelAr: 'التقييمات', icon: Star, badge: pendingReviewsCount },
    { id: 'content', label: 'Website Content', labelAr: 'محتوى الموقع', icon: ImageIcon },
    { id: 'discounts', label: 'Discounts', labelAr: 'التخفيضات', icon: Tag },
    { id: 'settings', label: 'Settings', labelAr: 'الإعدادات', icon: Settings },
  ];

  const statuses: PublicOrderDetails['status'][] = [
    'pending',
    'accepted',
    'processing',
    'completed',
    'rejected',
  ];

  const pillInputCls =
    'mt-1.5 h-12 w-full rounded-full border border-input bg-card px-4 text-sm font-semibold text-[hsl(var(--wine))] outline-none transition focus:border-[hsl(var(--rose))]';
  const roundedTextareaCls =
    'mt-1.5 w-full rounded-[1.4rem] border border-input bg-card p-4 text-sm leading-relaxed text-[hsl(var(--wine))] outline-none transition focus:border-[hsl(var(--rose))]';
  const fieldLabelCls = 'block text-xs font-bold text-[hsl(var(--wine))]';

  const fmtOrderDate = (iso: string) =>
    new Intl.DateTimeFormat(lang === 'ar' ? 'ar-DZ' : 'en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));

  const fmtNotifDate = (iso: string) =>
    new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date(iso));

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-5 sm:py-10">
      <nav
        aria-label="Admin sections"
        className="no-scrollbar flex items-center gap-1.5 overflow-x-auto rounded-[2rem] border border-border bg-card/95 p-2 shadow-sm"
      >
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`tab-admin-${item.id}`}
              onClick={() => switchTab(item.id)}
              className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-bold transition ${
                active
                  ? 'bg-primary text-[hsl(var(--primary-foreground))] shadow-sm'
                  : 'text-[hsl(var(--wine))] hover:bg-secondary/70'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{lang === 'ar' ? item.labelAr : item.label}</span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span
                  data-testid={`badge-admin-tab-${item.id}`}
                  className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none font-bold ${
                    active ? 'bg-[hsl(var(--wine))] text-white' : 'bg-secondary text-[hsl(var(--wine))]'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {loading && games.length === 0 ? (
        <div className="soft-card mt-6 rounded-[1.6rem] p-8 text-center text-sm text-muted-foreground">
          {t.orders.loading}
        </div>
      ) : (
        <div className="mt-6">
          {/* OVERVIEW TAB */}
          {tab === 'overview' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-muted-foreground">
                    {lang === 'ar' ? 'لوحة الإدارة' : 'Admin dashboard'}
                  </p>
                  <h1 className="mt-0.5 font-serif text-3xl font-normal text-[hsl(var(--wine))] sm:text-4xl">
                    {lang === 'ar' ? 'إدارة متجر سيليستيا' : 'Celestia control center'}
                  </h1>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void loadOverview()}
                    className="btn-outline inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    {lang === 'ar' ? 'تحديث' : 'Refresh'}
                  </button>
                  <button
                    type="button"
                    onClick={logoutAdmin}
                    className="btn-outline inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    {lang === 'ar' ? 'تسجيل الخروج' : 'Sign out'}
                  </button>
                </div>
              </div>

              <div className="grid gap-3.5 md:grid-cols-2 lg:grid-cols-3">
                <button
                  type="button"
                  onClick={() => switchTab('orders')}
                  className="soft-card rounded-[1.8rem] p-6 text-start transition hover:-translate-y-0.5"
                >
                  <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <ShoppingBag className="h-4 w-4 text-[hsl(var(--wine))]" />
                    <span>{lang === 'ar' ? 'إجمالي الطلبات' : 'Total orders'}</span>
                  </p>
                  <p className="mt-3 text-4xl font-bold tabular-nums text-[hsl(var(--wine))]">
                    {overviewMetrics.totalOrders}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => switchTab('orders')}
                  className="soft-card rounded-[1.8rem] p-6 text-start transition hover:-translate-y-0.5"
                >
                  <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4 text-[hsl(var(--wine))]" />
                    <span>{lang === 'ar' ? 'الطلبات المعلقة' : 'Pending orders'}</span>
                  </p>
                  <p className="mt-3 text-4xl font-bold tabular-nums text-[hsl(var(--wine))]">
                    {overviewMetrics.pendingOrders}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => switchTab('orders')}
                  className="soft-card rounded-[1.8rem] p-6 text-start transition hover:-translate-y-0.5"
                >
                  <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <TrendingUp className="h-4 w-4 text-[hsl(var(--wine))]" />
                    <span>{lang === 'ar' ? 'المبيعات المكتملة' : 'Completed sales'}</span>
                  </p>
                  <p className="mt-3 text-3xl font-bold text-[hsl(var(--wine))] sm:text-4xl">
                    {lang === 'ar' ? (
                      <span dir="rtl" className="inline-flex items-baseline gap-1 whitespace-nowrap tabular-nums">
                        <bdi dir="ltr">{formatNumberSpace(Math.round(overviewMetrics.completedSalesDzd))}</bdi>
                        <span>د.ج</span>
                      </span>
                    ) : (
                      <bdi dir="ltr" className="inline-block whitespace-nowrap tabular-nums">
                        {formatNumberSpace(Math.round(overviewMetrics.completedSalesDzd))} DZD
                      </bdi>
                    )}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-muted-foreground" dir="ltr">
                    {formatUsdAmount(convertDzdToUsd(overviewMetrics.completedSalesDzd, activeRate))} USD
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => switchTab('orders')}
                  className="soft-card rounded-[1.8rem] p-6 text-start transition hover:-translate-y-0.5"
                >
                  <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Wallet className="h-4 w-4 text-[hsl(var(--wine))]" />
                    <span>{lang === 'ar' ? 'قيمة الطلبات المفتوحة' : 'Open order value'}</span>
                  </p>
                  <p className="mt-3 text-3xl font-bold text-[hsl(var(--wine))] sm:text-4xl">
                    {lang === 'ar' ? (
                      <span dir="rtl" className="inline-flex items-baseline gap-1 whitespace-nowrap tabular-nums">
                        <bdi dir="ltr">{formatNumberSpace(Math.round(overviewMetrics.openOrderValueDzd))}</bdi>
                        <span>د.ج</span>
                      </span>
                    ) : (
                      <bdi dir="ltr" className="inline-block whitespace-nowrap tabular-nums">
                        {formatNumberSpace(Math.round(overviewMetrics.openOrderValueDzd))} DZD
                      </bdi>
                    )}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-muted-foreground" dir="ltr">
                    {formatUsdAmount(convertDzdToUsd(overviewMetrics.openOrderValueDzd, activeRate))} USD
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => switchTab('orders')}
                  className="soft-card rounded-[1.8rem] p-6 text-start transition hover:-translate-y-0.5"
                >
                  <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <ShoppingBag className="h-4 w-4 text-[hsl(var(--wine))]" />
                    <span>{lang === 'ar' ? 'طلبات آخر 7 أيام' : 'Orders in last 7 days'}</span>
                  </p>
                  <p className="mt-3 text-4xl font-bold tabular-nums text-[hsl(var(--wine))]">
                    {overviewMetrics.recentOrders}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => switchTab('reviews')}
                  className="soft-card rounded-[1.8rem] p-6 text-start transition hover:-translate-y-0.5"
                >
                  <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Star className="h-4 w-4 text-[hsl(var(--wine))]" />
                    <span>{lang === 'ar' ? 'تقييمات بانتظار الموافقة' : 'Reviews awaiting approval'}</span>
                  </p>
                  <p className="mt-3 text-4xl font-bold tabular-nums text-[hsl(var(--wine))]">
                    {pendingReviewsCount}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => switchTab('messages')}
                  data-testid="card-overview-customer-messages"
                  className="soft-card rounded-[1.8rem] p-6 text-start transition hover:-translate-y-0.5 md:col-span-2 lg:col-span-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="flex items-center gap-2 text-sm text-muted-foreground">
                        <MessageSquare className="h-4 w-4 text-[hsl(var(--wine))]" />
                        <span>{lang === 'ar' ? 'رسائل دعم العملاء غير المقروءة' : 'Unread customer support messages'}</span>
                        {unreadSupportCount > 0 && (
                          <span
                            className="h-2.5 w-2.5 rounded-full bg-[hsl(var(--rose))]"
                            data-testid="dot-overview-messages"
                          />
                        )}
                      </p>
                      <p className="mt-2 text-4xl font-bold tabular-nums text-[hsl(var(--wine))]">
                        {unreadSupportCount}
                      </p>
                    </div>
                    <span className="btn-outline inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold">
                      <MessageSquare className="h-3.5 w-3.5" />
                      {lang === 'ar' ? 'فتح رسائل العملاء' : 'Open Customer Messages'}
                    </span>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* PRODUCTS & PRICES TAB */}
          {tab === 'products' && (
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-muted-foreground">
                {lang === 'ar'
                  ? 'أضف أو عدّل أو احذف الألعاب والباقات، وحدّث الأسعار والصور والأوصاف والتوفّر.'
                  : 'Add, edit or remove games and packages, update prices, images, descriptions and availability.'}
              </p>

              <button
                type="button"
                onClick={() => setShowAddGame((v) => !v)}
                className="btn-rose flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-bold shadow-sm"
              >
                <Plus className="h-4 w-4" />
                {lang === 'ar' ? 'إضافة لعبة' : 'Add game'}
              </button>

              {showAddGame && (
                <form onSubmit={handleAddGame} className="soft-card space-y-4 rounded-[1.8rem] p-5 sm:p-6">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-2xl font-normal text-[hsl(var(--wine))]">
                      {lang === 'ar' ? 'إضافة لعبة جديدة' : 'Add new game'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowAddGame(false)}
                      className="grid h-8 w-8 place-items-center rounded-full hover:bg-secondary"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="space-y-3.5">
                    <div>
                      <label className={fieldLabelCls}>Name (English) *</label>
                      <input
                        required
                        value={newGame.name}
                        onChange={(e) => setNewGame((g) => ({ ...g, name: e.target.value }))}
                        className={pillInputCls}
                      />
                    </div>
                    <div>
                      <label className={fieldLabelCls}>Name (Arabic)</label>
                      <input
                        dir="rtl"
                        value={newGame.nameAr}
                        onChange={(e) => setNewGame((g) => ({ ...g, nameAr: e.target.value }))}
                        className={pillInputCls}
                      />
                    </div>
                    <div>
                      <label className={fieldLabelCls}>Web address (e.g. genshin-impact)</label>
                      <input
                        dir="ltr"
                        value={newGame.slug}
                        onChange={(e) => setNewGame((g) => ({ ...g, slug: e.target.value }))}
                        placeholder="e.g. solo-leveling"
                        className={pillInputCls}
                      />
                    </div>
                    <div>
                      <label className={fieldLabelCls}>Category</label>
                      <select
                        value={newGame.category}
                        onChange={(e) =>
                          setNewGame((g) => ({ ...g, category: e.target.value as GameCategory }))
                        }
                        className={pillInputCls}
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {CATEGORY_DISPLAY[cat].en}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid gap-3.5 sm:grid-cols-2">
                      <div>
                        <label className={fieldLabelCls}>In-game currency (English)</label>
                        <input
                          value={newGame.currencyEn}
                          onChange={(e) => setNewGame((g) => ({ ...g, currencyEn: e.target.value }))}
                          className={pillInputCls}
                        />
                      </div>
                      <div>
                        <label className={fieldLabelCls}>In-game currency (Arabic)</label>
                        <input
                          dir="rtl"
                          value={newGame.currencyAr}
                          onChange={(e) => setNewGame((g) => ({ ...g, currencyAr: e.target.value }))}
                          className={pillInputCls}
                        />
                      </div>
                    </div>
                    <div className="grid gap-3.5 sm:grid-cols-2">
                      <div>
                        <label className={fieldLabelCls}>Short tagline (English)</label>
                        <input
                          value={newGame.taglineEn}
                          onChange={(e) => setNewGame((g) => ({ ...g, taglineEn: e.target.value }))}
                          className={pillInputCls}
                        />
                      </div>
                      <div>
                        <label className={fieldLabelCls}>Short tagline (Arabic)</label>
                        <input
                          dir="rtl"
                          value={newGame.taglineAr}
                          onChange={(e) => setNewGame((g) => ({ ...g, taglineAr: e.target.value }))}
                          className={pillInputCls}
                        />
                      </div>
                    </div>
                    <div>
                      <label className={fieldLabelCls}>Description (English)</label>
                      <textarea
                        rows={3}
                        value={newGame.descriptionEn}
                        onChange={(e) => setNewGame((g) => ({ ...g, descriptionEn: e.target.value }))}
                        className={roundedTextareaCls}
                      />
                    </div>
                    <div>
                      <label className={fieldLabelCls}>Description (Arabic)</label>
                      <textarea
                        rows={3}
                        dir="rtl"
                        value={newGame.descriptionAr}
                        onChange={(e) => setNewGame((g) => ({ ...g, descriptionAr: e.target.value }))}
                        className={roundedTextareaCls}
                      />
                    </div>
                    <div>
                      <label className={fieldLabelCls}>Image</label>
                      <div className="mt-2 flex items-start gap-4">
                        <img
                          src={resolveImageSrc(newGame.image, '/media/games/celestia-logo.png')}
                          alt=""
                          onError={() => handleImageError(newGame.image)}
                          className="h-20 w-20 shrink-0 rounded-2xl border border-border bg-secondary object-cover"
                        />
                        <div className="min-w-0 flex-1 space-y-2.5">
                          <select
                            value={newGame.image}
                            onChange={(e) => setNewGame((g) => ({ ...g, image: e.target.value }))}
                            className="h-11 w-full rounded-full border border-input bg-card px-4 text-sm text-[hsl(var(--wine))] outline-none focus:border-[hsl(var(--rose))]"
                          >
                            <option value="">Select image...</option>
                            {mediaFiles.map((m) => (
                              <option key={m.url} value={m.url}>
                                {m.name}
                              </option>
                            ))}
                          </select>
                          <label className="btn-outline inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold">
                            <Upload className="h-4 w-4" />
                            {uploadingTarget === 'new-game' ? 'Uploading...' : 'Upload image'}
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp,image/gif"
                              className="sr-only"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                e.target.value = '';
                                if (!file) return;
                                const url = await uploadImageFile(file, 'new-game');
                                if (url) setNewGame((g) => ({ ...g, image: url }));
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                    <div>
                      <label className={fieldLabelCls}>Display order (lower shows first)</label>
                      <input
                        type="number"
                        value={newGame.displayOrder}
                        onChange={(e) => setNewGame((g) => ({ ...g, displayOrder: e.target.value }))}
                        className={pillInputCls}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 pt-1 text-xs font-bold text-[hsl(var(--wine))]">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={newGame.visible}
                        onChange={(e) => setNewGame((g) => ({ ...g, visible: e.target.checked }))}
                      />
                      Visible
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={newGame.featured}
                        onChange={(e) => setNewGame((g) => ({ ...g, featured: e.target.checked }))}
                      />
                      Featured
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={newGame.popular}
                        onChange={(e) => setNewGame((g) => ({ ...g, popular: e.target.checked }))}
                      />
                      Popular
                    </label>
                  </div>
                  {renderFeedback('add-game')}
                  <button
                    type="submit"
                    disabled={Boolean(savingKeys['add-game'])}
                    className="btn-rose rounded-full px-6 py-2.5 text-sm font-bold disabled:opacity-60"
                  >
                    {savingKeys['add-game']
                      ? lang === 'ar'
                        ? 'جارٍ الحفظ...'
                        : 'Saving...'
                      : lang === 'ar'
                        ? 'إنشاء اللعبة'
                        : 'Create game'}
                  </button>
                </form>
              )}

              <div className="space-y-3">
                {games.map((game, gameIdx) => {
                  const serverSlug = originalSlugs[game.slug] || game.slug;
                  const isExpanded = expandedGameSlug === game.slug;
                  const pkgDraft = newPkgByGame[game.slug] ?? {
                    nameEn: '',
                    nameAr: '',
                    amount: '',
                    priceDzd: '',
                    regularPriceDzd: '',
                    order: String(game.packages.length),
                    image: '',
                  };
                  const currentMediaInList = mediaFiles.some((m) => m.url === game.image);
                  const gameOrderVal =
                    gameOrderInputs[serverSlug] ?? String(game.displayOrder ?? 0);

                  return (
                    <article
                      key={`${serverSlug}-${gameIdx}`}
                      className="soft-card overflow-hidden rounded-[1.8rem] transition"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedGameSlug((cur) => (cur === game.slug ? null : game.slug))
                        }
                        className="flex w-full items-center gap-3.5 p-4 text-start hover:bg-secondary/30"
                      >
                        <img
                          src={resolveImageSrc(game.image)}
                          alt={game.name}
                          referrerPolicy="no-referrer"
                          onError={() => handleImageError(game.image)}
                          className="h-12 w-12 shrink-0 rounded-full object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-bold text-[hsl(var(--wine))]">
                            {lang === 'ar' ? game.nameAr : game.name}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {game.packages.length} {lang === 'ar' ? 'باقة' : 'packages'} ·{' '}
                            {game.visible === false
                              ? lang === 'ar'
                                ? 'مخفية'
                                : 'Hidden'
                              : lang === 'ar'
                                ? 'مرئية'
                                : 'Visible'}
                          </p>
                        </div>
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                        )}
                      </button>

                      {isExpanded && (
                        <div className="space-y-5 border-t border-border bg-background/40 p-4 sm:p-6">
                          <h2 className="font-serif text-3xl font-normal leading-tight text-[hsl(var(--wine))]">
                            Edit {game.name}
                          </h2>

                          <div className="space-y-4">
                            <div>
                              <label className={fieldLabelCls}>Name (English)</label>
                              <input
                                value={game.name}
                                onChange={(e) =>
                                  setGames((prev) =>
                                    prev.map((g, i) => (i === gameIdx ? { ...g, name: e.target.value } : g))
                                  )
                                }
                                className={pillInputCls}
                              />
                            </div>

                            <div>
                              <label className={fieldLabelCls}>Name (Arabic)</label>
                              <input
                                dir="rtl"
                                value={game.nameAr}
                                onChange={(e) =>
                                  setGames((prev) =>
                                    prev.map((g, i) => (i === gameIdx ? { ...g, nameAr: e.target.value } : g))
                                  )
                                }
                                className={pillInputCls}
                              />
                            </div>

                            <div>
                              <label className={fieldLabelCls}>Web address (e.g. genshin-impact)</label>
                              <input
                                dir="ltr"
                                value={game.slug}
                                onChange={(e) => {
                                  const nextSlug = e.target.value;
                                  setGames((prev) =>
                                    prev.map((g, i) => (i === gameIdx ? { ...g, slug: nextSlug } : g))
                                  );
                                  setOriginalSlugs((prev) => ({
                                    ...prev,
                                    [nextSlug]: serverSlug,
                                  }));
                                  setExpandedGameSlug(nextSlug);
                                }}
                                className={pillInputCls}
                              />
                            </div>

                            <div>
                              <label className={fieldLabelCls}>Category</label>
                              <select
                                value={game.category}
                                onChange={(e) =>
                                  setGames((prev) =>
                                    prev.map((g, i) =>
                                      i === gameIdx ? { ...g, category: e.target.value as GameCategory } : g
                                    )
                                  )
                                }
                                className={pillInputCls}
                              >
                                {CATEGORIES.map((cat) => (
                                  <option key={cat} value={cat}>
                                    {CATEGORY_DISPLAY[cat].en}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className={fieldLabelCls}>In-game currency (English)</label>
                              <input
                                value={game.currency.en}
                                placeholder="Diamonds"
                                onChange={(e) =>
                                  setGames((prev) =>
                                    prev.map((g, i) =>
                                      i === gameIdx
                                        ? { ...g, currency: { ...g.currency, en: e.target.value } }
                                        : g
                                    )
                                  )
                                }
                                className={pillInputCls}
                              />
                            </div>

                            <div>
                              <label className={fieldLabelCls}>In-game currency (Arabic)</label>
                              <input
                                dir="rtl"
                                value={game.currency.ar}
                                onChange={(e) =>
                                  setGames((prev) =>
                                    prev.map((g, i) =>
                                      i === gameIdx
                                        ? { ...g, currency: { ...g.currency, ar: e.target.value } }
                                        : g
                                    )
                                  )
                                }
                                className={pillInputCls}
                              />
                            </div>

                            <div>
                              <label className={fieldLabelCls}>Short tagline (English)</label>
                              <input
                                value={game.tagline.en}
                                onChange={(e) =>
                                  setGames((prev) =>
                                    prev.map((g, i) =>
                                      i === gameIdx
                                        ? { ...g, tagline: { ...g.tagline, en: e.target.value } }
                                        : g
                                    )
                                  )
                                }
                                className={pillInputCls}
                              />
                            </div>

                            <div>
                              <label className={fieldLabelCls}>Short tagline (Arabic)</label>
                              <input
                                dir="rtl"
                                value={game.tagline.ar}
                                onChange={(e) =>
                                  setGames((prev) =>
                                    prev.map((g, i) =>
                                      i === gameIdx
                                        ? { ...g, tagline: { ...g.tagline, ar: e.target.value } }
                                        : g
                                    )
                                  )
                                }
                                className={pillInputCls}
                              />
                            </div>

                            <div>
                              <label className={fieldLabelCls}>Description (English)</label>
                              <textarea
                                rows={4}
                                value={game.description.en}
                                onChange={(e) =>
                                  setGames((prev) =>
                                    prev.map((g, i) =>
                                      i === gameIdx
                                        ? { ...g, description: { ...g.description, en: e.target.value } }
                                        : g
                                    )
                                  )
                                }
                                className={roundedTextareaCls}
                              />
                            </div>

                            <div>
                              <label className={fieldLabelCls}>Description (Arabic)</label>
                              <textarea
                                rows={4}
                                dir="rtl"
                                value={game.description.ar}
                                onChange={(e) =>
                                  setGames((prev) =>
                                    prev.map((g, i) =>
                                      i === gameIdx
                                        ? { ...g, description: { ...g.description, ar: e.target.value } }
                                        : g
                                    )
                                  )
                                }
                                className={roundedTextareaCls}
                              />
                            </div>

                            <div>
                              <label className={fieldLabelCls}>Image</label>
                              <div className="mt-2 flex items-start gap-4">
                                <img
                                  src={resolveImageSrc(game.image)}
                                  alt={game.name}
                                  referrerPolicy="no-referrer"
                                  onError={() => handleImageError(game.image)}
                                  className="h-20 w-20 shrink-0 rounded-2xl border border-border bg-secondary object-cover"
                                />
                                <div className="min-w-0 flex-1 space-y-2.5">
                                  <select
                                    value={game.image}
                                    onChange={(e) => {
                                      const nextUrl = e.target.value;
                                      const nextGame = { ...game, image: nextUrl };
                                      setGames((prev) =>
                                        prev.map((g, i) => (i === gameIdx ? nextGame : g))
                                      );
                                      void handleSaveGame(nextGame, serverSlug, { image: nextUrl });
                                    }}
                                    className="h-11 w-full rounded-full border border-input bg-card px-4 text-sm font-semibold text-[hsl(var(--wine))] outline-none focus:border-[hsl(var(--rose))]"
                                  >
                                    {!currentMediaInList && game.image && (
                                      <option value={game.image}>{game.image.split('/').pop() || game.image}</option>
                                    )}
                                    {mediaFiles.map((m) => (
                                      <option key={m.url} value={m.url}>
                                        {m.name}
                                      </option>
                                    ))}
                                  </select>
                                  <label className="btn-outline inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold">
                                    <Upload className="h-4 w-4" />
                                    {uploadingTarget === `game-${serverSlug}` ? 'Uploading...' : 'Upload image'}
                                    <input
                                      type="file"
                                      accept="image/png,image/jpeg,image/webp,image/gif"
                                      className="sr-only"
                                      onChange={async (e) => {
                                        const file = e.target.files?.[0];
                                        e.target.value = '';
                                        if (!file) return;
                                        const url = await uploadImageFile(file, `game-${serverSlug}`);
                                        if (url) {
                                          const latestGame =
                                            gamesRef.current.find(
                                              (g, i) => g.slug === serverSlug || i === gameIdx
                                            ) ?? game;
                                          const nextGame = { ...latestGame, image: url };
                                          setGames((prev) =>
                                            prev.map((g, i) =>
                                              g.slug === serverSlug || i === gameIdx ? nextGame : g
                                            )
                                          );
                                          await handleSaveGame(nextGame, serverSlug, { image: url });
                                        }
                                      }}
                                    />
                                  </label>
                                </div>
                              </div>
                            </div>

                            <div>
                              <label className={fieldLabelCls}>Display order (lower shows first)</label>
                              <input
                                type="number"
                                value={gameOrderVal}
                                onChange={(e) =>
                                  setGameOrderInputs((prev) => ({
                                    ...prev,
                                    [serverSlug]: e.target.value,
                                  }))
                                }
                                className={pillInputCls}
                              />
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <div className="flex flex-wrap gap-4 text-xs font-bold text-[hsl(var(--wine))]">
                              <label className="flex items-center gap-1.5">
                                <input
                                  type="checkbox"
                                  checked={game.visible !== false}
                                  onChange={(e) =>
                                    setGames((prev) =>
                                      prev.map((g, i) =>
                                        i === gameIdx ? { ...g, visible: e.target.checked } : g
                                      )
                                    )
                                  }
                                />
                                Visible
                              </label>
                              <label className="flex items-center gap-1.5">
                                <input
                                  type="checkbox"
                                  checked={game.featured}
                                  onChange={(e) =>
                                    setGames((prev) =>
                                      prev.map((g, i) =>
                                        i === gameIdx ? { ...g, featured: e.target.checked } : g
                                      )
                                    )
                                  }
                                />
                                Featured
                              </label>
                              <label className="flex items-center gap-1.5">
                                <input
                                  type="checkbox"
                                  checked={game.popular}
                                  onChange={(e) =>
                                    setGames((prev) =>
                                      prev.map((g, i) =>
                                        i === gameIdx ? { ...g, popular: e.target.checked } : g
                                      )
                                    )
                                  }
                                />
                                Popular
                              </label>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={Boolean(savingKeys[`game-${serverSlug}`])}
                                onClick={() => void handleSaveGame(game, serverSlug)}
                                className="btn-rose inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold disabled:opacity-60"
                              >
                                <Save className="h-3.5 w-3.5" />
                                {savingKeys[`game-${serverSlug}`]
                                  ? lang === 'ar'
                                    ? 'جارٍ الحفظ...'
                                    : 'Saving...'
                                  : lang === 'ar'
                                    ? 'حفظ اللعبة'
                                    : 'Save game'}
                              </button>
                              {confirmDeleteGameSlug === serverSlug ? (
                                <button
                                  type="button"
                                  disabled={Boolean(savingKeys[`del-game-${serverSlug}`])}
                                  onClick={() => void handleDeleteGame(serverSlug)}
                                  className="rounded-full bg-destructive px-4 py-2.5 text-xs font-bold text-destructive-foreground disabled:opacity-60"
                                >
                                  {lang === 'ar' ? 'تأكيد الحذف' : 'Confirm delete'}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteGameSlug(serverSlug)}
                                  className="btn-outline inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold text-destructive"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  {lang === 'ar' ? 'حذف' : 'Delete'}
                                </button>
                              )}
                            </div>
                          </div>

                          {renderFeedback(`game-${serverSlug}`)}

                          {/* Packages list */}
                          <div className="border-t border-border pt-5">
                            <h3 className="font-serif text-xl font-normal text-[hsl(var(--wine))]">
                              {lang === 'ar' ? 'الباقات والأسعار' : 'Packages & prices'} ({game.packages.length})
                            </h3>

                            <div className="mt-4 space-y-4">
                              {game.packages.map((pkg) => {
                                const usdPreview =
                                  pkg.priceDzd !== null && pkg.priceDzd > 0
                                    ? formatUsdAmount(convertDzdToUsd(pkg.priceDzd, activeRate))
                                    : null;
                                const rawPkgImg = pkg.image || game.image;
                                const pkgOrderVal =
                                  pkgOrderInputs[pkg.id] ?? String(pkg.order ?? 0);

                                return (
                                  <div
                                    key={pkg.id}
                                    className="space-y-4 rounded-[1.6rem] border border-border bg-card p-4 sm:p-5"
                                  >
                                    <div>
                                      <label className={fieldLabelCls}>Amount (optional)</label>
                                      <input
                                        type="number"
                                        value={pkg.amount ?? ''}
                                        onChange={(e) =>
                                          setGames((prev) =>
                                            prev.map((g, i) =>
                                              i === gameIdx
                                                ? {
                                                    ...g,
                                                    packages: g.packages.map((p) =>
                                                      p.id === pkg.id
                                                        ? {
                                                            ...p,
                                                            amount:
                                                              e.target.value === ''
                                                                ? null
                                                                : Number(e.target.value),
                                                          }
                                                        : p
                                                    ),
                                                  }
                                                : g
                                            )
                                          )
                                        }
                                        placeholder="e.g. 60"
                                        className={pillInputCls}
                                      />
                                    </div>

                                    <div>
                                      <label className={fieldLabelCls}>Name (EN, optional)</label>
                                      <input
                                        value={pkg.name?.en ?? ''}
                                        onChange={(e) =>
                                          setGames((prev) =>
                                            prev.map((g, i) =>
                                              i === gameIdx
                                                ? {
                                                    ...g,
                                                    packages: g.packages.map((p) =>
                                                      p.id === pkg.id
                                                        ? {
                                                            ...p,
                                                            name: {
                                                              en: e.target.value,
                                                              ar: p.name?.ar ?? e.target.value,
                                                            },
                                                          }
                                                        : p
                                                    ),
                                                  }
                                                : g
                                            )
                                          )
                                        }
                                        placeholder={formatPkgLabel(game, pkg, 'en')}
                                        className={pillInputCls}
                                      />
                                    </div>

                                    <div>
                                      <label className={fieldLabelCls}>Name (AR, optional)</label>
                                      <input
                                        dir="rtl"
                                        value={pkg.name?.ar ?? ''}
                                        onChange={(e) =>
                                          setGames((prev) =>
                                            prev.map((g, i) =>
                                              i === gameIdx
                                                ? {
                                                    ...g,
                                                    packages: g.packages.map((p) =>
                                                      p.id === pkg.id
                                                        ? {
                                                            ...p,
                                                            name: {
                                                              en: p.name?.en ?? '',
                                                              ar: e.target.value,
                                                            },
                                                          }
                                                        : p
                                                    ),
                                                  }
                                                : g
                                            )
                                          )
                                        }
                                        className={pillInputCls}
                                      />
                                    </div>

                                    <div>
                                      <label className={fieldLabelCls}>
                                        Price (DZD, empty = on request)
                                        {usdPreview && (
                                          <span className="ms-2 font-normal text-muted-foreground">
                                            ≈ <bdi dir="ltr">{usdPreview}</bdi>
                                          </span>
                                        )}
                                      </label>
                                      <input
                                        type="number"
                                        value={pkg.priceDzd ?? ''}
                                        onChange={(e) =>
                                          setGames((prev) =>
                                            prev.map((g, i) =>
                                              i === gameIdx
                                                ? {
                                                    ...g,
                                                    packages: g.packages.map((p) =>
                                                      p.id === pkg.id
                                                        ? {
                                                            ...p,
                                                            priceDzd:
                                                              e.target.value === ''
                                                                ? null
                                                                : Number(e.target.value),
                                                          }
                                                        : p
                                                    ),
                                                  }
                                                : g
                                            )
                                          )
                                        }
                                        className={pillInputCls}
                                      />
                                    </div>

                                    <div>
                                      <label className={fieldLabelCls}>Order</label>
                                      <input
                                        type="number"
                                        value={pkgOrderVal}
                                        onChange={(e) =>
                                          setPkgOrderInputs((prev) => ({
                                            ...prev,
                                            [pkg.id]: e.target.value,
                                          }))
                                        }
                                        className={pillInputCls}
                                      />
                                    </div>

                                    {/* Soft pink Package image panel */}
                                    <div className="space-y-3 rounded-[1.4rem] bg-secondary/70 p-4">
                                      <img
                                        src={resolveImageSrc(rawPkgImg)}
                                        alt={formatPkgLabel(game, pkg, 'en')}
                                        referrerPolicy="no-referrer"
                                        onError={() => handleImageError(rawPkgImg)}
                                        className="h-24 w-24 rounded-2xl object-contain"
                                      />
                                      <div>
                                        <p className="text-sm font-bold text-[hsl(var(--wine))]">
                                          Package image
                                        </p>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                          Separate from the game cover. Changes save immediately.
                                        </p>
                                      </div>
                                      <div className="flex flex-col items-start gap-2.5">
                                        <label className="btn-outline inline-flex cursor-pointer items-center gap-2 rounded-full bg-card px-4 py-2 text-xs font-bold">
                                          <Upload className="h-3.5 w-3.5" />
                                          {uploadingTarget === `pkg-${pkg.id}` ? 'Uploading...' : 'Replace image'}
                                          <input
                                            type="file"
                                            accept="image/png,image/jpeg,image/webp,image/gif"
                                            className="sr-only"
                                            onChange={async (e) => {
                                              const file = e.target.files?.[0];
                                              e.target.value = '';
                                              if (!file) return;
                                              const url = await uploadImageFile(file, `pkg-${pkg.id}`);
                                              if (url) {
                                                const latestGame = gamesRef.current.find(
                                                  (g, i) => g.slug === serverSlug || i === gameIdx
                                                );
                                                const latestPkg =
                                                  latestGame?.packages.find((p) => p.id === pkg.id) ?? pkg;
                                                const updatedPkg = { ...latestPkg, image: url };
                                                setGames((prev) =>
                                                  prev.map((g, i) =>
                                                    g.slug === serverSlug || i === gameIdx
                                                      ? {
                                                          ...g,
                                                          packages: g.packages.map((p) =>
                                                            p.id === pkg.id ? updatedPkg : p
                                                          ),
                                                        }
                                                      : g
                                                  )
                                                );
                                                await handleSavePackage(serverSlug, updatedPkg, { image: url });
                                              }
                                            }}
                                          />
                                        </label>

                                        {pkg.image && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const updatedPkg = { ...pkg, image: null };
                                              setGames((prev) =>
                                                prev.map((g, i) =>
                                                  i === gameIdx
                                                    ? {
                                                        ...g,
                                                        packages: g.packages.map((p) =>
                                                          p.id === pkg.id ? updatedPkg : p
                                                        ),
                                                      }
                                                    : g
                                                )
                                              );
                                              void handleSavePackage(serverSlug, updatedPkg, { image: null });
                                            }}
                                            className="btn-outline inline-flex items-center gap-2 rounded-full bg-card px-4 py-2 text-xs font-bold"
                                          >
                                            <Trash2 className="h-3.5 w-3.5" />
                                            Remove image
                                          </button>
                                        )}
                                      </div>
                                    </div>

                                    {renderFeedback(`pkg-${pkg.id}`)}

                                    <div className="space-y-3 pt-1">
                                      <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex items-center gap-3 text-sm">
                                          <label className="flex items-center gap-2 font-bold text-[hsl(var(--wine))]">
                                            <input
                                              type="checkbox"
                                              checked={pkg.available !== false}
                                              onChange={(e) =>
                                                setGames((prev) =>
                                                  prev.map((g, i) =>
                                                    i === gameIdx
                                                      ? {
                                                          ...g,
                                                          packages: g.packages.map((p) =>
                                                            p.id === pkg.id
                                                              ? { ...p, available: e.target.checked }
                                                              : p
                                                          ),
                                                        }
                                                      : g
                                                  )
                                                )
                                              }
                                            />
                                            Available
                                          </label>
                                          <span className="text-muted-foreground">
                                            {pkg.priceDzd !== null && pkg.priceDzd > 0 ? (
                                              <>
                                                <PriceDisplay amountDzd={pkg.priceDzd} overrideCurrency="DZD" />
                                                {usdPreview && (
                                                  <>
                                                    {' '}
                                                    (<bdi dir="ltr">{usdPreview}</bdi>)
                                                  </>
                                                )}
                                              </>
                                            ) : (
                                              t.price.onRequest
                                            )}
                                          </span>
                                        </div>

                                        <button
                                          type="button"
                                          disabled={Boolean(savingKeys[`pkg-${pkg.id}`])}
                                          onClick={() => void handleSavePackage(serverSlug, pkg)}
                                          className="btn-rose inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold disabled:opacity-60"
                                        >
                                          <Save className="h-4 w-4" />
                                          {savingKeys[`pkg-${pkg.id}`]
                                            ? lang === 'ar'
                                              ? 'جارٍ الحفظ...'
                                              : 'Saving...'
                                            : lang === 'ar'
                                              ? 'حفظ'
                                              : 'Save'}
                                        </button>
                                      </div>

                                      <button
                                        type="button"
                                        disabled={Boolean(savingKeys[`del-pkg-${pkg.id}`])}
                                        onClick={() => void handleDeletePackage(serverSlug, pkg.id)}
                                        className="btn-outline inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-[hsl(var(--wine))] disabled:opacity-60"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                        {lang === 'ar' ? 'حذف' : 'Delete'}
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            {/* Add Package Form */}
                            <div className="mt-4 space-y-3 rounded-[1.6rem] border border-dashed border-border bg-secondary/40 p-4 sm:p-5">
                              <h4 className="text-sm font-bold text-[hsl(var(--wine))]">
                                {lang === 'ar' ? 'إضافة باقة جديدة' : 'Add new package'}
                              </h4>
                              <div className="grid gap-3 sm:grid-cols-2">
                                <input
                                  value={pkgDraft.nameEn}
                                  onChange={(e) =>
                                    setNewPkgByGame((prev) => ({
                                      ...prev,
                                      [game.slug]: { ...pkgDraft, nameEn: e.target.value },
                                    }))
                                  }
                                  placeholder="Name (EN, optional e.g. Weekly Pass)"
                                  className="h-11 rounded-full border border-input bg-card px-4 text-xs outline-none focus:border-[hsl(var(--rose))]"
                                />
                                <input
                                  dir="rtl"
                                  value={pkgDraft.nameAr}
                                  onChange={(e) =>
                                    setNewPkgByGame((prev) => ({
                                      ...prev,
                                      [game.slug]: { ...pkgDraft, nameAr: e.target.value },
                                    }))
                                  }
                                  placeholder="الاسم بالعربية (اختياري)"
                                  className="h-11 rounded-full border border-input bg-card px-4 text-xs outline-none focus:border-[hsl(var(--rose))]"
                                />
                                <input
                                  type="number"
                                  value={pkgDraft.amount}
                                  onChange={(e) =>
                                    setNewPkgByGame((prev) => ({
                                      ...prev,
                                      [game.slug]: { ...pkgDraft, amount: e.target.value },
                                    }))
                                  }
                                  placeholder="Amount (optional)"
                                  className="h-11 rounded-full border border-input bg-card px-4 text-xs outline-none focus:border-[hsl(var(--rose))]"
                                />
                                <input
                                  type="number"
                                  value={pkgDraft.priceDzd}
                                  onChange={(e) =>
                                    setNewPkgByGame((prev) => ({
                                      ...prev,
                                      [game.slug]: { ...pkgDraft, priceDzd: e.target.value },
                                    }))
                                  }
                                  placeholder="Price (DZD, empty = on request)"
                                  className="h-11 rounded-full border border-input bg-card px-4 text-xs outline-none focus:border-[hsl(var(--rose))]"
                                />
                              </div>
                              {renderFeedback(`add-pkg-${serverSlug}`)}
                              <div className="flex flex-wrap items-center gap-3">
                                <label className="btn-outline inline-flex cursor-pointer items-center gap-2 rounded-full bg-card px-4 py-2 text-xs font-bold">
                                  <Upload className="h-3.5 w-3.5" />
                                  {uploadingTarget === `newpkg-${serverSlug}`
                                    ? 'Uploading...'
                                    : pkgDraft.image
                                      ? 'Change package image'
                                      : 'Upload package image (optional)'}
                                  <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp,image/gif"
                                    className="sr-only"
                                    onChange={async (e) => {
                                      const file = e.target.files?.[0];
                                      e.target.value = '';
                                      if (!file) return;
                                      const url = await uploadImageFile(file, `newpkg-${serverSlug}`);
                                      if (url) {
                                        setNewPkgByGame((prev) => ({
                                          ...prev,
                                          [game.slug]: { ...pkgDraft, image: url },
                                        }));
                                      }
                                    }}
                                  />
                                </label>
                                <button
                                  type="button"
                                  disabled={Boolean(savingKeys[`add-pkg-${serverSlug}`])}
                                  onClick={() => void handleAddPackage(serverSlug)}
                                  className="btn-rose inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-5 text-xs font-bold disabled:opacity-60"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                  {savingKeys[`add-pkg-${serverSlug}`]
                                    ? lang === 'ar'
                                      ? 'جارٍ الإضافة...'
                                      : 'Adding...'
                                    : lang === 'ar'
                                      ? 'إضافة الباقة'
                                      : 'Add package'}
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* ORDERS TAB */}
          {tab === 'orders' && (
            <div className="space-y-5">
              <div>
                <p className="text-sm text-[hsl(var(--wine))]">
                  {lang === 'ar' ? 'منطقة الإدارة الخاصة' : 'Private admin area'}
                </p>
                <h1 className="mt-1 font-serif text-4xl font-normal leading-tight text-[hsl(var(--wine))] sm:text-5xl">
                  {lang === 'ar' ? 'إدارة الطلبات' : 'Order management'}
                </h1>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  {lang === 'ar'
                    ? 'تبقى طلبات العملاء معلّقة حتى تراجعها وتحدّث حالتها.'
                    : 'Customer requests stay pending until you review and update them.'}
                </p>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => switchTab('overview')}
                    className="btn-outline rounded-full px-5 py-2.5 text-sm font-bold"
                  >
                    {lang === 'ar' ? 'لوحة الإدارة' : 'Admin dashboard'}
                  </button>
                  <button
                    type="button"
                    onClick={logoutAdmin}
                    className="btn-outline rounded-full px-5 py-2.5 text-sm font-bold"
                  >
                    {lang === 'ar' ? 'تسجيل الخروج' : 'Sign out'}
                  </button>
                </div>
              </div>

              <div className="space-y-3.5 pt-2">
                <h2 className="text-xl font-bold text-[hsl(var(--wine))]">
                  {filteredOrders.length}{' '}
                  {lang === 'ar' ? 'طلب عميل' : filteredOrders.length === 1 ? 'customer order' : 'customer orders'}
                </h2>

                <div>
                  <label htmlFor="admin-order-search" className={fieldLabelCls}>
                    {lang === 'ar' ? 'ابحث برقم الطلب' : 'Search by Order ID'}
                  </label>
                  <input
                    id="admin-order-search"
                    dir="ltr"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="CEL-..."
                    className={pillInputCls}
                  />
                </div>

                <div>
                  <label htmlFor="admin-order-status" className={fieldLabelCls}>
                    {lang === 'ar' ? 'كل الحالات' : 'All statuses'}
                  </label>
                  <select
                    id="admin-order-status"
                    value={orderFilter}
                    onChange={(e) =>
                      setOrderFilter(e.target.value as 'all' | PublicOrderDetails['status'])
                    }
                    className={pillInputCls}
                  >
                    <option value="all">{lang === 'ar' ? 'كل الحالات' : 'All statuses'}</option>
                    {statuses.map((st) => (
                      <option key={st} value={st}>
                        {t.orders[st]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="soft-card rounded-[1.8rem] p-8 text-center text-sm text-muted-foreground">
                  {lang === 'ar' ? 'لا توجد طلبات في هذا القسم.' : 'No orders in this section.'}
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((order) => (
                    <article key={order.reference} className="soft-card rounded-[1.8rem] p-5 sm:p-6">
                      <div className="space-y-2">
                        <p className="font-bold text-[hsl(var(--wine))]" dir="ltr">
                          Order ID: {order.reference}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {lang === 'ar' ? 'تاريخ الإرسال' : 'Submitted'}: {fmtOrderDate(order.createdAt)}
                        </p>
                        <div>
                          <span
                            className={`inline-block rounded-full px-3.5 py-1 text-xs font-bold ${
                              STATUS_COLORS[order.status]
                            }`}
                          >
                            {t.orders[order.status]}
                          </span>
                        </div>
                      </div>

                      <dl className="mt-4 space-y-2.5 text-sm">
                        <div>
                          <dt className="text-xs text-muted-foreground">
                            {lang === 'ar' ? 'اسم الحساب داخل اللعبة' : 'In-game account name'}
                          </dt>
                          <dd className="font-semibold text-[hsl(var(--wine))]">{order.customerName}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-muted-foreground">
                            {lang === 'ar' ? 'رقم الهاتف' : 'Phone'}
                          </dt>
                          <dd className="font-semibold text-[hsl(var(--wine))]" dir="ltr">
                            {order.customerPhone || 'Not provided'}
                          </dd>
                        </div>
                      </dl>

                      <ul className="mt-4 space-y-2 border-t border-border pt-3 text-xs">
                        {order.items.map((item, idx) => {
                          const isHeartopia = item.gameSlug === 'heartopia';
                          const isRoblox = item.gameSlug === 'roblox';
                          const idLabel = isHeartopia
                            ? HEARTOPIA_FIELDS.uidLabel[lang]
                            : isRoblox
                              ? ROBLOX_FIELDS.usernameLabel[lang]
                              : 'ID';
                          return (
                            <li key={idx} className="space-y-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span>
                                  <strong>{item.gameName}</strong> — {item.itemLabel}{' '}
                                  <bdi dir="ltr">× {item.quantity}</bdi> ({idLabel}:{' '}
                                  <code dir="ltr">{item.playerId}</code>
                                  {item.server ? ` · ${item.server}` : ''})
                                </span>
                                <span className="font-bold">
                                  {item.lineTotalDzd === null ? (
                                    t.price.onRequestShort
                                  ) : (
                                    <PriceDisplay amountDzd={item.lineTotalDzd} />
                                  )}
                                </span>
                              </div>
                              {(isHeartopia || isRoblox) && (
                                <div
                                  className="space-y-1 rounded-xl border border-[hsl(var(--rose))]/25 bg-secondary/45 px-3 py-2 text-[11px] text-[hsl(var(--wine))]"
                                  data-testid={`admin-order-auth-info-${order.reference}-${idx}`}
                                >
                                  {isHeartopia ? (
                                    <>
                                      <p>
                                        <span className="font-bold">{HEARTOPIA_FIELDS.uidLabel[lang]}: </span>
                                        <code dir="ltr">{item.playerId}</code>
                                      </p>
                                      {item.server && (
                                        <p>
                                          <span className="font-bold">{HEARTOPIA_FIELDS.serverLabel[lang]}: </span>
                                          <bdi>{item.server}</bdi>
                                        </p>
                                      )}
                                      {item.accountEmail && (
                                        <p>
                                          <span className="font-bold">{HEARTOPIA_FIELDS.emailLabel[lang]}: </span>
                                          <code dir="ltr">{item.accountEmail}</code>
                                        </p>
                                      )}
                                    </>
                                  ) : (
                                    <p>
                                      <span className="font-bold">{ROBLOX_FIELDS.usernameLabel[lang]}: </span>
                                      <code dir="ltr">{item.playerId}</code>
                                    </p>
                                  )}
                                </div>
                              )}
                            </li>
                          );
                        })}
                      </ul>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span>
                          {lang === 'ar' ? 'الدفع' : 'Payment'}:{' '}
                          <strong className="uppercase">{order.paymentMethod || '—'}</strong> ·{' '}
                          <bdi dir="ltr">{order.paymentTime}</bdi>
                          {order.currency ? ` · ${order.currency}` : ''}
                        </span>
                        <span className="text-sm font-bold text-[hsl(var(--wine))]">
                          {order.requestedTotalDzd === null ? (
                            t.cart.tbc
                          ) : (
                            <PriceDisplay amountDzd={order.requestedTotalDzd} />
                          )}
                        </span>
                      </div>

                      {order.note && (
                        <p className="mt-2 rounded-2xl bg-secondary/60 px-3 py-2 text-xs text-[hsl(var(--wine))]">
                          Note: {order.note}
                        </p>
                      )}

                      <div className="mt-4 space-y-2.5 border-t border-border pt-4">
                        <input
                          value={rejectionNotes[order.reference] ?? order.rejectionReason ?? ''}
                          onChange={(e) =>
                            setRejectionNotes((prev) => ({
                              ...prev,
                              [order.reference]: e.target.value,
                            }))
                          }
                          placeholder={
                            lang === 'ar'
                              ? 'سبب الرفض (اختياري عند اختيار مرفوض)'
                              : 'Rejection reason (optional when marking rejected)'
                          }
                          className="h-10 w-full rounded-full border border-input bg-card px-4 text-xs outline-none focus:border-[hsl(var(--rose))]"
                        />
                        <div className="flex flex-wrap gap-2">
                          {statuses.map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => void updateOrderStatus(order.reference, s)}
                              disabled={
                                order.status === s || Boolean(savingKeys[`order-${order.reference}`])
                              }
                              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                                order.status === s
                                  ? 'bg-primary text-[hsl(var(--primary-foreground))]'
                                  : 'border border-border bg-card text-[hsl(var(--wine))] hover:bg-secondary'
                              }`}
                            >
                              {t.orders[s]}
                            </button>
                          ))}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CUSTOMER MESSAGES TAB */}
          {tab === 'messages' && (
            <AdminCustomerMessages
              messages={supportMessages}
              setMessages={setSupportMessages}
              emailConfig={supportEmailConfig}
              adminFetch={adminFetch}
              onRefresh={loadOverview}
              onSyncNotifications={refreshNotifications}
              onMarkTicketNotificationsRead={(ticketId) =>
                setNotifications((prev) =>
                  prev.map((n) =>
                    n.type === 'support' && n.supportTicketId === ticketId ? { ...n, read: true } : n
                  )
                )
              }
              onDeleteTicketNotifications={(ticketId) =>
                setNotifications((prev) => prev.filter((n) => n.supportTicketId !== ticketId))
              }
              initialSelectedId={selectedSupportId}
              onClearInitialSelected={() => setSelectedSupportId(null)}
              lang={lang}
            />
          )}

          {/* NOTIFICATIONS TAB */}
          {tab === 'notifications' && (
            <div className="space-y-6">
              {/* Web Push Controls */}
              <div className="soft-card space-y-4 rounded-[1.8rem] p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h1 className="font-serif text-3xl font-normal text-[hsl(var(--wine))]">
                      {lang === 'ar' ? 'إشعارات الدفع (Web Push)' : 'Device & Web Push notifications'}
                    </h1>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                      {lang === 'ar'
                        ? 'استقبل إشعارات فورية حقيقية على هاتفك عند وصول طلب جديد حتى عند إغلاق الموقع.'
                        : 'Receive real push alerts on your phone or browser when new orders arrive, even when the site is closed.'}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      pushBrowser.subscribed
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-secondary text-[hsl(var(--wine))]'
                    }`}
                    data-testid="status-push-subscription"
                  >
                    {pushBrowser.subscribed
                      ? lang === 'ar'
                        ? 'هذا الجهاز مشترك'
                        : 'This device subscribed'
                      : lang === 'ar'
                        ? 'غير مشترك بعد'
                        : 'Not subscribed'}
                  </span>
                </div>

                <div className="grid gap-3 rounded-2xl bg-background/70 p-4 text-xs sm:grid-cols-3">
                  <div>
                    <p className="text-muted-foreground">
                      {lang === 'ar' ? 'دعم المتصفح' : 'Browser support'}
                    </p>
                    <p className="mt-0.5 font-bold text-[hsl(var(--wine))]">
                      {pushBrowser.supported
                        ? lang === 'ar'
                          ? 'مدعوم'
                          : 'Supported'
                        : lang === 'ar'
                          ? 'غير مدعوم'
                          : 'Not supported'}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">
                      {lang === 'ar' ? 'إذن المتصفح' : 'Browser permission'}
                    </p>
                    <p className="mt-0.5 font-bold text-[hsl(var(--wine))]" dir="ltr">
                      {pushBrowser.permission}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">
                      {lang === 'ar' ? 'الأجهزة المسجّلة بالخادم' : 'Registered admin devices'}
                    </p>
                    <p className="mt-0.5 font-bold tabular-nums text-[hsl(var(--wine))]">
                      {pushServer?.subscriptionCount ?? 0}
                    </p>
                  </div>
                </div>

                {renderFeedback('push')}

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={Boolean(savingKeys['push-enable']) || !pushBrowser.supported}
                    onClick={() => void handleEnableWebPush()}
                    data-testid="button-enable-webpush"
                    className="btn-rose inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold disabled:opacity-60"
                  >
                    <BellRing className="h-4 w-4" />
                    {savingKeys['push-enable']
                      ? lang === 'ar'
                        ? 'جارٍ التفعيل...'
                        : 'Enabling...'
                      : pushBrowser.subscribed
                        ? lang === 'ar'
                          ? 'تحديث اشتراك هذا الجهاز'
                          : 'Refresh device subscription'
                        : lang === 'ar'
                          ? 'تفعيل إشعارات الدفع'
                          : 'Enable notifications'}
                  </button>

                  {pushBrowser.subscribed && (
                    <button
                      type="button"
                      disabled={Boolean(savingKeys['push-disable'])}
                      onClick={() => void handleDisableWebPush()}
                      className="btn-outline inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold disabled:opacity-60"
                    >
                      <BellOff className="h-4 w-4" />
                      {lang === 'ar' ? 'إيقاف على هذا الجهاز' : 'Disable on this device'}
                    </button>
                  )}
                </div>
              </div>

              {/* Dedicated Notification Testing Section */}
              <form
                onSubmit={handleSendTestPush}
                className="soft-card space-y-4 rounded-[1.8rem] p-5 sm:p-6"
              >
                <div>
                  <h2 className="font-serif text-2xl font-normal text-[hsl(var(--wine))]">
                    {lang === 'ar' ? 'اختبار نظام الإشعارات' : 'Notification testing'}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {lang === 'ar'
                      ? 'أرسل إشعار اختبار فعلي للتحقق من عمل تنبيهات لوحة الإدارة وخدمة Web Push على جهازك.'
                      : 'Send a real test notification to verify both in-app admin alerts and Web Push delivery to your registered devices.'}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className={fieldLabelCls}>
                      {lang === 'ar' ? 'عنوان الاختبار (اختياري)' : 'Test title (optional)'}
                    </label>
                    <input
                      value={pushTestForm.title}
                      onChange={(e) => setPushTestForm((p) => ({ ...p, title: e.target.value }))}
                      placeholder={lang === 'ar' ? 'اختبار إشعارات سيليستيا' : 'Celestia Push Test'}
                      className={pillInputCls}
                    />
                  </div>
                  <div>
                    <label className={fieldLabelCls}>
                      {lang === 'ar' ? 'نص الاختبار (اختياري)' : 'Test message (optional)'}
                    </label>
                    <input
                      value={pushTestForm.body}
                      onChange={(e) => setPushTestForm((p) => ({ ...p, body: e.target.value }))}
                      placeholder={
                        lang === 'ar'
                          ? 'التحقق من وصول الإشعارات بنجاح'
                          : 'Verifying live push delivery'
                      }
                      className={pillInputCls}
                    />
                  </div>
                </div>

                {renderFeedback('push-test')}

                <button
                  type="submit"
                  disabled={Boolean(savingKeys['push-test'])}
                  data-testid="button-send-test-notification"
                  className="btn-rose inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  {savingKeys['push-test']
                    ? lang === 'ar'
                      ? 'جارٍ الإرسال...'
                      : 'Sending...'
                    : lang === 'ar'
                      ? 'إرسال إشعار تجريبي'
                      : 'Send test notification'}
                </button>

                {pushTestResult && (
                  <div
                    role="status"
                    data-testid="test-notification-result"
                    className={`rounded-2xl border p-4 text-xs ${
                      pushTestResult.ok
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                        : 'border-amber-300 bg-amber-50 text-amber-950'
                    }`}
                  >
                    <p className="font-bold">
                      {pushTestResult.ok
                        ? lang === 'ar'
                          ? `نجح التوصيل: ${pushTestResult.sent} جهاز مستلم (${pushTestResult.failed} فشل)`
                          : `Delivery succeeded: ${pushTestResult.sent} device(s) reached (${pushTestResult.failed} failed)`
                        : pushTestResult.message ||
                          (lang === 'ar'
                            ? 'لم يتم توصيل إشعار الدفع الخارجي.'
                            : 'Web Push delivery did not reach any device.')}
                    </p>
                    {pushTestResult.results.length > 0 && (
                      <ul className="mt-2 space-y-1 font-mono text-[11px]" dir="ltr">
                        {pushTestResult.results.map((r, idx) => (
                          <li key={idx}>
                            {r.endpointHost}: {r.ok ? `OK (${r.statusCode ?? 201})` : `FAILED (${r.statusCode ?? 'err'}: ${r.error})`}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </form>

              {/* Notifications List */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="flex items-center gap-2 text-sm font-bold text-[hsl(var(--wine))]">
                  <Bell className="h-4 w-4" />
                  <span>
                    {unreadNotifs} {lang === 'ar' ? 'غير مقروء' : 'unread'}
                  </span>
                </p>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    aria-label="Refresh notifications"
                    onClick={() => void loadOverview()}
                    className="grid h-10 w-10 place-items-center rounded-full text-[hsl(var(--wine))] transition hover:bg-secondary"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void markAllRead()}
                    disabled={unreadNotifs === 0 || Boolean(savingKeys['notif-read-all'])}
                    data-testid="button-mark-all-read"
                    className={`inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-bold transition ${
                      unreadNotifs === 0
                        ? 'text-muted-foreground opacity-70'
                        : 'text-[hsl(var(--wine))] hover:bg-secondary'
                    }`}
                  >
                    <CheckCheck className="h-4 w-4" />
                    {lang === 'ar' ? 'تحديد الكل كمقروء' : 'Mark all as read'}
                  </button>
                </div>
              </div>

              {/* Notification Category Filter */}
              <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Notification categories">
                {(
                  [
                    { id: 'all', en: 'All', ar: 'الكل', unread: unreadNotifs },
                    {
                      id: 'support',
                      en: 'Customer Support Messages',
                      ar: 'رسائل دعم العملاء',
                      unread: unreadSupportNotifs,
                    },
                    { id: 'order', en: 'Orders', ar: 'الطلبات', unread: unreadOrderNotifs },
                    { id: 'review', en: 'Reviews', ar: 'التقييمات', unread: unreadReviewNotifs },
                    { id: 'system', en: 'System', ar: 'النظام', unread: unreadSystemNotifs },
                  ] as const
                ).map((cat) => {
                  const active = notifFilter === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      data-testid={`filter-notif-category-${cat.id}`}
                      onClick={() => setNotifFilter(cat.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                        active
                          ? 'bg-[hsl(var(--wine))] text-white shadow-sm'
                          : 'border border-border bg-card text-[hsl(var(--wine))] hover:bg-secondary/70'
                      }`}
                    >
                      {cat.unread > 0 && !active && (
                        <span className="h-2 w-2 rounded-full bg-[hsl(var(--rose))]" />
                      )}
                      <span>{lang === 'ar' ? cat.ar : cat.en}</span>
                      {cat.unread > 0 && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums ${
                            active ? 'bg-white/20 text-white' : 'bg-secondary text-[hsl(var(--wine))]'
                          }`}
                        >
                          {cat.unread}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {filteredNotifications.length === 0 ? (
                <div className="soft-card rounded-[1.6rem] p-8 text-center text-sm text-muted-foreground">
                  {notifFilter === 'support'
                    ? lang === 'ar'
                      ? 'لا توجد إشعارات رسائل دعم بعد.'
                      : 'No Customer Support Message notifications yet.'
                    : lang === 'ar'
                      ? 'لا توجد إشعارات بعد.'
                      : 'No notifications yet.'}
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredNotifications.map((n) => {
                    const detailsOpen = Boolean(expandedNotifIds[n.id]);
                    const categoryLabel =
                      n.type === 'support'
                        ? lang === 'ar'
                          ? 'رسائل دعم العملاء'
                          : 'Customer Support Messages'
                        : n.type === 'order'
                          ? lang === 'ar'
                            ? 'الطلبات'
                            : 'Orders'
                          : n.type === 'review'
                            ? lang === 'ar'
                              ? 'التقييمات'
                              : 'Reviews'
                            : lang === 'ar'
                              ? 'النظام'
                              : 'System';
                    return (
                      <article
                        key={n.id}
                        data-testid={`admin-notif-${n.id}`}
                        className={`soft-card rounded-[1.4rem] p-4 ${
                          !n.read ? 'border-[hsl(var(--rose))] bg-secondary/40' : ''
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <span
                            className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                              n.read ? 'bg-secondary' : 'bg-[hsl(var(--rose))]'
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                  n.type === 'support'
                                    ? 'bg-rose-100 text-rose-900'
                                    : 'bg-secondary text-[hsl(var(--wine))]'
                                }`}
                              >
                                {categoryLabel}
                              </span>
                            </div>
                            <p className="mt-1.5 text-sm font-bold text-[hsl(var(--wine))]">
                              {lang === 'ar' ? n.titleAr : n.title}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground" dir="ltr">
                              {fmtNotifDate(n.createdAt)}
                            </p>
                            <div className="mt-2.5 flex flex-wrap items-center gap-3">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedNotifIds((prev) => ({
                                    ...prev,
                                    [n.id]: !prev[n.id],
                                  }))
                                }
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-[hsl(var(--wine))] hover:underline"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                {lang === 'ar' ? 'عرض التفاصيل' : 'View details'}
                              </button>

                              {n.type === 'support' && (
                                <button
                                  type="button"
                                  data-testid={`button-open-support-from-notif-${n.id}`}
                                  onClick={() => {
                                    if (!n.read) void markSingleRead(n.id);
                                    setSelectedSupportId(n.supportTicketId || null);
                                    switchTab('messages');
                                  }}
                                  className="inline-flex items-center gap-1 text-xs font-bold text-[hsl(var(--rose))] hover:underline"
                                >
                                  <MessageSquare className="h-3.5 w-3.5" />
                                  {lang === 'ar' ? 'فتح الرسالة' : 'Open message'}
                                </button>
                              )}

                              {n.orderReference && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!n.read) void markSingleRead(n.id);
                                    setOrderFilter('all');
                                    setOrderSearch(n.orderReference || '');
                                    switchTab('orders');
                                  }}
                                  className="inline-flex items-center gap-1 text-xs font-bold text-[hsl(var(--rose))] hover:underline"
                                >
                                  {lang === 'ar' ? 'فتح الطلب' : 'Open order'}
                                </button>
                              )}

                              {!n.read && (
                                <button
                                  type="button"
                                  onClick={() => void markSingleRead(n.id)}
                                  className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-[hsl(var(--wine))]"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  {lang === 'ar' ? 'تحديد كمقروء' : 'Mark as read'}
                                </button>
                              )}
                            </div>
                            {detailsOpen && (
                              <p className="mt-2 rounded-2xl bg-secondary/60 px-3 py-2 text-xs text-[hsl(var(--wine))]">
                                {lang === 'ar' ? n.bodyAr : n.body}
                              </p>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* REVIEWS TAB */}
          {tab === 'reviews' && (
            <div className="space-y-5">
              <div>
                <p className="text-sm text-muted-foreground">
                  {lang === 'ar' ? 'إدارة التقييمات' : 'Review management'}
                </p>
                <h1 className="mt-1 font-serif text-4xl font-normal leading-tight text-[hsl(var(--wine))]">
                  {lang === 'ar' ? 'إدارة التقييمات' : 'Review management'}
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  {lang === 'ar'
                    ? 'التقييمات المعتمدة فقط تظهر للزوار.'
                    : 'Only approved reviews are visible to visitors.'}
                </p>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => switchTab('overview')}
                    className="btn-outline rounded-full px-5 py-2.5 text-sm font-bold"
                  >
                    {lang === 'ar' ? 'لوحة الإدارة' : 'Admin dashboard'}
                  </button>
                  <button
                    type="button"
                    onClick={logoutAdmin}
                    className="btn-outline rounded-full px-5 py-2.5 text-sm font-bold"
                  >
                    {lang === 'ar' ? 'تسجيل الخروج' : 'Sign out'}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {(['pending', 'approved', 'rejected'] as const).map((statusKey) => {
                  const active = reviewFilter === statusKey;
                  const label =
                    statusKey === 'pending'
                      ? lang === 'ar'
                        ? 'معلق'
                        : 'Pending'
                      : statusKey === 'approved'
                        ? lang === 'ar'
                          ? 'معتمد'
                          : 'Approved'
                        : lang === 'ar'
                          ? 'مرفوض'
                          : 'Rejected';
                  return (
                    <button
                      key={statusKey}
                      type="button"
                      onClick={() => setReviewFilter(statusKey)}
                      className={`rounded-full px-5 py-2 text-sm font-bold transition ${
                        active
                          ? 'bg-primary text-[hsl(var(--primary-foreground))] shadow-sm'
                          : 'border border-border bg-card text-[hsl(var(--wine))] hover:bg-secondary'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {filteredReviews.length === 0 ? (
                <div className="soft-card rounded-[1.6rem] p-8 text-center text-sm text-muted-foreground">
                  {lang === 'ar'
                    ? 'لا توجد تقييمات في هذا القسم.'
                    : 'There are no reviews in this section.'}
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredReviews.map((review) => {
                    const photos = review.photos ?? [];
                    return (
                      <article
                        key={review.id}
                        className="soft-card flex flex-col gap-4 rounded-[1.6rem] p-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-[hsl(var(--wine))]">
                              {review.name || t.reviews.anonymous} · {'★'.repeat(review.rating)}
                            </p>
                            <p className="mt-1 whitespace-pre-wrap break-words text-sm text-foreground/85">
                              {review.comment}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {review.status !== 'approved' && (
                              <button
                                type="button"
                                disabled={Boolean(savingKeys[`rev-${review.id}`])}
                                onClick={() => void setReviewStatus(review.id, 'approved')}
                                className="btn-rose inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold disabled:opacity-60"
                              >
                                <Check className="h-3.5 w-3.5" />
                                {lang === 'ar' ? 'اعتماد' : 'Approve'}
                              </button>
                            )}
                            {review.status !== 'rejected' && (
                              <button
                                type="button"
                                disabled={Boolean(savingKeys[`rev-${review.id}`])}
                                onClick={() => void setReviewStatus(review.id, 'rejected')}
                                className="btn-outline rounded-full px-4 py-2 text-xs font-bold disabled:opacity-60"
                              >
                                {lang === 'ar' ? 'رفض' : 'Reject'}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={Boolean(savingKeys[`rev-del-${review.id}`])}
                              onClick={() => void deleteReview(review.id)}
                              className="btn-outline rounded-full px-3.5 py-2 text-xs font-bold text-destructive disabled:opacity-60"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {photos.length > 0 && (
                          <div className="border-t border-border/70 pt-3">
                            <p className="mb-2 text-[11px] font-bold text-muted-foreground">
                              {lang === 'ar'
                                ? `الصور المرفقة (${photos.length})`
                                : `Attached proof photos (${photos.length})`}
                            </p>
                            <div className="flex flex-wrap gap-3">
                              {photos.map((photo, photoIdx) => {
                                const busy = Boolean(
                                  savingKeys[`rev-photo-${review.id}-${photo.id}`],
                                );
                                return (
                                  <div
                                    key={photo.id}
                                    className={`flex w-28 flex-col gap-1.5 rounded-2xl border p-2 transition ${
                                      photo.approved
                                        ? 'border-[hsl(var(--rose))]/30 bg-card'
                                        : 'border-destructive/35 bg-destructive/5'
                                    }`}
                                    data-testid={`admin-review-photo-${review.id}-${photo.id}`}
                                  >
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setReviewLightbox({
                                          photos: photos.map((p) => ({ id: p.id, url: p.url })),
                                          index: photoIdx,
                                        })
                                      }
                                      className="relative h-20 w-full overflow-hidden rounded-xl border border-border bg-secondary/40 focus:outline-none focus:ring-2 focus:ring-[hsl(var(--rose))]/45"
                                      aria-label={
                                        lang === 'ar' ? 'عرض الصورة بحجم أكبر' : 'View larger photo'
                                      }
                                    >
                                      <img
                                        src={resolveImageSrc(photo.url)}
                                        alt={
                                          lang === 'ar' ? 'صورة إثبات الشحن' : 'Top-up proof photo'
                                        }
                                        onError={() => handleImageError(photo.url)}
                                        className={`h-full w-full object-cover ${
                                          photo.approved ? '' : 'opacity-50 grayscale'
                                        }`}
                                      />
                                      <span
                                        className={`absolute bottom-1 end-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold shadow-sm ${
                                          photo.approved
                                            ? 'bg-emerald-600 text-white'
                                            : 'bg-destructive text-white'
                                        }`}
                                      >
                                        {photo.approved
                                          ? lang === 'ar'
                                            ? 'معتمدة'
                                            : 'Approved'
                                          : lang === 'ar'
                                            ? 'مرفوضة'
                                            : 'Rejected'}
                                      </span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() =>
                                        void setReviewPhotoApproved(
                                          review.id,
                                          photo.id,
                                          !photo.approved,
                                        )
                                      }
                                      className={`w-full rounded-full px-2 py-1 text-[10px] font-bold transition disabled:opacity-60 ${
                                        photo.approved
                                          ? 'border border-destructive/30 text-destructive hover:bg-destructive/10'
                                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                                      }`}
                                    >
                                      {photo.approved
                                        ? lang === 'ar'
                                          ? 'رفض الصورة'
                                          : 'Reject photo'
                                        : lang === 'ar'
                                          ? 'اعتماد الصورة'
                                          : 'Approve photo'}
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}

              <ReviewPhotoLightbox
                photos={reviewLightbox?.photos ?? []}
                index={reviewLightbox?.index ?? null}
                onClose={() => setReviewLightbox(null)}
                onChangeIndex={(nextIdx) =>
                  setReviewLightbox((prev) => (prev ? { ...prev, index: nextIdx } : null))
                }
              />
            </div>
          )}

          {/* WEBSITE CONTENT TAB */}
          {tab === 'content' && (
            <div className="space-y-7">
              {/* FAQ 1-6 Editor */}
              <div className="space-y-4">
                <h2 className="font-serif text-3xl font-normal text-[hsl(var(--wine))]">
                  {lang === 'ar' ? 'الأسئلة الشائعة (FAQ)' : 'FAQ'}
                </h2>

                {[0, 1, 2, 3, 4, 5].map((idx) => {
                  const qKey = `faq.q${idx}`;
                  const aKey = `faq.a${idx}`;
                  const qVal = contentDraft[qKey] ?? {
                    en: EN.faq.items[idx]?.q ?? '',
                    ar: AR.faq.items[idx]?.q ?? '',
                    visible: true,
                  };
                  const aVal = contentDraft[aKey] ?? {
                    en: EN.faq.items[idx]?.a ?? '',
                    ar: AR.faq.items[idx]?.a ?? '',
                    visible: true,
                  };
                  return (
                    <div key={idx} className="soft-card space-y-3.5 rounded-[1.8rem] p-5 sm:p-6">
                      <div>
                        <label className={fieldLabelCls}>Question {idx + 1} (English)</label>
                        <input
                          value={qVal.en}
                          onChange={(e) =>
                            setContentDraft((prev) => ({
                              ...prev,
                              [qKey]: { ...qVal, en: e.target.value },
                            }))
                          }
                          className={pillInputCls}
                        />
                      </div>
                      <div>
                        <label className={fieldLabelCls}>Question {idx + 1} (Arabic)</label>
                        <input
                          dir="rtl"
                          value={qVal.ar}
                          onChange={(e) =>
                            setContentDraft((prev) => ({
                              ...prev,
                              [qKey]: { ...qVal, ar: e.target.value },
                            }))
                          }
                          className={pillInputCls}
                        />
                      </div>
                      <div>
                        <label className={fieldLabelCls}>Answer {idx + 1} (English)</label>
                        <textarea
                          rows={3}
                          value={aVal.en}
                          onChange={(e) =>
                            setContentDraft((prev) => ({
                              ...prev,
                              [aKey]: { ...aVal, en: e.target.value },
                            }))
                          }
                          className={roundedTextareaCls}
                        />
                      </div>
                      <div>
                        <label className={fieldLabelCls}>Answer {idx + 1} (Arabic)</label>
                        <textarea
                          rows={3}
                          dir="rtl"
                          value={aVal.ar}
                          onChange={(e) =>
                            setContentDraft((prev) => ({
                              ...prev,
                              [aKey]: { ...aVal, ar: e.target.value },
                            }))
                          }
                          className={roundedTextareaCls}
                        />
                      </div>
                    </div>
                  );
                })}

                {renderFeedback('content-faq')}
                <button
                  type="button"
                  disabled={Boolean(savingKeys['content-faq'])}
                  onClick={() =>
                    void handleSaveContent('content-faq', lang === 'ar' ? 'تم حفظ الأسئلة الشائعة' : 'FAQ saved')
                  }
                  className="btn-rose inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {savingKeys['content-faq']
                    ? lang === 'ar'
                      ? 'جارٍ الحفظ...'
                      : 'Saving...'
                    : lang === 'ar'
                      ? 'حفظ الأسئلة الشائعة'
                      : 'Save FAQ'}
                </button>
              </div>

              {/* Banners Section */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-serif text-3xl font-normal text-[hsl(var(--wine))]">
                    Banners
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowNewBanner((v) => !v)}
                    className="btn-rose inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-bold"
                  >
                    <Plus className="h-4 w-4" />
                    New banner
                  </button>
                </div>

                {showNewBanner && (
                  <form onSubmit={handleAddBanner} className="soft-card space-y-4 rounded-[1.8rem] p-5 sm:p-6">
                    <div>
                      <label className={fieldLabelCls}>Banner image *</label>
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        {newBanner.image && (
                          <img
                            src={resolveImageSrc(newBanner.image)}
                            alt=""
                            onError={() => handleImageError(newBanner.image)}
                            className="h-16 w-28 rounded-2xl border border-border object-cover"
                          />
                        )}
                        <label className="btn-outline inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold">
                          <Upload className="h-4 w-4" />
                          {uploadingTarget === 'new-banner' ? 'Uploading...' : 'Upload banner image'}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            className="sr-only"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              if (!file) return;
                              const url = await uploadImageFile(file, 'new-banner');
                              if (url) setNewBanner((b) => ({ ...b, image: url }));
                            }}
                          />
                        </label>
                      </div>
                      <input
                        required
                        value={newBanner.image}
                        onChange={(e) => setNewBanner((b) => ({ ...b, image: e.target.value }))}
                        placeholder="Image URL or select uploaded image"
                        className={pillInputCls}
                      />
                    </div>

                    <div className="grid gap-3.5 sm:grid-cols-2">
                      <div>
                        <label className={fieldLabelCls}>Title (English)</label>
                        <input
                          value={newBanner.titleEn}
                          onChange={(e) => setNewBanner((b) => ({ ...b, titleEn: e.target.value }))}
                          className={pillInputCls}
                        />
                      </div>
                      <div>
                        <label className={fieldLabelCls}>Title (Arabic)</label>
                        <input
                          dir="rtl"
                          value={newBanner.titleAr}
                          onChange={(e) => setNewBanner((b) => ({ ...b, titleAr: e.target.value }))}
                          className={pillInputCls}
                        />
                      </div>
                      <div>
                        <label className={fieldLabelCls}>Destination link (optional)</label>
                        <input
                          dir="ltr"
                          value={newBanner.destination}
                          onChange={(e) => setNewBanner((b) => ({ ...b, destination: e.target.value }))}
                          placeholder="/games or /offers"
                          className={pillInputCls}
                        />
                      </div>
                      <div>
                        <label className={fieldLabelCls}>Subtitle (English, optional)</label>
                        <input
                          value={newBanner.subtitleEn}
                          onChange={(e) => setNewBanner((b) => ({ ...b, subtitleEn: e.target.value }))}
                          className={pillInputCls}
                        />
                      </div>
                    </div>

                    {renderFeedback('banners')}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={Boolean(savingKeys['add-banner'])}
                        className="btn-rose rounded-full px-5 py-2.5 text-xs font-bold disabled:opacity-60"
                      >
                        {savingKeys['add-banner'] ? 'Saving...' : 'Save banner'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowNewBanner(false)}
                        className="btn-outline rounded-full px-5 py-2.5 text-xs font-bold"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {banners.length === 0 ? (
                  <div className="soft-card rounded-[1.8rem] px-6 py-8 text-center text-sm text-muted-foreground">
                    No banners yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {banners.map((banner) => (
                      <article
                        key={banner.id}
                        className="soft-card flex flex-wrap items-center justify-between gap-4 rounded-[1.6rem] p-4"
                      >
                        <div className="flex items-center gap-4">
                          <img
                            src={resolveImageSrc(banner.image)}
                            alt={banner.title.en || 'Banner'}
                            referrerPolicy="no-referrer"
                            onError={() => handleImageError(banner.image)}
                            className="h-16 w-28 rounded-2xl border border-border object-cover"
                          />
                          <div>
                            <p className="font-bold text-[hsl(var(--wine))]">
                              {(lang === 'ar' ? banner.title.ar : banner.title.en) || 'Promotional banner'}
                            </p>
                            {banner.destination && (
                              <p className="text-xs text-muted-foreground" dir="ltr">
                                {banner.destination}
                              </p>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={Boolean(savingKeys[`del-banner-${banner.id}`])}
                          onClick={() => void handleDeleteBanner(banner.id)}
                          className="btn-outline inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-destructive disabled:opacity-60"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </article>
                    ))}
                  </div>
                )}
              </div>

              {/* Site Logo & Hero Showcase Images (auto-persisted on upload & dropdown selection) */}
              {settingsDraft && (
                <div className="soft-card space-y-5 rounded-[1.8rem] p-5 sm:p-6">
                  <div>
                    <h2 className="font-serif text-3xl font-normal text-[hsl(var(--wine))]">
                      {lang === 'ar' ? 'شعار الموقع وصور الواجهة' : 'Logo & homepage images'}
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {lang === 'ar'
                        ? 'تحكم في شعار المتجر وصور البطاقات الثلاث في الواجهة الرئيسية. تُحفظ الصور المرفوعة تلقائيًا وبشكل دائم.'
                        : 'Customize your store icon/logo and the three showcase cards in the homepage hero. Uploaded images save permanently.'}
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {(
                      [
                        { key: 'logo', label: 'Store logo & icon', fallback: '/media/games/celestia-logo.png' },
                        { key: 'heroCard1', label: 'Hero card 1 (left)', fallback: '/media/games/genshin.jpg' },
                        { key: 'heroCard2', label: 'Hero card 2 (center)', fallback: '/media/games/lads.jpg' },
                        { key: 'heroCard3', label: 'Hero card 3 (right)', fallback: '/media/games/hsr.jpg' },
                      ] as Array<{ key: keyof SiteImagesSettings; label: string; fallback: string }>
                    ).map((slot) => {
                      const val = settingsDraft.siteImages?.[slot.key] || slot.fallback;
                      return (
                        <div
                          key={slot.key}
                          className="space-y-3 rounded-[1.4rem] border border-border bg-background/60 p-4"
                        >
                          <p className="text-xs font-bold text-[hsl(var(--wine))]">{slot.label}</p>
                          <div className="flex items-center gap-3">
                            <img
                              src={resolveImageSrc(val, slot.fallback)}
                              alt={slot.label}
                              referrerPolicy="no-referrer"
                              onError={() => handleImageError(val)}
                              className="h-16 w-16 shrink-0 rounded-2xl border border-border bg-card object-cover"
                            />
                            <div className="min-w-0 flex-1 space-y-2">
                              <select
                                value={val}
                                data-testid={`select-site-image-${slot.key}`}
                                onChange={(e) => {
                                  const nextUrl = e.target.value;
                                  const baseImages =
                                    settingsDraftRef.current?.siteImages ?? settingsDraft.siteImages;
                                  const nextSiteImages: SiteImagesSettings = {
                                    ...baseImages,
                                    [slot.key]: nextUrl,
                                  };
                                  setSettingsDraft((s) => {
                                    const next = s ? { ...s, siteImages: nextSiteImages } : s;
                                    settingsDraftRef.current = next;
                                    return next;
                                  });
                                  void persistPartialSettings(
                                    { siteImages: nextSiteImages },
                                    'site-images',
                                    lang === 'ar'
                                      ? 'تم تحديث صورة الواجهة الرئيسية وحفظها'
                                      : 'Homepage image saved permanently'
                                  );
                                }}
                                className="h-10 w-full rounded-full border border-input bg-card px-3 text-xs font-semibold text-[hsl(var(--wine))] outline-none focus:border-[hsl(var(--rose))]"
                              >
                                {!mediaFiles.some((m) => m.url === val) && val && (
                                  <option value={val}>{val.split('/').pop() || val}</option>
                                )}
                                {mediaFiles.map((m) => (
                                  <option key={m.url} value={m.url}>
                                    {m.name}
                                  </option>
                                ))}
                              </select>
                              <div className="flex flex-wrap items-center gap-2">
                                <label className="btn-outline inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold">
                                  <Upload className="h-3.5 w-3.5" />
                                  {uploadingTarget === `site-${slot.key}` ? 'Uploading...' : 'Upload image'}
                                  <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp,image/gif"
                                    data-testid={`input-upload-${slot.key}`}
                                    className="sr-only"
                                    onChange={async (e) => {
                                      const file = e.target.files?.[0];
                                      e.target.value = '';
                                      if (!file) return;
                                      const url = await uploadImageFile(file, `site-${slot.key}`);
                                      if (url) {
                                        const baseImages =
                                          settingsDraftRef.current?.siteImages ??
                                          settingsDraft.siteImages;
                                        const nextSiteImages: SiteImagesSettings = {
                                          ...baseImages,
                                          [slot.key]: url,
                                        };
                                        setSettingsDraft((s) => {
                                          const next = s ? { ...s, siteImages: nextSiteImages } : s;
                                          settingsDraftRef.current = next;
                                          return next;
                                        });
                                        await persistPartialSettings(
                                          { siteImages: nextSiteImages },
                                          'site-images',
                                          lang === 'ar'
                                            ? 'تم رفع وحفظ صورة الواجهة بشكل دائم'
                                            : 'Uploaded & saved homepage image permanently'
                                        );
                                      }
                                    }}
                                  />
                                </label>
                                {val !== slot.fallback && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const baseImages =
                                        settingsDraftRef.current?.siteImages ??
                                        settingsDraft.siteImages;
                                      const nextSiteImages: SiteImagesSettings = {
                                        ...baseImages,
                                        [slot.key]: slot.fallback,
                                      };
                                      setSettingsDraft((s) => {
                                        const next = s ? { ...s, siteImages: nextSiteImages } : s;
                                        settingsDraftRef.current = next;
                                        return next;
                                      });
                                      void persistPartialSettings(
                                        { siteImages: nextSiteImages },
                                        'site-images',
                                        lang === 'ar' ? 'تمت استعادة الصورة الافتراضية' : 'Restored default image'
                                      );
                                    }}
                                    className="text-[11px] font-bold text-muted-foreground hover:text-[hsl(var(--wine))]"
                                  >
                                    {lang === 'ar' ? 'استعادة الافتراضية' : 'Reset'}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {renderFeedback('site-images')}

                  <button
                    type="button"
                    disabled={Boolean(savingKeys['site-images'])}
                    data-testid="button-save-site-images"
                    onClick={() => {
                      const latestSiteImages =
                        settingsDraftRef.current?.siteImages ?? settingsDraft.siteImages;
                      void persistPartialSettings(
                        { siteImages: latestSiteImages },
                        'site-images',
                        lang === 'ar' ? 'تم حفظ صور الموقع بشكل دائم' : 'Website images saved permanently'
                      );
                    }}
                    className="btn-rose inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    {savingKeys['site-images']
                      ? lang === 'ar'
                        ? 'جارٍ الحفظ...'
                        : 'Saving...'
                      : lang === 'ar'
                        ? 'حفظ صور الموقع'
                        : 'Save website images'}
                  </button>

                  {customUploadedFiles.length > 0 && (
                    <div className="border-t border-border pt-4">
                      <p className="text-xs font-bold text-[hsl(var(--wine))]">
                        {lang === 'ar' ? 'الصور المرفوعة المحفوظة' : 'Uploaded custom images'} ({customUploadedFiles.length})
                      </p>
                      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {customUploadedFiles.map((file) => (
                          <div
                            key={file.url}
                            className="flex flex-col gap-2 rounded-2xl border border-border bg-background/70 p-2.5"
                          >
                            <img
                              src={resolveImageSrc(file.url)}
                              alt={file.name}
                              onError={() => handleImageError(file.url)}
                              className="aspect-[4/3] w-full rounded-xl object-cover"
                            />
                            <p className="truncate text-[10px] font-mono text-muted-foreground" dir="ltr">
                              {file.name}
                            </p>
                            <button
                              type="button"
                              disabled={Boolean(savingKeys[`media-del-${file.url}`])}
                              onClick={() => void handleDeleteMediaFile(file)}
                              className="btn-outline inline-flex items-center justify-center gap-1 rounded-full py-1 text-[11px] font-bold text-destructive disabled:opacity-60"
                            >
                              <Trash2 className="h-3 w-3" />
                              {lang === 'ar' ? 'حذف' : 'Delete'}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Animated intro card */}
              {settingsDraft && (
                <div className="soft-card space-y-4 rounded-[1.8rem] p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-serif text-3xl font-normal text-[hsl(var(--wine))]">
                        {lang === 'ar' ? 'شاشة الترحيب المتحركة' : 'Animated intro'}
                      </h2>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                        {lang === 'ar'
                          ? 'تظهر مرة واحدة للزائر عند دخوله الأول إلى الموقع (2–3 ثوانٍ) ويمكنك تخصيصها أو إيقافها.'
                          : 'Short 2–3 second celestial welcome screen shown once per visitor session on first arrival.'}
                      </p>
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-[hsl(var(--wine))]">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-[#0b6dff]"
                      checked={settingsDraft.intro?.enabled ?? true}
                      onChange={(e) =>
                        setSettingsDraft((s) =>
                          s
                            ? {
                                ...s,
                                intro: {
                                  ...(s.intro ?? liveSettings.intro),
                                  enabled: e.target.checked,
                                },
                              }
                            : s
                        )
                      }
                    />
                    <span>
                      {lang === 'ar' ? 'تفعيل شاشة الترحيب المتحركة' : 'Enable welcome intro animation'}
                    </span>
                  </label>

                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div>
                      <label className={fieldLabelCls}>
                        {lang === 'ar' ? 'عنوان الترحيب' : 'Intro brand title'}
                      </label>
                      <input
                        value={settingsDraft.intro?.title ?? 'Celestia'}
                        onChange={(e) =>
                          setSettingsDraft((s) =>
                            s
                              ? {
                                  ...s,
                                  intro: {
                                    ...(s.intro ?? liveSettings.intro),
                                    title: e.target.value,
                                  },
                                }
                              : s
                          )
                        }
                        placeholder="Celestia"
                        className={pillInputCls}
                      />
                    </div>
                    <div>
                      <label className={fieldLabelCls}>
                        {lang === 'ar' ? 'السطر الفرعي (اختياري)' : 'Intro subtitle (optional)'}
                      </label>
                      <input
                        value={settingsDraft.intro?.subtitle ?? ''}
                        onChange={(e) =>
                          setSettingsDraft((s) =>
                            s
                              ? {
                                  ...s,
                                  intro: {
                                    ...(s.intro ?? liveSettings.intro),
                                    subtitle: e.target.value,
                                  },
                                }
                              : s
                          )
                        }
                        placeholder="gaming top-ups"
                        className={pillInputCls}
                      />
                    </div>
                  </div>

                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div>
                      <label className={fieldLabelCls}>
                        {lang === 'ar' ? 'مدة الحركة' : 'Animation duration'}
                      </label>
                      <select
                        value={String(settingsDraft.intro?.durationMs ?? 2500)}
                        onChange={(e) =>
                          setSettingsDraft((s) =>
                            s
                              ? {
                                  ...s,
                                  intro: {
                                    ...(s.intro ?? liveSettings.intro),
                                    durationMs: Number(e.target.value),
                                  },
                                }
                              : s
                          )
                        }
                        className={pillInputCls}
                      >
                        <option value="2000">
                          {lang === 'ar' ? '2.0 ثانية (سريع)' : '2.0 seconds (Fast)'}
                        </option>
                        <option value="2500">
                          {lang === 'ar' ? '2.5 ثانية (موصى به)' : '2.5 seconds (Recommended)'}
                        </option>
                        <option value="3000">
                          {lang === 'ar' ? '3.0 ثوانٍ (حالم)' : '3.0 seconds (Dreamy)'}
                        </option>
                      </select>
                    </div>

                    <div className="flex flex-col justify-end gap-2.5 pb-1">
                      <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-[hsl(var(--wine))]">
                        <input
                          type="checkbox"
                          className="h-4 w-4 accent-[#0b6dff]"
                          checked={settingsDraft.intro?.showMoon ?? true}
                          onChange={(e) =>
                            setSettingsDraft((s) =>
                              s
                                ? {
                                    ...s,
                                    intro: {
                                      ...(s.intro ?? liveSettings.intro),
                                      showMoon: e.target.checked,
                                    },
                                  }
                                : s
                            )
                          }
                        />
                        <span>{lang === 'ar' ? 'إظهار الهلال المضيء' : 'Show glowing crescent moon'}</span>
                      </label>

                      <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-[hsl(var(--wine))]">
                        <input
                          type="checkbox"
                          className="h-4 w-4 accent-[#0b6dff]"
                          checked={settingsDraft.intro?.showShootingStar ?? true}
                          onChange={(e) =>
                            setSettingsDraft((s) =>
                              s
                                ? {
                                    ...s,
                                    intro: {
                                      ...(s.intro ?? liveSettings.intro),
                                      showShootingStar: e.target.checked,
                                    },
                                  }
                                : s
                            )
                          }
                        />
                        <span>{lang === 'ar' ? 'إظهار الشهاب الساحر' : 'Show shooting star effect'}</span>
                      </label>
                    </div>
                  </div>

                  {renderFeedback('intro')}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      disabled={Boolean(savingKeys['intro'])}
                      onClick={() =>
                        void persistPartialSettings(
                          { intro: settingsDraft.intro },
                          'intro',
                          lang === 'ar' ? 'تم حفظ إعدادات الترحيب' : 'Intro settings saved'
                        )
                      }
                      className="btn-rose inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold disabled:opacity-60"
                    >
                      <Save className="h-4 w-4" />
                      {savingKeys['intro']
                        ? lang === 'ar'
                          ? 'جارٍ الحفظ...'
                          : 'Saving...'
                        : lang === 'ar'
                          ? 'حفظ إعدادات الترحيب'
                          : 'Save intro settings'}
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerIntroPreview(settingsDraft.intro ?? liveSettings.intro)}
                      data-testid="button-preview-intro"
                      className="btn-outline inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <Sparkles className="h-3.5 w-3.5 text-[hsl(var(--primary))]" />
                      {lang === 'ar' ? 'معاينة الترحيب' : 'Preview intro'}
                    </button>
                  </div>
                </div>
              )}

              {/* Homepage texts card */}
              <div className="soft-card space-y-4 rounded-[1.8rem] p-5 sm:p-6">
                <div>
                  <h2 className="font-serif text-3xl font-normal text-[hsl(var(--wine))]">
                    Homepage texts
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    Leave a field empty to keep the original CELESTIA wording (shown as the placeholder).
                  </p>
                </div>

                {[
                  {
                    key: 'hero.badge',
                    labelEn: 'Homepage badge (English)',
                    labelAr: 'Homepage badge (Arabic)',
                    phEn: EN.hero.badge,
                    phAr: AR.hero.badge,
                    multiline: false,
                  },
                  {
                    key: 'hero.title',
                    labelEn: 'Homepage headline (English)',
                    labelAr: 'Homepage headline (Arabic)',
                    phEn: EN.hero.title,
                    phAr: AR.hero.title,
                    multiline: false,
                  },
                  {
                    key: 'hero.body',
                    labelEn: 'Homepage introduction (English)',
                    labelAr: 'Homepage introduction (Arabic)',
                    phEn: EN.hero.body,
                    phAr: AR.hero.body,
                    multiline: true,
                  },
                  {
                    key: 'home.statement',
                    labelEn: 'Store statement (English)',
                    labelAr: 'Store statement (Arabic)',
                    phEn: EN.home.statement,
                    phAr: AR.home.statement,
                    multiline: true,
                  },
                  {
                    key: 'announce',
                    labelEn: 'Top announcement bar (English)',
                    labelAr: 'Top announcement bar (Arabic)',
                    phEn: EN.announce,
                    phAr: AR.announce,
                    multiline: false,
                  },
                ].map((field) => {
                  const val = contentDraft[field.key] ?? { en: '', ar: '', visible: true };
                  return (
                    <div key={field.key} className="space-y-3.5">
                      <div>
                        <label className={fieldLabelCls}>{field.labelEn}</label>
                        {field.multiline ? (
                          <textarea
                            rows={3}
                            value={val.en}
                            onChange={(e) =>
                              setContentDraft((prev) => ({
                                ...prev,
                                [field.key]: { ...val, en: e.target.value },
                              }))
                            }
                            placeholder={field.phEn}
                            className={roundedTextareaCls}
                          />
                        ) : (
                          <input
                            value={val.en}
                            onChange={(e) =>
                              setContentDraft((prev) => ({
                                ...prev,
                                [field.key]: { ...val, en: e.target.value },
                              }))
                            }
                            placeholder={field.phEn}
                            className={pillInputCls}
                          />
                        )}
                      </div>
                      <div>
                        <label className={fieldLabelCls}>{field.labelAr}</label>
                        {field.multiline ? (
                          <textarea
                            rows={3}
                            dir="rtl"
                            value={val.ar}
                            onChange={(e) =>
                              setContentDraft((prev) => ({
                                ...prev,
                                [field.key]: { ...val, ar: e.target.value },
                              }))
                            }
                            placeholder={field.phAr}
                            className={roundedTextareaCls}
                          />
                        ) : (
                          <input
                            dir="rtl"
                            value={val.ar}
                            onChange={(e) =>
                              setContentDraft((prev) => ({
                                ...prev,
                                [field.key]: { ...val, ar: e.target.value },
                              }))
                            }
                            placeholder={field.phAr}
                            className={pillInputCls}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Homepage sections card */}
              <div className="soft-card rounded-[1.8rem] p-5 sm:p-6">
                <h2 className="font-serif text-3xl font-normal text-[hsl(var(--wine))]">
                  Homepage sections
                </h2>
                <div className="mt-4 space-y-3">
                  {HOMEPAGE_SECTIONS.map((sec) => {
                    const key = `section.${sec.key}`;
                    const checked = contentDraft[key]?.visible ?? true;
                    return (
                      <label
                        key={sec.key}
                        className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-[hsl(var(--wine))]"
                      >
                        <input
                          type="checkbox"
                          className="h-4 w-4 accent-[#0b6dff]"
                          checked={checked}
                          onChange={(e) =>
                            setContentDraft((prev) => ({
                              ...prev,
                              [key]: { en: '', ar: '', visible: e.target.checked },
                            }))
                          }
                        />
                        <span>{lang === 'ar' ? sec.labelAr : sec.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {renderFeedback('content-texts')}
              <button
                type="button"
                disabled={Boolean(savingKeys['content-texts'])}
                onClick={() =>
                  void handleSaveContent(
                    'content-texts',
                    lang === 'ar' ? 'تم حفظ النصوص والأقسام' : 'Texts & sections saved'
                  )
                }
                className="btn-rose rounded-full px-6 py-3 text-sm font-bold disabled:opacity-60"
              >
                {savingKeys['content-texts']
                  ? lang === 'ar'
                    ? 'جارٍ الحفظ...'
                    : 'Saving...'
                  : 'Save texts & sections'}
              </button>
            </div>
          )}

          {/* DISCOUNTS TAB */}
          {tab === 'discounts' && (
            <div className="space-y-5">
              <form onSubmit={handleAddOffer} className="soft-card space-y-4 rounded-[1.8rem] p-5 sm:p-6">
                <div>
                  <h2 className="font-serif text-2xl font-normal text-[hsl(var(--wine))]">
                    {lang === 'ar' ? 'إضافة عرض ترويجي' : 'Create promotional offer'}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {lang === 'ar'
                      ? 'تظهر العروض بشكل مستقل في قسم العروض دون المساس بقائمة الألعاب أو أسعارها الأصلية.'
                      : 'Offers appear only in the Offers & Promotions section without modifying your games list or package prices.'}
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className={fieldLabelCls}>Game</label>
                    <select
                      value={offerForm.gameSlug || selectedOfferGame?.slug || ''}
                      onChange={(e) =>
                        setOfferForm((f) => ({
                          ...f,
                          gameSlug: e.target.value,
                          packageId: '',
                        }))
                      }
                      className={pillInputCls}
                    >
                      {games.map((g) => (
                        <option key={g.slug} value={g.slug}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={fieldLabelCls}>Package</label>
                    <select
                      value={offerForm.packageId || selectedOfferGame?.packages[0]?.id || ''}
                      onChange={(e) =>
                        setOfferForm((f) => ({ ...f, packageId: e.target.value }))
                      }
                      className={pillInputCls}
                    >
                      {(selectedOfferGame?.packages ?? []).map((p) => (
                        <option key={p.id} value={p.id}>
                          {formatPkgLabel(selectedOfferGame!, p, 'en')} (
                          {p.priceDzd ? `${p.priceDzd} DZD` : 'On request'})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={fieldLabelCls}>
                      Sale Price (DZD) *
                      {offerForm.salePriceDzd && Number(offerForm.salePriceDzd) > 0 && (
                        <span className="ms-2 font-normal text-muted-foreground">
                          ≈{' '}
                          <bdi dir="ltr">
                            {formatUsdAmount(convertDzdToUsd(Number(offerForm.salePriceDzd), activeRate))}
                          </bdi>
                        </span>
                      )}
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={offerForm.salePriceDzd}
                      onChange={(e) =>
                        setOfferForm((f) => ({ ...f, salePriceDzd: e.target.value }))
                      }
                      placeholder="e.g. 950"
                      className={pillInputCls}
                    />
                  </div>
                  <div>
                    <label className={fieldLabelCls}>
                      {lang === 'ar' ? 'السعر السابق (اختياري)' : 'Regular Price (DZD, optional)'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={offerForm.regularPriceDzd}
                      onChange={(e) =>
                        setOfferForm((f) => ({ ...f, regularPriceDzd: e.target.value }))
                      }
                      placeholder={lang === 'ar' ? 'تلقائي من الباقة' : 'Auto from package'}
                      className={pillInputCls}
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className={fieldLabelCls}>Offer Title (EN, optional)</label>
                    <input
                      value={offerForm.titleEn}
                      onChange={(e) => setOfferForm((f) => ({ ...f, titleEn: e.target.value }))}
                      placeholder={selectedOfferGame?.name || 'Game name'}
                      className={pillInputCls}
                    />
                  </div>
                  <div>
                    <label className={fieldLabelCls}>Offer Title (AR, optional)</label>
                    <input
                      dir="rtl"
                      value={offerForm.titleAr}
                      onChange={(e) => setOfferForm((f) => ({ ...f, titleAr: e.target.value }))}
                      placeholder={selectedOfferGame?.nameAr || 'اسم اللعبة'}
                      className={pillInputCls}
                    />
                  </div>
                  <div>
                    <label className={fieldLabelCls}>Detail (EN, optional)</label>
                    <input
                      value={offerForm.detailEn}
                      onChange={(e) => setOfferForm((f) => ({ ...f, detailEn: e.target.value }))}
                      placeholder="e.g. Weekend Promo"
                      className={pillInputCls}
                    />
                  </div>
                  <div>
                    <label className={fieldLabelCls}>Detail (AR, optional)</label>
                    <input
                      dir="rtl"
                      value={offerForm.detailAr}
                      onChange={(e) => setOfferForm((f) => ({ ...f, detailAr: e.target.value }))}
                      placeholder="مثال: عرض خاص"
                      className={pillInputCls}
                    />
                  </div>
                </div>
                {renderFeedback('offer')}
                <button
                  type="submit"
                  disabled={Boolean(savingKeys['add-offer'])}
                  data-testid="button-add-offer"
                  className="btn-rose rounded-full px-6 py-2.5 text-sm font-bold disabled:opacity-60"
                >
                  {savingKeys['add-offer']
                    ? lang === 'ar'
                      ? 'جارٍ الحفظ...'
                      : 'Saving...'
                    : lang === 'ar'
                      ? 'إضافة العرض'
                      : 'Add offer'}
                </button>
              </form>

              <div className="space-y-3">
                {offers.length === 0 ? (
                  <div className="soft-card rounded-[1.8rem] p-8 text-center text-sm text-muted-foreground">
                    {lang === 'ar' ? 'لا توجد عروض مخفضة حالياً.' : 'No active discount offers.'}
                  </div>
                ) : (
                  offers.map((offer) => {
                    const isEditing = editingOfferId === offer.id;
                    return (
                      <article
                        key={offer.id}
                        className="soft-card rounded-[1.6rem] p-4 sm:p-5"
                      >
                        {isEditing ? (
                          <form
                            onSubmit={(e) => void handleUpdateOffer(e, offer.id)}
                            className="space-y-3.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="font-serif text-lg font-bold text-[hsl(var(--wine))]">
                                {lang === 'ar' ? 'تعديل العرض' : 'Edit offer'}
                              </h3>
                              <button
                                type="button"
                                onClick={() => setEditingOfferId(null)}
                                className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-muted-foreground hover:bg-secondary"
                              >
                                <X className="h-3.5 w-3.5" />
                                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                              </button>
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                              <div>
                                <label className={fieldLabelCls}>Game</label>
                                <select
                                  value={editOfferForm.gameSlug}
                                  onChange={(e) => {
                                    const nextGame = games.find((g) => g.slug === e.target.value);
                                    setEditOfferForm((f) => ({
                                      ...f,
                                      gameSlug: e.target.value,
                                      packageId: nextGame?.packages[0]?.id || '',
                                    }));
                                  }}
                                  className={pillInputCls}
                                >
                                  {games.map((g) => (
                                    <option key={g.slug} value={g.slug}>
                                      {g.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className={fieldLabelCls}>Package</label>
                                <select
                                  value={editOfferForm.packageId}
                                  onChange={(e) =>
                                    setEditOfferForm((f) => ({ ...f, packageId: e.target.value }))
                                  }
                                  className={pillInputCls}
                                >
                                  {(selectedEditOfferGame?.packages ?? []).map((p) => (
                                    <option key={p.id} value={p.id}>
                                      {formatPkgLabel(selectedEditOfferGame!, p, 'en')}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className={fieldLabelCls}>Sale Price (DZD) *</label>
                                <input
                                  type="number"
                                  required
                                  min={1}
                                  value={editOfferForm.salePriceDzd}
                                  onChange={(e) =>
                                    setEditOfferForm((f) => ({ ...f, salePriceDzd: e.target.value }))
                                  }
                                  className={pillInputCls}
                                />
                              </div>
                              <div>
                                <label className={fieldLabelCls}>Regular Price (DZD)</label>
                                <input
                                  type="number"
                                  min={1}
                                  value={editOfferForm.regularPriceDzd}
                                  onChange={(e) =>
                                    setEditOfferForm((f) => ({ ...f, regularPriceDzd: e.target.value }))
                                  }
                                  placeholder="Optional"
                                  className={pillInputCls}
                                />
                              </div>
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                              <div>
                                <label className={fieldLabelCls}>Title (EN)</label>
                                <input
                                  value={editOfferForm.titleEn}
                                  onChange={(e) =>
                                    setEditOfferForm((f) => ({ ...f, titleEn: e.target.value }))
                                  }
                                  className={pillInputCls}
                                />
                              </div>
                              <div>
                                <label className={fieldLabelCls}>Title (AR)</label>
                                <input
                                  dir="rtl"
                                  value={editOfferForm.titleAr}
                                  onChange={(e) =>
                                    setEditOfferForm((f) => ({ ...f, titleAr: e.target.value }))
                                  }
                                  className={pillInputCls}
                                />
                              </div>
                              <div>
                                <label className={fieldLabelCls}>Detail (EN)</label>
                                <input
                                  value={editOfferForm.detailEn}
                                  onChange={(e) =>
                                    setEditOfferForm((f) => ({ ...f, detailEn: e.target.value }))
                                  }
                                  className={pillInputCls}
                                />
                              </div>
                              <div>
                                <label className={fieldLabelCls}>Detail (AR)</label>
                                <input
                                  dir="rtl"
                                  value={editOfferForm.detailAr}
                                  onChange={(e) =>
                                    setEditOfferForm((f) => ({ ...f, detailAr: e.target.value }))
                                  }
                                  className={pillInputCls}
                                />
                              </div>
                            </div>
                            {renderFeedback(`edit-offer-${offer.id}`)}
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="submit"
                                disabled={Boolean(savingKeys[`edit-offer-${offer.id}`])}
                                className="btn-rose inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold disabled:opacity-60"
                              >
                                <Save className="h-3.5 w-3.5" />
                                {savingKeys[`edit-offer-${offer.id}`]
                                  ? lang === 'ar'
                                    ? 'جارٍ الحفظ...'
                                    : 'Saving...'
                                  : lang === 'ar'
                                    ? 'حفظ التعديلات'
                                    : 'Save changes'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingOfferId(null)}
                                className="btn-outline rounded-full px-4 py-2 text-xs font-bold"
                              >
                                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                              </button>
                            </div>
                          </form>
                        ) : (
                          <div className="flex flex-wrap items-center justify-between gap-4">
                            <div>
                              <p className="font-bold text-[hsl(var(--wine))]">
                                {lang === 'ar' ? offer.title.ar : offer.title.en} ·{' '}
                                {lang === 'ar' ? offer.detail.ar : offer.detail.en}
                              </p>
                              <p className="mt-1 flex flex-wrap items-baseline gap-2 text-xs text-muted-foreground">
                                <span>Sale:</span>
                                <strong className="text-[hsl(var(--rose))]">
                                  <PriceDisplay amountDzd={offer.salePriceDzd} />
                                </strong>
                                {offer.regularPriceDzd !== null && (
                                  <span>
                                    · Regular: <PriceDisplay amountDzd={offer.regularPriceDzd} />
                                  </span>
                                )}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => startEditingOffer(offer)}
                                className="btn-outline inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                {lang === 'ar' ? 'تعديل' : 'Edit'}
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(savingKeys[`del-offer-${offer.id}`])}
                                onClick={() => void handleDeleteOffer(offer.id)}
                                className="btn-outline inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-destructive disabled:opacity-60"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                {lang === 'ar' ? 'إزالة العرض' : 'Remove'}
                              </button>
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* SETTINGS TAB */}
          {tab === 'settings' && (
            <div className="space-y-6">
              {settingsDraft && (
                <form onSubmit={handleSaveSettings} className="space-y-5">
                  {/* Currency & Exchange Rate */}
                  <div className="soft-card space-y-4 rounded-[1.8rem] p-5 sm:p-6">
                    <h2 className="font-serif text-3xl font-normal text-[hsl(var(--wine))]">
                      {lang === 'ar' ? 'العملة وسعر الصرف' : 'Currency & exchange rate'}
                    </h2>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <label className={fieldLabelCls}>Default currency</label>
                        <select
                          value={settingsDraft.defaultCurrency || 'DZD'}
                          onChange={(e) =>
                            setSettingsDraft((s) =>
                              s
                                ? {
                                    ...s,
                                    defaultCurrency: e.target.value as CurrencyCode,
                                    currency: e.target.value,
                                  }
                                : s
                            )
                          }
                          className={pillInputCls}
                        >
                          <option value="DZD">DZD (DA) — Algerian Dinar</option>
                          <option value="USD">USD ($) — US Dollar</option>
                        </select>
                      </div>

                      <div>
                        <label className={fieldLabelCls}>USD to DZD rate (1 USD = ? DZD)</label>
                        <input
                          type="number"
                          min={1}
                          max={10000}
                          step="0.01"
                          data-testid="input-usd-rate"
                          value={settingsNumInputs.usdToDzdRate}
                          onChange={(e) =>
                            setSettingsNumInputs((p) => ({ ...p, usdToDzdRate: e.target.value }))
                          }
                          className={pillInputCls}
                        />
                        <p className="mt-1 text-xs text-muted-foreground">
                          Example: 1 000 DZD ={' '}
                          <bdi dir="ltr">
                            {formatUsdAmount(convertDzdToUsd(1000, activeRate))}
                          </bdi>
                        </p>
                      </div>

                      <div>
                        <label className={fieldLabelCls}>Max quantity per item</label>
                        <input
                          type="number"
                          min={1}
                          max={99}
                          data-testid="input-max-qty"
                          value={settingsNumInputs.maxQty}
                          onChange={(e) =>
                            setSettingsNumInputs((p) => ({ ...p, maxQty: e.target.value }))
                          }
                          className={pillInputCls}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Contact links card */}
                  <div className="soft-card space-y-4 rounded-[1.8rem] p-5 sm:p-6">
                    <h2 className="font-serif text-3xl font-normal text-[hsl(var(--wine))]">
                      Contact links
                    </h2>

                    <div>
                      <label className={fieldLabelCls}>
                        WhatsApp number (international, digits only)
                      </label>
                      <input
                        dir="ltr"
                        value={settingsDraft.whatsappNumber}
                        onChange={(e) =>
                          setSettingsDraft((s) =>
                            s ? { ...s, whatsappNumber: e.target.value } : s
                          )
                        }
                        className={pillInputCls}
                      />
                    </div>

                    <div>
                      <label className={fieldLabelCls}>WhatsApp number as shown</label>
                      <input
                        dir="ltr"
                        value={settingsDraft.whatsappDisplay}
                        onChange={(e) =>
                          setSettingsDraft((s) =>
                            s ? { ...s, whatsappDisplay: e.target.value } : s
                          )
                        }
                        className={pillInputCls}
                      />
                    </div>

                    <div>
                      <label className={fieldLabelCls}>Instagram link</label>
                      <input
                        dir="ltr"
                        value={settingsDraft.instagramUrl}
                        onChange={(e) =>
                          setSettingsDraft((s) =>
                            s ? { ...s, instagramUrl: e.target.value } : s
                          )
                        }
                        className={pillInputCls}
                      />
                    </div>

                    <div>
                      <label className={fieldLabelCls}>Facebook link</label>
                      <input
                        dir="ltr"
                        value={settingsDraft.facebookUrl}
                        onChange={(e) =>
                          setSettingsDraft((s) =>
                            s ? { ...s, facebookUrl: e.target.value } : s
                          )
                        }
                        className={pillInputCls}
                      />
                    </div>

                    <div>
                      <label className={fieldLabelCls}>Messenger link</label>
                      <input
                        dir="ltr"
                        value={settingsDraft.messengerUrl || ''}
                        onChange={(e) =>
                          setSettingsDraft((s) =>
                            s ? { ...s, messengerUrl: e.target.value } : s
                          )
                        }
                        className={pillInputCls}
                      />
                    </div>

                    <div>
                      <label className={fieldLabelCls}>Contact email</label>
                      <input
                        type="email"
                        dir="ltr"
                        value={settingsDraft.contactEmail}
                        onChange={(e) =>
                          setSettingsDraft((s) =>
                            s ? { ...s, contactEmail: e.target.value } : s
                          )
                        }
                        className={pillInputCls}
                      />
                    </div>
                  </div>

                  {renderFeedback('settings')}
                  {renderFeedback('cloud-backup')}
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      disabled={Boolean(savingKeys['settings'])}
                      data-testid="button-save-settings"
                      className="btn-rose rounded-full px-6 py-3 text-sm font-bold disabled:opacity-60"
                    >
                      {savingKeys['settings']
                        ? lang === 'ar'
                          ? 'جارٍ الحفظ...'
                          : 'Saving...'
                        : lang === 'ar'
                          ? 'حفظ الإعدادات'
                          : 'Save settings'}
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(savingKeys['cloud-backup'])}
                      onClick={() => void handleBackupAllToCloud()}
                      data-testid="button-backup-cloud"
                      className="rounded-full border border-border bg-card px-5 py-3 text-sm font-bold text-[hsl(var(--wine))] transition hover:bg-secondary/60 disabled:opacity-60"
                    >
                      {savingKeys['cloud-backup']
                        ? lang === 'ar'
                          ? 'جارٍ النسخ الاحتياطي...'
                          : 'Backing up...'
                        : lang === 'ar'
                          ? 'نسخ كل البيانات للسحابة'
                          : 'Back up all data to cloud'}
                    </button>
                  </div>
                </form>
              )}

              {/* Payment details card */}
              <div className="soft-card space-y-4 rounded-[1.8rem] p-5 sm:p-6">
                <div>
                  <h2 className="font-serif text-3xl font-normal text-[hsl(var(--wine))]">
                    {lang === 'ar' ? 'تفاصيل الدفع' : 'Payment details'}
                  </h2>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    {lang === 'ar'
                      ? 'إدارة وتحديث بيانات الدفع الظاهرة للعملاء لـ BaridiMob و CCP و Binance.'
                      : 'Update the customer-facing account details for BaridiMob, CCP, and Binance.'}
                  </p>
                </div>

                <div className="space-y-4">
                  {methods.map((m) => (
                    <article
                      key={m.method}
                      data-testid={`card-admin-payment-${m.method}`}
                      className="space-y-3.5 rounded-[1.6rem] border border-border bg-card p-5"
                    >
                      <h3 className="font-serif text-xl font-bold text-[hsl(var(--wine))]">
                        {METHOD_DISPLAY_NAME[m.method] || m.method}
                      </h3>

                      {m.method === 'ccp' && (
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className={fieldLabelCls}>
                              {lang === 'ar' ? 'الاسم' : 'First Name'}
                            </label>
                            <input
                              value={m.firstName ?? ''}
                              onChange={(e) =>
                                setMethods((prev) =>
                                  prev.map((item) =>
                                    item.method === m.method
                                      ? { ...item, firstName: e.target.value }
                                      : item
                                  )
                                )
                              }
                              placeholder={lang === 'ar' ? 'أدخل الاسم' : 'Enter first name'}
                              data-testid="input-payment-ccp-firstName"
                              className={pillInputCls}
                            />
                          </div>
                          <div>
                            <label className={fieldLabelCls}>
                              {lang === 'ar' ? 'اللقب' : 'Last Name'}
                            </label>
                            <input
                              value={m.lastName ?? ''}
                              onChange={(e) =>
                                setMethods((prev) =>
                                  prev.map((item) =>
                                    item.method === m.method
                                      ? { ...item, lastName: e.target.value }
                                      : item
                                  )
                                )
                              }
                              placeholder={lang === 'ar' ? 'أدخل اللقب' : 'Enter last name'}
                              data-testid="input-payment-ccp-lastName"
                              className={pillInputCls}
                            />
                          </div>
                        </div>
                      )}

                      <div>
                        <label className={fieldLabelCls}>
                          {m.method === 'ccp'
                            ? lang === 'ar'
                              ? 'رقم حساب CCP'
                              : 'CCP Account Number'
                            : m.method === 'binance'
                              ? lang === 'ar'
                                ? 'معرّف Binance Pay / معرّف الحساب'
                                : 'Binance Pay ID / Account ID'
                              : lang === 'ar'
                                ? 'تفاصيل الحساب'
                                : 'Account details'}
                        </label>
                        <input
                          dir="ltr"
                          value={m.accountDetails}
                          onChange={(e) =>
                            setMethods((prev) =>
                              prev.map((item) =>
                                item.method === m.method
                                  ? { ...item, accountDetails: e.target.value }
                                  : item
                              )
                            )
                          }
                          placeholder={
                            m.method === 'ccp'
                              ? lang === 'ar'
                                ? 'أدخل رقم حساب CCP'
                                : 'Enter CCP account number'
                              : m.method === 'binance'
                                ? lang === 'ar'
                                  ? 'أدخل معرّف Binance Pay'
                                  : 'Enter Binance Pay ID / Account ID'
                                : undefined
                          }
                          data-testid={`input-payment-${m.method}-accountDetails`}
                          className={pillInputCls}
                        />
                      </div>

                      <div>
                        <label className={fieldLabelCls}>
                          {lang === 'ar' ? 'تعليمات الدفع' : 'Payment instructions'}
                        </label>
                        <textarea
                          rows={3}
                          value={m.instructions}
                          onChange={(e) =>
                            setMethods((prev) =>
                              prev.map((item) =>
                                item.method === m.method
                                  ? { ...item, instructions: e.target.value }
                                  : item
                              )
                            )
                          }
                          data-testid={`input-payment-${m.method}-instructions`}
                          className={roundedTextareaCls}
                        />
                      </div>
                      {renderFeedback(`pay-${m.method}`)}
                      <button
                        type="button"
                        disabled={Boolean(savingKeys[`pay-${m.method}`])}
                        onClick={() => void savePaymentMethod(m)}
                        data-testid={`button-save-payment-${m.method}`}
                        className="btn-rose rounded-full px-5 py-2.5 text-sm font-bold disabled:opacity-60"
                      >
                        {savingKeys[`pay-${m.method}`]
                          ? lang === 'ar'
                            ? 'جارٍ الحفظ...'
                            : 'Saving...'
                          : lang === 'ar'
                            ? 'حفظ بيانات الدفع'
                            : 'Save payment details'}
                      </button>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
