import { useEffect, useState } from 'react';
import { PriceDisplay } from '../components/PriceDisplay';
import { useI18n } from '../context/I18nContext';
import { Link } from '../context/RouterContext';
import { getSavedOrders, type SavedOrderEntry } from '../lib/savedOrders';

export interface PublicOrderDetails {
  reference: string;
  customerName: string;
  customerPhone: string;
  currency?: 'DZD' | 'USD';
  exchangeRate?: number;
  items: Array<{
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
  }>;
  knownSubtotalDzd: number;
  requestedTotalDzd: number | null;
  knownSubtotalUsd?: number;
  requestedTotalUsd?: number | null;
  unpricedCount: number;
  paymentMethod: 'baridimob' | 'ccp' | 'binance' | null;
  paymentTime: string | null;
  hasPaymentProof: boolean;
  paymentProofFileName: string | null;
  note?: string | null;
  rejectionReason: string | null;
  status: 'pending' | 'accepted' | 'processing' | 'completed' | 'rejected';
  createdAt: string;
  statusHistory: Array<{ status: string; changedAt: string }>;
}

export const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-secondary text-[hsl(var(--wine))]',
  accepted: 'bg-rose-100 text-rose-900',
  processing: 'bg-orange-100 text-orange-900',
  completed: 'bg-emerald-100 text-emerald-900',
  rejected: 'bg-red-100 text-red-900',
};

function SavedOrderCard({ entry }: { entry: SavedOrderEntry }) {
  const { t, lang } = useI18n();
  const [order, setOrder] = useState<PublicOrderDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/orders/${encodeURIComponent(entry.reference)}/status`, {
      headers: { 'X-Order-Access-Token': entry.token },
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
  }, [entry.reference, entry.token]);

  const fmtDate = (iso: string) =>
    new Intl.DateTimeFormat(lang === 'ar' ? 'ar-DZ' : 'en-DZ', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));

  if (loading) {
    return (
      <article className="soft-card rounded-[1.6rem] p-6">
        <p className="text-sm text-muted-foreground">{t.orders.loading}</p>
      </article>
    );
  }

  if (error || !order) {
    return (
      <article className="soft-card rounded-[1.6rem] p-6">
        <p className="text-sm text-[hsl(var(--wine))]">{t.orders.trackingLoadError}</p>
      </article>
    );
  }

  return (
    <article className="soft-card rounded-[1.6rem] p-5 sm:p-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="font-mono text-sm font-bold text-[hsl(var(--wine))]">
            {t.orders.orderReference}: <bdi dir="ltr">{order.reference}</bdi>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {t.orders.submitted}: {fmtDate(order.createdAt)}
          </p>
        </div>
        <span className={`w-fit rounded-md px-3 py-1 text-xs font-bold ${STATUS_COLORS[order.status]}`}>
          {t.orders[order.status]}
        </span>
      </header>

      <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs text-muted-foreground">{t.checkout.summary}</p>
          <p className="text-lg font-bold text-[hsl(var(--wine))]">
            {order.requestedTotalDzd === null ? (
              t.cart.tbc
            ) : (
              <PriceDisplay amountDzd={order.requestedTotalDzd} />
            )}
          </p>
        </div>
        <Link
          href={`/order-status/${encodeURIComponent(entry.reference)}#${encodeURIComponent(entry.token)}`}
          className="btn-rose inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-bold"
        >
          {t.orders.openOrder}
        </Link>
      </div>
    </article>
  );
}

export function OrderTrackingPage() {
  const { t } = useI18n();
  const [entries, setEntries] = useState<SavedOrderEntry[]>(() => getSavedOrders());

  useEffect(() => {
    const sync = () => setEntries(getSavedOrders());
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 sm:py-14">
      <header className="text-center">
        <p className="eyebrow">{t.orders.trackingTitle}</p>
        <h1 className="mt-2 text-4xl text-[hsl(var(--wine))] sm:text-5xl">
          {t.orders.trackingCenterTitle}
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-muted-foreground">
          {t.orders.trackingCenterSubtitle}
        </p>
      </header>

      {entries.length === 0 ? (
        <section className="soft-card mt-8 rounded-[1.8rem] p-8 text-center sm:p-10">
          <p className="text-sm text-muted-foreground">{t.orders.noSavedOrders}</p>
          <Link href="/games" className="btn-rose mt-5 inline-flex rounded-full px-6 py-3 text-sm font-bold">
            {t.cart.browse}
          </Link>
        </section>
      ) : (
        <div className="mt-8 grid gap-4">
          {entries.map((entry) => (
            <SavedOrderCard key={entry.reference} entry={entry} />
          ))}
        </div>
      )}
    </div>
  );
}
