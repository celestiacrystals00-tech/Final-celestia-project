import { useEffect, useState } from 'react';
import { ArrowRight, Bell, BellRing, Check, CheckCheck, Headphones, RefreshCw, Shield } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { Link, useRouter } from '../context/RouterContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import {
  getPushBrowserStatus,
  subscribeBrowserToWebPush,
  type PushBrowserStatus,
} from '../lib/pushClient';
import { getSavedOrders } from '../lib/savedOrders';
import { getSavedSupportTickets } from '../lib/savedSupportTickets';
import { SUPPORT_STATUS_META } from '../types/support';
import { STATUS_COLORS } from './OrderTrackingPage';

export function NotificationsPage() {
  const { t, lang } = useI18n();
  const { toast } = useToast();
  const {
    isAdmin,
    unreadAdminCount,
    customerNotifications,
    unreadCustomerCount,
    refreshNotifications,
    markCustomerNotificationRead,
  } = useStore();

  const { navigate } = useRouter();
  const [savedOrders] = useState(() => getSavedOrders());
  const [savedTickets] = useState(() => getSavedSupportTickets());
  const hasTrackedItems = savedOrders.length > 0 || savedTickets.length > 0;
  const [loading, setLoading] = useState(true);
  const [pushStatus, setPushStatus] = useState<PushBrowserStatus>({
    supported: false,
    permission: 'unsupported',
    subscribed: false,
    endpoint: null,
  });
  const [enablingPush, setEnablingPush] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([refreshNotifications(), getPushBrowserStatus()])
      .then(([, status]) => {
        if (active) setPushStatus(status);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshNotifications]);

  const handleEnableOrderPush = async () => {
    if (savedOrders.length === 0) return;
    setEnablingPush(true);
    try {
      const subResult = await subscribeBrowserToWebPush();
      if (!subResult.ok) {
        toast({ title: subResult.error });
        setPushStatus(await getPushBrowserStatus());
        return;
      }
      const res = await fetch('/api/customer/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subscription: subResult.subscription,
          orders: savedOrders,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        toast({
          title:
            errData.error ||
            (lang === 'ar' ? 'تعذر تفعيل إشعارات الطلبات' : 'Could not enable order alerts'),
        });
        return;
      }
      setPushStatus(await getPushBrowserStatus());
      toast({
        title:
          lang === 'ar'
            ? 'تم تفعيل تنبيهات حالة الطلبات على هذا الجهاز'
            : 'Order status push alerts enabled on this device',
      });
    } finally {
      setEnablingPush(false);
    }
  };

  const fmtDate = (iso: string) =>
    new Intl.DateTimeFormat(lang === 'ar' ? 'ar-DZ' : 'en-DZ', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));

  return (
    <div className="mx-auto max-w-4xl px-5 py-10 sm:py-14">
      <header className="text-center">
        <p className="eyebrow">{lang === 'ar' ? 'التنبيهات' : 'Updates'}</p>
        <h1 className="mt-2 text-4xl text-[hsl(var(--wine))] sm:text-5xl">
          {lang === 'ar' ? 'الإشعارات' : 'Notifications'}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground">
          {lang === 'ar'
            ? 'إشعارات مباشرة متزامنة مع حالة طلباتك وردود دعم سيليستيا.'
            : 'Live updates synchronized with your order statuses and replies from Celestia Support.'}
        </p>
        {isAdmin && (
          <Link
            href="/admin/notifications"
            data-testid="link-open-admin-notifications"
            className="btn-outline mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold"
          >
            <Shield className="h-3.5 w-3.5" />
            <span>{lang === 'ar' ? 'إشعارات لوحة الإدارة' : 'Open admin notifications'}</span>
            {unreadAdminCount > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[hsl(var(--rose))] px-1.5 text-[10px] font-bold text-white">
                {unreadAdminCount}
              </span>
            )}
          </Link>
        )}
      </header>

      {/* Customer Web Push opt-in when orders exist */}
      {savedOrders.length > 0 && pushStatus.supported && (
        <div className="soft-card mt-7 flex flex-wrap items-center justify-between gap-4 rounded-[1.6rem] p-4 sm:p-5">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-[hsl(var(--wine))]">
              {lang === 'ar' ? 'تنبيهات فورية على الهاتف / المتصفح' : 'Instant push alerts on your device'}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {pushStatus.subscribed
                ? lang === 'ar'
                  ? 'مفعّلة: ستصلك تنبيهات عند قبول طلبك أو رفضه أو إكماله حتى عند إغلاق الموقع.'
                  : 'Active: You will receive real alerts when your order is accepted, rejected, or completed even when the site is closed.'
                : pushStatus.permission === 'denied'
                  ? lang === 'ar'
                    ? 'تم حظر الإشعارات في إعدادات المتصفح.'
                    : 'Notifications are blocked in your browser settings.'
                  : lang === 'ar'
                    ? 'فعّل التنبيهات لتعرف فورًا عند قبول طلبك أو تحديثه.'
                    : 'Enable alerts to know right away when your order is accepted or updated.'}
            </p>
          </div>
          {!pushStatus.subscribed && pushStatus.permission !== 'denied' && (
            <button
              type="button"
              disabled={enablingPush}
              onClick={() => void handleEnableOrderPush()}
              className="btn-rose inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-bold disabled:opacity-60"
            >
              <BellRing className="h-3.5 w-3.5" />
              {enablingPush
                ? lang === 'ar'
                  ? 'جارٍ التفعيل...'
                  : 'Enabling...'
                : lang === 'ar'
                  ? 'تفعيل تنبيهات الطلب'
                  : 'Enable order alerts'}
            </button>
          )}
        </div>
      )}

      {hasTrackedItems && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm font-bold text-[hsl(var(--wine))]">
            <Bell className="h-4 w-4" />
            <span>
              {unreadCustomerCount} {lang === 'ar' ? 'إشعار غير مقروء' : 'unread'}
            </span>
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void refreshNotifications()}
              className="btn-outline inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {lang === 'ar' ? 'تحديث' : 'Refresh'}
            </button>
            <button
              type="button"
              disabled={unreadCustomerCount === 0}
              onClick={() => void markCustomerNotificationRead()}
              className="btn-outline inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold disabled:opacity-50"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              {lang === 'ar' ? 'تحديد الكل كمقروء' : 'Mark all as read'}
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="soft-card mt-6 rounded-[1.6rem] p-8 text-center text-sm text-muted-foreground">
          {t.orders.loading}
        </div>
      ) : !hasTrackedItems ? (
        <section className="soft-card mt-8 rounded-[1.8rem] p-8 text-center sm:p-10">
          <Bell className="mx-auto h-10 w-10 text-[hsl(var(--primary))]" />
          <h2 className="mt-4 text-xl text-[hsl(var(--wine))]">
            {lang === 'ar' ? 'لا توجد إشعارات جديدة' : 'No new notifications'}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">{t.orders.noSavedOrders}</p>
          <Link
            href="/games"
            className="btn-rose mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold"
          >
            {t.cart.browse}
            <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
          </Link>
        </section>
      ) : customerNotifications.length === 0 ? (
        <section className="soft-card mt-6 rounded-[1.8rem] p-8 text-center sm:p-10">
          <Bell className="mx-auto h-10 w-10 text-[hsl(var(--primary))]" />
          <h2 className="mt-4 text-xl text-[hsl(var(--wine))]">
            {lang === 'ar' ? 'طلباتك بانتظار المراجعة' : 'Your orders are awaiting review'}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {lang === 'ar'
              ? 'ستظهر الإشعارات هنا فور قبول طلبك أو معالجته أو إكماله.'
              : 'Notifications will appear here as soon as your order is accepted, processed, completed, or rejected.'}
          </p>
          <Link
            href="/order-tracking"
            className="btn-outline mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold"
          >
            {t.orders.trackingCenterLink}
            <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
          </Link>
        </section>
      ) : (
        <div className="mt-5 space-y-3">
          {customerNotifications.map((item) => {
            const isSupport = item.type === 'support';
            const supportHref = `/support?ticket=${encodeURIComponent(item.supportTicketId || '')}`;
            const supportMeta =
              SUPPORT_STATUS_META[item.supportStatus || 'pending'] || SUPPORT_STATUS_META.pending;

            if (isSupport) {
              return (
                <article
                  key={item.id}
                  data-testid={`customer-notif-${item.id}`}
                  onClick={() => {
                    if (!item.read) void markCustomerNotificationRead(item.id);
                    navigate(supportHref);
                  }}
                  className={`soft-card cursor-pointer rounded-[1.6rem] p-5 transition hover:-translate-y-0.5 ${
                    !item.read ? 'border-[hsl(var(--rose))] bg-secondary/45' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span
                        className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                          item.read ? 'bg-secondary' : 'bg-[hsl(var(--rose))]'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="inline-flex items-center gap-1.5 text-sm font-bold text-[hsl(var(--wine))]">
                          <Headphones className="h-4 w-4 shrink-0 text-[hsl(var(--rose))]" />
                          <span>{lang === 'ar' ? item.titleAr : item.title}</span>
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-foreground/80">
                          {lang === 'ar' ? item.bodyAr : item.body}
                        </p>
                        <p className="mt-1.5 text-[11px] text-muted-foreground" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                          {fmtDate(item.createdAt)}
                        </p>
                      </div>
                    </div>

                    <span className={`shrink-0 rounded-md px-3 py-1 text-xs font-bold ${supportMeta.badgeClass}`}>
                      {lang === 'ar' ? supportMeta.ar : supportMeta.en}
                    </span>
                  </div>

                  <div
                    className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-border/60 pt-3"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {!item.read && (
                      <button
                        type="button"
                        onClick={() => void markCustomerNotificationRead(item.id)}
                        className="btn-outline inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold"
                      >
                        <Check className="h-3.5 w-3.5" />
                        {lang === 'ar' ? 'تحديد كمقروء' : 'Mark as read'}
                      </button>
                    )}
                    <Link
                      href={supportHref}
                      data-testid={`link-customer-notif-support-${item.id}`}
                      onClick={() => {
                        if (!item.read) void markCustomerNotificationRead(item.id);
                      }}
                      className="btn-rose inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold"
                    >
                      {lang === 'ar' ? 'عرض الرد' : 'View reply'}
                      <ArrowRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
                    </Link>
                  </div>
                </article>
              );
            }

            return (
              <article
                key={item.id}
                data-testid={`customer-notif-${item.id}`}
                className={`soft-card rounded-[1.6rem] p-5 transition ${
                  !item.read ? 'border-[hsl(var(--rose))] bg-secondary/45' : ''
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span
                      className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                        item.read ? 'bg-secondary' : 'bg-[hsl(var(--rose))]'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[hsl(var(--wine))]">
                        {lang === 'ar' ? item.titleAr : item.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-foreground/80">
                        {lang === 'ar' ? item.bodyAr : item.body}
                      </p>
                      <p className="mt-1.5 text-[11px] text-muted-foreground" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                        {fmtDate(item.createdAt)}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-md px-3 py-1 text-xs font-bold ${
                      STATUS_COLORS[item.orderStatus] || STATUS_COLORS[item.status]
                    }`}
                  >
                    {t.orders[item.orderStatus] || t.orders[item.status]}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-border/60 pt-3">
                  {!item.read && (
                    <button
                      type="button"
                      onClick={() => void markCustomerNotificationRead(item.id)}
                      className="btn-outline inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold"
                    >
                      <Check className="h-3.5 w-3.5" />
                      {lang === 'ar' ? 'تحديد كمقروء' : 'Mark as read'}
                    </button>
                  )}
                  <Link
                    href={`/order-status/${encodeURIComponent(item.orderReference)}#${encodeURIComponent(
                      item.trackingToken
                    )}`}
                    onClick={() => {
                      if (!item.read) void markCustomerNotificationRead(item.id);
                    }}
                    className="btn-rose inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold"
                  >
                    {t.orders.openOrder}
                    <ArrowRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
