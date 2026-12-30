import React, { useEffect, useState } from 'react';
import { Check, Copy, FileText, ShieldCheck, Upload, X } from 'lucide-react';
import { AccountAuthNotice } from '../components/AccountAuthNotice';
import { PageHead } from '../components/PageHead';
import { PriceDisplay, QtyPriceLine } from '../components/PriceDisplay';
import { useCart, type CartLine } from '../context/CartContext';
import { useI18n } from '../context/I18nContext';
import { Link, useRouter } from '../context/RouterContext';
import { useStore } from '../context/StoreContext';
import {
  HEARTOPIA_FIELDS,
  ROBLOX_FIELDS,
  cleanPlayerId,
  cleanServerValue,
  containsSecretKeyword,
  getIdRule,
  getServerRule,
  isAccountAuthGame,
  isPlayerIdValid,
  isServerValid,
  isValidAccountEmail,
} from '../lib/orderValidation';
import { saveOrderEntry } from '../lib/savedOrders';
import { loadCloudPaymentMethods } from '../lib/firestoreStore';
import { formatPkgLabel, normalizeAlgerianPhone } from '../data/i18n';
import { CartSummaryRows } from './CartPage';

type PaymentMethodKey = 'baridimob' | 'ccp' | 'binance';

interface PaymentMethodInfo {
  method: PaymentMethodKey;
  firstName?: string;
  lastName?: string;
  accountDetails: string;
  instructions: string;
}

interface AccountEntry {
  id: string;
  server: string;
  platform: string;
  accountEmail: string;
}

const EMPTY_ACCOUNT_ENTRY: AccountEntry = {
  id: '',
  server: '',
  platform: '',
  accountEmail: '',
};

const SECRET_RE =
  /password|passcode|mot de passe|otp|token|كلمة (?:ال)?(?:مرور|سر)|رمز التحقق/iu;

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

export function CheckoutPage() {
  const { t, lang } = useI18n();
  const { settings, currency, resolveImageSrc, handleImageError, refreshNotifications } = useStore();
  const { lines, knownSubtotal, unpricedCount, total, removeMany } = useCart();
  const { navigate } = useRouter();

  const [details, setDetails] = useState({
    name: '',
    phone: '',
    paymentTime: '',
    note: '',
  });
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodKey | ''>('');
  const [methods, setMethods] = useState<PaymentMethodInfo[]>([
    { method: 'baridimob', accountDetails: '00799999004286915497', instructions: '' },
    { method: 'ccp', firstName: '', lastName: '', accountDetails: '', instructions: '' },
    {
      method: 'binance',
      accountDetails: '1179610083',
      instructions: 'Use the provided Binance ID. Confirm the asset and network before sending.',
    },
  ]);

  const [accounts, setAccounts] = useState<Record<string, AccountEntry>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState('');
  const [receiptErr, setReceiptErr] = useState('');
  const [copiedDetails, setCopiedDetails] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitErr, setSubmitErr] = useState('');

  const receiptEmail =
    settings.contactEmail &&
    settings.contactEmail.trim().toLowerCase() !== 'antar.fatima.zohra1213@gmail.com'
      ? settings.contactEmail.trim()
      : 'celestia.crystals00@gmail.com';

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/order-payment-methods', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      loadCloudPaymentMethods().catch(() => null),
    ]).then(([serverData, cloudData]) => {
      if (!active) return;
      const serverMs = Number(serverData?.updatedAtMs) || 0;
      const cloudMs = Number(cloudData?.updatedAtMs) || 0;
      if (cloudData && cloudData.methods.length > 0 && cloudMs >= serverMs && (cloudMs > 0 || !serverData?.methods)) {
        const byMethod = new Map<PaymentMethodKey, PaymentMethodInfo>();
        if (Array.isArray(serverData?.methods)) {
          for (const m of serverData.methods as PaymentMethodInfo[]) {
            byMethod.set(m.method, m);
          }
        }
        for (const cm of cloudData.methods) {
          byMethod.set(cm.method, {
            method: cm.method,
            ...(cm.method === 'ccp'
              ? { firstName: cm.firstName ?? '', lastName: cm.lastName ?? '' }
              : {}),
            accountDetails: cm.accountDetails,
            instructions: cm.instructions,
          });
        }
        setMethods((prev) => prev.map((item) => byMethod.get(item.method) ?? item));
      } else if (Array.isArray(serverData?.methods) && serverData.methods.length > 0) {
        setMethods(serverData.methods);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!receiptFile || !receiptFile.type.startsWith('image/')) {
      setReceiptPreview('');
      return;
    }
    const url = URL.createObjectURL(receiptFile);
    setReceiptPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [receiptFile]);

  const selectedMethodInfo = methods.find((m) => m.method === paymentMethod);

  const validateAll = (): Record<string, string> => {
    const next: Record<string, string> = {};
    const trimmedName = details.name.trim();
    if (SECRET_RE.test(trimmedName)) {
      next.name = t.checkout.errNameSecret;
    } else if (trimmedName.length < 2 || trimmedName.length > 80) {
      next.name = t.checkout.errName;
    }

    if (!paymentMethod) {
      next.paymentMethod = t.checkout.errPaymentMethod;
    }

    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/u.test(details.paymentTime)) {
      next.paymentTime = t.checkout.errPaymentTime;
    }

    if (details.phone.trim() && !normalizeAlgerianPhone(details.phone)) {
      next.phone = t.checkout.errPhone;
    }

    lines.forEach((line: CartLine, idx: number) => {
      const entry = accounts[line.key] ?? EMPTY_ACCOUNT_ENTRY;
      const isHeartopia = line.game.slug === 'heartopia';
      const isRoblox = line.game.slug === 'roblox';

      const idLabel = isHeartopia
        ? HEARTOPIA_FIELDS.uidLabel[lang]
        : isRoblox
          ? ROBLOX_FIELDS.usernameLabel[lang]
          : line.game.accountLabel[lang];

      if (!entry.id.trim()) {
        next[`id-${idx}`] = t.checkout.errId(idLabel);
      } else if (SECRET_RE.test(entry.id) || containsSecretKeyword(entry.id)) {
        next[`id-${idx}`] = t.checkout.errSecret;
      } else if (!isPlayerIdValid(line.game.slug, entry.id)) {
        next[`id-${idx}`] = t.checkout.errIdFormat(getIdRule(line.game.slug).format[lang]);
      }

      if (isHeartopia) {
        const trimmedServer = entry.server.trim();
        if (!trimmedServer) {
          next[`server-${idx}`] = t.checkout.errServer(HEARTOPIA_FIELDS.serverLabel[lang]);
        } else if (containsSecretKeyword(trimmedServer)) {
          next[`server-${idx}`] = t.checkout.errSecret;
        }

        const trimmedEmail = entry.accountEmail.trim();
        if (!trimmedEmail || !isValidAccountEmail(trimmedEmail)) {
          next[`accountEmail-${idx}`] =
            lang === 'ar'
              ? 'يرجى إدخال بريد إلكتروني صحيح للحساب.'
              : 'Please enter a valid account email address.';
        } else if (containsSecretKeyword(trimmedEmail)) {
          next[`accountEmail-${idx}`] = t.checkout.errSecret;
        }
      }

      if (line.game.server) {
        if (!entry.server.trim()) {
          next[`server-${idx}`] = t.checkout.errServer(line.game.server.label[lang]);
        } else if (!isServerValid(line.game.slug, line.game.server, entry.server)) {
          next[`server-${idx}`] =
            line.game.server.kind === 'select'
              ? t.checkout.errServer(line.game.server.label[lang])
              : t.checkout.errServerFormat(getServerRule(line.game.slug).format[lang]);
        }
      }

      if (line.game.platform && !isServerValid(line.game.slug, line.game.platform, entry.platform)) {
        next[`platform-${idx}`] = t.checkout.errServer(line.game.platform.label[lang]);
      }
    });

    if (SECRET_RE.test(details.note) || containsSecretKeyword(details.note)) {
      next.note = t.checkout.errNote;
    }

    return next;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitErr('');

    const nextErrs = validateAll();
    setErrors(nextErrs);
    const firstKey = Object.keys(nextErrs)[0];
    if (firstKey) {
      document.getElementById(`co-${firstKey}`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        customerName: details.name.trim(),
        customerPhone: normalizeAlgerianPhone(details.phone) ?? '',
        customerEmail: null,
        customerLanguage: lang,
        currency,
        items: lines.map((line) => {
          const entry = accounts[line.key] ?? EMPTY_ACCOUNT_ENTRY;
          const isHeartopia = line.game.slug === 'heartopia';
          const serverVal = isHeartopia
            ? entry.server.trim().slice(0, 80)
            : line.game.server
              ? line.game.server.kind === 'select'
                ? entry.server
                : cleanServerValue(line.game.slug, line.game.server, entry.server)
              : null;
          return {
            gameSlug: line.game.slug,
            gameName: line.game.name,
            gameNameAr: line.game.nameAr,
            itemLabel: formatPkgLabel(line.game, line.pkg, 'en'),
            itemLabelAr: formatPkgLabel(line.game, line.pkg, 'ar'),
            quantity: line.qty,
            playerId: cleanPlayerId(line.game.slug, entry.id),
            accountEmail: isHeartopia ? entry.accountEmail.trim().slice(0, 120) : null,
            server: serverVal || null,
            platform: line.game.platform ? entry.platform || null : null,
            unitDzd: line.unit,
            lineTotalDzd: line.lineTotal,
          };
        }),
        knownSubtotalDzd: knownSubtotal,
        requestedTotalDzd: total,
        unpricedCount,
        paymentMethod,
        paymentTime: details.paymentTime,
        paymentProofFileName: receiptFile?.name ?? null,
        note: details.note.trim() || null,
      };

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => null);
        throw new Error(typeof errBody?.error === 'string' ? errBody.error : 'submit_failed');
      }
      const data: { reference: string; trackingToken: string; trackingPath: string } =
        await res.json();

      saveOrderEntry({
        reference: data.reference,
        token: data.trackingToken,
        createdAt: new Date().toISOString(),
      });
      void refreshNotifications();
      removeMany(lines.map((l) => l.key));
      navigate(data.trackingPath);
    } catch (err) {
      setSubmitErr(
        err instanceof Error && err.message !== 'submit_failed' ? err.message : t.checkout.errSummary
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (lines.length === 0) {
    return (
      <>
        <PageHead eyebrow={t.checkout.eyebrow} title={t.checkout.title} />
        <div className="mx-auto max-w-lg px-5 pt-10">
          <div className="soft-card rounded-[2rem] p-10 text-center">
            <h2 className="text-2xl">{t.checkout.empty}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{t.checkout.emptyBody}</p>
            <Link href="/games" className="btn-rose mt-6 inline-block rounded-full px-6 py-3 text-sm font-bold">
              {t.cart.browse}
            </Link>
          </div>
        </div>
      </>
    );
  }

  const inputBase =
    'mt-1.5 h-12 w-full rounded-2xl border bg-card px-4 text-base outline-none transition focus:border-[hsl(var(--rose))] md:text-sm';

  return (
    <>
      <PageHead eyebrow={t.checkout.eyebrow} title={t.checkout.title}>
        {t.checkout.sub}
      </PageHead>

      <div className="mx-auto max-w-6xl px-5 pt-8">
        <form onSubmit={handleSubmit} noValidate className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
          <div className="min-w-0 space-y-6">
            {/* Contact Details */}
            <section className="soft-card rounded-[1.8rem] p-6">
              <h2 className="text-2xl">{t.checkout.details}</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="co-name" className="text-sm font-bold">
                    {t.checkout.name} <span className="text-destructive">*</span>
                  </label>
                  <input
                    id="co-name"
                    required
                    value={details.name}
                    onChange={(e) => {
                      setDetails((d) => ({ ...d, name: e.target.value }));
                      setErrors((er) => ({ ...er, name: '' }));
                    }}
                    placeholder={t.checkout.namePh}
                    className={`${inputBase} ${errors.name ? 'border-destructive' : 'border-input'}`}
                  />
                  <p className="mt-1 text-xs text-muted-foreground">{t.checkout.nameHint}</p>
                  {errors.name && (
                    <p role="alert" className="mt-1 text-xs font-semibold text-destructive">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="co-phone" className="text-sm font-bold">
                    {t.checkout.phone}{' '}
                    <span className="font-normal text-muted-foreground">{t.checkout.optional}</span>
                  </label>
                  <input
                    id="co-phone"
                    type="tel"
                    dir="ltr"
                    value={details.phone}
                    onChange={(e) => {
                      setDetails((d) => ({ ...d, phone: e.target.value }));
                      setErrors((er) => ({ ...er, phone: '' }));
                    }}
                    placeholder={t.checkout.phonePh}
                    className={`${inputBase} rtl:text-right ${errors.phone ? 'border-destructive' : 'border-input'}`}
                  />
                  <p className="mt-1 text-xs text-muted-foreground">{t.checkout.phonePrivacyNote}</p>
                  {errors.phone && (
                    <p role="alert" className="mt-1 text-xs font-semibold text-destructive">
                      {errors.phone}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Payment Method */}
            <section className="soft-card rounded-[1.8rem] p-6">
              <h2 className="text-2xl">
                {t.checkout.paymentMethod} <span className="text-destructive">*</span>
              </h2>

              <div className="mt-4 space-y-2.5" id="co-paymentMethod" role="radiogroup">
                {(['baridimob', 'ccp', 'binance'] as const).map((mKey) => {
                  const active = paymentMethod === mKey;
                  return (
                    <button
                      key={mKey}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        setPaymentMethod(mKey);
                        setErrors((er) => ({ ...er, paymentMethod: '' }));
                        setCopiedDetails(false);
                      }}
                      data-testid={`button-payment-${mKey}`}
                      className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-start text-sm font-bold transition ${
                        active
                          ? 'border-[hsl(var(--rose))] bg-secondary/70 text-[hsl(var(--wine))] shadow-sm'
                          : 'border-border bg-card text-[hsl(var(--wine))] hover:bg-secondary/40'
                      }`}
                    >
                      <span
                        className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${
                          active ? 'border-[hsl(var(--wine))]' : 'border-muted-foreground/50'
                        }`}
                      >
                        {active && <span className="h-2.5 w-2.5 rounded-full bg-[hsl(var(--wine))]" />}
                      </span>
                      <span>{t.checkout.paymentOptions[mKey]}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2.5 text-xs text-muted-foreground">{t.checkout.paymentMethodNote}</p>
              {errors.paymentMethod && (
                <p role="alert" className="mt-2 text-xs font-semibold text-destructive">
                  {errors.paymentMethod}
                </p>
              )}

              {selectedMethodInfo && (
                <div
                  className="mt-4 space-y-3 rounded-2xl bg-secondary/70 p-4 text-sm"
                  data-testid={`box-payment-details-${selectedMethodInfo.method}`}
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-[hsl(var(--rose))] rtl:normal-case rtl:tracking-normal">
                    {t.checkout.paymentDetails}
                  </p>

                  {selectedMethodInfo.method === 'ccp' ? (
                    selectedMethodInfo.firstName ||
                    selectedMethodInfo.lastName ||
                    selectedMethodInfo.accountDetails ? (
                      <div className="space-y-2.5">
                        {(selectedMethodInfo.firstName || selectedMethodInfo.lastName) && (
                          <div className="grid gap-2 sm:grid-cols-2">
                            {selectedMethodInfo.firstName && (
                              <div className="rounded-xl bg-card px-3.5 py-2.5">
                                <p className="text-[11px] font-bold text-muted-foreground">
                                  {t.checkout.ccpFirstName}
                                </p>
                                <p className="mt-0.5 font-bold text-[hsl(var(--wine))]">
                                  {selectedMethodInfo.firstName}
                                </p>
                              </div>
                            )}
                            {selectedMethodInfo.lastName && (
                              <div className="rounded-xl bg-card px-3.5 py-2.5">
                                <p className="text-[11px] font-bold text-muted-foreground">
                                  {t.checkout.ccpLastName}
                                </p>
                                <p className="mt-0.5 font-bold text-[hsl(var(--wine))]">
                                  {selectedMethodInfo.lastName}
                                </p>
                              </div>
                            )}
                          </div>
                        )}

                        {selectedMethodInfo.accountDetails && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-card px-3.5 py-2.5">
                            <div className="min-w-0">
                              <p className="text-[11px] font-bold text-muted-foreground">
                                {t.checkout.ccpAccountNumber}
                              </p>
                              <code
                                dir="ltr"
                                className="mt-0.5 block break-all font-mono text-sm font-bold text-[hsl(var(--wine))]"
                              >
                                {selectedMethodInfo.accountDetails}
                              </code>
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(selectedMethodInfo.accountDetails);
                                  setCopiedDetails(true);
                                  window.setTimeout(() => setCopiedDetails(false), 2000);
                                } catch {
                                  // ignore
                                }
                              }}
                              className="btn-outline inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold"
                            >
                              {copiedDetails ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                              {copiedDetails ? t.checkout.copied : t.checkout.copyPaymentDetails}
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        {t.checkout.paymentDetailsUnavailable}
                      </p>
                    )
                  ) : selectedMethodInfo.accountDetails ? (
                    <div className="space-y-1.5">
                      {selectedMethodInfo.method === 'binance' && (
                        <p className="text-xs font-bold text-[hsl(var(--wine))]">
                          {t.checkout.binancePayId}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <code
                          dir="ltr"
                          className="min-w-0 break-all rounded-xl bg-card px-3 py-2 font-mono text-sm font-bold text-[hsl(var(--wine))]"
                        >
                          {selectedMethodInfo.accountDetails}
                        </code>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(selectedMethodInfo.accountDetails);
                              setCopiedDetails(true);
                              window.setTimeout(() => setCopiedDetails(false), 2000);
                            } catch {
                              // ignore
                            }
                          }}
                          className="btn-outline inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold"
                        >
                          {copiedDetails ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          {copiedDetails ? t.checkout.copied : t.checkout.copyPaymentDetails}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      {t.checkout.paymentDetailsUnavailable}
                    </p>
                  )}

                  {selectedMethodInfo.instructions && (
                    <p className="text-xs text-[hsl(var(--wine))]">
                      {selectedMethodInfo.method === 'binance' &&
                      selectedMethodInfo.instructions ===
                        'Use the provided Binance ID. Confirm the asset and network before sending.'
                        ? t.checkout.binanceDefaultInstructions
                        : selectedMethodInfo.instructions}
                    </p>
                  )}

                  {selectedMethodInfo.method === 'baridimob' && (
                    <div
                      data-testid="notice-baridimob-email-receipt"
                      className="rounded-xl border border-[hsl(var(--rose))]/45 bg-card p-3.5 text-xs leading-relaxed text-[hsl(var(--wine))]"
                    >
                      <p className="font-bold">{t.checkout.baridimobNoticeTitle}</p>
                      <p className="mt-1 text-foreground/85">{t.checkout.baridimobNoticeBody}</p>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <a
                          href={`mailto:${receiptEmail}`}
                          dir="ltr"
                          data-testid="link-baridimob-email"
                          className="min-w-0 break-all font-mono font-bold text-[hsl(var(--rose))] underline underline-offset-2"
                        >
                          {receiptEmail}
                        </a>
                        <button
                          type="button"
                          data-testid="button-copy-baridimob-email"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(receiptEmail);
                              setCopiedEmail(true);
                              window.setTimeout(() => setCopiedEmail(false), 2000);
                            } catch {
                              // ignore
                            }
                          }}
                          className="btn-outline inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold"
                        >
                          {copiedEmail ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          {copiedEmail ? t.checkout.emailCopied : t.checkout.copyEmail}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="co-paymentTime" className="text-sm font-bold">
                    {t.checkout.paymentTime} <span className="text-destructive">*</span>
                  </label>
                  <input
                    id="co-paymentTime"
                    type="time"
                    dir="ltr"
                    required
                    value={details.paymentTime}
                    onChange={(e) => {
                      setDetails((d) => ({ ...d, paymentTime: e.target.value }));
                      setErrors((er) => ({ ...er, paymentTime: '' }));
                    }}
                    className={`${inputBase} rtl:text-right ${errors.paymentTime ? 'border-destructive' : 'border-input'}`}
                  />
                  <p className="mt-1 text-xs text-muted-foreground">{t.checkout.paymentTimeHint}</p>
                  {errors.paymentTime && (
                    <p role="alert" className="mt-1 text-xs font-semibold text-destructive">
                      {errors.paymentTime}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="co-receipt" className="text-sm font-bold">
                    {t.checkout.receiptLabel}{' '}
                    <span className="font-normal text-muted-foreground">{t.checkout.receiptOptional}</span>
                  </label>
                  {!receiptFile ? (
                    <label
                      htmlFor="co-receipt"
                      className="mt-1.5 flex h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-background/70 px-4 text-xs font-bold text-[hsl(var(--wine))] transition hover:bg-secondary/60"
                    >
                      <Upload className="h-4 w-4" />
                      {t.checkout.receiptChoose}
                      <input
                        id="co-receipt"
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,.pdf"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          setReceiptErr('');
                          if (!file) return;
                          if (!ALLOWED_MIME.has(file.type)) {
                            setReceiptErr(t.checkout.receiptUnsupported);
                            return;
                          }
                          if (file.size > MAX_FILE_BYTES) {
                            setReceiptErr(t.checkout.receiptTooLarge);
                            return;
                          }
                          setReceiptFile(file);
                        }}
                      />
                    </label>
                  ) : (
                    <div className="mt-1.5 flex items-center justify-between gap-2 rounded-2xl border border-border bg-background/70 px-3 py-2">
                      <div className="flex min-w-0 items-center gap-2">
                        {receiptPreview ? (
                          <img
                            src={receiptPreview}
                            alt=""
                            className="h-8 w-8 rounded-lg object-cover"
                          />
                        ) : (
                          <FileText className="h-5 w-5 shrink-0 text-[hsl(var(--wine))]" />
                        )}
                        <span className="truncate text-xs font-semibold">{receiptFile.name}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setReceiptFile(null)}
                        aria-label={t.checkout.receiptRemove}
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-full hover:bg-secondary"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                  <p className="mt-1 text-xs text-muted-foreground">{t.checkout.receiptUploadHint}</p>
                  {receiptErr && (
                    <p role="alert" className="mt-1 text-xs font-semibold text-destructive">
                      {receiptErr}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Game Accounts */}
            <section className="soft-card rounded-[1.8rem] p-6">
              <h2 className="text-2xl">{t.checkout.accounts}</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {t.checkout.accountsNote}
              </p>

              <div className="mt-5 space-y-4">
                {lines.map((line, idx) => {
                  const entry = accounts[line.key] ?? EMPTY_ACCOUNT_ENTRY;
                  const isHeartopia = line.game.slug === 'heartopia';
                  const isRoblox = line.game.slug === 'roblox';
                  const authSlug = isAccountAuthGame(line.game.slug) ? line.game.slug : null;
                  const idKey = `id-${idx}`;
                  const srvKey = `server-${idx}`;
                  const emailKey = `accountEmail-${idx}`;
                  const pltKey = `platform-${idx}`;
                  const idRule = getIdRule(line.game.slug);
                  const idValid = isPlayerIdValid(line.game.slug, entry.id);
                  const idInvalid = Boolean(errors[idKey]) || (touched[idKey] && !idValid);

                  const srvRule = line.game.server?.kind === 'text' ? getServerRule(line.game.slug) : null;
                  const srvValid = line.game.server
                    ? isServerValid(line.game.slug, line.game.server, entry.server)
                    : true;
                  const srvInvalid =
                    Boolean(errors[srvKey]) || (Boolean(line.game.server) && touched[srvKey] && !srvValid);

                  return (
                    <fieldset
                      key={line.key}
                      className="rounded-[1.4rem] border border-border bg-background/60 p-4"
                      data-testid={`fieldset-account-${line.pkg.id}`}
                    >
                      <legend className="px-2 font-bold text-[hsl(var(--wine))]">
                        <bdi>{lang === 'ar' ? line.game.nameAr : line.game.name}</bdi>{' '}
                        <span className="text-xs font-semibold text-muted-foreground">
                          {formatPkgLabel(line.game, line.pkg, lang)}{' '}
                          <bdi dir="ltr">× {line.qty}</bdi>
                        </span>
                      </legend>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label htmlFor={`co-${idKey}`} className="text-sm font-bold">
                            {isHeartopia
                              ? HEARTOPIA_FIELDS.uidLabel[lang]
                              : isRoblox
                                ? ROBLOX_FIELDS.usernameLabel[lang]
                                : line.game.accountLabel[lang]}
                            {(isHeartopia || isRoblox) && (
                              <>
                                {' '}
                                <span className="text-destructive">*</span>
                              </>
                            )}
                          </label>
                          <input
                            id={`co-${idKey}`}
                            required
                            dir="ltr"
                            inputMode={idRule.inputMode}
                            autoComplete="off"
                            data-testid={`input-account-id-${line.game.slug}`}
                            placeholder={
                              isHeartopia
                                ? HEARTOPIA_FIELDS.uidPlaceholder[lang]
                                : isRoblox
                                  ? ROBLOX_FIELDS.usernamePlaceholder[lang]
                                  : line.game.accountPlaceholder[lang]
                            }
                            value={entry.id}
                            onChange={(e) => {
                              const val = e.target.value;
                              setAccounts((prev) => ({
                                ...prev,
                                [line.key]: { ...entry, id: val },
                              }));
                              setErrors((er) => ({ ...er, [idKey]: '' }));
                            }}
                            onBlur={() => setTouched((tc) => ({ ...tc, [idKey]: true }))}
                            className={`${inputBase} rtl:text-right ${idInvalid ? 'border-destructive' : 'border-input'}`}
                          />
                          <p className="mt-1 text-xs text-muted-foreground">
                            {isHeartopia
                              ? HEARTOPIA_FIELDS.uidHint[lang]
                              : isRoblox
                                ? ROBLOX_FIELDS.usernameHint[lang]
                                : line.game.accountHint[lang]}
                          </p>
                          <p
                            className={`mt-1 text-xs font-semibold ${
                              idInvalid
                                ? 'text-destructive'
                                : entry.id.trim() && idValid
                                  ? 'text-[hsl(var(--wine))]'
                                  : 'text-muted-foreground'
                            }`}
                          >
                            {errors[idKey] ||
                              (entry.id.trim()
                                ? idValid
                                  ? t.checkout.idFormatValid
                                  : t.checkout.errIdFormat(idRule.format[lang])
                                : t.checkout.idFormatHint(idRule.format[lang]))}
                          </p>
                        </div>

                        {isHeartopia && (
                          <>
                            <div>
                              <label htmlFor={`co-${srvKey}`} className="text-sm font-bold">
                                {HEARTOPIA_FIELDS.serverLabel[lang]}{' '}
                                <span className="text-destructive">*</span>
                              </label>
                              <input
                                id={`co-${srvKey}`}
                                required
                                autoComplete="off"
                                maxLength={80}
                                data-testid="input-server-heartopia"
                                placeholder={HEARTOPIA_FIELDS.serverPlaceholder[lang]}
                                value={entry.server}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setAccounts((prev) => ({
                                    ...prev,
                                    [line.key]: { ...entry, server: val },
                                  }));
                                  setErrors((er) => ({ ...er, [srvKey]: '' }));
                                }}
                                onBlur={() => setTouched((tc) => ({ ...tc, [srvKey]: true }))}
                                className={`${inputBase} ${
                                  errors[srvKey] ? 'border-destructive' : 'border-input'
                                }`}
                              />
                              <p className="mt-1 text-xs text-muted-foreground">
                                {HEARTOPIA_FIELDS.serverHint[lang]}
                              </p>
                              {errors[srvKey] && (
                                <p role="alert" className="mt-1 text-xs font-semibold text-destructive">
                                  {errors[srvKey]}
                                </p>
                              )}
                            </div>

                            <div className="sm:col-span-2">
                              <label htmlFor={`co-${emailKey}`} className="text-sm font-bold">
                                {HEARTOPIA_FIELDS.emailLabel[lang]}{' '}
                                <span className="text-destructive">*</span>
                              </label>
                              <input
                                id={`co-${emailKey}`}
                                type="email"
                                required
                                dir="ltr"
                                autoComplete="email"
                                maxLength={120}
                                data-testid="input-account-email-heartopia"
                                placeholder={HEARTOPIA_FIELDS.emailPlaceholder[lang]}
                                value={entry.accountEmail}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setAccounts((prev) => ({
                                    ...prev,
                                    [line.key]: { ...entry, accountEmail: val },
                                  }));
                                  setErrors((er) => ({ ...er, [emailKey]: '' }));
                                }}
                                onBlur={() => setTouched((tc) => ({ ...tc, [emailKey]: true }))}
                                className={`${inputBase} rtl:text-right ${
                                  errors[emailKey] ? 'border-destructive' : 'border-input'
                                }`}
                              />
                              <p className="mt-1 text-xs text-muted-foreground">
                                {HEARTOPIA_FIELDS.emailHint[lang]}
                              </p>
                              {errors[emailKey] && (
                                <p role="alert" className="mt-1 text-xs font-semibold text-destructive">
                                  {errors[emailKey]}
                                </p>
                              )}
                            </div>
                          </>
                        )}

                        {line.game.server && !isHeartopia && (
                          <div>
                            <label htmlFor={`co-${srvKey}`} className="text-sm font-bold">
                              {line.game.server.label[lang]}
                            </label>
                            {line.game.server.kind === 'select' ? (
                              <select
                                id={`co-${srvKey}`}
                                required
                                value={entry.server}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setAccounts((prev) => ({
                                    ...prev,
                                    [line.key]: { ...entry, server: val },
                                  }));
                                  setErrors((er) => ({ ...er, [srvKey]: '' }));
                                }}
                                onBlur={() => setTouched((tc) => ({ ...tc, [srvKey]: true }))}
                                className={`${inputBase} ${srvInvalid ? 'border-destructive' : 'border-input'}`}
                              >
                                <option value="">
                                  {t.checkout.choose(line.game.server.label[lang])}
                                </option>
                                {line.game.server.options.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label[lang]}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <>
                                <input
                                  id={`co-${srvKey}`}
                                  required
                                  inputMode={srvRule?.inputMode}
                                  autoComplete="off"
                                  placeholder={line.game.server.placeholder[lang]}
                                  value={entry.server}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setAccounts((prev) => ({
                                      ...prev,
                                      [line.key]: { ...entry, server: val },
                                    }));
                                    setErrors((er) => ({ ...er, [srvKey]: '' }));
                                  }}
                                  onBlur={() => setTouched((tc) => ({ ...tc, [srvKey]: true }))}
                                  className={`${inputBase} ${
                                    srvInvalid ? 'border-destructive' : 'border-input'
                                  }`}
                                />
                                {line.game.server.hint && (
                                  <p className="mt-1 text-xs text-muted-foreground">
                                    {line.game.server.hint[lang]}
                                  </p>
                                )}
                              </>
                            )}
                            {errors[srvKey] && (
                              <p role="alert" className="mt-1 text-xs font-semibold text-destructive">
                                {errors[srvKey]}
                              </p>
                            )}
                          </div>
                        )}

                        {line.game.platform && line.game.platform.kind === 'select' && (
                          <div>
                            <label htmlFor={`co-${pltKey}`} className="text-sm font-bold">
                              {line.game.platform.label[lang]}
                            </label>
                            <select
                              id={`co-${pltKey}`}
                              required
                              value={entry.platform}
                              onChange={(e) => {
                                const val = e.target.value;
                                setAccounts((prev) => ({
                                  ...prev,
                                  [line.key]: { ...entry, platform: val },
                                }));
                                setErrors((er) => ({ ...er, [pltKey]: '' }));
                              }}
                              className={`${inputBase} ${
                                errors[pltKey] ? 'border-destructive' : 'border-input'
                              }`}
                            >
                              <option value="">
                                {t.checkout.choose(line.game.platform.label[lang])}
                              </option>
                              {line.game.platform.options.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label[lang]}
                                </option>
                              ))}
                            </select>
                            {errors[pltKey] && (
                              <p role="alert" className="mt-1 text-xs font-semibold text-destructive">
                                {errors[pltKey]}
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      {authSlug && (
                        <div className="mt-4">
                          <AccountAuthNotice slug={authSlug} compact />
                        </div>
                      )}

                      {line.game.note && !authSlug && (
                        <p className="mt-3 rounded-xl bg-secondary p-2.5 text-xs text-[hsl(var(--wine))]">
                          {line.game.note[lang]}
                        </p>
                      )}
                    </fieldset>
                  );
                })}
              </div>
            </section>

            {/* Notes */}
            <div className="px-1">
              <label htmlFor="co-note" className="text-sm font-bold">
                {t.checkout.notes}{' '}
                <span className="font-normal text-muted-foreground">{t.checkout.optional}</span>
              </label>
              <textarea
                id="co-note"
                rows={3}
                value={details.note}
                onChange={(e) => {
                  setDetails((d) => ({ ...d, note: e.target.value }));
                  setErrors((er) => ({ ...er, note: '' }));
                }}
                placeholder={t.checkout.notesPh}
                className="mt-1.5 w-full rounded-2xl border border-input bg-card p-3.5 text-base outline-none focus:border-[hsl(var(--rose))] md:text-sm"
              />
              {errors.note && (
                <p role="alert" className="mt-1 text-xs font-semibold text-destructive">
                  {errors.note}
                </p>
              )}
              <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--rose))]" />
                {t.checkout.privacy}
              </p>
            </div>

            {submitErr && (
              <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm font-semibold text-destructive">
                {submitErr}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              data-testid="button-submit-order"
              className="btn-rose flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-bold disabled:opacity-60"
            >
              {submitting ? t.checkout.submitting : t.checkout.submit}
            </button>
          </div>

          <aside className="soft-card h-fit rounded-[1.8rem] p-6 lg:sticky lg:top-24">
            <div className="flex items-baseline justify-between">
              <h2 className="text-2xl">{t.checkout.summary}</h2>
              <Link
                href="/cart"
                className="text-sm font-bold text-[hsl(var(--rose))] hover:underline"
                data-testid="link-edit-cart"
              >
                {t.checkout.edit}
              </Link>
            </div>
            <ul className="mt-5 space-y-4">
              {lines.map((line) => {
                const rawImg = line.pkg.image || line.game.image;
                return (
                  <li key={line.key} className="flex items-center gap-3">
                    <img
                      src={resolveImageSrc(rawImg)}
                      alt={lang === 'ar' ? line.game.nameAr : line.game.name}
                      referrerPolicy="no-referrer"
                      onError={() => handleImageError(rawImg)}
                      className="h-12 w-12 shrink-0 rounded-full object-cover"
                    />
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="truncate font-bold leading-tight">
                        <bdi>{lang === 'ar' ? line.game.nameAr : line.game.name}</bdi>
                      </p>
                      <p className="flex flex-wrap items-baseline gap-1 text-xs text-muted-foreground">
                        <span>{formatPkgLabel(line.game, line.pkg, lang)}</span>
                        <span aria-hidden="true">·</span>
                        <QtyPriceLine qty={line.qty} unitDzd={line.unit} shortOnRequest />
                      </p>
                    </div>
                    <p className="text-end text-xs font-bold">
                      {line.lineTotal === null ? (
                        t.price.onRequestShort
                      ) : (
                        <PriceDisplay amountDzd={line.lineTotal} />
                      )}
                    </p>
                  </li>
                );
              })}
            </ul>
            <div className="mt-6 border-t border-border pt-4">
              <CartSummaryRows testPrefix="text-checkout" />
            </div>
          </aside>
        </form>
      </div>
    </>
  );
}
