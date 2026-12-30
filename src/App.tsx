import { CelestiaIntro } from './components/CelestiaIntro';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { SparkleStar } from './components/Logo';
import { CartProvider } from './context/CartContext';
import { I18nProvider, useI18n } from './context/I18nContext';
import { Link, RouterProvider, useRouter } from './context/RouterContext';
import { StoreProvider } from './context/StoreContext';
import { ToastProvider } from './context/ToastContext';
import { AccountPage } from './pages/AccountPage';
import { AdminPage } from './pages/AdminPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ContactPage } from './pages/ContactPage';
import { FaqPage } from './pages/FaqPage';
import { GameDetailPage } from './pages/GameDetailPage';
import { GamesPage } from './pages/GamesPage';
import { HomePage } from './pages/HomePage';
import { NotificationsPage } from './pages/NotificationsPage';
import { OffersPage } from './pages/OffersPage';
import { OrderStatusPage } from './pages/OrderStatusPage';
import { OrderTrackingPage } from './pages/OrderTrackingPage';
import { ReviewsPage } from './pages/ReviewsPage';
import { SupportPage } from './pages/SupportPage';

function NotFoundView() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-md px-5 py-24 text-center" data-testid="status-not-found">
      <SparkleStar className="twinkle mx-auto h-10 w-10 text-[hsl(var(--primary))]" />
      <p className="mt-4 font-serif text-7xl text-[hsl(var(--wine))]" dir="ltr">
        404
      </p>
      <h1 className="mt-3 text-3xl">{t.notFound.title}</h1>
      <p className="mt-2 text-muted-foreground">{t.notFound.body}</p>
      <Link
        href="/"
        className="btn-rose mt-8 inline-block rounded-full px-6 py-3 font-bold"
        data-testid="link-404-home"
      >
        {t.notFound.home}
      </Link>
    </div>
  );
}

function AppRoutes() {
  const { pathname } = useRouter();
  const cleanPath = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;

  if (cleanPath === '/') return <HomePage />;
  if (cleanPath === '/games' || cleanPath === '/shop') return <GamesPage />;
  if (cleanPath.startsWith('/game/')) {
    const slug = decodeURIComponent(cleanPath.slice('/game/'.length));
    return <GameDetailPage slug={slug} key={slug} />;
  }
  if (cleanPath === '/offers') return <OffersPage />;
  if (cleanPath === '/faq') return <FaqPage />;
  if (cleanPath === '/contact') return <ContactPage />;
  if (cleanPath === '/support') return <SupportPage />;
  if (cleanPath === '/reviews') return <ReviewsPage />;
  if (cleanPath === '/cart') return <CartPage />;
  if (cleanPath === '/checkout') return <CheckoutPage />;
  if (cleanPath === '/order-tracking') return <OrderTrackingPage />;
  if (cleanPath === '/notifications') return <NotificationsPage />;
  if (cleanPath === '/account') return <AccountPage />;
  if (cleanPath === '/sign-in' || cleanPath === '/admin' || cleanPath.startsWith('/admin/')) {
    return <AdminPage />;
  }
  if (cleanPath.startsWith('/order-status/')) {
    const ref = decodeURIComponent(cleanPath.slice('/order-status/'.length));
    return <OrderStatusPage reference={ref} key={ref} />;
  }

  return <NotFoundView />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <I18nProvider>
        <RouterProvider>
          <StoreProvider>
            <CelestiaIntro />
            <CartProvider>
              <ToastProvider>
                <Layout>
                  <AppRoutes />
                </Layout>
              </ToastProvider>
            </CartProvider>
          </StoreProvider>
        </RouterProvider>
      </I18nProvider>
    </ErrorBoundary>
  );
}
