import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Bell,
  Headphones,
  Languages,
  Menu,
  MessageCircle,
  MessageSquare,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCart } from '../context/CartContext';
import { useI18n } from '../context/I18nContext';
import { Link, useRouter } from '../context/RouterContext';
import { useStore } from '../context/StoreContext';
import { CelestiaMark, LogoLink, SparkleStar } from './Logo';
import { OfflineIndicator } from './OfflineIndicator';
import { PWAInstallBanner, PWAInstallButton } from './PWAInstallButton';
import { SocialIconsRow } from './SocialCards';

function useNavItems() {
  const { t } = useI18n();
  return [
    { href: '/', label: t.nav.home, id: 'home' },
    { href: '/games', label: t.nav.games, id: 'games' },
    { href: '/games?popular=1', label: t.nav.popular, id: 'popular' },
    { href: '/offers', label: t.nav.offers, id: 'offers' },
    { href: '/faq', label: t.nav.faq, id: 'faq' },
    { href: '/contact', label: t.nav.contact, id: 'contact' },
  ];
}

function useIsActive() {
  const { pathname, search } = useRouter();
  const isPopular = new URLSearchParams(search).get('popular') === '1';

  return (href: string) => {
    if (href === '/') return pathname === '/';
    if (href === '/games?popular=1') return pathname === '/games' && isPopular;
    if (href === '/games') return (pathname === '/games' && !isPopular) || pathname.startsWith('/game/');
    return pathname.startsWith(href);
  };
}

function LanguageSwitch({ className = '' }: { className?: string }) {
  const { t, lang, setLang } = useI18n();
  return (
    <button
      type="button"
      onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
      aria-label={t.header.switchLabel}
      data-testid="button-language"
      lang={lang === 'ar' ? 'en' : 'ar'}
      className={`inline-flex h-10 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full border border-border bg-card px-3.5 text-sm font-bold text-[hsl(var(--wine))] transition hover:bg-secondary active:scale-95 ${className}`}
    >
      <Languages className="h-4 w-4" />
      {t.header.switchTo}
    </button>
  );
}

function CurrencySwitch({ className = '' }: { className?: string }) {
  const { t, lang } = useI18n();
  const { currency, setCurrency } = useStore();
  const next = currency === 'DZD' ? 'USD' : 'DZD';
  const label =
    currency === 'DZD'
      ? lang === 'ar'
        ? 'د.ج'
        : 'DA'
      : '$';

  return (
    <button
      type="button"
      onClick={() => setCurrency(next)}
      aria-label={t.header.currencySwitchLabel}
      data-testid="button-currency"
      className={`inline-flex h-10 items-center gap-1 whitespace-nowrap shrink-0 rounded-full border border-border bg-card px-3 text-xs font-bold text-[hsl(var(--wine))] transition hover:bg-secondary active:scale-95 ${className}`}
    >
      <span dir="ltr">{currency}</span>
      <span className="text-[hsl(var(--rose))]">{label}</span>
    </button>
  );
}

function SearchForm({
  onDone,
  id,
  autoFocus,
}: {
  onDone?: () => void;
  id: string;
  autoFocus?: boolean;
}) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const { navigate } = useRouter();

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        navigate(query.trim() ? `/games?q=${encodeURIComponent(query.trim())}` : '/games');
        setQuery('');
        onDone?.();
      }}
      className="relative w-full"
    >
      <label htmlFor={id} className="sr-only">
        {t.search.label}
      </label>
      <Search className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        id={id}
        autoFocus={autoFocus}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        type="search"
        enterKeyHint="search"
        placeholder={t.search.placeholder}
        data-testid={`input-${id}`}
        className="h-12 w-full rounded-full border border-input bg-card pe-24 ps-11 text-base outline-none transition focus:border-[hsl(var(--rose))] md:text-sm"
      />
      <button
        type="submit"
        className="btn-rose absolute end-1.5 top-1/2 h-9 -translate-y-1/2 rounded-full px-4 text-xs font-bold whitespace-nowrap"
        data-testid={`button-submit-${id}`}
      >
        {t.search.submit}
      </button>
    </form>
  );
}

function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, dir, lang } = useI18n();
  const {
    isAdmin,
    unreadAdminCount,
    unreadSupportCount,
    unreadCustomerCount,
    unreadCustomerSupportCount,
    logoutAdmin,
    getWhatsAppLink,
  } = useStore();
  const { navigate } = useRouter();
  const navItems = useNavItems();
  const isActive = useIsActive();
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    const timer = window.setTimeout(() => closeBtnRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  const slideOffset = dir === 'rtl' ? '-100%' : '100%';

  const allMobileLinks = [
    ...navItems,
    { href: '/reviews', label: t.reviews.nav, id: 'reviews' },
    { href: '/order-tracking', label: t.orders.trackingMenu, id: 'order-tracking' },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 lg:hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[hsl(343_40%_20%/.35)] backdrop-blur-[2px]"
            onClick={onClose}
            data-testid="overlay-menu"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t.header.menu}
            initial={{ x: slideOffset }}
            animate={{ x: 0 }}
            exit={{ x: slideOffset }}
            transition={{ type: 'spring', stiffness: 340, damping: 36 }}
            className="absolute end-0 top-0 flex h-[100dvh] w-[86%] max-w-sm flex-col overflow-y-auto rounded-s-[2rem] bg-background p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <CelestiaMark className="text-2xl" showLogoImage />
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label={t.header.closeMenu}
                data-testid="button-close-menu"
                className="grid h-11 w-11 place-items-center rounded-full border border-border bg-card text-[hsl(var(--wine))] transition hover:bg-secondary"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6">
              <SearchForm id="mobile-search" onDone={onClose} />
            </div>

            <nav aria-label={t.nav.mobile} className="mt-5 flex flex-col gap-1.5">
              {allMobileLinks.map((item, idx) => {
                const active = isActive(item.href);
                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: dir === 'rtl' ? -16 : 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.03 * idx + 0.06 }}
                  >
                    <Link
                      href={item.href}
                      onClick={onClose}
                      data-testid={`link-mobile-${item.id}`}
                      aria-current={active ? 'page' : undefined}
                      className={`flex items-center justify-between rounded-2xl px-4 py-3.5 text-lg font-semibold transition ${
                        active
                          ? 'bg-primary text-[hsl(var(--primary-foreground))]'
                          : 'text-[hsl(var(--wine))] hover:bg-secondary'
                      }`}
                    >
                      <span>{item.label}</span>
                      <SparkleStar
                        className={`h-3.5 w-3.5 shrink-0 ${active ? 'opacity-100' : 'opacity-0'}`}
                      />
                    </Link>
                  </motion.div>
                );
              })}
            </nav>

            <div className="my-4 border-t border-border/80" />

            <div className="flex flex-col gap-3">
              {isAdmin ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/account"
                    onClick={onClose}
                    data-testid="link-mobile-account"
                    className="flex h-11 items-center justify-center rounded-full border border-border bg-card px-4 text-sm font-bold text-[hsl(var(--wine))] transition hover:bg-secondary"
                  >
                    {lang === 'ar' ? 'سيليستيا' : 'Celestia'}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      logoutAdmin();
                      onClose();
                      navigate('/');
                    }}
                    data-testid="button-mobile-logout"
                    className="btn-rose flex h-11 items-center justify-center rounded-full px-4 text-sm font-bold"
                  >
                    {lang === 'ar' ? 'تسجيل الخروج' : 'Log out'}
                  </button>
                </div>
              ) : (
                <Link
                  href="/sign-in"
                  onClick={onClose}
                  data-testid="link-mobile-admin"
                  className="flex h-11 w-full items-center justify-center rounded-full border border-border bg-card px-5 text-sm font-bold text-[hsl(var(--wine))] transition hover:bg-secondary"
                >
                  {lang === 'ar' ? 'تسجيل دخول الإدارة' : 'Administrator sign-in'}
                </Link>
              )}

              <Link
                href="/support"
                onClick={onClose}
                data-testid="link-mobile-support"
                className="flex h-11 w-full items-center justify-between gap-2.5 rounded-full border border-border bg-card px-5 text-sm font-bold text-[hsl(var(--wine))] transition hover:bg-secondary"
              >
                <span className="inline-flex items-center gap-2.5">
                  <span className="relative inline-flex">
                    <Headphones className="h-4 w-4 shrink-0" />
                    {unreadCustomerSupportCount > 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute -end-1 -top-1 h-2 w-2 rounded-full bg-[hsl(var(--rose))]"
                      />
                    )}
                  </span>
                  <span>{lang === 'ar' ? 'التواصل والدعم' : 'Contact & Support'}</span>
                </span>
                {unreadCustomerSupportCount > 0 && (
                  <span
                    className="grid h-5 min-w-5 place-items-center rounded-full bg-[hsl(var(--rose))] px-1.5 text-[11px] font-bold tabular-nums text-white"
                    data-testid="badge-mobile-support-unread"
                  >
                    {unreadCustomerSupportCount}
                  </span>
                )}
              </Link>

              <Link
                href="/notifications"
                onClick={onClose}
                data-testid="link-mobile-notifications"
                className="flex h-11 w-full items-center justify-between gap-2.5 rounded-full border border-border bg-card px-5 text-sm font-bold text-[hsl(var(--wine))] transition hover:bg-secondary"
              >
                <span className="inline-flex items-center gap-2.5">
                  <span className="relative inline-flex">
                    <Bell className="h-4 w-4 shrink-0" />
                    {unreadCustomerCount > 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute -end-1 -top-1 h-2 w-2 rounded-full bg-[hsl(var(--rose))]"
                      />
                    )}
                  </span>
                  <span>{lang === 'ar' ? 'الإشعارات' : 'Notifications'}</span>
                </span>
                {unreadCustomerCount > 0 && (
                  <span
                    className="grid h-5 min-w-5 place-items-center rounded-full bg-[hsl(var(--rose))] px-1.5 text-[11px] font-bold tabular-nums text-white"
                    data-testid="badge-mobile-customer-unread"
                  >
                    {unreadCustomerCount}
                  </span>
                )}
              </Link>

              {isAdmin && (
                <>
                  <Link
                    href="/admin/messages"
                    onClick={onClose}
                    data-testid="link-mobile-admin-messages"
                    className="flex h-11 w-full items-center justify-between gap-2.5 rounded-full border border-[hsl(var(--rose))]/40 bg-secondary/70 px-5 text-sm font-bold text-[hsl(var(--wine))] transition hover:bg-secondary"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <span className="relative inline-flex">
                        <MessageSquare className="h-4 w-4 shrink-0" />
                        {unreadSupportCount > 0 && (
                          <span
                            aria-hidden="true"
                            className="absolute -end-1 -top-1 h-2 w-2 rounded-full bg-[hsl(var(--rose))]"
                          />
                        )}
                      </span>
                      <span>{lang === 'ar' ? 'رسائل العملاء' : 'Customer Messages'}</span>
                    </span>
                    {unreadSupportCount > 0 && (
                      <span
                        className="grid h-5 min-w-5 place-items-center rounded-full bg-[hsl(var(--wine))] px-1.5 text-[11px] font-bold tabular-nums text-white"
                        data-testid="badge-mobile-admin-messages-unread"
                      >
                        {unreadSupportCount}
                      </span>
                    )}
                  </Link>

                  <Link
                    href="/admin/notifications"
                    onClick={onClose}
                    data-testid="link-mobile-admin-notifications"
                    className="flex h-11 w-full items-center justify-between gap-2.5 rounded-full border border-[hsl(var(--rose))]/40 bg-secondary/70 px-5 text-sm font-bold text-[hsl(var(--wine))] transition hover:bg-secondary"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <span className="relative inline-flex">
                        <Bell className="h-4 w-4 shrink-0" />
                        {unreadAdminCount > 0 && (
                          <span
                            aria-hidden="true"
                            className="absolute -end-1 -top-1 h-2 w-2 rounded-full bg-destructive"
                          />
                        )}
                      </span>
                      <span>{lang === 'ar' ? 'إشعارات الإدارة' : 'Admin notifications'}</span>
                    </span>
                    {unreadAdminCount > 0 && (
                      <span
                        className="grid h-5 min-w-5 place-items-center rounded-full bg-[hsl(var(--wine))] px-1.5 text-[11px] font-bold tabular-nums text-white"
                        data-testid="badge-mobile-admin-unread"
                      >
                        {unreadAdminCount}
                      </span>
                    )}
                  </Link>
                </>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between rounded-2xl bg-secondary/70 px-4 py-2.5">
              <span className="text-sm font-semibold text-[hsl(var(--wine))]">
                {t.header.language}
              </span>
              <LanguageSwitch />
            </div>

            <div className="mt-2.5 flex items-center justify-between rounded-2xl bg-secondary/70 px-4 py-2.5">
              <span className="text-sm font-semibold text-[hsl(var(--wine))]">
                {t.header.currencyLabel}
              </span>
              <CurrencySwitch />
            </div>

            <div className="mt-3">
              <PWAInstallButton variant="menu" onAction={onClose} />
            </div>

            <div className="mt-auto flex flex-col gap-4 pt-6 pb-1">
              <a
                href={getWhatsAppLink()}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="link-menu-whatsapp"
                className="btn-rose flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold"
              >
                <MessageCircle className="h-4 w-4" />
                {t.header.whatsapp}
              </a>

              <SocialIconsRow className="justify-center" />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { t, lang } = useI18n();
  const { pathname, search } = useRouter();
  const { count } = useCart();
  const {
    settings,
    isAdmin,
    unreadAdminCount,
    unreadSupportCount,
    unreadCustomerCount,
    unreadCustomerSupportCount,
    getWhatsAppLink,
  } = useStore();
  const bellHref = isAdmin ? '/admin/notifications' : '/notifications';
  const bellUnreadCount = isAdmin ? unreadAdminCount : unreadCustomerCount;
  const menuHasAlert =
    (isAdmin && (unreadAdminCount > 0 || unreadSupportCount > 0)) || unreadCustomerSupportCount > 0;
  const navItems = useNavItems();
  const isActive = useIsActive();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname, search]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
      setShowScrollTop(window.scrollY > 480);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const iconBtnCls =
    'relative grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border bg-card text-[hsl(var(--wine))] transition hover:bg-secondary active:scale-95 min-[360px]:h-10 min-[360px]:w-10 sm:h-11 sm:w-11';

  return (
    <div className="app-shell flex min-h-[100dvh] w-full flex-col overflow-x-clip">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2"
      >
        {t.header.skip}
      </a>

      <header
        className={`sticky top-0 z-40 w-full border-b border-border/70 backdrop-blur-xl transition-[background-color,border-color,box-shadow] duration-300 ${
          scrolled
            ? 'bg-background/95 shadow-[0_10px_28px_-24px_hsl(343_50%_25%/.7)]'
            : 'bg-background/90 shadow-none'
        }`}
      >
        <div className="mx-auto flex h-[68px] w-full max-w-6xl min-w-0 items-center justify-between gap-1.5 px-3 sm:gap-3 sm:px-5">
          <LogoLink />

          <nav aria-label={t.nav.main} className="hidden items-center gap-1.5 lg:flex">
            {navItems.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                data-testid={`link-nav-${item.id}`}
                aria-current={isActive(item.href) ? 'page' : undefined}
                className={`whitespace-nowrap shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition ${
                  isActive(item.href)
                    ? 'border-transparent bg-primary text-[hsl(var(--primary-foreground))] shadow-sm'
                    : 'border-border bg-card text-[hsl(var(--wine))] hover:bg-secondary'
                }`}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/order-tracking"
              data-testid="link-nav-order-tracking"
              aria-current={isActive('/order-tracking') ? 'page' : undefined}
              className={`whitespace-nowrap shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition ${
                isActive('/order-tracking')
                  ? 'border-transparent bg-primary text-[hsl(var(--primary-foreground))] shadow-sm'
                  : 'border-border bg-card text-[hsl(var(--wine))] hover:bg-secondary'
              }`}
            >
              {t.orders.trackingMenu}
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              href={bellHref}
              aria-label={
                bellUnreadCount > 0
                  ? lang === 'ar'
                    ? `الإشعارات (${bellUnreadCount})`
                    : `Notifications (${bellUnreadCount})`
                  : lang === 'ar'
                    ? 'الإشعارات'
                    : 'Notifications'
              }
              title={lang === 'ar' ? 'الإشعارات' : 'Notifications'}
              data-testid="link-header-notifications"
              className={iconBtnCls}
            >
              <Bell className="h-[17px] w-[17px] sm:h-[18px] sm:w-[18px]" />
              {bellUnreadCount > 0 && (
                <span
                  data-testid="badge-header-notifications"
                  className="absolute -end-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[hsl(var(--rose))] px-1 text-[10px] font-bold tabular-nums text-white shadow-sm"
                >
                  {bellUnreadCount > 99 ? '99+' : bellUnreadCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label={searchOpen ? t.header.closeSearch : t.header.search}
              aria-expanded={searchOpen}
              data-testid="button-search"
              className={iconBtnCls}
            >
              {searchOpen ? (
                <X className="h-[17px] w-[17px] sm:h-[18px] sm:w-[18px]" />
              ) : (
                <Search className="h-[17px] w-[17px] sm:h-[18px] sm:w-[18px]" />
              )}
            </button>

            <div className="hidden items-center gap-1.5 lg:flex">
              <PWAInstallButton variant="header" />
              <CurrencySwitch />
              <LanguageSwitch />
            </div>

            <Link
              href="/cart"
              aria-label={t.header.cart(count)}
              data-testid="link-cart"
              className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-secondary text-sm font-bold text-[hsl(var(--wine))] transition hover:bg-primary active:scale-95 min-[360px]:h-10 min-[360px]:w-10 sm:h-11 sm:w-11 lg:w-auto lg:px-3.5"
            >
              <ShoppingBag className="h-[17px] w-[17px] sm:h-[18px] sm:w-[18px]" />
              <span className="hidden lg:inline">{t.header.cartShort}</span>
              {count > 0 && (
                <span
                  className="absolute -end-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[hsl(var(--wine))] px-1 text-[10px] font-bold tabular-nums text-[hsl(30_50%_96%)] shadow-sm lg:static lg:px-1.5 lg:text-[11px] lg:shadow-none"
                  data-testid="text-cart-count"
                >
                  {count}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label={t.header.openMenu}
              aria-expanded={menuOpen}
              data-testid="button-menu"
              className={`${iconBtnCls} lg:hidden`}
            >
              <Menu className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
              {menuHasAlert && (
                <span
                  data-testid="dot-header-menu"
                  aria-hidden="true"
                  className="absolute end-1 top-1 h-2.5 w-2.5 rounded-full bg-[hsl(var(--rose))] ring-2 ring-card sm:end-1.5 sm:top-1.5"
                />
              )}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="border-t border-border/60 bg-background"
            >
              <div className="mx-auto max-w-2xl px-5 py-4">
                <SearchForm id="site-search" autoFocus onDone={() => setSearchOpen(false)} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />

      <main id="main" className="flex-1">
        {children}
      </main>

      <PWAInstallBanner />
      <OfflineIndicator />

      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            type="button"
            aria-label={t.header.scrollTop}
            title={t.header.scrollTop}
            data-testid="button-scroll-top"
            initial={{ opacity: 0, y: 8, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.94 }}
            transition={{ duration: 0.18 }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="btn-rose fixed bottom-5 end-5 z-30 grid h-12 w-12 place-items-center rounded-full shadow-lg"
          >
            <ArrowUp className="h-5 w-5" />
          </motion.button>
        )}
      </AnimatePresence>

      <footer
        className={`mt-12 border-t border-border bg-[hsl(346_60%_95%)] ${
          lang === 'ar' ? 'font-sans' : 'font-serif'
        }`}
      >
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-5 px-4 py-6 sm:px-5 sm:py-7 md:grid-cols-[1.5fr_1fr_1.2fr]">
          <div className="col-span-2 md:col-span-1">
            <div className="flex flex-wrap items-center justify-between gap-3 md:block">
              <CelestiaMark className="text-xl" showLogoImage />
              <SocialIconsRow size="sm" className="md:mt-3" />
            </div>
            <p className="mt-2 max-w-xs text-xs leading-snug text-muted-foreground">
              {t.footer.desc}
            </p>
          </div>

          <div>
            <h2
              className={`text-sm text-[hsl(var(--wine))] ${
                lang === 'en' ? 'font-serif font-medium italic' : 'font-sans font-bold'
              }`}
            >
              {t.footer.shop}
            </h2>
            <ul className="mt-2 grid grid-cols-1 gap-1 text-xs">
              {navItems.map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className="text-foreground/75 transition hover:text-[hsl(var(--wine))]"
                    data-testid={`link-footer-${item.id}`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/cart"
                  className="text-foreground/75 transition hover:text-[hsl(var(--wine))]"
                  data-testid="link-footer-cart"
                >
                  {t.footer.cart}
                </Link>
              </li>
              <li>
                <Link
                  href="/order-tracking"
                  className="text-foreground/75 transition hover:text-[hsl(var(--wine))]"
                  data-testid="link-footer-order-tracking"
                >
                  {t.orders.trackingCenterLink}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2
              className={`text-sm text-[hsl(var(--wine))] ${
                lang === 'en' ? 'font-serif font-medium italic' : 'font-sans font-bold'
              }`}
            >
              {t.footer.contact}
            </h2>
            <ul className="mt-2 space-y-1 text-xs">
              <li>
                <a
                  href={getWhatsAppLink()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-foreground/75 transition hover:text-[hsl(var(--wine))]"
                  data-testid="link-footer-whatsapp"
                >
                  <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                  <bdi dir="ltr">{settings.whatsappDisplay}</bdi>
                </a>
              </li>
              <li>
                <Link href="/reviews" className="text-foreground/75 transition hover:text-[hsl(var(--wine))]">
                  {t.reviews.nav}
                </Link>
              </li>
              <li>
                <Link href="/faq" className="text-foreground/75 transition hover:text-[hsl(var(--wine))]">
                  {t.nav.faq}
                </Link>
              </li>
              <li>
                <Link href="/support" className="text-foreground/75 transition hover:text-[hsl(var(--wine))]">
                  {lang === 'ar' ? 'التواصل والدعم' : 'Contact & Support'}
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-foreground/75 transition hover:text-[hsl(var(--wine))]">
                  {t.nav.contact}
                </Link>
              </li>
            </ul>
          </div>

        </div>

        <div className="border-t border-border/60">
          <div className="mx-auto max-w-6xl space-y-1 px-4 py-3 text-[11px] leading-snug text-muted-foreground sm:px-5">
            <p>{t.footer.disclaimer}</p>
            <p>{t.footer.rights(new Date().getFullYear())}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
