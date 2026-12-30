import { useState } from 'react';
import { ArrowLeft, ArrowRight, ShoppingBag, Trash2 } from 'lucide-react';
import { PageHead } from '../components/PageHead';
import { PriceDisplay } from '../components/PriceDisplay';
import { QtyStepper } from '../components/QtyStepper';
import { useCart } from '../context/CartContext';
import { useI18n } from '../context/I18nContext';
import { Link } from '../context/RouterContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { formatPkgLabel } from '../data/i18n';

export function CartSummaryRows({ testPrefix = 'text-cart' }: { testPrefix?: string }) {
  const { t } = useI18n();
  const { count, knownSubtotal, unpricedCount, total } = useCart();

  return (
    <dl className="space-y-2.5 text-sm">
      <div className="flex items-center justify-between">
        <dt className="text-muted-foreground">{t.cart.items}</dt>
        <dd className="font-bold tabular-nums text-[hsl(var(--wine))]" data-testid={`${testPrefix}-count`}>
          {count}
        </dd>
      </div>
      {unpricedCount > 0 ? (
        <>
          {knownSubtotal > 0 && (
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">{t.cart.knownSubtotal}</dt>
              <dd className="font-bold">
                <PriceDisplay amountDzd={knownSubtotal} />
              </dd>
            </div>
          )}
          <div className="flex items-center justify-between">
            <dt className="text-muted-foreground">{t.cart.unpriced}</dt>
            <dd className="font-semibold text-[hsl(var(--rose))]">
              {t.cart.unpricedN(unpricedCount)}
            </dd>
          </div>
          <div className="flex items-center justify-between border-t border-border pt-2.5 text-base font-bold text-[hsl(var(--wine))]">
            <dt>{t.cart.total}</dt>
            <dd data-testid={`${testPrefix}-total`}>{t.cart.tbc}</dd>
          </div>
        </>
      ) : (
        <div className="flex items-center justify-between border-t border-border pt-2.5 text-base font-bold text-[hsl(var(--wine))]">
          <dt>{t.cart.total}</dt>
          <dd data-testid={`${testPrefix}-total`}>
            {total !== null ? <PriceDisplay amountDzd={total} /> : t.cart.tbc}
          </dd>
        </div>
      )}
    </dl>
  );
}

export function CartPage() {
  const { t, lang } = useI18n();
  const { resolveImageSrc, handleImageError } = useStore();
  const { lines, setQty, remove, clear } = useCart();
  const { toast } = useToast();
  const [confirmClear, setConfirmClear] = useState(false);

  if (lines.length === 0) {
    return (
      <div
        className="mx-auto flex max-w-lg flex-col items-center px-5 py-20 text-center sm:py-28"
        data-testid="status-empty-cart"
      >
        <span className="grid h-16 w-16 place-items-center rounded-full bg-secondary text-[hsl(var(--wine))]">
          <ShoppingBag className="h-7 w-7" />
        </span>
        <h1 className="mt-5 text-3xl sm:text-4xl">{t.cart.empty}</h1>
        <p className="mt-2.5 text-sm text-muted-foreground">{t.cart.emptyBody}</p>
        <Link
          href="/games"
          className="btn-rose mt-6 rounded-full px-7 py-3 text-sm font-bold"
          data-testid="link-cart-browse"
        >
          {t.cart.browse}
        </Link>
      </div>
    );
  }

  return (
    <>
      <PageHead eyebrow={t.cart.eyebrow} title={t.cart.title} />

      <div className="mx-auto max-w-6xl px-5 pt-8">
        <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
            <div className="space-y-4">
              {lines.map((line) => {
                const label = formatPkgLabel(line.game, line.pkg, lang);
                const rawImg = line.pkg.image || line.game.image;
                return (
                  <article
                    key={line.key}
                    data-testid={`cart-item-${line.pkg.id}`}
                    className="soft-card flex flex-col gap-4 rounded-[1.6rem] p-4 sm:flex-row sm:items-center"
                  >
                    <Link href={`/game/${line.game.slug}`} className="shrink-0">
                      <img
                        src={resolveImageSrc(rawImg)}
                        alt={lang === 'ar' ? line.game.nameAr : line.game.name}
                        referrerPolicy="no-referrer"
                        onError={() => handleImageError(rawImg)}
                        className="h-24 w-20 rounded-2xl object-cover"
                      />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/game/${line.game.slug}`}
                        className="font-serif text-lg font-semibold text-[hsl(var(--wine))] hover:underline"
                      >
                        <bdi>{lang === 'ar' ? line.game.nameAr : line.game.name}</bdi>
                      </Link>
                      <p className="mt-0.5 text-sm font-bold text-foreground">{label}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {t.cart.unit}: <PriceDisplay amountDzd={line.unit} />
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                      <p className="text-sm font-bold text-[hsl(var(--wine))]">
                        {line.lineTotal !== null ? (
                          <PriceDisplay amountDzd={line.lineTotal} />
                        ) : (
                          t.price.onRequestShort
                        )}
                      </p>
                      <div className="flex items-center gap-2">
                        <QtyStepper
                          size="sm"
                          value={line.qty}
                          onChange={(qty) => setQty(line.key, qty)}
                          label={t.game.qtyFor(label)}
                          id={line.pkg.id}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            remove(line.key);
                            toast({ title: t.cart.removed, description: label });
                          }}
                          aria-label={t.cart.remove(label)}
                          data-testid={`button-remove-${line.pkg.id}`}
                          className="grid h-10 w-10 place-items-center rounded-full border border-border bg-card text-muted-foreground transition hover:border-destructive/40 hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Link
                  href="/games"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[hsl(var(--wine))] hover:underline underline-offset-4"
                >
                  <ArrowLeft className="h-4 w-4 rtl:-scale-x-100" />
                  <span>{t.cart.continue}</span>
                </Link>

                {!confirmClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="text-xs font-semibold text-muted-foreground hover:text-destructive"
                    data-testid="button-clear-cart"
                  >
                    {t.cart.clear}
                  </button>
                ) : (
                  <div className="flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs">
                    <span className="font-semibold text-[hsl(var(--wine))]">{t.cart.clearTitle}</span>
                    <button
                      type="button"
                      onClick={() => {
                        clear();
                        setConfirmClear(false);
                        toast({ title: t.cart.cleared });
                      }}
                      className="rounded-full bg-destructive px-2.5 py-1 font-bold text-destructive-foreground"
                    >
                      {t.cart.confirmClear}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="px-2 py-1 font-semibold text-muted-foreground hover:text-foreground"
                    >
                      {t.cart.cancel}
                    </button>
                  </div>
                )}
              </div>
            </div>

            <aside className="soft-card h-fit rounded-[1.8rem] p-6 lg:sticky lg:top-24">
              <h2 className="text-2xl">{t.cart.summary}</h2>
              <div className="mt-5">
                <CartSummaryRows testPrefix="text-cart" />
              </div>
              <p className="mt-4 rounded-2xl bg-secondary/70 p-3 text-xs leading-relaxed text-[hsl(var(--wine))]">
                {t.cart.note}
              </p>
              <Link
                href="/checkout"
                data-testid="link-checkout"
                className="btn-rose mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full px-6 text-sm font-bold"
              >
                {t.cart.checkout}
                <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
              </Link>
            </aside>
        </div>
      </div>
    </>
  );
}
