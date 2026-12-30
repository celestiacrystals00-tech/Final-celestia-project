import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import * as webpush from 'web-push';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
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
} from './src/data/catalog';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT =
  process.env.NODE_ENV !== 'production' ||
  (process.env.NGINX_PORT && process.env.PORT === process.env.NGINX_PORT)
    ? Number(process.env.DEFAULT_APP_PORT) || 3000
    : Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '15mb' }));

// Persistent runtime storage outside public/ and dist/ so uploaded files and DB survive restarts
const DATA_DIR = path.resolve(__dirname, '.celestia-data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const PERSISTENT_UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const SUPPORT_UPLOADS_DIR = path.join(DATA_DIR, 'support-uploads');
const PUBLIC_MEDIA_GAMES_DIR = path.resolve(__dirname, 'public', 'media', 'games');
const PUBLIC_MEDIA_PKGS_DIR = path.resolve(__dirname, 'public', 'media', 'pkgs');
const PUBLIC_MEDIA_UPLOADS_DIR = path.resolve(__dirname, 'public', 'media', 'uploads');
const DIST_MEDIA_GAMES_DIR = path.resolve(__dirname, 'dist', 'media', 'games');
const DIST_MEDIA_PKGS_DIR = path.resolve(__dirname, 'dist', 'media', 'pkgs');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(PERSISTENT_UPLOADS_DIR, { recursive: true });
fs.mkdirSync(SUPPORT_UPLOADS_DIR, { recursive: true });

interface ReviewPhoto {
  id: string;
  url: string;
  approved: boolean;
}

interface ReviewRecord {
  id: string;
  rating: number;
  comment: string;
  name: string | null;
  orderReference: string | null;
  status: 'approved' | 'pending' | 'rejected';
  photos?: ReviewPhoto[];
  createdAt: string;
}

interface OrderItemRecord {
  gameSlug: string;
  gameName: string;
  gameNameAr?: string;
  itemLabel: string;
  itemLabelAr?: string;
  quantity: number;
  playerId: string;
  accountEmail?: string | null;
  accountName?: string | null;
  accountInfo?: string | null;
  server: string | null;
  platform: string | null;
  unitDzd: number | null;
  lineTotalDzd: number | null;
  unitUsd?: number | null;
  lineTotalUsd?: number | null;
}

interface OrderRecord {
  id: string;
  reference: string;
  trackingToken: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  customerLanguage: 'en' | 'ar';
  currency: 'DZD' | 'USD';
  exchangeRate: number;
  items: OrderItemRecord[];
  knownSubtotalDzd: number;
  requestedTotalDzd: number | null;
  knownSubtotalUsd: number;
  requestedTotalUsd: number | null;
  unpricedCount: number;
  paymentMethod: 'baridimob' | 'ccp' | 'binance';
  paymentTime: string;
  hasPaymentProof: boolean;
  paymentProofFileName: string | null;
  note: string | null;
  rejectionReason: string | null;
  status: 'pending' | 'accepted' | 'processing' | 'completed' | 'rejected';
  createdAt: string;
  updatedAt: string;
  statusHistory: Array<{ status: string; changedAt: string }>;
}

type SupportCategory = 'bug' | 'payment' | 'order' | 'technical' | 'general';
type SupportStatus = 'unread' | 'read' | 'pending' | 'resolved';

interface SupportAttachmentRecord {
  id: string;
  fileName: string;
  storageName: string;
  mimeType: string;
  sizeBytes: number;
}

interface SupportReplyRecord {
  id: string;
  sender: 'admin' | 'customer';
  senderName: string;
  body: string;
  createdAt: string;
  emailStatus?: 'sent' | 'not_configured' | 'failed' | 'none';
  emailProvider?: 'smtp' | 'resend' | null;
  emailError?: string | null;
}

interface SupportMessageRecord {
  id: string;
  reference: string;
  trackingToken: string;
  customerName: string;
  customerEmail: string;
  customerLanguage: 'en' | 'ar';
  category: SupportCategory;
  subject: string;
  orderReference: string | null;
  message: string;
  status: SupportStatus;
  attachments: SupportAttachmentRecord[];
  replies: SupportReplyRecord[];
  customerUnreadReplies: number;
  createdAt: string;
  updatedAt: string;
}

interface AdminNotificationRecord {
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

interface CustomerNotificationRecord {
  id: string;
  type?: 'order' | 'support';
  orderReference: string;
  supportTicketId?: string | null;
  supportReference?: string | null;
  supportStatus?: SupportStatus | null;
  status: OrderRecord['status'];
  title: string;
  titleAr: string;
  body: string;
  bodyAr: string;
  rejectionReason?: string | null;
  read: boolean;
  createdAt: string;
}

interface PushSubscriptionRecord {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  orderRefs?: string[];
  supportTicketIds?: string[];
  createdAt: string;
  userAgent?: string;
}

interface PaymentMethodRecord {
  method: 'baridimob' | 'ccp' | 'binance';
  firstName?: string;
  lastName?: string;
  accountDetails: string;
  instructions: string;
  editable: boolean;
  updatedAt: string;
}

interface StoreSettingsRecord {
  storeName: string;
  currency: string;
  defaultCurrency: 'DZD' | 'USD';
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

const DEPRECATED_CONTACT_EMAIL = 'antar.fatima.zohra1213@gmail.com';
const DEFAULT_RECEIPT_EMAIL = 'celestia.crystals00@gmail.com';

function normalizeContactEmail(email: unknown): string {
  const cleaned = typeof email === 'string' ? email.trim() : '';
  if (!cleaned || cleaned.toLowerCase() === DEPRECATED_CONTACT_EMAIL) {
    return DEFAULT_RECEIPT_EMAIL;
  }
  return cleaned;
}

interface SectionTimestamps {
  settings: number;
  content: number;
  games: number;
  banners: number;
  offers: number;
  paymentMethods: number;
  reviews: number;
}

interface PersistedDatabase {
  catalogUpdatedAtMs: number;
  sectionTimestamps: SectionTimestamps;
  deletedGameSlugs: string[];
  games: GameItem[];
  offers: StoreOffer[];
  banners: StoreBanner[];
  contentOverrides: Record<string, { en: string; ar: string; visible: boolean }>;
  settings: StoreSettingsRecord;
  reviews: ReviewRecord[];
  orders: OrderRecord[];
  adminNotifications: AdminNotificationRecord[];
  customerNotifications: CustomerNotificationRecord[];
  paymentMethods: PaymentMethodRecord[];
  vapidKeys: { publicKey: string; privateKey: string } | null;
  adminPushSubscriptions: PushSubscriptionRecord[];
  customerPushSubscriptions: PushSubscriptionRecord[];
  supportMessages: SupportMessageRecord[];
}

function zeroSectionTimestamps(): SectionTimestamps {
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

function defaultSeedDatabase(): PersistedDatabase {
  return {
    catalogUpdatedAtMs: 0,
    sectionTimestamps: zeroSectionTimestamps(),
    deletedGameSlugs: [],
    games: GAMES.map((g, idx) => ({
      ...g,
      visible: g.visible ?? true,
      displayOrder: g.displayOrder ?? idx,
      packages: g.packages.map((p, pIdx) => ({
        ...p,
        order: p.order ?? pIdx,
        available: p.available ?? true,
      })),
    })),
    offers: [...OFFERS],
    banners: [...BANNERS],
    contentOverrides: structuredClone(CONTENT_OVERRIDES),
    settings: {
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
    },
    reviews: [
      {
        id: '9e263ef6-d751-4051-b8b0-07fff61f013d',
        rating: 5,
        comment: 'So cute🩷',
        name: null,
        orderReference: null,
        status: 'approved',
        createdAt: '2026-12-05T17:24:38.634403+00:00',
      },
    ],
    orders: [],
    adminNotifications: [],
    customerNotifications: [],
    paymentMethods: [
      {
        method: 'baridimob',
        accountDetails: '00799999004286915497',
        instructions: '',
        editable: true,
        updatedAt: '2026-12-04T11:58:49.899235+00:00',
      },
      {
        method: 'ccp',
        firstName: '',
        lastName: '',
        accountDetails: '',
        instructions: '',
        editable: true,
        updatedAt: '2026-12-04T11:58:49.899235+00:00',
      },
      {
        method: 'binance',
        accountDetails: '1179610083',
        instructions: 'Use the provided Binance ID. Confirm the asset and network before sending.',
        editable: true,
        updatedAt: '2026-12-04T11:58:49.899235+00:00',
      },
    ],
    vapidKeys: null,
    adminPushSubscriptions: [],
    customerPushSubscriptions: [],
    supportMessages: [],
  };
}

function normalizePaymentMethods(
  rawList: unknown,
  fallbackSeed: PaymentMethodRecord[]
): PaymentMethodRecord[] {
  const byMethod = new Map<PaymentMethodRecord['method'], Partial<PaymentMethodRecord>>();
  if (Array.isArray(rawList)) {
    for (const entry of rawList) {
      if (
        entry &&
        typeof entry === 'object' &&
        (entry.method === 'baridimob' || entry.method === 'ccp' || entry.method === 'binance')
      ) {
        byMethod.set(entry.method, entry as Partial<PaymentMethodRecord>);
      }
    }
  }
  return fallbackSeed.map((seedItem) => {
    const existing = byMethod.get(seedItem.method);
    const merged: PaymentMethodRecord = {
      method: seedItem.method,
      accountDetails:
        typeof existing?.accountDetails === 'string'
          ? existing.accountDetails
          : seedItem.accountDetails,
      instructions:
        typeof existing?.instructions === 'string'
          ? existing.instructions
          : seedItem.instructions,
      editable: true,
      updatedAt:
        typeof existing?.updatedAt === 'string' && existing.updatedAt
          ? existing.updatedAt
          : seedItem.updatedAt,
    };
    if (seedItem.method === 'ccp') {
      merged.firstName =
        typeof existing?.firstName === 'string' ? existing.firstName : seedItem.firstName ?? '';
      merged.lastName =
        typeof existing?.lastName === 'string' ? existing.lastName : seedItem.lastName ?? '';
    }
    return merged;
  });
}

function normalizeSectionTimestamps(
  raw: Partial<SectionTimestamps> | undefined,
  fallbackMs: number
): SectionTimestamps {
  const safeNum = (val: unknown) =>
    typeof val === 'number' && Number.isFinite(val) && val >= 0 ? Math.round(val) : fallbackMs;
  return {
    settings: safeNum(raw?.settings),
    content: safeNum(raw?.content),
    games: safeNum(raw?.games),
    banners: safeNum(raw?.banners),
    offers: safeNum(raw?.offers),
    paymentMethods: safeNum(raw?.paymentMethods),
    reviews: safeNum(raw?.reviews),
  };
}

function normalizeDeletedGameSlugs(raw: unknown): string[] {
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

function loadDatabase(): PersistedDatabase {
  const seed = defaultSeedDatabase();
  if (!fs.existsSync(DB_FILE)) {
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedDatabase>;
    const legacyCatalogMs =
      typeof parsed.catalogUpdatedAtMs === 'number' && Number.isFinite(parsed.catalogUpdatedAtMs)
        ? Math.max(0, Math.round(parsed.catalogUpdatedAtMs))
        : 0;
    const loadedSectionTimestamps = normalizeSectionTimestamps(
      parsed.sectionTimestamps,
      legacyCatalogMs
    );
    const loadedDeletedGameSlugs = normalizeDeletedGameSlugs(parsed.deletedGameSlugs);
    const deletedSet = new Set(loadedDeletedGameSlugs);
    const rawGames =
      Array.isArray(parsed.games) && parsed.games.length > 0 ? parsed.games : seed.games;
    return {
      catalogUpdatedAtMs: legacyCatalogMs,
      sectionTimestamps: loadedSectionTimestamps,
      deletedGameSlugs: loadedDeletedGameSlugs,
      games: repairCatalogGames(rawGames.filter((g) => g && !deletedSet.has(g.slug))),
      offers: Array.isArray(parsed.offers) ? parsed.offers : seed.offers,
      banners: Array.isArray(parsed.banners) ? parsed.banners : seed.banners,
      contentOverrides:
        parsed.contentOverrides && typeof parsed.contentOverrides === 'object'
          ? { ...seed.contentOverrides, ...parsed.contentOverrides }
          : seed.contentOverrides,
      settings: parsed.settings
        ? {
            ...seed.settings,
            ...parsed.settings,
            contactEmail: normalizeContactEmail(parsed.settings.contactEmail),
            siteImages: {
              ...seed.settings.siteImages,
              ...(parsed.settings.siteImages || {}),
            },
            intro: {
              ...seed.settings.intro,
              ...(parsed.settings.intro || {}),
            },
          }
        : seed.settings,
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : seed.reviews,
      orders: Array.isArray(parsed.orders) ? parsed.orders : seed.orders,
      adminNotifications: Array.isArray(parsed.adminNotifications)
        ? parsed.adminNotifications
        : [],
      customerNotifications: Array.isArray(parsed.customerNotifications)
        ? parsed.customerNotifications
        : [],
      paymentMethods: normalizePaymentMethods(parsed.paymentMethods, seed.paymentMethods),
      vapidKeys:
        parsed.vapidKeys &&
        typeof parsed.vapidKeys.publicKey === 'string' &&
        typeof parsed.vapidKeys.privateKey === 'string'
          ? parsed.vapidKeys
          : null,
      adminPushSubscriptions: Array.isArray(parsed.adminPushSubscriptions)
        ? parsed.adminPushSubscriptions
        : [],
      customerPushSubscriptions: Array.isArray(parsed.customerPushSubscriptions)
        ? parsed.customerPushSubscriptions
        : [],
      supportMessages: Array.isArray(parsed.supportMessages) ? parsed.supportMessages : [],
    };
  } catch (err) {
    console.error('Failed to read persisted database, initializing seed:', err);
    return seed;
  }
}

const initialDb = loadDatabase();
let catalogUpdatedAtMs = initialDb.catalogUpdatedAtMs;
let sectionTimestamps: SectionTimestamps = initialDb.sectionTimestamps;
let deletedGameSlugs: string[] = initialDb.deletedGameSlugs;
let catalogGames: GameItem[] = initialDb.games;
let catalogOffers: StoreOffer[] = initialDb.offers;
let catalogBanners: StoreBanner[] = initialDb.banners;
let contentOverrides: Record<string, { en: string; ar: string; visible: boolean }> =
  initialDb.contentOverrides;
let storeSettings: StoreSettingsRecord = initialDb.settings;
let reviews: ReviewRecord[] = initialDb.reviews;
const orders = new Map<string, OrderRecord>(initialDb.orders.map((o) => [o.reference, o]));
let adminNotifications: AdminNotificationRecord[] = initialDb.adminNotifications;
let customerNotifications: CustomerNotificationRecord[] = initialDb.customerNotifications;
let paymentMethods: PaymentMethodRecord[] = initialDb.paymentMethods;
let adminPushSubscriptions: PushSubscriptionRecord[] = initialDb.adminPushSubscriptions;
let customerPushSubscriptions: PushSubscriptionRecord[] = initialDb.customerPushSubscriptions;
let supportMessages: SupportMessageRecord[] = initialDb.supportMessages;

function maxSectionTimestamp(): number {
  return Math.max(
    catalogUpdatedAtMs,
    sectionTimestamps.settings,
    sectionTimestamps.content,
    sectionTimestamps.games,
    sectionTimestamps.banners,
    sectionTimestamps.offers,
    sectionTimestamps.paymentMethods,
    sectionTimestamps.reviews
  );
}

function bumpSectionTimestamp(section: keyof SectionTimestamps): number {
  const next = Math.max(Date.now(), sectionTimestamps[section] + 1, catalogUpdatedAtMs + 1);
  sectionTimestamps[section] = next;
  catalogUpdatedAtMs = Math.max(catalogUpdatedAtMs, next);
  return next;
}

const envVapidPublic = process.env.VAPID_PUBLIC_KEY?.trim() || '';
const envVapidPrivate = process.env.VAPID_PRIVATE_KEY?.trim() || '';
const vapidSubject = process.env.VAPID_SUBJECT?.trim() || 'mailto:celestia.crystals00@gmail.com';

function initValidVapidKeys(): { publicKey: string; privateKey: string } {
  const candidates: Array<{ publicKey: string; privateKey: string } | null> = [
    envVapidPublic && envVapidPrivate
      ? { publicKey: envVapidPublic, privateKey: envVapidPrivate }
      : null,
    initialDb.vapidKeys ?? null,
  ];

  for (const candidate of candidates) {
    if (!candidate?.publicKey || !candidate?.privateKey) continue;
    try {
      webpush.setVapidDetails(vapidSubject, candidate.publicKey, candidate.privateKey);
      return candidate;
    } catch (err) {
      console.warn('Ignoring invalid VAPID key pair, trying fallback:', err instanceof Error ? err.message : err);
    }
  }

  const generated = webpush.generateVAPIDKeys();
  try {
    webpush.setVapidDetails(vapidSubject, generated.publicKey, generated.privateKey);
  } catch (err) {
    console.warn('Failed to configure generated VAPID keys:', err);
  }
  return generated;
}

const vapidKeys = initValidVapidKeys();

function saveDb(throwOnError = false): boolean {
  const payload: PersistedDatabase = {
    catalogUpdatedAtMs: maxSectionTimestamp(),
    sectionTimestamps: { ...sectionTimestamps },
    deletedGameSlugs: deletedGameSlugs.slice(0, 100),
    games: catalogGames,
    offers: catalogOffers,
    banners: catalogBanners,
    contentOverrides,
    settings: storeSettings,
    reviews,
    orders: Array.from(orders.values()),
    adminNotifications: adminNotifications.slice(0, 200),
    customerNotifications: customerNotifications.slice(0, 300),
    paymentMethods,
    vapidKeys,
    adminPushSubscriptions,
    customerPushSubscriptions,
    supportMessages: supportMessages.slice(0, 500),
  };
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpFile = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
    const serialized = JSON.stringify(payload, null, 2);
    fs.writeFileSync(tmpFile, serialized, 'utf8');
    fs.renameSync(tmpFile, DB_FILE);
    return true;
  } catch (err) {
    console.error('Failed to persist database:', err);
    if (throwOnError) {
      throw err;
    }
    return false;
  }
}

// Ensure VAPID keys persist immediately on first boot
if (!fs.existsSync(DB_FILE)) {
  saveDb(false);
}

function sanitizeImageUrl(url: unknown, fallback = ''): string {
  if (typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/media/')) {
    return trimmed.replace(/[?#].*$/, '');
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    // invalid URL
  }
  return fallback;
}

function recordAdminActivity(actionKey: string, detailEn: string, detailAr: string): void {
  adminNotifications.unshift({
    id: crypto.randomUUID(),
    type: 'system',
    title: `Website updated · ${actionKey}`,
    titleAr: `تحديث الموقع · ${actionKey}`,
    body: detailEn,
    bodyAr: detailAr,
    orderReference: null,
    read: false,
    createdAt: new Date().toISOString(),
  });
  saveDb(true);
}

async function sendWebPushBatch(
  subscriptions: PushSubscriptionRecord[],
  payload: { title: string; body: string; url: string; tag?: string }
): Promise<{
  sent: number;
  failed: number;
  removedExpired: number;
  results: Array<{ endpointHost: string; ok: boolean; statusCode?: number; error?: string }>;
}> {
  if (subscriptions.length === 0) {
    return { sent: 0, failed: 0, removedExpired: 0, results: [] };
  }

  const expiredEndpoints = new Set<string>();
  const results: Array<{ endpointHost: string; ok: boolean; statusCode?: number; error?: string }> = [];
  let sent = 0;
  let failed = 0;

  await Promise.all(
    subscriptions.map(async (sub) => {
      let host = 'push-endpoint';
      try {
        host = new URL(sub.endpoint).host;
      } catch {
        // ignore
      }
      try {
        const res = await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: sub.keys,
          },
          JSON.stringify(payload),
          { TTL: 86400 }
        );
        sent += 1;
        results.push({ endpointHost: host, ok: true, statusCode: res.statusCode });
      } catch (err: unknown) {
        const statusCode =
          typeof err === 'object' && err !== null && 'statusCode' in err
            ? Number((err as { statusCode?: number }).statusCode)
            : undefined;
        const message = err instanceof Error ? err.message : 'Push delivery failed';
        if (statusCode === 404 || statusCode === 410) {
          expiredEndpoints.add(sub.endpoint);
        }
        failed += 1;
        results.push({ endpointHost: host, ok: false, statusCode, error: message });
      }
    })
  );

  if (expiredEndpoints.size > 0) {
    adminPushSubscriptions = adminPushSubscriptions.filter(
      (s) => !expiredEndpoints.has(s.endpoint)
    );
    customerPushSubscriptions = customerPushSubscriptions.filter(
      (s) => !expiredEndpoints.has(s.endpoint)
    );
    saveDb();
  }

  return { sent, failed, removedExpired: expiredEndpoints.size, results };
}

function buildCustomerNotificationCopy(
  order: OrderRecord,
  status: OrderRecord['status'],
  rejectionReason: string | null
): {
  title: string;
  titleAr: string;
  body: string;
  bodyAr: string;
} {
  if (status === 'accepted') {
    return {
      title: `Order ${order.reference} Accepted`,
      titleAr: `تم قبول الطلب ${order.reference}`,
      body: 'Your top-up request has been accepted and queued for fulfillment.',
      bodyAr: 'تم قبول طلب الشحن الخاص بك وجارٍ تجهيزه للتنفيذ.',
    };
  }
  if (status === 'processing') {
    return {
      title: `Order ${order.reference} In Progress`,
      titleAr: `الطلب ${order.reference} قيد المعالجة`,
      body: 'Your top-up is currently being processed by Celestia.',
      bodyAr: 'جاري تنفيذ عملية الشحن لطلبك حاليًا.',
    };
  }
  if (status === 'completed') {
    return {
      title: `Order ${order.reference} Completed`,
      titleAr: `تم إكمال الطلب ${order.reference}`,
      body: 'Your game top-up has been completed. Thank you for choosing Celestia!',
      bodyAr: 'تم إكمال شحن لعبتك بنجاح. شكرًا لاختيارك متجر سيليستيا!',
    };
  }
  if (status === 'rejected') {
    return {
      title: `Order ${order.reference} Rejected`,
      titleAr: `تم رفض الطلب ${order.reference}`,
      body: rejectionReason
        ? `Reason: ${rejectionReason}`
        : 'Your order could not be approved. Please check your order details or contact Celestia.',
      bodyAr: rejectionReason
        ? `السبب: ${rejectionReason}`
        : 'تعذر قبول طلبك. يرجى مراجعة تفاصيل الطلب أو التواصل مع سيليستيا.',
    };
  }
  return {
    title: `Order ${order.reference} Pending`,
    titleAr: `الطلب ${order.reference} قيد الانتظار`,
    body: 'Your order is pending administrator review.',
    bodyAr: 'طلبك في انتظار مراجعة الإدارة.',
  };
}

function verifyOrderToken(order: OrderRecord | undefined, token: string): boolean {
  if (!order || !token) return false;
  const a = Buffer.from(token);
  const b = Buffer.from(order.trackingToken);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function verifySupportToken(ticket: SupportMessageRecord | undefined, token: string): boolean {
  if (!ticket || !token) return false;
  const a = Buffer.from(token);
  const b = Buffer.from(ticket.trackingToken);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function sanitizeSupportTicketForAdmin(ticket: SupportMessageRecord) {
  const { trackingToken: _hidden, ...rest } = ticket;
  return {
    ...rest,
    attachments: (rest.attachments || []).map(({ storageName: _hiddenPath, ...att }) => att),
  };
}

function sanitizeSupportTicketForCustomer(ticket: SupportMessageRecord) {
  return {
    id: ticket.id,
    reference: ticket.reference,
    customerName: ticket.customerName,
    customerLanguage: ticket.customerLanguage,
    category: ticket.category,
    subject: ticket.subject,
    orderReference: ticket.orderReference,
    message: ticket.message,
    status: ticket.status,
    attachments: (ticket.attachments || []).map((a) => ({
      id: a.id,
      fileName: a.fileName,
      mimeType: a.mimeType,
      sizeBytes: a.sizeBytes,
    })),
    replies: (ticket.replies || []).map((r) => ({
      id: r.id,
      sender: r.sender,
      senderName: r.senderName,
      body: r.body,
      createdAt: r.createdAt,
    })),
    customerUnreadReplies: ticket.customerUnreadReplies || 0,
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
  };
}

const SUPPORT_CATEGORY_LABELS: Record<SupportCategory, { en: string; ar: string }> = {
  bug: { en: 'Website Error / Bug', ar: 'خطأ أو عطل في الموقع' },
  payment: { en: 'Payment Problem', ar: 'مشكلة في الدفع' },
  order: { en: 'Order Issue', ar: 'مشكلة في طلب' },
  technical: { en: 'Technical Difficulty', ar: 'صعوبة تقنية' },
  general: { en: 'General Inquiry', ar: 'استفسار عام' },
};

function isValidEmailAddress(email: string): boolean {
  return email.length >= 5 && email.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// External outbound email (SMTP/Resend) is intentionally disabled so the store runs
// without requiring mail server secrets. Replies save in-app, notify customers via
// the notification bell & push notifications, and admins can still open their own
// mail app directly from any ticket via mailto:.
function getSupportEmailConfigStatus(): { configured: boolean; provider: 'resend' | 'smtp' | null } {
  return { configured: false, provider: null };
}

async function sendSupportReplyEmail(
  _ticket: SupportMessageRecord,
  _replyBody: string
): Promise<{
  emailStatus: 'sent' | 'not_configured' | 'failed';
  emailProvider: 'smtp' | 'resend' | null;
  emailError: string | null;
}> {
  return {
    emailStatus: 'not_configured',
    emailProvider: null,
    emailError: null,
  };
}

// Admin authentication via Firebase Google ID token restricted strictly to ADMIN_EMAIL
const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf8'));
if (!firebaseConfig?.projectId || firebaseConfig.projectId === 'remixed-project-id') {
  throw new Error('Firebase project configuration is missing or contains placeholder values.');
}
const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAdminAuth(adminApp);

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'celestia.crystals00@gmail.com').trim().toLowerCase();
const ADMIN_NAME = 'Celestia Crystals';

function getAdminProfile(email = ADMIN_EMAIL, name = ADMIN_NAME) {
  return {
    name,
    email,
    verified: true,
  };
}

async function verifyFirebaseAdmin(req: Request): Promise<
  | { ok: true; admin: { name: string; email: string; verified: boolean } }
  | { ok: false; status: 401 | 403; error: string }
> {
  const authHeader = req.header('Authorization') ?? '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return { ok: false, status: 401, error: 'Administrator Google sign-in required.' };
  }
  try {
    const decoded = await adminAuth.verifyIdToken(match[1]);
    const email = typeof decoded.email === 'string' ? decoded.email.trim().toLowerCase() : '';
    if (!decoded.email_verified || email !== ADMIN_EMAIL) {
      return {
        ok: false,
        status: 403,
        error: 'Only the authorized administrator Google account can access this site.',
      };
    }
    return {
      ok: true,
      admin: getAdminProfile(
        email,
        typeof decoded.name === 'string' && decoded.name.trim() ? decoded.name.trim() : ADMIN_NAME
      ),
    };
  } catch {
    return { ok: false, status: 401, error: 'Invalid or expired Google session.' };
  }
}

async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  const check = await verifyFirebaseAdmin(req);
  if (!check.ok) {
    res.status(check.status).json({ error: check.error });
    return;
  }
  next();
}

// Ensure API JSON responses are never cached by browsers or intermediate proxies
app.use('/api', (_req, res, next) => {
  res.set({
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    Pragma: 'no-cache',
    Expires: '0',
    'Surrogate-Control': 'no-store',
  });
  next();
});

// Serve uploaded and bundled media in BOTH dev & prod before Vite/dist catch-all
app.use('/media/uploads', express.static(PERSISTENT_UPLOADS_DIR, { maxAge: '365d', immutable: true }));
app.use('/media/uploads', express.static(PUBLIC_MEDIA_UPLOADS_DIR, { maxAge: '365d', immutable: true }));
for (const gamesDir of [PUBLIC_MEDIA_GAMES_DIR, DIST_MEDIA_GAMES_DIR]) {
  if (fs.existsSync(gamesDir)) {
    app.use(
      '/media/games',
      express.static(gamesDir, {
        maxAge: 0,
        setHeaders: (res) => {
          res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
        },
      })
    );
  }
}
for (const pkgsDir of [PUBLIC_MEDIA_PKGS_DIR, DIST_MEDIA_PKGS_DIR]) {
  if (fs.existsSync(pkgsDir)) {
    app.use(
      '/media/pkgs',
      express.static(pkgsDir, {
        maxAge: 0,
        setHeaders: (res) => {
          res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
        },
      })
    );
  }
}
// Never fall through to SPA index.html for missing media files
app.use('/media', (_req, res) => {
  res.status(404).set('Cache-Control', 'no-store').type('text/plain').send('Media not found');
});

// Public endpoints
app.get('/api/catalog', (_req, res) => {
  res.set('X-Catalog-Updated-At', String(catalogUpdatedAtMs));
  res.json({
    updatedAtMs: catalogUpdatedAtMs,
    sectionTimestamps,
    deletedGameSlugs,
    games: catalogGames,
    offers: catalogOffers,
    banners: catalogBanners,
    contentOverrides,
    settings: storeSettings,
  });
});

app.get('/api/order-payment-methods', (_req, res) => {
  res.json({
    updatedAtMs: sectionTimestamps.paymentMethods,
    methods: paymentMethods,
  });
});

app.get('/api/push/vapid-public-key', (_req, res) => {
  res.json({ publicKey: vapidKeys.publicKey });
});

function sanitizeReviewPhotosForPublic(photos?: ReviewPhoto[]): Array<{ id: string; url: string }> {
  if (!Array.isArray(photos)) return [];
  return photos
    .filter((p) => p && typeof p.id === 'string' && typeof p.url === 'string' && p.approved !== false)
    .slice(0, 5)
    .map(({ id, url }) => ({ id, url }));
}

app.get('/api/reviews', (_req, res) => {
  const approved = reviews
    .filter((r) => r.status === 'approved')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const avg =
    approved.length > 0
      ? approved.reduce((sum, r) => sum + r.rating, 0) / approved.length
      : 0;
  res.json({
    updatedAtMs: sectionTimestamps.reviews,
    averageRating: avg,
    totalApproved: approved.length,
    reviews: approved.map(({ id, rating, comment, name, createdAt, photos }) => ({
      id,
      rating,
      comment,
      name,
      createdAt,
      photos: sanitizeReviewPhotosForPublic(photos),
    })),
  });
});

app.post('/api/reviews', (req, res) => {
  const { rating, comment, name, orderReference, images } = req.body ?? {};
  const numericRating = Number(rating);
  if (
    !Number.isInteger(numericRating) ||
    numericRating < 1 ||
    numericRating > 5 ||
    typeof comment !== 'string' ||
    comment.trim().length < 2 ||
    comment.trim().length > 1000
  ) {
    res.status(400).json({ error: 'Invalid rating or comment.' });
    return;
  }

  const savedPhotos: ReviewPhoto[] = [];
  const writtenFiles: string[] = [];
  const REVIEW_MIME_EXT: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
  };

  if (Array.isArray(images) && images.length > 0) {
    if (images.length > 5) {
      res.status(400).json({ error: 'You can attach up to 5 photos per review.' });
      return;
    }
    try {
      fs.mkdirSync(PERSISTENT_UPLOADS_DIR, { recursive: true });
      for (const rawImg of images) {
        const mimeType =
          typeof rawImg?.mimeType === 'string' ? rawImg.mimeType.trim().toLowerCase() : '';
        const dataUrl = typeof rawImg?.dataUrl === 'string' ? rawImg.dataUrl.trim() : '';
        const ext = REVIEW_MIME_EXT[mimeType];
        if (!ext || !dataUrl.startsWith(`data:${mimeType};base64,`)) {
          throw new Error('Only JPG, PNG, WebP, or GIF photos are allowed.');
        }
        const b64 = dataUrl.slice(`data:${mimeType};base64,`.length);
        const buffer = Buffer.from(b64, 'base64');
        if (buffer.length === 0 || buffer.length > 900 * 1024) {
          throw new Error('Each photo must be under 900 KB after optimization.');
        }
        const fileId = crypto.randomUUID();
        const fileName = `review-${fileId}.${ext}`;
        const targetPath = path.resolve(PERSISTENT_UPLOADS_DIR, fileName);
        if (!targetPath.startsWith(PERSISTENT_UPLOADS_DIR + path.sep)) {
          throw new Error('Invalid upload path.');
        }
        fs.writeFileSync(targetPath, buffer);
        writtenFiles.push(targetPath);
        savedPhotos.push({
          id: fileId,
          url: `/media/uploads/${fileName}`,
          approved: true,
        });
      }
    } catch (err) {
      for (const fp of writtenFiles) {
        try {
          if (fs.existsSync(fp)) fs.unlinkSync(fp);
        } catch {
          // ignore cleanup failure
        }
      }
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Invalid review photo upload.',
      });
      return;
    }
  }

  const trimmedName = typeof name === 'string' && name.trim() ? name.trim().slice(0, 80) : null;
  const newReview: ReviewRecord = {
    id: crypto.randomUUID(),
    rating: numericRating,
    comment: comment.trim(),
    name: trimmedName,
    orderReference:
      typeof orderReference === 'string' && orderReference.trim()
        ? orderReference.trim().slice(0, 40)
        : null,
    status: 'pending',
    photos: savedPhotos,
    createdAt: new Date().toISOString(),
  };
  reviews.push(newReview);

  const photoNoteEn = savedPhotos.length > 0 ? ` (${savedPhotos.length} photo(s))` : '';
  const photoNoteAr = savedPhotos.length > 0 ? ` (${savedPhotos.length} صورة)` : '';

  adminNotifications.unshift({
    id: crypto.randomUUID(),
    type: 'review',
    title: 'New customer review awaiting moderation',
    titleAr: 'تقييم جديد بانتظار المراجعة',
    body: `${numericRating}★${photoNoteEn} — "${comment.trim().slice(0, 80)}"`,
    bodyAr: `${numericRating}★${photoNoteAr} — "${comment.trim().slice(0, 80)}"`,
    orderReference: null,
    read: false,
    createdAt: new Date().toISOString(),
  });
  try {
    saveDb(true);
  } catch {
    const idx = reviews.findIndex((r) => r.id === newReview.id);
    if (idx !== -1) reviews.splice(idx, 1);
    for (const fp of writtenFiles) {
      try {
        if (fs.existsSync(fp)) fs.unlinkSync(fp);
      } catch {
        // ignore cleanup failure
      }
    }
    res.status(500).json({ error: 'Failed to save your review. Please try again.' });
    return;
  }

  void sendWebPushBatch(adminPushSubscriptions, {
    title: 'New Celestia Customer Review',
    body: `${numericRating}★${photoNoteEn} — ${comment.trim().slice(0, 90)}`,
    url: '/admin/reviews',
    tag: 'celestia-new-review',
  });

  res.status(201).json({ status: 'pending', photosCount: savedPhotos.length });
});

app.post('/api/orders', (req, res) => {
  const body = req.body ?? {};
  if (!body.customerName || !Array.isArray(body.items) || body.items.length === 0) {
    res.status(400).json({ error: 'Invalid order payload.' });
    return;
  }

  const now = new Date().toISOString();
  const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
  const reference = `CEL-${suffix}`;
  const trackingToken = crypto.randomBytes(24).toString('hex');
  const orderCurrency: 'DZD' | 'USD' = body.currency === 'USD' ? 'USD' : 'DZD';
  const rate = storeSettings.usdToDzdRate > 0 ? storeSettings.usdToDzdRate : 250;
  const toUsd = (dzd: number | null) =>
    dzd === null ? null : Math.round((dzd / rate) * 100) / 100;

  const serverSecretRe =
    /password|passwd|passcode|mot de passe|secret\s*code|otp|2fa\s*code|recovery\s*code|backup\s*code|token|كلمة (?:ال)?(?:مرور|سر)|رمز التحقق|رمز الأمان|رمز الاسترداد/iu;
  const noteRaw = body.note ? String(body.note).trim().slice(0, 1000) : '';
  if (serverSecretRe.test(noteRaw)) {
    res.status(400).json({ error: 'Never share passwords or security codes in your order.' });
    return;
  }

  const items: OrderItemRecord[] = [];
  for (const raw of body.items.slice(0, 50)) {
    const it = raw ?? {};
    const gameSlug = String(it.gameSlug ?? '').trim().slice(0, 100);
    const playerId = String(it.playerId ?? '').trim().slice(0, 80);
    const serverRaw =
      typeof it.server === 'string' && it.server.trim() ? it.server.trim().slice(0, 80) : '';
    const accountEmailRaw =
      typeof it.accountEmail === 'string' ? it.accountEmail.trim().slice(0, 120) : '';
    const isHeartopia = gameSlug === 'heartopia';

    if (!gameSlug || !playerId) {
      res.status(400).json({ error: 'Missing required game account identifier.' });
      return;
    }
    if (isHeartopia) {
      if (!serverRaw) {
        res.status(400).json({ error: 'Server is required for Heartopia orders.' });
        return;
      }
      if (!isValidEmailAddress(accountEmailRaw)) {
        res.status(400).json({ error: 'A valid Account Email is required for Heartopia orders.' });
        return;
      }
    }
    if (
      serverSecretRe.test(playerId) ||
      serverSecretRe.test(serverRaw) ||
      serverSecretRe.test(accountEmailRaw)
    ) {
      res.status(400).json({
        error: 'Never share your password or verification codes through this website.',
      });
      return;
    }

    const unitDzd = typeof it.unitDzd === 'number' && Number.isFinite(it.unitDzd) ? it.unitDzd : null;
    const lineTotalDzd =
      typeof it.lineTotalDzd === 'number' && Number.isFinite(it.lineTotalDzd) ? it.lineTotalDzd : null;

    items.push({
      gameSlug,
      gameName: String(it.gameName ?? gameSlug).trim().slice(0, 120),
      gameNameAr: typeof it.gameNameAr === 'string' ? it.gameNameAr.trim().slice(0, 120) : undefined,
      itemLabel: String(it.itemLabel ?? '').trim().slice(0, 160),
      itemLabelAr: typeof it.itemLabelAr === 'string' ? it.itemLabelAr.trim().slice(0, 160) : undefined,
      quantity: Math.min(99, Math.max(1, Math.round(Number(it.quantity) || 1))),
      playerId,
      accountEmail: isHeartopia ? accountEmailRaw : accountEmailRaw || null,
      server: serverRaw || null,
      platform: typeof it.platform === 'string' && it.platform.trim() ? it.platform.trim().slice(0, 80) : null,
      unitDzd,
      lineTotalDzd,
      unitUsd: toUsd(unitDzd),
      lineTotalUsd: toUsd(lineTotalDzd),
    });
  }

  const knownSubtotalDzd = Number(body.knownSubtotalDzd) || 0;
  const requestedTotalDzd =
    typeof body.requestedTotalDzd === 'number' ? body.requestedTotalDzd : null;

  const record: OrderRecord = {
    id: crypto.randomUUID(),
    reference,
    trackingToken,
    customerName: String(body.customerName).trim().slice(0, 80),
    customerPhone: String(body.customerPhone ?? '').trim().slice(0, 30),
    customerEmail: body.customerEmail ? String(body.customerEmail).trim().slice(0, 120) : null,
    customerLanguage: body.customerLanguage === 'ar' ? 'ar' : 'en',
    currency: orderCurrency,
    exchangeRate: rate,
    items,
    knownSubtotalDzd,
    requestedTotalDzd,
    knownSubtotalUsd: Math.round((knownSubtotalDzd / rate) * 100) / 100,
    requestedTotalUsd: toUsd(requestedTotalDzd),
    unpricedCount: Number(body.unpricedCount) || 0,
    paymentMethod:
      body.paymentMethod === 'ccp' || body.paymentMethod === 'binance'
        ? body.paymentMethod
        : 'baridimob',
    paymentTime: String(body.paymentTime ?? '').slice(0, 10),
    hasPaymentProof: Boolean(body.paymentProofFileName),
    paymentProofFileName: body.paymentProofFileName
      ? String(body.paymentProofFileName).slice(0, 200)
      : null,
    note: noteRaw || null,
    rejectionReason: null,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
    statusHistory: [{ status: 'pending', changedAt: now }],
  };

  orders.set(reference, record);
  adminNotifications.unshift({
    id: crypto.randomUUID(),
    type: 'order',
    title: `New order ${reference}`,
    titleAr: `طلب جديد ${reference}`,
    body: `${record.customerName} · ${record.items.length} item(s) · ${record.paymentMethod.toUpperCase()}`,
    bodyAr: `${record.customerName} · ${record.items.length} عنصر · ${record.paymentMethod.toUpperCase()}`,
    orderReference: record.reference,
    read: false,
    createdAt: now,
  });
  saveDb();

  void sendWebPushBatch(adminPushSubscriptions, {
    title: `New Order · ${record.reference}`,
    body: `${record.customerName} ordered ${record.items.length} item(s). Tap to review.`,
    url: '/admin/orders',
    tag: `celestia-order-${record.reference}`,
  });

  res.status(201).json({
    reference: record.reference,
    trackingToken: record.trackingToken,
    trackingPath: `/order-status/${encodeURIComponent(record.reference)}#${encodeURIComponent(
      record.trackingToken
    )}`,
  });
});

app.get('/api/orders/:reference/status', (req, res) => {
  const reference = req.params.reference;
  const order = orders.get(reference);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  const token = req.header('X-Order-Access-Token') ?? '';
  if (!verifyOrderToken(order, token)) {
    res.status(403).json({ error: 'Invalid or missing tracking token.' });
    return;
  }
  const { trackingToken: _hidden, ...publicOrder } = order;
  res.json(publicOrder);
});

// Synchronized Customer Notifications & Push Subscription
app.post('/api/customer/notifications', (req, res) => {
  const rawOrders = Array.isArray(req.body?.orders) ? req.body.orders : [];
  const rawTickets = Array.isArray(req.body?.tickets) ? req.body.tickets : [];

  const authorizedRefs = new Set<string>();
  const matchedOrders: Array<{ order: OrderRecord; token: string }> = [];

  for (const entry of rawOrders.slice(0, 30)) {
    if (
      entry &&
      typeof entry.reference === 'string' &&
      typeof entry.token === 'string'
    ) {
      const order = orders.get(entry.reference);
      if (verifyOrderToken(order, entry.token) && order) {
        authorizedRefs.add(order.reference);
        matchedOrders.push({ order, token: entry.token });
      }
    }
  }

  const authorizedTicketIds = new Set<string>();
  const matchedTickets: SupportMessageRecord[] = [];
  for (const entry of rawTickets.slice(0, 30)) {
    if (entry && typeof entry.id === 'string' && typeof entry.token === 'string') {
      const ticket = supportMessages.find((m) => m.id === entry.id);
      if (verifySupportToken(ticket, entry.token) && ticket && !authorizedTicketIds.has(ticket.id)) {
        authorizedTicketIds.add(ticket.id);
        matchedTickets.push(ticket);
      }
    }
  }

  // Ensure every non-pending order has a corresponding customer notification synced with current status
  let createdMissing = false;
  for (const { order } of matchedOrders) {
    if (order.status !== 'pending') {
      const hasCurrentStatusNotif = customerNotifications.some(
        (n) => n.type !== 'support' && n.orderReference === order.reference && n.status === order.status
      );
      if (!hasCurrentStatusNotif) {
        const copy = buildCustomerNotificationCopy(order, order.status, order.rejectionReason);
        const latestChange =
          order.statusHistory[order.statusHistory.length - 1]?.changedAt || order.updatedAt;
        customerNotifications.unshift({
          id: crypto.randomUUID(),
          type: 'order',
          orderReference: order.reference,
          status: order.status,
          title: copy.title,
          titleAr: copy.titleAr,
          body: copy.body,
          bodyAr: copy.bodyAr,
          rejectionReason: order.rejectionReason,
          read: false,
          createdAt: latestChange,
        });
        createdMissing = true;
      }
    }
  }

  // Ensure existing unread admin support replies also appear in the customer's notification bell
  for (const ticket of matchedTickets) {
    if (ticket.customerUnreadReplies > 0) {
      const adminReplies = ticket.replies.filter((r) => r.sender === 'admin');
      const latestReply = adminReplies[adminReplies.length - 1];
      if (latestReply) {
        const hasUnreadSupportNotif = customerNotifications.some(
          (n) => n.type === 'support' && n.supportTicketId === ticket.id && !n.read
        );
        if (!hasUnreadSupportNotif) {
          customerNotifications.unshift({
            id: crypto.randomUUID(),
            type: 'support',
            orderReference: '',
            supportTicketId: ticket.id,
            supportReference: ticket.reference,
            supportStatus: ticket.status,
            status: 'pending',
            title: 'You have received a new reply from Celestia Support.',
            titleAr: 'لقد تلقيت رداً جديداً من دعم سيليستيا.',
            body: `Regarding "${ticket.subject}" (${ticket.reference}): ${latestReply.body.slice(0, 120)}`,
            bodyAr: `بخصوص «${ticket.subject}» (${ticket.reference}): ${latestReply.body.slice(0, 120)}`,
            read: false,
            createdAt: latestReply.createdAt,
          });
          createdMissing = true;
        }
      }
    }
  }
  if (createdMissing) saveDb();

  const tokenByRef = new Map(matchedOrders.map((m) => [m.order.reference, m.token]));
  const items = customerNotifications
    .filter((n) =>
      n.type === 'support'
        ? Boolean(n.supportTicketId && authorizedTicketIds.has(n.supportTicketId))
        : authorizedRefs.has(n.orderReference)
    )
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((n) => {
      if (n.type === 'support') {
        const linkedTicket = supportMessages.find((m) => m.id === n.supportTicketId);
        return {
          ...n,
          type: 'support' as const,
          trackingToken: '',
          orderStatus: 'pending' as const,
          supportStatus: linkedTicket?.status ?? n.supportStatus ?? 'pending',
        };
      }
      return {
        ...n,
        type: 'order' as const,
        trackingToken: tokenByRef.get(n.orderReference) || '',
        orderStatus: orders.get(n.orderReference)?.status ?? n.status,
      };
    });

  const unreadCount = items.filter((n) => !n.read).length;
  res.json({ notifications: items, unreadCount });
});

app.post('/api/customer/notifications/read', (req, res) => {
  const { orders: rawOrders, tickets: rawTickets, notificationId } = req.body ?? {};
  const ordersList = Array.isArray(rawOrders) ? rawOrders : [];
  const ticketsList = Array.isArray(rawTickets) ? rawTickets : [];

  const authorizedRefs = new Set<string>();
  for (const entry of ordersList.slice(0, 30)) {
    if (entry && typeof entry.reference === 'string' && typeof entry.token === 'string') {
      const order = orders.get(entry.reference);
      if (verifyOrderToken(order, entry.token) && order) {
        authorizedRefs.add(order.reference);
      }
    }
  }

  const authorizedTicketIds = new Set<string>();
  for (const entry of ticketsList.slice(0, 30)) {
    if (entry && typeof entry.id === 'string' && typeof entry.token === 'string') {
      const ticket = supportMessages.find((m) => m.id === entry.id);
      if (verifySupportToken(ticket, entry.token) && ticket) {
        authorizedTicketIds.add(ticket.id);
      }
    }
  }

  let updated = false;
  const clearedTicketIds = new Set<string>();
  for (const n of customerNotifications) {
    const allowed =
      n.type === 'support'
        ? Boolean(n.supportTicketId && authorizedTicketIds.has(n.supportTicketId))
        : authorizedRefs.has(n.orderReference);
    if (!allowed) continue;
    if (!notificationId || n.id === notificationId) {
      if (!n.read) {
        n.read = true;
        updated = true;
      }
      if (n.type === 'support' && n.supportTicketId) {
        clearedTicketIds.add(n.supportTicketId);
      }
    }
  }

  for (const ticketId of clearedTicketIds) {
    const hasRemainingUnread = customerNotifications.some(
      (n) => n.type === 'support' && n.supportTicketId === ticketId && !n.read
    );
    if (!hasRemainingUnread) {
      const t = supportMessages.find((m) => m.id === ticketId);
      if (t && t.customerUnreadReplies > 0) {
        t.customerUnreadReplies = 0;
        updated = true;
      }
    }
  }
  if (updated) saveDb();

  const unreadCount = customerNotifications.filter((n) => {
    const allowed =
      n.type === 'support'
        ? Boolean(n.supportTicketId && authorizedTicketIds.has(n.supportTicketId))
        : authorizedRefs.has(n.orderReference);
    return allowed && !n.read;
  }).length;
  res.json({ ok: true, unreadCount });
});

app.post('/api/customer/push/subscribe', (req, res) => {
  const { subscription, orders: rawOrders } = req.body ?? {};
  if (
    !subscription ||
    typeof subscription.endpoint !== 'string' ||
    !subscription.keys ||
    typeof subscription.keys.p256dh !== 'string' ||
    typeof subscription.keys.auth !== 'string' ||
    !Array.isArray(rawOrders)
  ) {
    res.status(400).json({ error: 'Valid push subscription and saved order credentials required.' });
    return;
  }

  const authorizedRefs: string[] = [];
  for (const entry of rawOrders.slice(0, 30)) {
    if (entry && typeof entry.reference === 'string' && typeof entry.token === 'string') {
      const order = orders.get(entry.reference);
      if (verifyOrderToken(order, entry.token) && order) {
        authorizedRefs.push(order.reference);
      }
    }
  }

  if (authorizedRefs.length === 0) {
    res.status(403).json({ error: 'At least one valid saved order token is required.' });
    return;
  }

  const existing = customerPushSubscriptions.find((s) => s.endpoint === subscription.endpoint);
  if (existing) {
    existing.keys = {
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
    };
    existing.orderRefs = Array.from(new Set([...(existing.orderRefs || []), ...authorizedRefs]));
  } else {
    customerPushSubscriptions.push({
      endpoint: subscription.endpoint,
      keys: {
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
      },
      orderRefs: Array.from(new Set(authorizedRefs)),
      createdAt: new Date().toISOString(),
    });
  }
  saveDb();
  res.status(201).json({ ok: true, trackedOrders: authorizedRefs.length });
});

// Verify Google Sign-In belongs exclusively to the authorized administrator
app.post('/api/admin/verify-google', async (req, res) => {
  const check = await verifyFirebaseAdmin(req);
  if (!check.ok) {
    res.status(check.status).json({ error: check.error });
    return;
  }
  res.json({ ok: true, admin: check.admin });
});

// Hydrate ephemeral server from newer Firestore cloud snapshot independently per section
app.post('/api/admin/hydrate-from-cloud', requireAdmin, (req, res) => {
  const b = req.body ?? {};
  const fallbackCloudMs = Number(b.updatedAtMs) || 0;
  const parseMs = (val: unknown) => {
    const parsed = Number(val);
    return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 0;
  };

  const cloudSettingsMs = parseMs(b.settingsUpdatedAtMs);
  const cloudContentMs = parseMs(b.contentUpdatedAtMs);
  const cloudGamesMs = parseMs(b.maxGameMs) || parseMs(b.gamesUpdatedAtMs);
  const cloudBannersMs = parseMs(b.maxBannerMs) || parseMs(b.bannersUpdatedAtMs);
  const cloudOffersMs = parseMs(b.maxOfferMs) || parseMs(b.offersUpdatedAtMs);
  const cloudPaymentMethodsMs =
    parseMs(b.maxPaymentMethodMs) || parseMs(b.paymentMethodsUpdatedAtMs);
  const cloudReviewsMs = parseMs(b.maxReviewMs) || parseMs(b.reviewsUpdatedAtMs);

  const hydratedSections: string[] = [];

  if (b.settings && typeof b.settings === 'object' && cloudSettingsMs > sectionTimestamps.settings) {
    const cs = b.settings as Partial<StoreSettingsRecord>;
    const rate = Number(cs.usdToDzdRate);
    storeSettings = {
      ...storeSettings,
      ...cs,
      contactEmail: normalizeContactEmail(cs.contactEmail ?? storeSettings.contactEmail),
      usdToDzdRate:
        Number.isFinite(rate) && rate >= 1 && rate <= 10000
          ? Math.round(rate * 100) / 100
          : storeSettings.usdToDzdRate,
      siteImages: { ...storeSettings.siteImages, ...(cs.siteImages || {}) },
      intro: { ...storeSettings.intro, ...(cs.intro || {}) },
    };
    sectionTimestamps.settings = cloudSettingsMs;
    hydratedSections.push('settings');
  }

  if (
    b.contentOverrides &&
    typeof b.contentOverrides === 'object' &&
    cloudContentMs > sectionTimestamps.content
  ) {
    contentOverrides = { ...contentOverrides, ...b.contentOverrides };
    sectionTimestamps.content = cloudContentMs;
    hydratedSections.push('content');
  }

  if (Array.isArray(b.deletedGameSlugs)) {
    const incomingDeleted = normalizeDeletedGameSlugs(b.deletedGameSlugs);
    if (cloudGamesMs >= sectionTimestamps.games && incomingDeleted.length > 0) {
      const mergedDeleted = normalizeDeletedGameSlugs([...deletedGameSlugs, ...incomingDeleted]);
      if (mergedDeleted.length !== deletedGameSlugs.length) {
        deletedGameSlugs = mergedDeleted;
        const delSet = new Set(deletedGameSlugs);
        catalogGames = catalogGames.filter((g) => !delSet.has(g.slug));
        hydratedSections.push('deletedGames');
      }
    }
  }

  if (cloudGamesMs > sectionTimestamps.games) {
    const cloudGameList = Array.isArray(b.games) ? (b.games as GameItem[]) : [];
    const incomingDeleted = normalizeDeletedGameSlugs(b.deletedGameSlugs);
    if (incomingDeleted.length > 0) {
      deletedGameSlugs = normalizeDeletedGameSlugs(incomingDeleted);
    }
    const delSet = new Set(deletedGameSlugs);
    if (cloudGameList.length > 0) {
      const mergedGames = new Map<string, GameItem>(
        catalogGames.filter((g) => !delSet.has(g.slug)).map((g) => [g.slug, g])
      );
      for (const cg of cloudGameList) {
        if (cg && typeof cg.slug === 'string' && !delSet.has(cg.slug)) {
          mergedGames.set(cg.slug, cg);
        }
      }
      catalogGames = Array.from(mergedGames.values()).sort(
        (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
      );
    } else if (delSet.size > 0) {
      catalogGames = catalogGames.filter((g) => !delSet.has(g.slug));
    }
    sectionTimestamps.games = cloudGamesMs;
    hydratedSections.push('games');
  }

  if (Array.isArray(b.offers) && cloudOffersMs > sectionTimestamps.offers) {
    catalogOffers = b.offers;
    sectionTimestamps.offers = cloudOffersMs;
    hydratedSections.push('offers');
  }

  if (Array.isArray(b.banners) && cloudBannersMs > sectionTimestamps.banners) {
    catalogBanners = b.banners;
    sectionTimestamps.banners = cloudBannersMs;
    hydratedSections.push('banners');
  }

  if (
    Array.isArray(b.paymentMethods) &&
    b.paymentMethods.length > 0 &&
    cloudPaymentMethodsMs > sectionTimestamps.paymentMethods
  ) {
    paymentMethods = normalizePaymentMethods(b.paymentMethods, defaultSeedDatabase().paymentMethods);
    sectionTimestamps.paymentMethods = cloudPaymentMethodsMs;
    hydratedSections.push('paymentMethods');
  }

  if (Array.isArray(b.reviews) && cloudReviewsMs > sectionTimestamps.reviews) {
    const validReviews = (b.reviews as ReviewRecord[])
      .filter(
        (r) =>
          r &&
          typeof r.id === 'string' &&
          typeof r.comment === 'string' &&
          (r.status === 'approved' || r.status === 'pending' || r.status === 'rejected')
      )
      .map((r) => ({
        ...r,
        photos: Array.isArray(r.photos)
          ? r.photos
              .filter((p) => p && typeof p.id === 'string' && typeof p.url === 'string')
              .slice(0, 5)
              .map((p) => ({
                id: p.id,
                url: p.url,
                approved: p.approved !== false,
              }))
          : [],
      }));
    if (b.reviewsAuthoritative === true) {
      reviews = validReviews;
    } else if (validReviews.length > 0) {
      const byId = new Map<string, ReviewRecord>(reviews.map((r) => [r.id, r]));
      for (const cr of validReviews) {
        byId.set(cr.id, cr);
      }
      reviews = Array.from(byId.values());
    }
    sectionTimestamps.reviews = cloudReviewsMs;
    hydratedSections.push('reviews');
  }

  if (hydratedSections.length === 0) {
    res.json({
      hydrated: false,
      hydratedSections: [],
      catalogUpdatedAtMs,
      sectionTimestamps,
      deletedGameSlugs,
    });
    return;
  }

  catalogUpdatedAtMs = Math.max(fallbackCloudMs, maxSectionTimestamp());
  try {
    saveDb(true);
  } catch (err) {
    console.error('Hydrate saveDb failed:', err);
    res.status(500).json({ error: 'Server failed to persist hydrated cloud data to disk.' });
    return;
  }
  res.set('X-Catalog-Updated-At', String(catalogUpdatedAtMs));
  res.json({
    hydrated: true,
    hydratedSections,
    catalogUpdatedAtMs,
    sectionTimestamps,
    deletedGameSlugs,
  });
});

// Restore uploaded binary files from cloud backup onto local persistent disk if absent
app.post('/api/admin/restore-media', requireAdmin, (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  fs.mkdirSync(PERSISTENT_UPLOADS_DIR, { recursive: true });
  let restored = 0;

  for (const item of items.slice(0, 50)) {
    const rawUrl = typeof item?.url === 'string' ? item.url.trim().replace(/[?#].*$/, '') : '';
    const rawName = typeof item?.name === 'string' ? path.basename(item.name.trim()) : '';
    const match = rawUrl.match(/^\/media\/uploads\/([a-zA-Z0-9._-]+)$/i);
    const fileName = match ? match[1] : rawName;
    if (!fileName || !/^[a-zA-Z0-9._-]+\.(png|jpe?g|webp|gif)$/i.test(fileName)) continue;

    const targetPath = path.resolve(PERSISTENT_UPLOADS_DIR, fileName);
    if (!targetPath.startsWith(PERSISTENT_UPLOADS_DIR + path.sep)) continue;
    if (fs.existsSync(targetPath)) continue;

    const dataUrl = typeof item?.dataUrl === 'string' ? item.dataUrl : '';
    const mimeMatch = dataUrl.match(/^data:([^;]+);base64,(.+)$/i);
    if (!mimeMatch) continue;
    const mime = mimeMatch[1].toLowerCase();
    if (!ALLOWED_UPLOAD_MIMES[mime]) continue;

    const buf = Buffer.from(mimeMatch[2].trim(), 'base64');
    if (buf.length === 0 || buf.length > 6 * 1024 * 1024) continue;
    if (!hasValidImageSignature(buf, mime)) continue;

    fs.writeFileSync(targetPath, buf);
    restored += 1;
  }

  res.json({ ok: true, restored });
});

// Protected admin endpoints
app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const allOrders = Array.from(orders.values())
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map(({ trackingToken: _hidden, ...o }) => o);
  const allReviews = [...reviews].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  res.json({
    admin: getAdminProfile(),
    updatedAtMs: catalogUpdatedAtMs,
    sectionTimestamps,
    deletedGameSlugs,
    orders: allOrders,
    reviews: allReviews,
    methods: paymentMethods,
    notifications: adminNotifications,
    games: catalogGames,
    offers: catalogOffers,
    banners: catalogBanners,
    contentOverrides,
    settings: storeSettings,
    supportMessages: supportMessages
      .slice()
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .map(sanitizeSupportTicketForAdmin),
    supportEmailConfig: getSupportEmailConfigStatus(),
  });
});

app.get('/api/admin/notifications/summary', requireAdmin, (_req, res) => {
  const unreadCount = adminNotifications.filter((n) => !n.read).length;
  const unreadSupportNotifs = adminNotifications.filter((n) => n.type === 'support' && !n.read).length;
  const unreadSupportCount = supportMessages.filter((m) => m.status === 'unread').length;
  res.json({
    unreadCount,
    unreadSupportNotifs,
    unreadSupportCount,
    totalCount: adminNotifications.length,
  });
});

app.patch('/api/admin/notifications/:id/read', requireAdmin, (req, res) => {
  const notif = adminNotifications.find((n) => n.id === req.params.id);
  if (!notif) {
    res.status(404).json({ error: 'Notification not found.' });
    return;
  }
  notif.read = true;
  saveDb();
  res.json({ ok: true, notification: notif });
});

app.post('/api/admin/notifications/read-all', requireAdmin, (_req, res) => {
  adminNotifications.forEach((n) => {
    n.read = true;
  });
  saveDb();
  res.json({ ok: true });
});

// Admin Web Push endpoints
app.get('/api/admin/push/status', requireAdmin, (_req, res) => {
  res.json({
    configured: true,
    publicKey: vapidKeys.publicKey,
    subscriptionCount: adminPushSubscriptions.length,
    subscriptions: adminPushSubscriptions.map((s) => {
      let host = 'unknown';
      try {
        host = new URL(s.endpoint).host;
      } catch {
        // ignore
      }
      return {
        endpointHost: host,
        endpointTail: s.endpoint.slice(-16),
        createdAt: s.createdAt,
        userAgent: s.userAgent || '',
      };
    }),
  });
});

app.post('/api/admin/push/subscribe', requireAdmin, (req, res) => {
  const { subscription, userAgent } = req.body ?? {};
  if (
    !subscription ||
    typeof subscription.endpoint !== 'string' ||
    !subscription.keys ||
    typeof subscription.keys.p256dh !== 'string' ||
    typeof subscription.keys.auth !== 'string'
  ) {
    res.status(400).json({ error: 'Invalid push subscription object.' });
    return;
  }

  const existing = adminPushSubscriptions.find((s) => s.endpoint === subscription.endpoint);
  if (existing) {
    existing.keys = {
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
    };
    if (typeof userAgent === 'string') existing.userAgent = userAgent.slice(0, 120);
  } else {
    adminPushSubscriptions.push({
      endpoint: subscription.endpoint,
      keys: {
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
      },
      createdAt: new Date().toISOString(),
      userAgent: typeof userAgent === 'string' ? userAgent.slice(0, 120) : '',
    });
  }
  saveDb();
  res.status(201).json({ ok: true, subscriptionCount: adminPushSubscriptions.length });
});

app.delete('/api/admin/push/subscribe', requireAdmin, (req, res) => {
  const endpoint = req.body?.endpoint;
  if (typeof endpoint !== 'string' || !endpoint) {
    res.status(400).json({ error: 'Subscription endpoint required.' });
    return;
  }
  adminPushSubscriptions = adminPushSubscriptions.filter((s) => s.endpoint !== endpoint);
  saveDb();
  res.json({ ok: true, subscriptionCount: adminPushSubscriptions.length });
});

app.post('/api/admin/push/test', requireAdmin, async (req, res) => {
  const lang = req.body?.lang === 'ar' ? 'ar' : 'en';
  const customTitle =
    typeof req.body?.title === 'string' && req.body.title.trim()
      ? req.body.title.trim().slice(0, 100)
      : lang === 'ar'
        ? 'اختبار إشعارات سيليستيا'
        : 'Celestia Push Test';
  const customBody =
    typeof req.body?.body === 'string' && req.body.body.trim()
      ? req.body.body.trim().slice(0, 200)
      : lang === 'ar'
        ? 'تم توصيل إشعار الويب الفعلي بنجاح إلى جهازك.'
        : 'Real Web Push delivery is working properly on this device.';

  const notifRecord: AdminNotificationRecord = {
    id: crypto.randomUUID(),
    type: 'system',
    title: customTitle,
    titleAr: customTitle,
    body: customBody,
    bodyAr: customBody,
    orderReference: null,
    read: false,
    createdAt: new Date().toISOString(),
  };
  adminNotifications.unshift(notifRecord);
  saveDb();

  if (adminPushSubscriptions.length === 0) {
    res.json({
      ok: false,
      reason: 'no_subscriptions',
      message:
        lang === 'ar'
          ? 'تم إنشاء إشعار تجريبي في لوحة الإدارة، لكن لا توجد أجهزة مفعّلة لإشعارات الويب بعد. اضغط على «تفعيل إشعارات الدفع» أولاً.'
          : 'In-app test notification saved, but no Web Push device subscription is registered yet. Click "Enable push notifications" on your device first.',
      sent: 0,
      failed: 0,
      totalSubscriptions: 0,
      notification: notifRecord,
      results: [],
    });
    return;
  }

  const batch = await sendWebPushBatch(adminPushSubscriptions, {
    title: customTitle,
    body: customBody,
    url: '/admin/notifications',
    tag: `celestia-test-${Date.now()}`,
  });

  res.json({
    ok: batch.sent > 0,
    reason: batch.sent > 0 ? 'delivered' : 'push_failed',
    sent: batch.sent,
    failed: batch.failed,
    removedExpired: batch.removedExpired,
    totalSubscriptions: adminPushSubscriptions.length,
    results: batch.results,
    notification: notifRecord,
  });
});

// =============================================================================
// Customer Support & Contact System (strictly private, token-verified for customers)
// =============================================================================

function resolveSafeSupportAttachmentPath(storageName: string): string | null {
  const safeName = path.basename(storageName);
  if (!safeName || safeName !== storageName || !/^[a-zA-Z0-9._-]+\.(png|jpe?g|webp|gif)$/i.test(safeName)) {
    return null;
  }
  const resolved = path.resolve(SUPPORT_UPLOADS_DIR, safeName);
  if (!resolved.startsWith(SUPPORT_UPLOADS_DIR + path.sep)) return null;
  return resolved;
}

app.post('/api/support', (req, res) => {
  const b = req.body ?? {};
  const customerName = typeof b.customerName === 'string' ? b.customerName.trim().slice(0, 80) : '';
  const customerEmail = typeof b.customerEmail === 'string' ? b.customerEmail.trim().toLowerCase().slice(0, 120) : '';
  const customerLanguage: 'en' | 'ar' = b.customerLanguage === 'ar' ? 'ar' : 'en';
  const rawCat = typeof b.category === 'string' ? b.category.trim() : 'general';
  const category: SupportCategory =
    rawCat === 'bug' || rawCat === 'payment' || rawCat === 'order' || rawCat === 'technical' || rawCat === 'general'
      ? rawCat
      : 'general';
  const subject = typeof b.subject === 'string' ? b.subject.trim().slice(0, 160) : '';
  const orderReference =
    typeof b.orderReference === 'string' && b.orderReference.trim()
      ? b.orderReference.trim().slice(0, 40)
      : null;
  const message = typeof b.message === 'string' ? b.message.trim().slice(0, 4000) : '';

  if (customerName.length < 2) {
    res.status(400).json({
      error: customerLanguage === 'ar' ? 'يرجى إدخال اسمك الكامل.' : 'Please enter your name.',
    });
    return;
  }
  if (!isValidEmailAddress(customerEmail)) {
    res.status(400).json({
      error:
        customerLanguage === 'ar'
          ? 'يرجى إدخال بريد إلكتروني صحيح لنتمكن من الرد عليك.'
          : 'Please enter a valid contact email address.',
    });
    return;
  }
  if (subject.length < 2) {
    res.status(400).json({
      error: customerLanguage === 'ar' ? 'يرجى كتابة عنوان مختصر للرسالة.' : 'Please add a short subject.',
    });
    return;
  }
  if (message.length < 5) {
    res.status(400).json({
      error:
        customerLanguage === 'ar'
          ? 'يرجى كتابة تفاصيل رسالتك (5 أحرف على الأقل).'
          : 'Please describe your issue or question (at least 5 characters).',
    });
    return;
  }

  const rawAttachments = Array.isArray(b.attachments) ? b.attachments.slice(0, 3) : [];
  const savedAttachments: SupportAttachmentRecord[] = [];
  fs.mkdirSync(SUPPORT_UPLOADS_DIR, { recursive: true });

  for (const item of rawAttachments) {
    if (!item || typeof item !== 'object') continue;
    const rawData = typeof item.dataUrl === 'string' ? item.dataUrl : '';
    const mimeMatch = rawData.match(/^data:([^;]+);base64,(.+)$/i);
    if (!mimeMatch) continue;
    const mime = mimeMatch[1].toLowerCase();
    const ext = ALLOWED_UPLOAD_MIMES[mime];
    if (!ext) {
      res.status(400).json({
        error:
          customerLanguage === 'ar'
            ? 'المرفقات يجب أن تكون صور PNG أو JPG أو WEBP أو GIF.'
            : 'Attachments must be PNG, JPG, WEBP, or GIF images.',
      });
      return;
    }
    const buf = Buffer.from(mimeMatch[2].trim(), 'base64');
    if (buf.length === 0 || buf.length > 4 * 1024 * 1024) {
      res.status(400).json({
        error:
          customerLanguage === 'ar'
            ? 'حجم كل صورة مرفقة يجب ألا يتجاوز 4 ميجابايت.'
            : 'Each attached image must be smaller than 4 MB.',
      });
      return;
    }
    if (!hasValidImageSignature(buf, mime)) {
      res.status(400).json({
        error:
          customerLanguage === 'ar'
            ? 'أحد الملفات المرفقة ليس صورة صالحة.'
            : 'One of the attached files is not a valid image.',
      });
      return;
    }

    const attId = crypto.randomUUID();
    const storageName = `${attId}.${ext}`;
    const targetPath = resolveSafeSupportAttachmentPath(storageName);
    if (!targetPath) continue;
    fs.writeFileSync(targetPath, buf);

    const safeDisplayName =
      typeof item.fileName === 'string' && item.fileName.trim()
        ? path.basename(item.fileName.trim()).slice(0, 120)
        : `screenshot.${ext}`;

    savedAttachments.push({
      id: attId,
      fileName: safeDisplayName,
      storageName,
      mimeType: mime,
      sizeBytes: buf.length,
    });
  }

  const now = new Date().toISOString();
  const id = `sup-${crypto.randomBytes(6).toString('hex')}`;
  const reference = `SUP-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const trackingToken = crypto.randomBytes(24).toString('hex');

  const record: SupportMessageRecord = {
    id,
    reference,
    trackingToken,
    customerName,
    customerEmail,
    customerLanguage,
    category,
    subject,
    orderReference,
    message,
    status: 'unread',
    attachments: savedAttachments,
    replies: [],
    customerUnreadReplies: 0,
    createdAt: now,
    updatedAt: now,
  };

  supportMessages.unshift(record);

  const catLabel = SUPPORT_CATEGORY_LABELS[category];
  adminNotifications.unshift({
    id: crypto.randomUUID(),
    type: 'support',
    title: `New support message · ${catLabel.en}`,
    titleAr: `رسالة دعم جديدة · ${catLabel.ar}`,
    body: `${customerName} (${reference}): ${subject} — ${message.slice(0, 120)}`,
    bodyAr: `${customerName} (${reference}): ${subject} — ${message.slice(0, 120)}`,
    orderReference: orderReference,
    supportTicketId: id,
    read: false,
    createdAt: now,
  });
  saveDb();

  void sendWebPushBatch(adminPushSubscriptions, {
    title: `Celestia Support · ${reference}`,
    body: `${customerName}: ${subject}`.slice(0, 120),
    url: '/admin/messages',
    tag: `celestia-support-${reference}`,
  });

  res.status(201).json({
    trackingToken,
    ticket: sanitizeSupportTicketForCustomer(record),
  });
});

app.post('/api/support/my-tickets', (req, res) => {
  const rawTickets = Array.isArray(req.body?.tickets) ? req.body.tickets : [];
  const found: ReturnType<typeof sanitizeSupportTicketForCustomer>[] = [];
  const seen = new Set<string>();

  for (const entry of rawTickets.slice(0, 30)) {
    if (!entry || typeof entry.id !== 'string' || typeof entry.token !== 'string') continue;
    if (seen.has(entry.id)) continue;
    const ticket = supportMessages.find((m) => m.id === entry.id);
    if (!verifySupportToken(ticket, entry.token) || !ticket) continue;
    seen.add(entry.id);
    found.push(sanitizeSupportTicketForCustomer(ticket));
  }

  found.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  const unreadReplyCount = found.reduce((sum, t) => sum + (t.customerUnreadReplies || 0), 0);
  res.json({ tickets: found, unreadReplyCount });
});

app.post('/api/support/:id/reply', (req, res) => {
  const token = typeof req.body?.token === 'string' ? req.body.token : '';
  const body = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 4000) : '';
  const ticket = supportMessages.find((m) => m.id === req.params.id);
  if (!verifySupportToken(ticket, token) || !ticket) {
    res.status(403).json({ error: 'Not authorized to reply to this support ticket.' });
    return;
  }
  if (body.length < 2) {
    res.status(400).json({
      error: ticket.customerLanguage === 'ar' ? 'يرجى كتابة ردك أولاً.' : 'Please enter your reply message.',
    });
    return;
  }

  const now = new Date().toISOString();
  ticket.replies.push({
    id: crypto.randomUUID(),
    sender: 'customer',
    senderName: ticket.customerName,
    body,
    createdAt: now,
    emailStatus: 'none',
    emailProvider: null,
    emailError: null,
  });
  ticket.status = 'unread';
  ticket.updatedAt = now;

  adminNotifications.unshift({
    id: crypto.randomUUID(),
    type: 'support',
    title: `Customer follow-up · ${ticket.reference}`,
    titleAr: `متابعة من عميل · ${ticket.reference}`,
    body: `${ticket.customerName}: ${body.slice(0, 140)}`,
    bodyAr: `${ticket.customerName}: ${body.slice(0, 140)}`,
    orderReference: ticket.orderReference,
    supportTicketId: ticket.id,
    read: false,
    createdAt: now,
  });
  saveDb();

  void sendWebPushBatch(adminPushSubscriptions, {
    title: `Customer Follow-Up · ${ticket.reference}`,
    body: `${ticket.customerName}: ${body.slice(0, 100)}`,
    url: '/admin/messages',
    tag: `celestia-support-followup-${ticket.reference}`,
  });

  res.status(201).json({ ticket: sanitizeSupportTicketForCustomer(ticket) });
});

app.post('/api/support/:id/read', (req, res) => {
  const token = typeof req.body?.token === 'string' ? req.body.token : '';
  const ticket = supportMessages.find((m) => m.id === req.params.id);
  if (!verifySupportToken(ticket, token) || !ticket) {
    res.status(403).json({ error: 'Not authorized.' });
    return;
  }
  let changed = false;
  if (ticket.customerUnreadReplies > 0) {
    ticket.customerUnreadReplies = 0;
    changed = true;
  }
  for (const n of customerNotifications) {
    if (n.type === 'support' && n.supportTicketId === ticket.id && !n.read) {
      n.read = true;
      changed = true;
    }
  }
  if (changed) saveDb();
  res.json({ ok: true, ticket: sanitizeSupportTicketForCustomer(ticket) });
});

app.get('/api/support/:id/attachments/:attachmentId', (req, res) => {
  const token = typeof req.query?.token === 'string' ? req.query.token : '';
  const ticket = supportMessages.find((m) => m.id === req.params.id);
  if (!verifySupportToken(ticket, token) || !ticket) {
    res.status(403).type('text/plain').send('Forbidden');
    return;
  }
  const att = ticket.attachments.find((a) => a.id === req.params.attachmentId);
  if (!att) {
    res.status(404).type('text/plain').send('Attachment not found');
    return;
  }
  const filePath = resolveSafeSupportAttachmentPath(att.storageName);
  if (!filePath || !fs.existsSync(filePath)) {
    res.status(404).type('text/plain').send('Attachment file missing');
    return;
  }
  res.set({
    'Content-Type': att.mimeType,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.sendFile(filePath);
});

app.post('/api/support/push/subscribe', (req, res) => {
  const { subscription, tickets: rawTickets } = req.body ?? {};
  if (
    !subscription ||
    typeof subscription.endpoint !== 'string' ||
    !subscription.keys ||
    typeof subscription.keys.p256dh !== 'string' ||
    typeof subscription.keys.auth !== 'string' ||
    !Array.isArray(rawTickets)
  ) {
    res.status(400).json({ error: 'Valid push subscription and ticket credentials required.' });
    return;
  }

  const authorizedIds: string[] = [];
  for (const entry of rawTickets.slice(0, 30)) {
    if (entry && typeof entry.id === 'string' && typeof entry.token === 'string') {
      const ticket = supportMessages.find((m) => m.id === entry.id);
      if (verifySupportToken(ticket, entry.token) && ticket) {
        authorizedIds.push(ticket.id);
      }
    }
  }
  if (authorizedIds.length === 0) {
    res.status(403).json({ error: 'No valid support tickets found.' });
    return;
  }

  const existing = customerPushSubscriptions.find((s) => s.endpoint === subscription.endpoint);
  if (existing) {
    existing.keys = {
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
    };
    existing.supportTicketIds = Array.from(
      new Set([...(existing.supportTicketIds || []), ...authorizedIds])
    );
  } else {
    customerPushSubscriptions.push({
      endpoint: subscription.endpoint,
      keys: {
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
      },
      orderRefs: [],
      supportTicketIds: Array.from(new Set(authorizedIds)),
      createdAt: new Date().toISOString(),
    });
  }
  saveDb();
  res.status(201).json({ ok: true, trackedTickets: authorizedIds.length });
});

// Admin Customer Messages routes
app.get('/api/admin/support/email-status', requireAdmin, (_req, res) => {
  res.json(getSupportEmailConfigStatus());
});

app.get('/api/admin/support', requireAdmin, (_req, res) => {
  const sorted = supportMessages
    .slice()
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  res.json({
    messages: sorted.map(sanitizeSupportTicketForAdmin),
    unreadCount: sorted.filter((m) => m.status === 'unread').length,
    pendingCount: sorted.filter((m) => m.status === 'pending').length,
    emailConfig: getSupportEmailConfigStatus(),
  });
});

app.get('/api/admin/support/:id/attachments/:attachmentId', requireAdmin, (req, res) => {
  const ticket = supportMessages.find((m) => m.id === req.params.id);
  if (!ticket) {
    res.status(404).type('text/plain').send('Message not found');
    return;
  }
  const att = ticket.attachments.find((a) => a.id === req.params.attachmentId);
  if (!att) {
    res.status(404).type('text/plain').send('Attachment not found');
    return;
  }
  const filePath = resolveSafeSupportAttachmentPath(att.storageName);
  if (!filePath || !fs.existsSync(filePath)) {
    res.status(404).type('text/plain').send('Attachment file missing');
    return;
  }
  res.set({
    'Content-Type': att.mimeType,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.sendFile(filePath);
});

app.patch('/api/admin/support/:id/status', requireAdmin, (req, res) => {
  const ticket = supportMessages.find((m) => m.id === req.params.id);
  if (!ticket) {
    res.status(404).json({ error: 'Message not found.' });
    return;
  }
  const nextStatus = req.body?.status;
  if (
    nextStatus !== 'unread' &&
    nextStatus !== 'read' &&
    nextStatus !== 'pending' &&
    nextStatus !== 'resolved'
  ) {
    res.status(400).json({ error: 'Invalid status.' });
    return;
  }
  ticket.status = nextStatus;
  ticket.updatedAt = new Date().toISOString();
  if (nextStatus !== 'unread') {
    for (const n of adminNotifications) {
      if (n.type === 'support' && n.supportTicketId === ticket.id && !n.read) {
        n.read = true;
      }
    }
  }
  saveDb();
  res.json({ ticket: sanitizeSupportTicketForAdmin(ticket) });
});

app.post('/api/admin/support/:id/reply', requireAdmin, async (req, res) => {
  const ticket = supportMessages.find((m) => m.id === req.params.id);
  if (!ticket) {
    res.status(404).json({ error: 'Message not found.' });
    return;
  }
  const body = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 4000) : '';
  if (body.length < 2) {
    res.status(400).json({ error: 'Reply message cannot be empty.' });
    return;
  }
  const requestedStatus = req.body?.status;
  const nextStatus: SupportStatus =
    requestedStatus === 'resolved' || requestedStatus === 'pending' || requestedStatus === 'read'
      ? requestedStatus
      : 'pending';

  const emailResult = await sendSupportReplyEmail(ticket, body);
  const now = new Date().toISOString();

  const replyRecord: SupportReplyRecord = {
    id: crypto.randomUUID(),
    sender: 'admin',
    senderName: ADMIN_NAME,
    body,
    createdAt: now,
    emailStatus: emailResult.emailStatus,
    emailProvider: emailResult.emailProvider,
    emailError: emailResult.emailError,
  };
  ticket.replies.push(replyRecord);
  ticket.status = nextStatus;
  ticket.customerUnreadReplies = (ticket.customerUnreadReplies || 0) + 1;
  ticket.updatedAt = now;

  for (const n of adminNotifications) {
    if (n.type === 'support' && n.supportTicketId === ticket.id && !n.read) {
      n.read = true;
    }
  }
  customerNotifications.unshift({
    id: crypto.randomUUID(),
    type: 'support',
    orderReference: '',
    supportTicketId: ticket.id,
    supportReference: ticket.reference,
    supportStatus: nextStatus,
    status: 'pending',
    title: 'You have received a new reply from Celestia Support.',
    titleAr: 'لقد تلقيت رداً جديداً من دعم سيليستيا.',
    body: `Regarding "${ticket.subject}" (${ticket.reference}): ${body.slice(0, 120)}`,
    bodyAr: `بخصوص «${ticket.subject}» (${ticket.reference}): ${body.slice(0, 120)}`,
    read: false,
    createdAt: now,
  });

  saveDb();

  const targetCustomerSubs = customerPushSubscriptions.filter((s) =>
    s.supportTicketIds?.includes(ticket.id)
  );
  if (targetCustomerSubs.length > 0) {
    const isAr = ticket.customerLanguage === 'ar';
    void sendWebPushBatch(targetCustomerSubs, {
      title: isAr ? `رد جديد من دعم سيليستيا · ${ticket.reference}` : `Celestia Support Reply · ${ticket.reference}`,
      body: isAr
        ? 'لقد تلقيت رداً جديداً من دعم سيليستيا.'
        : 'You have received a new reply from Celestia Support.',
      url: `/support?ticket=${encodeURIComponent(ticket.id)}`,
      tag: `celestia-support-reply-${ticket.reference}`,
    });
  }

  res.status(201).json({
    ticket: sanitizeSupportTicketForAdmin(ticket),
    reply: replyRecord,
    emailResult,
  });
});

app.delete('/api/admin/support/:id', requireAdmin, (req, res) => {
  const idx = supportMessages.findIndex((m) => m.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Message not found.' });
    return;
  }
  const [removed] = supportMessages.splice(idx, 1);
  for (const att of removed.attachments || []) {
    const filePath = resolveSafeSupportAttachmentPath(att.storageName);
    if (filePath && fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch {
        // ignore cleanup error
      }
    }
  }
  adminNotifications = adminNotifications.filter((n) => n.supportTicketId !== removed.id);
  customerNotifications = customerNotifications.filter(
    (n) => !(n.type === 'support' && n.supportTicketId === removed.id)
  );
  saveDb();
  res.json({ ok: true, id: removed.id });
});

// Admin media library & secure raster image upload
const ALLOWED_UPLOAD_MIMES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

function hasValidImageSignature(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 12) return false;
  if (mimeType === 'image/png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mimeType === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === 'image/gif') {
    const hdr = buf.subarray(0, 6).toString('ascii');
    return hdr === 'GIF87a' || hdr === 'GIF89a';
  }
  if (mimeType === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

app.get('/api/admin/media', requireAdmin, (_req, res) => {
  const listDirFiles = (dir: string, prefix: string, source: 'games' | 'uploads') => {
    if (!fs.existsSync(dir)) return [];
    return fs
      .readdirSync(dir)
      .filter((f) => /\.(png|jpe?g|webp|gif)$/i.test(f))
      .map((f) => ({ name: f, url: `${prefix}/${f}`, source }));
  };
  const persistentUploads = listDirFiles(PERSISTENT_UPLOADS_DIR, '/media/uploads', 'uploads');
  const legacyUploads = listDirFiles(PUBLIC_MEDIA_UPLOADS_DIR, '/media/uploads', 'uploads').filter(
    (item) => !persistentUploads.some((p) => p.url === item.url)
  );
  const gameFiles = listDirFiles(PUBLIC_MEDIA_GAMES_DIR, '/media/games', 'games');
  res.json({ files: [...persistentUploads, ...legacyUploads, ...gameFiles] });
});

app.post('/api/admin/upload-image', requireAdmin, (req, res) => {
  const { mimeType, dataBase64, dataUrl } = req.body ?? {};
  const rawData =
    typeof dataBase64 === 'string' && dataBase64.trim()
      ? dataBase64
      : typeof dataUrl === 'string'
        ? dataUrl
        : '';
  const dataUrlMime = rawData.match(/^data:([^;]+);base64,/i)?.[1]?.toLowerCase() ?? '';
  const resolvedMime =
    typeof mimeType === 'string' && mimeType.trim() ? mimeType.trim().toLowerCase() : dataUrlMime;
  const ext = resolvedMime ? ALLOWED_UPLOAD_MIMES[resolvedMime] : undefined;
  if (!ext || !rawData.trim()) {
    res.status(400).json({ error: 'Only PNG, JPG, WEBP, or GIF images are supported.' });
    return;
  }
  const cleanB64 = rawData.replace(/^data:[^;]+;base64,/i, '').trim();
  const buf = Buffer.from(cleanB64, 'base64');
  if (buf.length === 0 || buf.length > 6 * 1024 * 1024) {
    res.status(400).json({ error: 'Image must be smaller than 6 MB.' });
    return;
  }
  if (!hasValidImageSignature(buf, resolvedMime)) {
    res.status(400).json({ error: 'Invalid image file signature.' });
    return;
  }
  fs.mkdirSync(PERSISTENT_UPLOADS_DIR, { recursive: true });
  const uuid = crypto.randomUUID();
  const fileName = `${uuid}.${ext}`;
  const targetPath = path.resolve(PERSISTENT_UPLOADS_DIR, fileName);
  if (!targetPath.startsWith(PERSISTENT_UPLOADS_DIR + path.sep)) {
    res.status(400).json({ error: 'Invalid upload path.' });
    return;
  }
  fs.writeFileSync(targetPath, buf);
  const url = `/media/uploads/${fileName}`;
  recordAdminActivity('uploadImage', `Uploaded image ${fileName}`, `تم رفع الصورة ${fileName}`);
  res.status(201).json({
    id: `${uuid}_${ext}`,
    url,
    name: fileName,
    mimeType: resolvedMime,
  });
});

app.delete('/api/admin/media/:fileName', requireAdmin, (req, res) => {
  const safeName = path.basename(req.params.fileName);
  if (!safeName || safeName !== req.params.fileName) {
    res.status(400).json({ error: 'Invalid file name.' });
    return;
  }
  const persistentTarget = path.resolve(PERSISTENT_UPLOADS_DIR, safeName);
  const legacyTarget = path.resolve(PUBLIC_MEDIA_UPLOADS_DIR, safeName);
  let removed = false;
  if (persistentTarget.startsWith(PERSISTENT_UPLOADS_DIR + path.sep) && fs.existsSync(persistentTarget)) {
    fs.unlinkSync(persistentTarget);
    removed = true;
  }
  if (legacyTarget.startsWith(PUBLIC_MEDIA_UPLOADS_DIR + path.sep) && fs.existsSync(legacyTarget)) {
    fs.unlinkSync(legacyTarget);
    removed = true;
  }
  if (!removed) {
    res.status(404).json({ error: 'Uploaded image not found.' });
    return;
  }
  recordAdminActivity('deleteImage', `Deleted image ${safeName}`, `تم حذف الصورة ${safeName}`);
  res.json({ ok: true, url: `/media/uploads/${safeName}` });
});

app.patch('/api/admin/orders/:reference', requireAdmin, (req, res) => {
  const order = orders.get(req.params.reference);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  const { status, rejectionReason } = req.body ?? {};
  const allowed: Array<OrderRecord['status']> = [
    'pending',
    'accepted',
    'processing',
    'completed',
    'rejected',
  ];
  if (!allowed.includes(status)) {
    res.status(400).json({ error: 'Invalid status.' });
    return;
  }
  const now = new Date().toISOString();
  const prevStatus = order.status;
  order.status = status;
  order.updatedAt = now;
  order.rejectionReason =
    status === 'rejected' && typeof rejectionReason === 'string' && rejectionReason.trim()
      ? rejectionReason.trim().slice(0, 500)
      : null;
  order.statusHistory.push({ status, changedAt: now });

  if (prevStatus !== status) {
    const copy = buildCustomerNotificationCopy(order, status, order.rejectionReason);
    customerNotifications.unshift({
      id: crypto.randomUUID(),
      orderReference: order.reference,
      status,
      title: copy.title,
      titleAr: copy.titleAr,
      body: copy.body,
      bodyAr: copy.bodyAr,
      rejectionReason: order.rejectionReason,
      read: false,
      createdAt: now,
    });

    const targetCustomerSubs = customerPushSubscriptions.filter((s) =>
      s.orderRefs?.includes(order.reference)
    );
    if (targetCustomerSubs.length > 0) {
      const useAr = order.customerLanguage === 'ar';
      void sendWebPushBatch(targetCustomerSubs, {
        title: useAr ? copy.titleAr : copy.title,
        body: useAr ? copy.bodyAr : copy.body,
        url: `/order-status/${encodeURIComponent(order.reference)}#${encodeURIComponent(
          order.trackingToken
        )}`,
        tag: `celestia-customer-${order.reference}-${status}`,
      });
    }
  }

  saveDb();
  const { trackingToken: _hidden, ...publicOrder } = order;
  res.json(publicOrder);
});

app.patch('/api/admin/reviews/:id', requireAdmin, (req, res) => {
  const review = reviews.find((r) => r.id === req.params.id);
  if (!review) {
    res.status(404).json({ error: 'Review not found.' });
    return;
  }
  const { status } = req.body ?? {};
  if (status !== 'approved' && status !== 'pending' && status !== 'rejected') {
    res.status(400).json({ error: 'Invalid status.' });
    return;
  }
  const prevStatus = review.status;
  const prevTs = sectionTimestamps.reviews;
  const prevCatalogTs = catalogUpdatedAtMs;
  review.status = status;
  const ts = bumpSectionTimestamp('reviews');
  try {
    saveDb(true);
  } catch {
    review.status = prevStatus;
    sectionTimestamps.reviews = prevTs;
    catalogUpdatedAtMs = prevCatalogTs;
    res.status(500).json({ error: 'Failed to persist review status change.' });
    return;
  }
  res.set('X-Catalog-Updated-At', String(catalogUpdatedAtMs));
  res.set('X-Section-Updated-At', String(ts));
  res.json({ ...review, updatedAtMs: ts });
});

app.patch('/api/admin/reviews/:id/photos/:photoId', requireAdmin, (req, res) => {
  const review = reviews.find((r) => r.id === req.params.id);
  if (!review) {
    res.status(404).json({ error: 'Review not found.' });
    return;
  }
  const photo = (review.photos ?? []).find((p) => p.id === req.params.photoId);
  if (!photo) {
    res.status(404).json({ error: 'Photo not found.' });
    return;
  }
  if (typeof req.body?.approved !== 'boolean') {
    res.status(400).json({ error: 'Invalid photo approval state.' });
    return;
  }
  const prevApproved = photo.approved;
  const prevTs = sectionTimestamps.reviews;
  const prevCatalogTs = catalogUpdatedAtMs;
  photo.approved = req.body.approved;
  const ts = bumpSectionTimestamp('reviews');
  try {
    saveDb(true);
  } catch {
    photo.approved = prevApproved;
    sectionTimestamps.reviews = prevTs;
    catalogUpdatedAtMs = prevCatalogTs;
    res.status(500).json({ error: 'Failed to persist photo moderation change.' });
    return;
  }
  res.set('X-Catalog-Updated-At', String(catalogUpdatedAtMs));
  res.set('X-Section-Updated-At', String(ts));
  res.json({ ...review, updatedAtMs: ts });
});

app.delete('/api/admin/reviews/:id', requireAdmin, (req, res) => {
  const idx = reviews.findIndex((r) => r.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Review not found.' });
    return;
  }
  const [removed] = reviews.splice(idx, 1);
  const prevTs = sectionTimestamps.reviews;
  const prevCatalogTs = catalogUpdatedAtMs;
  const ts = bumpSectionTimestamp('reviews');
  try {
    saveDb(true);
  } catch {
    reviews.splice(idx, 0, removed);
    sectionTimestamps.reviews = prevTs;
    catalogUpdatedAtMs = prevCatalogTs;
    res.status(500).json({ error: 'Failed to persist review deletion.' });
    return;
  }
  for (const photo of removed.photos ?? []) {
    if (typeof photo?.url === 'string' && photo.url.startsWith('/media/uploads/review-')) {
      const safeName = path.basename(photo.url);
      const targetPath = path.resolve(PERSISTENT_UPLOADS_DIR, safeName);
      if (targetPath.startsWith(PERSISTENT_UPLOADS_DIR + path.sep) && fs.existsSync(targetPath)) {
        try {
          fs.unlinkSync(targetPath);
        } catch {
          // ignore cleanup failure
        }
      }
    }
  }
  res.set('X-Catalog-Updated-At', String(catalogUpdatedAtMs));
  res.set('X-Section-Updated-At', String(ts));
  res.json({ ok: true, updatedAtMs: ts });
});

// Games & Packages full CRUD
app.post('/api/admin/games', requireAdmin, (req, res) => {
  const body = req.body ?? {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) {
    res.status(400).json({ error: 'Game name (English) is required.' });
    return;
  }
  const baseSlug =
    typeof body.slug === 'string' && body.slug.trim()
      ? body.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '')
      : name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!baseSlug || catalogGames.some((g) => g.slug === baseSlug)) {
    res.status(409).json({ error: 'Game slug already exists or is invalid.' });
    return;
  }
  const newGame: GameItem = {
    slug: baseSlug,
    name,
    nameAr: typeof body.nameAr === 'string' && body.nameAr.trim() ? body.nameAr.trim() : name,
    aliases: Array.isArray(body.aliases) ? body.aliases : [name.toLowerCase()],
    currency: {
      en: typeof body.currencyEn === 'string' ? body.currencyEn.trim() : 'Coins',
      ar: typeof body.currencyAr === 'string' ? body.currencyAr.trim() : 'عملات',
    },
    category: ['moba', 'rpg', 'battle-royale', 'romance', 'sandbox', 'action'].includes(body.category)
      ? body.category
      : 'rpg',
    image: sanitizeImageUrl(body.image, '/media/games/celestia-logo.png'),
    featured: Boolean(body.featured),
    popular: Boolean(body.popular),
    visible: body.visible !== false,
    displayOrder: Number.isFinite(Number(body.displayOrder)) ? Number(body.displayOrder) : catalogGames.length,
    tagline: {
      en: typeof body.taglineEn === 'string' ? body.taglineEn.trim() : '',
      ar: typeof body.taglineAr === 'string' ? body.taglineAr.trim() : '',
    },
    description: {
      en: typeof body.descriptionEn === 'string' ? body.descriptionEn.trim() : '',
      ar: typeof body.descriptionAr === 'string' ? body.descriptionAr.trim() : '',
    },
    accountLabel: { en: 'Player ID', ar: 'معرّف اللاعب' },
    accountPlaceholder: { en: 'Enter player ID', ar: 'أدخل معرّف اللاعب' },
    accountHint: { en: 'Enter your in-game player ID.', ar: 'أدخل معرّف اللاعب داخل اللعبة.' },
    server: null,
    platform: null,
    note: null,
    packageNote: null,
    packages: [],
  };
  catalogGames.push(newGame);
  deletedGameSlugs = deletedGameSlugs.filter((s) => s !== newGame.slug);
  catalogGames.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  const ts = bumpSectionTimestamp('games');
  try {
    recordAdminActivity('createGame', `Added game ${newGame.name}`, `تمت إضافة اللعبة ${newGame.nameAr}`);
  } catch {
    res.status(500).json({ error: 'Failed to persist new game to disk.' });
    return;
  }
  res.set('X-Catalog-Updated-At', String(catalogUpdatedAtMs));
  res.set('X-Section-Updated-At', String(ts));
  res.status(201).json(newGame);
});

app.patch('/api/admin/games/:slug', requireAdmin, (req, res) => {
  const game = catalogGames.find((g) => g.slug === req.params.slug);
  if (!game) {
    res.status(404).json({ error: 'Game not found.' });
    return;
  }
  const b = req.body ?? {};
  if ('name' in b) {
    if (typeof b.name !== 'string' || !b.name.trim()) {
      res.status(400).json({ error: 'Game name (English) cannot be empty.' });
      return;
    }
    game.name = b.name.trim();
  }
  if (typeof b.nameAr === 'string') {
    game.nameAr = b.nameAr.trim() || game.name;
  }
  if ('slug' in b && typeof b.slug === 'string') {
    const nextSlug = b.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '');
    if (!nextSlug) {
      res.status(400).json({ error: 'Web address (slug) cannot be empty.' });
      return;
    }
    if (nextSlug !== game.slug) {
      if (catalogGames.some((g) => g.slug === nextSlug)) {
        res.status(409).json({ error: 'Another game already uses that web address.' });
        return;
      }
      const oldSlug = game.slug;
      game.slug = nextSlug;
      deletedGameSlugs = normalizeDeletedGameSlugs([
        ...deletedGameSlugs.filter((s) => s !== nextSlug),
        oldSlug,
      ]);
      catalogOffers.forEach((o) => {
        if (o.gameSlug === oldSlug) o.gameSlug = nextSlug;
      });
      bumpSectionTimestamp('offers');
    }
  }
  if (['moba', 'rpg', 'battle-royale', 'romance', 'sandbox', 'action'].includes(b.category)) {
    game.category = b.category;
  }
  if (typeof b.image === 'string') {
    const safeImg = sanitizeImageUrl(b.image);
    if (!safeImg) {
      res.status(400).json({ error: 'Invalid game image URL.' });
      return;
    }
    game.image = safeImg;
  }
  if (typeof b.featured === 'boolean') game.featured = b.featured;
  if (typeof b.popular === 'boolean') game.popular = b.popular;
  if (typeof b.visible === 'boolean') game.visible = b.visible;
  if ('displayOrder' in b) {
    const orderNum = Number(b.displayOrder);
    if (!Number.isFinite(orderNum)) {
      res.status(400).json({ error: 'Display order must be a valid number.' });
      return;
    }
    game.displayOrder = Math.round(orderNum);
  }
  if (typeof b.currencyEn === 'string') game.currency = { ...game.currency, en: b.currencyEn.trim() };
  if (typeof b.currencyAr === 'string') game.currency = { ...game.currency, ar: b.currencyAr.trim() };
  if (typeof b.taglineEn === 'string') game.tagline = { ...game.tagline, en: b.taglineEn.trim() };
  if (typeof b.taglineAr === 'string') game.tagline = { ...game.tagline, ar: b.taglineAr.trim() };
  if (typeof b.descriptionEn === 'string') {
    game.description = { ...game.description, en: b.descriptionEn.trim() };
  }
  if (typeof b.descriptionAr === 'string') {
    game.description = { ...game.description, ar: b.descriptionAr.trim() };
  }
  catalogGames.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  const ts = bumpSectionTimestamp('games');
  try {
    recordAdminActivity('saveGame', `Saved changes to ${game.name}`, `تم حفظ تعديلات ${game.nameAr}`);
  } catch {
    res.status(500).json({ error: 'Failed to persist game changes to disk.' });
    return;
  }
  res.set('X-Catalog-Updated-At', String(catalogUpdatedAtMs));
  res.set('X-Section-Updated-At', String(ts));
  res.json(game);
});

app.delete('/api/admin/games/:slug', requireAdmin, (req, res) => {
  const prevLen = catalogGames.length;
  const targetSlug = req.params.slug;
  catalogGames = catalogGames.filter((g) => g.slug !== targetSlug);
  if (catalogGames.length === prevLen) {
    res.status(404).json({ error: 'Game not found.' });
    return;
  }
  deletedGameSlugs = normalizeDeletedGameSlugs([...deletedGameSlugs, targetSlug]);
  catalogOffers = catalogOffers.filter((o) => o.gameSlug !== targetSlug);
  const ts = bumpSectionTimestamp('games');
  bumpSectionTimestamp('offers');
  try {
    recordAdminActivity('deleteGame', `Deleted game ${targetSlug}`, `تم حذف اللعبة ${targetSlug}`);
  } catch {
    res.status(500).json({ error: 'Failed to persist game deletion to disk.' });
    return;
  }
  res.set('X-Catalog-Updated-At', String(catalogUpdatedAtMs));
  res.set('X-Section-Updated-At', String(ts));
  res.json({ ok: true, deletedGameSlugs, sectionTimestamps });
});

app.post('/api/admin/games/:slug/packages', requireAdmin, (req, res) => {
  const game = catalogGames.find((g) => g.slug === req.params.slug);
  if (!game) {
    res.status(404).json({ error: 'Game not found.' });
    return;
  }
  const b = req.body ?? {};
  const pkgId = `${game.slug}-${crypto.randomBytes(3).toString('hex')}`;
  const priceNum = b.priceDzd !== null && b.priceDzd !== '' ? Number(b.priceDzd) : null;
  if (priceNum !== null && (!Number.isFinite(priceNum) || priceNum <= 0)) {
    res.status(400).json({ error: 'Price must be greater than 0 or left empty for On Request.' });
    return;
  }
  const regNum =
    b.regularPriceDzd !== null && b.regularPriceDzd !== '' ? Number(b.regularPriceDzd) : null;
  const amtNum = b.amount !== null && b.amount !== '' ? Number(b.amount) : null;
  const newPkg: GamePackage = {
    id: pkgId,
    amount: amtNum !== null && Number.isFinite(amtNum) ? amtNum : null,
    priceDzd: priceNum,
    regularPriceDzd: regNum !== null && Number.isFinite(regNum) && regNum > 0 ? regNum : null,
    name:
      typeof b.nameEn === 'string' && b.nameEn.trim()
        ? {
            en: b.nameEn.trim(),
            ar: typeof b.nameAr === 'string' && b.nameAr.trim() ? b.nameAr.trim() : b.nameEn.trim(),
          }
        : null,
    image: b.image === null ? null : sanitizeImageUrl(b.image, game.image),
    order: Number.isFinite(Number(b.order)) ? Number(b.order) : game.packages.length,
    available: b.available !== false,
  };
  game.packages.push(newPkg);
  game.packages.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const ts = bumpSectionTimestamp('games');
  try {
    recordAdminActivity('savePackage', `Added package to ${game.name}`, `تمت إضافة باقة إلى ${game.nameAr}`);
  } catch {
    res.status(500).json({ error: 'Failed to persist package to disk.' });
    return;
  }
  res.set('X-Catalog-Updated-At', String(catalogUpdatedAtMs));
  res.set('X-Section-Updated-At', String(ts));
  res.status(201).json(newPkg);
});

app.patch('/api/admin/games/:slug/packages/:pkgId', requireAdmin, (req, res) => {
  const game = catalogGames.find((g) => g.slug === req.params.slug);
  if (!game) {
    res.status(404).json({ error: 'Game not found.' });
    return;
  }
  const pkg = game.packages.find((p) => p.id === req.params.pkgId);
  if (!pkg) {
    res.status(404).json({ error: 'Package not found.' });
    return;
  }
  const b = req.body ?? {};
  if ('priceDzd' in b) {
    if (b.priceDzd === null || b.priceDzd === '') {
      pkg.priceDzd = null;
    } else {
      const val = Number(b.priceDzd);
      if (!Number.isFinite(val) || val <= 0) {
        res.status(400).json({ error: 'Package price must be a positive number or left empty.' });
        return;
      }
      pkg.priceDzd = val;
    }
  }
  if ('regularPriceDzd' in b) {
    if (b.regularPriceDzd === null || b.regularPriceDzd === '') {
      pkg.regularPriceDzd = null;
    } else {
      const val = Number(b.regularPriceDzd);
      if (!Number.isFinite(val) || val <= 0) {
        res.status(400).json({ error: 'Regular price must be a positive number or left empty.' });
        return;
      }
      pkg.regularPriceDzd = val;
    }
  }
  if ('amount' in b) {
    if (b.amount === null || b.amount === '') {
      pkg.amount = null;
    } else {
      const val = Number(b.amount);
      if (!Number.isFinite(val) || val < 0) {
        res.status(400).json({ error: 'Amount must be a valid number.' });
        return;
      }
      pkg.amount = val;
    }
  }
  if ('order' in b) {
    const orderNum = Number(b.order);
    if (!Number.isFinite(orderNum)) {
      res.status(400).json({ error: 'Order must be a valid number.' });
      return;
    }
    pkg.order = Math.round(orderNum);
  }
  if (typeof b.available === 'boolean') {
    pkg.available = b.available;
  }
  if ('image' in b) {
    if (b.image === null || b.image === '') {
      pkg.image = null;
    } else {
      const safe = sanitizeImageUrl(b.image);
      if (!safe) {
        res.status(400).json({ error: 'Invalid package image URL.' });
        return;
      }
      pkg.image = safe;
    }
  }
  if (typeof b.nameEn === 'string') {
    pkg.name = b.nameEn.trim()
      ? {
          en: b.nameEn.trim(),
          ar: typeof b.nameAr === 'string' && b.nameAr.trim() ? b.nameAr.trim() : b.nameEn.trim(),
        }
      : null;
  }
  game.packages.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const ts = bumpSectionTimestamp('games');
  try {
    recordAdminActivity('savePackage', `Updated package in ${game.name}`, `تم تحديث باقة في ${game.nameAr}`);
  } catch {
    res.status(500).json({ error: 'Failed to persist package changes to disk.' });
    return;
  }
  res.set('X-Catalog-Updated-At', String(catalogUpdatedAtMs));
  res.set('X-Section-Updated-At', String(ts));
  res.json(pkg);
});

app.delete('/api/admin/games/:slug/packages/:pkgId', requireAdmin, (req, res) => {
  const game = catalogGames.find((g) => g.slug === req.params.slug);
  if (!game) {
    res.status(404).json({ error: 'Game not found.' });
    return;
  }
  const prevLen = game.packages.length;
  game.packages = game.packages.filter((p) => p.id !== req.params.pkgId);
  if (game.packages.length === prevLen) {
    res.status(404).json({ error: 'Package not found.' });
    return;
  }
  catalogOffers = catalogOffers.filter((o) => o.packageId !== req.params.pkgId);
  const ts = bumpSectionTimestamp('games');
  bumpSectionTimestamp('offers');
  try {
    recordAdminActivity('deletePackage', `Deleted package from ${game.name}`, `تم حذف باقة من ${game.nameAr}`);
  } catch {
    res.status(500).json({ error: 'Failed to persist package deletion to disk.' });
    return;
  }
  res.set('X-Catalog-Updated-At', String(catalogUpdatedAtMs));
  res.set('X-Section-Updated-At', String(ts));
  res.json({ ok: true, sectionTimestamps });
});

// Website content & section visibility
app.patch('/api/admin/content', requireAdmin, (req, res) => {
  const updates = req.body?.overrides;
  if (!updates || typeof updates !== 'object') {
    res.status(400).json({ error: 'Invalid content payload.' });
    return;
  }
  for (const [key, val] of Object.entries(updates)) {
    if (val && typeof val === 'object') {
      const v = val as { en?: unknown; ar?: unknown; visible?: unknown };
      const existing = contentOverrides[key] ?? { en: '', ar: '', visible: true };
      contentOverrides[key] = {
        en: typeof v.en === 'string' ? v.en : existing.en,
        ar: typeof v.ar === 'string' ? v.ar : existing.ar,
        visible: typeof v.visible === 'boolean' ? v.visible : existing.visible,
      };
    }
  }
  const ts = bumpSectionTimestamp('content');
  try {
    recordAdminActivity('saveContent', 'Updated website copy and sections', 'تم تحديث نصوص وأقسام الموقع');
  } catch {
    res.status(500).json({ error: 'Failed to persist website content to disk.' });
    return;
  }
  res.set('X-Catalog-Updated-At', String(catalogUpdatedAtMs));
  res.set('X-Section-Updated-At', String(ts));
  res.json({ contentOverrides, updatedAtMs: ts, sectionTimestamps });
});

// Promotional Banners CRUD
app.post('/api/admin/banners', requireAdmin, (req, res) => {
  const b = req.body ?? {};
  const image = sanitizeImageUrl(b.image);
  if (!image) {
    res.status(400).json({ error: 'Banner image is required.' });
    return;
  }
  const banner: StoreBanner = {
    id: `banner-${crypto.randomBytes(4).toString('hex')}`,
    image,
    title: {
      en: typeof b.titleEn === 'string' ? b.titleEn.trim() : '',
      ar: typeof b.titleAr === 'string' ? b.titleAr.trim() : '',
    },
    subtitle: {
      en: typeof b.subtitleEn === 'string' ? b.subtitleEn.trim() : '',
      ar: typeof b.subtitleAr === 'string' ? b.subtitleAr.trim() : '',
    },
    destination: typeof b.destination === 'string' ? b.destination.trim().slice(0, 200) : '',
  };
  catalogBanners.push(banner);
  const ts = bumpSectionTimestamp('banners');
  try {
    recordAdminActivity('createBanner', 'Added promotional banner', 'تمت إضافة بنر ترويجي');
  } catch {
    res.status(500).json({ error: 'Failed to persist banner to disk.' });
    return;
  }
  res.set('X-Catalog-Updated-At', String(catalogUpdatedAtMs));
  res.set('X-Section-Updated-At', String(ts));
  res.status(201).json(banner);
});

app.delete('/api/admin/banners/:id', requireAdmin, (req, res) => {
  const prevLen = catalogBanners.length;
  catalogBanners = catalogBanners.filter((bn) => bn.id !== req.params.id);
  if (catalogBanners.length === prevLen) {
    res.status(404).json({ error: 'Banner not found.' });
    return;
  }
  const ts = bumpSectionTimestamp('banners');
  try {
    recordAdminActivity('deleteBanner', 'Removed promotional banner', 'تم حذف بنر ترويجي');
  } catch {
    res.status(500).json({ error: 'Failed to persist banner deletion to disk.' });
    return;
  }
  res.set('X-Catalog-Updated-At', String(catalogUpdatedAtMs));
  res.set('X-Section-Updated-At', String(ts));
  res.json({ ok: true, updatedAtMs: ts, sectionTimestamps });
});

// Discounts & Offers (strictly independent from catalogGames packages & prices)
app.post('/api/admin/offers', requireAdmin, (req, res) => {
  const b = req.body ?? {};
  const game = catalogGames.find((g) => g.slug === b.gameSlug);
  const pkg = game?.packages.find((p) => p.id === b.packageId);
  const salePrice = Number(b.salePriceDzd);
  if (!game || !pkg || !Number.isFinite(salePrice) || salePrice <= 0) {
    res.status(400).json({ error: 'Valid game, package, and sale price are required.' });
    return;
  }

  let regularPrice: number | null = pkg.regularPriceDzd ?? pkg.priceDzd ?? null;
  if ('regularPriceDzd' in b) {
    if (b.regularPriceDzd === null || b.regularPriceDzd === '') {
      regularPrice = null;
    } else {
      const regVal = Number(b.regularPriceDzd);
      if (!Number.isFinite(regVal) || regVal <= 0) {
        res.status(400).json({ error: 'Regular price must be greater than 0 or left empty.' });
        return;
      }
      regularPrice = regVal;
    }
  }

  const defaultDetailEn = pkg.name?.en || `${pkg.amount ?? ''} ${game.currency.en}`.trim();
  const defaultDetailAr = pkg.name?.ar || `${pkg.amount ?? ''} ${game.currency.ar}`.trim();

  const offer: StoreOffer = {
    id: `offer-${crypto.randomBytes(4).toString('hex')}`,
    gameSlug: game.slug,
    packageId: pkg.id,
    title: {
      en: typeof b.titleEn === 'string' && b.titleEn.trim() ? b.titleEn.trim() : game.name,
      ar: typeof b.titleAr === 'string' && b.titleAr.trim() ? b.titleAr.trim() : game.nameAr,
    },
    detail: {
      en: typeof b.detailEn === 'string' && b.detailEn.trim() ? b.detailEn.trim() : defaultDetailEn,
      ar: typeof b.detailAr === 'string' && b.detailAr.trim() ? b.detailAr.trim() : defaultDetailAr,
    },
    salePriceDzd: salePrice,
    regularPriceDzd: regularPrice,
  };
  catalogOffers.unshift(offer);
  const ts = bumpSectionTimestamp('offers');
  try {
    recordAdminActivity('createOffer', `Added offer for ${game.name}`, `تمت إضافة عرض لـ ${game.nameAr}`);
  } catch {
    res.status(500).json({ error: 'Failed to persist offer to disk.' });
    return;
  }
  res.set('X-Catalog-Updated-At', String(catalogUpdatedAtMs));
  res.set('X-Section-Updated-At', String(ts));
  res.status(201).json(offer);
});

app.patch('/api/admin/offers/:id', requireAdmin, (req, res) => {
  const offer = catalogOffers.find((o) => o.id === req.params.id);
  if (!offer) {
    res.status(404).json({ error: 'Offer not found.' });
    return;
  }
  const b = req.body ?? {};
  const nextGameSlug = typeof b.gameSlug === 'string' && b.gameSlug.trim() ? b.gameSlug.trim() : offer.gameSlug;
  const nextPkgId = typeof b.packageId === 'string' && b.packageId.trim() ? b.packageId.trim() : offer.packageId;
  const game = catalogGames.find((g) => g.slug === nextGameSlug);
  const pkg = game?.packages.find((p) => p.id === nextPkgId);
  if (!game || !pkg) {
    res.status(400).json({ error: 'Valid game and package are required.' });
    return;
  }

  if ('salePriceDzd' in b) {
    const salePrice = Number(b.salePriceDzd);
    if (!Number.isFinite(salePrice) || salePrice <= 0) {
      res.status(400).json({ error: 'Sale price must be greater than 0.' });
      return;
    }
    offer.salePriceDzd = salePrice;
  }

  if ('regularPriceDzd' in b) {
    if (b.regularPriceDzd === null || b.regularPriceDzd === '') {
      offer.regularPriceDzd = null;
    } else {
      const regVal = Number(b.regularPriceDzd);
      if (!Number.isFinite(regVal) || regVal <= 0) {
        res.status(400).json({ error: 'Regular price must be greater than 0 or left empty.' });
        return;
      }
      offer.regularPriceDzd = regVal;
    }
  }

  offer.gameSlug = game.slug;
  offer.packageId = pkg.id;

  if (typeof b.titleEn === 'string') {
    offer.title = { ...offer.title, en: b.titleEn.trim() || game.name };
  }
  if (typeof b.titleAr === 'string') {
    offer.title = { ...offer.title, ar: b.titleAr.trim() || game.nameAr };
  }
  const defaultDetailEn = pkg.name?.en || `${pkg.amount ?? ''} ${game.currency.en}`.trim();
  const defaultDetailAr = pkg.name?.ar || `${pkg.amount ?? ''} ${game.currency.ar}`.trim();
  if (typeof b.detailEn === 'string') {
    offer.detail = { ...offer.detail, en: b.detailEn.trim() || defaultDetailEn };
  }
  if (typeof b.detailAr === 'string') {
    offer.detail = { ...offer.detail, ar: b.detailAr.trim() || defaultDetailAr };
  }

  const ts = bumpSectionTimestamp('offers');
  try {
    recordAdminActivity('editOffer', `Updated offer for ${game.name}`, `تم تحديث عرض لـ ${game.nameAr}`);
  } catch {
    res.status(500).json({ error: 'Failed to persist offer changes to disk.' });
    return;
  }
  res.set('X-Catalog-Updated-At', String(catalogUpdatedAtMs));
  res.set('X-Section-Updated-At', String(ts));
  res.json(offer);
});

app.delete('/api/admin/offers/:id', requireAdmin, (req, res) => {
  const offer = catalogOffers.find((o) => o.id === req.params.id);
  if (!offer) {
    res.status(404).json({ error: 'Offer not found.' });
    return;
  }
  catalogOffers = catalogOffers.filter((o) => o.id !== req.params.id);
  const ts = bumpSectionTimestamp('offers');
  try {
    recordAdminActivity('deleteOffer', `Removed offer ${offer.title.en}`, `تمت إزالة عرض ${offer.title.ar}`);
  } catch {
    res.status(500).json({ error: 'Failed to persist offer deletion to disk.' });
    return;
  }
  res.set('X-Catalog-Updated-At', String(catalogUpdatedAtMs));
  res.set('X-Section-Updated-At', String(ts));
  res.json({ ok: true, updatedAtMs: ts, sectionTimestamps });
});

// Store settings & Payment methods
app.patch('/api/admin/settings', requireAdmin, (req, res) => {
  const b = req.body ?? {};
  if ('maxQty' in b) {
    const qty = Number(b.maxQty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) {
      res.status(400).json({ error: 'Max quantity must be a whole number between 1 and 99.' });
      return;
    }
    storeSettings.maxQty = qty;
  }
  if ('usdToDzdRate' in b) {
    const rate = Number(b.usdToDzdRate);
    if (!Number.isFinite(rate) || rate < 1 || rate > 10000) {
      res.status(400).json({ error: 'USD to DZD exchange rate must be between 1 and 10000.' });
      return;
    }
    storeSettings.usdToDzdRate = Math.round(rate * 100) / 100;
  }
  if (typeof b.whatsappNumber === 'string') storeSettings.whatsappNumber = b.whatsappNumber.trim();
  if (typeof b.whatsappDisplay === 'string') storeSettings.whatsappDisplay = b.whatsappDisplay.trim();
  if (typeof b.instagramUrl === 'string') storeSettings.instagramUrl = b.instagramUrl.trim();
  if (typeof b.facebookUrl === 'string') storeSettings.facebookUrl = b.facebookUrl.trim();
  if (typeof b.messengerUrl === 'string') storeSettings.messengerUrl = b.messengerUrl.trim();
  if (typeof b.contactEmail === 'string') storeSettings.contactEmail = b.contactEmail.trim();
  if (b.defaultCurrency === 'DZD' || b.defaultCurrency === 'USD') {
    storeSettings.defaultCurrency = b.defaultCurrency;
    storeSettings.currency = b.defaultCurrency;
  }
  if (b.siteImages && typeof b.siteImages === 'object') {
    const imgs = b.siteImages as Partial<SiteImagesSettings>;
    if (imgs.logo !== undefined) {
      const logo = sanitizeImageUrl(imgs.logo);
      if (!logo) {
        res.status(400).json({ error: 'Invalid logo image URL.' });
        return;
      }
      storeSettings.siteImages.logo = logo;
    }
    if (imgs.heroCard1 !== undefined) {
      const h1 = sanitizeImageUrl(imgs.heroCard1);
      if (!h1) {
        res.status(400).json({ error: 'Invalid hero card 1 image URL.' });
        return;
      }
      storeSettings.siteImages.heroCard1 = h1;
    }
    if (imgs.heroCard2 !== undefined) {
      const h2 = sanitizeImageUrl(imgs.heroCard2);
      if (!h2) {
        res.status(400).json({ error: 'Invalid hero card 2 image URL.' });
        return;
      }
      storeSettings.siteImages.heroCard2 = h2;
    }
    if (imgs.heroCard3 !== undefined) {
      const h3 = sanitizeImageUrl(imgs.heroCard3);
      if (!h3) {
        res.status(400).json({ error: 'Invalid hero card 3 image URL.' });
        return;
      }
      storeSettings.siteImages.heroCard3 = h3;
    }
  }
  if (b.intro && typeof b.intro === 'object') {
    const inp = b.intro as Partial<IntroSettings>;
    if (typeof inp.enabled === 'boolean') storeSettings.intro.enabled = inp.enabled;
    if (typeof inp.title === 'string') storeSettings.intro.title = inp.title.trim().slice(0, 40) || 'Celestia';
    if (typeof inp.subtitle === 'string') storeSettings.intro.subtitle = inp.subtitle.trim().slice(0, 60);
    if (typeof inp.durationMs === 'number' && Number.isFinite(inp.durationMs)) {
      storeSettings.intro.durationMs = Math.min(3500, Math.max(1800, Math.round(inp.durationMs)));
    }
    if (typeof inp.showMoon === 'boolean') storeSettings.intro.showMoon = inp.showMoon;
    if (typeof inp.showShootingStar === 'boolean') storeSettings.intro.showShootingStar = inp.showShootingStar;
  }
  const ts = bumpSectionTimestamp('settings');
  try {
    recordAdminActivity('saveSettings', 'Updated store settings', 'تم تحديث إعدادات المتجر');
  } catch {
    res.status(500).json({ error: 'Failed to persist store settings to disk.' });
    return;
  }
  res.set('X-Catalog-Updated-At', String(catalogUpdatedAtMs));
  res.set('X-Section-Updated-At', String(ts));
  res.json({ ...storeSettings, updatedAtMs: ts, sectionTimestamps });
});

app.patch('/api/admin/payment-methods', requireAdmin, (req, res) => {
  const { method, firstName, lastName, accountDetails, instructions } = req.body ?? {};
  const target = paymentMethods.find((m) => m.method === method);
  if (!target) {
    res.status(404).json({ error: 'Payment method not found.' });
    return;
  }
  if (target.method === 'ccp') {
    if (typeof firstName === 'string') {
      target.firstName = firstName.trim().slice(0, 80);
    }
    if (typeof lastName === 'string') {
      target.lastName = lastName.trim().slice(0, 80);
    }
  }
  if (typeof accountDetails === 'string') {
    target.accountDetails = accountDetails.trim().slice(0, 200);
  }
  if (typeof instructions === 'string') {
    target.instructions = instructions.trim().slice(0, 500);
  }
  target.editable = true;
  target.updatedAt = new Date().toISOString();
  const ts = bumpSectionTimestamp('paymentMethods');
  try {
    recordAdminActivity('savePayment', `Updated ${target.method} payment details`, `تم تحديث بيانات دفع ${target.method}`);
  } catch {
    res.status(500).json({ error: 'Failed to persist payment details to disk.' });
    return;
  }
  res.set('X-Catalog-Updated-At', String(catalogUpdatedAtMs));
  res.set('X-Section-Updated-At', String(ts));
  res.json({ ...target, updatedAtMs: ts, sectionTimestamps });
});

async function startServer() {
  const distDir = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    process.env.DISABLE_HMR = 'true';
    app.get('/@vite/client', (_req, res) => {
      res.set('Content-Type', 'application/javascript; charset=utf-8');
      res.set('Cache-Control', 'no-store');
      res.send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
let lastInsertedStyle;
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => {
        lastInsertedStyle = undefined;
      }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement("afterend", style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll(\`link[rel="stylesheet"][data-vite-dev-id="\${CSS.escape(id)}"]\`).forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return \`\${pathname}?\${queryToInject}\${search ? "&" + search.slice(1) : ""}\${hash || ""}\`;
}
export class ErrorOverlay {}
`);
    });
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Celestia Store listening on http://localhost:${PORT}`);
  });
}

startServer();
