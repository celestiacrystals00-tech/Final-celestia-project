import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { Link, useRouter } from '../context/RouterContext';
import { useStore } from '../context/StoreContext';

export function AccountPage() {
  const { lang } = useI18n();
  const { navigate } = useRouter();
  const {
    isAdmin,
    authChecked,
    adminProfile,
    settings,
    resolveImageSrc,
    handleImageError,
    adminFetch,
    logoutAdmin,
  } = useStore();
  const [ordersCount, setOrdersCount] = useState<number>(0);

  useEffect(() => {
    if (!authChecked) return;
    if (!isAdmin) {
      navigate('/sign-in');
      return;
    }
    let active = true;
    adminFetch('/api/admin/overview')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && Array.isArray(data.orders)) {
          setOrdersCount(data.orders.length);
        }
      })
      .catch(() => {
        // ignore
      });
    return () => {
      active = false;
    };
  }, [adminFetch, authChecked, isAdmin, navigate]);

  if (!authChecked || !isAdmin) {
    return null;
  }

  const displayName = adminProfile?.name || 'Celestia Crystals';
  const displayEmail = adminProfile?.email || 'celestia.crystals00@gmail.com';
  const rawLogo = settings.siteImages?.logo || '/media/games/celestia-logo.png';

  return (
    <div className="mx-auto max-w-md px-5 py-8 sm:py-12">
      <header className="text-center">
        <p className="text-sm font-medium text-[hsl(var(--wine))]">
          {lang === 'ar' ? 'حسابي' : 'My account'}
        </p>
        <h1 className="mt-1.5 text-4xl text-[hsl(var(--wine))] sm:text-5xl">
          {lang === 'ar' ? 'حسابك' : 'Your account'}
        </h1>
        <p className="mt-2.5 text-sm text-muted-foreground">
          {lang === 'ar'
            ? 'تفاصيل تسجيل الدخول وحسابك.'
            : 'Your sign-in and account details.'}
        </p>
      </header>

      {/* Account details card */}
      <section className="soft-card mt-8 rounded-[1.8rem] p-6">
        <div className="flex items-center gap-4 border-b border-border pb-5">
          <img
            src={resolveImageSrc(rawLogo, '/media/games/celestia-logo.png')}
            alt={displayName}
            referrerPolicy="no-referrer"
            onError={() => handleImageError(rawLogo)}
            className="h-14 w-14 shrink-0 rounded-full object-cover"
          />
          <h2 className="font-serif text-2xl font-bold text-[hsl(var(--wine))]">
            {displayName}
          </h2>
        </div>

        <dl className="mt-5 space-y-4">
          <div>
            <dt className="text-sm font-bold text-[hsl(var(--wine))]">
              {lang === 'ar' ? 'الاسم' : 'Name'}
            </dt>
            <dd className="mt-1 text-sm text-muted-foreground">{displayName}</dd>
          </div>

          <div>
            <dt className="text-sm font-bold text-[hsl(var(--wine))]">
              {lang === 'ar' ? 'البريد الإلكتروني' : 'Email address'}
            </dt>
            <dd className="mt-1 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground" dir="ltr">
                {displayEmail}
              </span>
              <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-[hsl(var(--wine))]">
                {lang === 'ar' ? 'موثّق' : 'Verified'}
              </span>
            </dd>
          </div>
        </dl>
      </section>

      {/* Website management card */}
      <section className="soft-card mt-6 rounded-[1.8rem] p-6">
        <h2 className="text-2xl text-[hsl(var(--wine))]">
          {lang === 'ar' ? 'إدارة الموقع' : 'Website management'}
        </h2>

        <div className="mt-4 space-y-3">
          <Link
            href="/admin/reviews"
            data-testid="link-account-reviews"
            className="flex items-center justify-between rounded-2xl border border-border bg-card/80 px-5 py-4 transition hover:bg-secondary/50"
          >
            <span className="text-base font-bold text-[hsl(var(--wine))]">
              {lang === 'ar' ? 'إدارة التقييمات' : 'Review management'}
            </span>
            <ArrowRight className="h-4 w-4 text-muted-foreground rtl:-scale-x-100" />
          </Link>

          <Link
            href="/admin/orders"
            data-testid="link-account-orders"
            className="flex items-center justify-between rounded-2xl border border-border bg-card/80 px-5 py-4 transition hover:bg-secondary/50"
          >
            <div>
              <p className="text-xs text-muted-foreground">
                {lang === 'ar' ? 'طلبات العملاء' : 'Customer orders'}
              </p>
              <p className="mt-0.5 font-serif text-2xl font-bold tabular-nums text-[hsl(var(--wine))]">
                {ordersCount}
              </p>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground rtl:-scale-x-100" />
          </Link>
        </div>
      </section>

      {/* Bottom buttons */}
      <div className="mt-6 space-y-3">
        <button
          type="button"
          onClick={() => {
            logoutAdmin();
            navigate('/');
          }}
          data-testid="button-account-logout"
          className="btn-rose flex h-12 w-full items-center justify-center rounded-full px-6 text-sm font-bold"
        >
          {lang === 'ar' ? 'تسجيل الخروج' : 'Log out'}
        </button>

        <Link
          href="/"
          data-testid="link-account-back"
          className="btn-outline flex h-12 w-full items-center justify-center rounded-full px-6 text-sm font-bold"
        >
          {lang === 'ar' ? 'العودة إلى سيليستيا' : 'Back to Celestia'}
        </Link>
      </div>
    </div>
  );
}
