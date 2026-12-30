import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { PriceDisplay } from '../components/PriceDisplay';
import { useI18n } from '../context/I18nContext';
import { Link, useRouter } from '../context/RouterContext';
import { HEARTOPIA_FIELDS, ROBLOX_FIELDS } from '../lib/orderValidation';
import { STATUS_COLORS, type PublicOrderDetails } from './OrderTrackingPage';

export function OrderStatusPage({ reference }: { reference: string }) {
  const { t, lang } = useI18n();
  const { hash } = useRouter();
  const token = hash.startsWith('#') ? decodeURIComponent(hash.slice(1)) : '';

  const [order, setOrder] = useState<PublicOrderDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/orders/${encodeURIComponent(reference)}/status`, {
      headers: token ? { 'X-Order-Access-Token': token } : {},
    })
      .then((res) => {
        if (!res.ok) throw new Error('not_found');
        return res.json();
      })
      .then((json: PublicOrderDetails) => {
        if (active) {
          setOrder(json);
          setError(false);
        }
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reference, token]);

  const fmtDate = (iso: string) =>
    new Intl.DateTimeFormat(lang === 'ar' ? 'ar-DZ' : 'en-DZ', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16 text-center text-sm text-muted-foreground">
        {t.orders.loading}
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-lg px-5 py-16 text-center">
        <div className="soft-card rounded-[1.8rem] p-8">
          <p className="text-sm text-[hsl(var(--wine))]">{t.orders.trackingLoadError}</p>
          <Link href="/order-tracking" className="btn-rose mt-5 inline-flex rounded-full px-6 py-3 text-sm font-bold">
            {t.orders.trackingCenterLink}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl min-w-0 px-5 py-10 sm:py-14">
      <div className="soft-card min-w-0 rounded-[1.8rem] p-6 sm:p-8">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="eyebrow">{t.orders.trackingTitle}</p>
            <h1 className="mt-1 break-words font-mono text-2xl text-[hsl(var(--wine))]" dir="ltr">
              {order.reference}
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              {t.orders.submitted}: {fmtDate(order.createdAt)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {t.orders.paymentMethod}:{' '}
              {order.paymentMethod
                ? t.checkout.paymentOptions[order.paymentMethod]
                : t.orders.paymentMethodNotRecorded}
              {order.paymentTime ? (
                <>
                  {' '}
                  · <bdi dir="ltr">{order.paymentTime}</bdi>
                </>
              ) : null}
            </p>
          </div>
          <span className={`w-fit rounded-md px-3.5 py-1.5 text-xs font-bold ${STATUS_COLORS[order.status]}`}>
            {t.orders[order.status]}
          </span>
        </header>

        {order.status === 'rejected' && order.rejectionReason && (
          <div
            role="status"
            className="mt-4 rounded-2xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-xs font-semibold text-destructive"
          >
            {lang === 'ar' ? 'سبب الرفض: ' : 'Rejection reason: '}
            {order.rejectionReason}
          </div>
        )}

        <div className="mt-6 space-y-3">
          {order.items.map((item, idx) => {
            const isHeartopia = item.gameSlug === 'heartopia';
            const isRoblox = item.gameSlug === 'roblox';
            const primaryLabel = isHeartopia
              ? HEARTOPIA_FIELDS.uidLabel[lang]
              : isRoblox
                ? ROBLOX_FIELDS.usernameLabel[lang]
                : t.orders.playerId;
            return (
              <div key={`${item.gameSlug}-${idx}`} className="rounded-2xl bg-background/70 p-4 text-sm">
                <p className="font-bold text-[hsl(var(--wine))]">
                  <bdi>{lang === 'ar' ? item.gameNameAr ?? item.gameName : item.gameName}</bdi> ·{' '}
                  {lang === 'ar' ? item.itemLabelAr ?? item.itemLabel : item.itemLabel}{' '}
                  <bdi dir="ltr">× {item.quantity}</bdi>
                </p>
                <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                  <span>
                    {primaryLabel}: <bdi dir="ltr">{item.playerId}</bdi>
                  </span>
                  {item.server && (
                    <span>
                      {isHeartopia ? HEARTOPIA_FIELDS.serverLabel[lang] : t.orders.server}:{' '}
                      <bdi>{item.server}</bdi>
                    </span>
                  )}
                  {item.accountEmail && (
                    <span>
                      {HEARTOPIA_FIELDS.emailLabel[lang]}: <bdi dir="ltr">{item.accountEmail}</bdi>
                    </span>
                  )}
                  {item.platform && (
                    <span>
                      {t.orders.platform}: {item.platform}
                    </span>
                  )}
                  <span>
                    {t.orders.unitPrice}: <PriceDisplay amountDzd={item.unitDzd} />
                  </span>
                  <span>
                    {t.orders.lineTotal}: <PriceDisplay amountDzd={item.lineTotalDzd} />
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex flex-col gap-4 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">{t.checkout.summary}</p>
            <p className="text-xl font-bold text-[hsl(var(--wine))]">
              {order.requestedTotalDzd === null ? (
                t.cart.tbc
              ) : (
                <PriceDisplay amountDzd={order.requestedTotalDzd} />
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(window.location.href);
                setCopied(true);
                window.setTimeout(() => setCopied(false), 2000);
              } catch {
                // ignore
              }
            }}
            className="btn-outline inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? t.orders.trackingLinkCopied : t.orders.copyTrackingLink}
          </button>
        </div>
      </div>
    </div>
  );
}
