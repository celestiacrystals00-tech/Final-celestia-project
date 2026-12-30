import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Image as ImageIcon,
  Mail,
  MailCheck,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteSupportMessageFromCloud,
  syncSupportMessageToCloud,
} from '../lib/firestoreStore';
import { useToast } from '../context/ToastContext';
import {
  SUPPORT_CATEGORY_META,
  SUPPORT_STATUS_META,
  type SupportCategory,
  type SupportEmailConfig,
  type SupportMessageItem,
  type SupportStatus,
} from '../types/support';

interface AdminCustomerMessagesProps {
  messages: SupportMessageItem[];
  setMessages: React.Dispatch<React.SetStateAction<SupportMessageItem[]>>;
  emailConfig: SupportEmailConfig | null;
  adminFetch: (url: string, init?: RequestInit) => Promise<Response>;
  onRefresh: () => Promise<void>;
  onSyncNotifications: () => Promise<void>;
  onMarkTicketNotificationsRead: (ticketId: string) => void;
  onDeleteTicketNotifications: (ticketId: string) => void;
  initialSelectedId?: string | null;
  onClearInitialSelected?: () => void;
  lang: 'en' | 'ar';
}

const STATUS_ORDER: SupportStatus[] = ['unread', 'read', 'pending', 'resolved'];
const CATEGORY_ORDER: SupportCategory[] = ['bug', 'payment', 'order', 'technical', 'general'];

function buildMailtoHref(
  ticket: SupportMessageItem,
  replyBody: string,
  lang: 'en' | 'ar'
): string | null {
  if (!ticket.customerEmail) return null;
  const isAr = (ticket.customerLanguage || lang) === 'ar';
  const subjectPrefix = isAr ? 'رد دعم سيليستيا' : 'Celestia Support Reply';
  const subject = `${subjectPrefix} [${ticket.reference}]: ${ticket.subject}`;
  const trimmedBody = replyBody.trim();
  const body = trimmedBody
    ? trimmedBody
    : isAr
      ? `مرحبًا ${ticket.customerName}،\n\nبخصوص رسالتك (${ticket.reference}):\n`
      : `Hello ${ticket.customerName},\n\nRegarding your request (${ticket.reference}):\n`;
  return `mailto:${encodeURIComponent(ticket.customerEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function SecureAttachmentThumb({
  ticketId,
  attachmentId,
  fileName,
  sizeBytes,
  adminFetch,
  onOpen,
  lang,
}: {
  ticketId: string;
  attachmentId: string;
  fileName: string;
  sizeBytes: number;
  adminFetch: (url: string, init?: RequestInit) => Promise<Response>;
  onOpen: (url: string, name: string) => void;
  lang: 'en' | 'ar';
}) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;
    setFailed(false);
    setObjectUrl(null);

    const load = async () => {
      try {
        const res = await adminFetch(
          `/api/admin/support/${encodeURIComponent(ticketId)}/attachments/${encodeURIComponent(attachmentId)}`,
          { cache: 'no-store' }
        );
        if (!res.ok) throw new Error('failed');
        const blob = await res.blob();
        createdUrl = URL.createObjectURL(blob);
        if (active) {
          setObjectUrl(createdUrl);
        } else {
          URL.revokeObjectURL(createdUrl);
        }
      } catch {
        if (active) setFailed(true);
      }
    };
    void load();

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [adminFetch, attachmentId, ticketId]);

  if (failed) {
    return (
      <div className="flex h-20 w-24 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-secondary/40 px-2 text-center text-[10px] text-muted-foreground">
        <ImageIcon className="mb-1 h-4 w-4 opacity-60" />
        <span className="truncate max-w-full">{lang === 'ar' ? 'تعذر التحميل' : 'Unavailable'}</span>
      </div>
    );
  }

  if (!objectUrl) {
    return (
      <div className="h-20 w-24 animate-pulse rounded-2xl border border-border bg-secondary/50" />
    );
  }

  return (
    <button
      type="button"
      onClick={() => onOpen(objectUrl, fileName)}
      className="group relative overflow-hidden rounded-2xl border border-border bg-card text-start transition hover:border-[hsl(var(--rose))]"
      title={fileName}
    >
      <img
        src={objectUrl}
        alt={fileName}
        className="h-20 w-24 object-cover transition group-hover:scale-105"
      />
      <span className="block max-w-24 truncate bg-card/95 px-2 py-1 text-[10px] font-semibold text-[hsl(var(--wine))]">
        {formatFileSize(sizeBytes) || fileName}
      </span>
    </button>
  );
}

export function AdminCustomerMessages({
  messages,
  setMessages,
  emailConfig,
  adminFetch,
  onRefresh,
  onSyncNotifications,
  onMarkTicketNotificationsRead,
  onDeleteTicketNotifications,
  initialSelectedId,
  onClearInitialSelected,
  lang,
}: AdminCustomerMessagesProps) {
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState<'all' | SupportStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | SupportCategory>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId || null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyStatusByTicket, setReplyStatusByTicket] = useState<
    Record<string, 'pending' | 'resolved' | 'read'>
  >({});
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{ url: string; name: string } | null>(null);
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedId(initialSelectedId);
      setStatusFilter('all');
      setCategoryFilter('all');
      setSearch('');
      setTimeout(() => {
        cardRefs.current[initialSelectedId]?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 80);
      onClearInitialSelected?.();
    }
  }, [initialSelectedId, onClearInitialSelected]);

  const counts = useMemo(() => {
    return {
      all: messages.length,
      unread: messages.filter((m) => m.status === 'unread').length,
      read: messages.filter((m) => m.status === 'read').length,
      pending: messages.filter((m) => m.status === 'pending').length,
      resolved: messages.filter((m) => m.status === 'resolved').length,
    };
  }, [messages]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return messages
      .filter((m) => {
        if (statusFilter !== 'all' && m.status !== statusFilter) return false;
        if (categoryFilter !== 'all' && m.category !== categoryFilter) return false;
        if (!q) return true;
        return (
          m.reference.toLowerCase().includes(q) ||
          m.customerName.toLowerCase().includes(q) ||
          (m.customerEmail || '').toLowerCase().includes(q) ||
          m.subject.toLowerCase().includes(q) ||
          m.message.toLowerCase().includes(q) ||
          (m.orderReference || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [categoryFilter, messages, search, statusFilter]);

  const fmtDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-DZ' : 'en-GB', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const handleStatusChange = async (ticket: SupportMessageItem, nextStatus: SupportStatus) => {
    if (ticket.status === nextStatus) return;
    setUpdatingStatusId(ticket.id);
    try {
      const res = await adminFetch(
        `/api/admin/support/${encodeURIComponent(ticket.id)}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status: nextStatus }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update status');
      }
      const updated = data.ticket as SupportMessageItem;
      setMessages((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      if (nextStatus !== 'unread') {
        onMarkTicketNotificationsRead(ticket.id);
      }
      void syncSupportMessageToCloud(updated);
      await onSyncNotifications();
      const label = lang === 'ar' ? SUPPORT_STATUS_META[nextStatus].ar : SUPPORT_STATUS_META[nextStatus].en;
      toast({
        title: lang === 'ar' ? `تم تحديث الحالة إلى: ${label}` : `Status updated to ${label}`,
      });
    } catch (err) {
      toast({
        title:
          err instanceof Error
            ? err.message
            : lang === 'ar'
              ? 'تعذر تحديث الحالة'
              : 'Could not update status',
      });
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleSendReply = async (ticket: SupportMessageItem, e: React.FormEvent) => {
    e.preventDefault();
    const text = (replyDrafts[ticket.id] || '').trim();
    if (text.length < 2) {
      toast({
        title:
          lang === 'ar'
            ? 'يرجى كتابة نص الرد أولاً.'
            : 'Please write a reply message first.',
      });
      return;
    }
    const nextStatus = replyStatusByTicket[ticket.id] || 'pending';
    setSendingId(ticket.id);
    try {
      const res = await adminFetch(
        `/api/admin/support/${encodeURIComponent(ticket.id)}/reply`,
        {
          method: 'POST',
          body: JSON.stringify({ message: text, status: nextStatus }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to send reply');
      }
      const updated = data.ticket as SupportMessageItem;
      const emailStatus = data.emailResult?.emailStatus as string | undefined;
      setMessages((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      setReplyDrafts((prev) => ({ ...prev, [ticket.id]: '' }));
      onMarkTicketNotificationsRead(ticket.id);
      void syncSupportMessageToCloud(updated);
      await onSyncNotifications();

      if (emailStatus === 'sent') {
        toast({
          title:
            lang === 'ar'
              ? 'تم حفظ الرد وإرساله إلى بريد العميل بنجاح.'
              : 'Reply saved and emailed to the customer.',
        });
      } else if (emailStatus === 'not_configured') {
        toast({
          title:
            lang === 'ar'
              ? 'تم حفظ الرد وإشعار العميل داخل الموقع بنجاح.'
              : 'Reply saved and customer notified in-app.',
        });
      } else {
        toast({
          title:
            lang === 'ar'
              ? 'تم حفظ الرد، لكن تعذر إرسال البريد الإلكتروني.'
              : 'Reply saved, but email delivery failed. You can use Open in email app.',
        });
      }
    } catch (err) {
      toast({
        title:
          err instanceof Error
            ? err.message
            : lang === 'ar'
              ? 'تعذر إرسال الرد'
              : 'Could not send reply',
      });
    } finally {
      setSendingId(null);
    }
  };

  const handleDelete = async (ticket: SupportMessageItem) => {
    setDeletingId(ticket.id);
    try {
      const res = await adminFetch(
        `/api/admin/support/${encodeURIComponent(ticket.id)}`,
        { method: 'DELETE' }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Delete failed');
      }
      setMessages((prev) => prev.filter((m) => m.id !== ticket.id));
      onDeleteTicketNotifications(ticket.id);
      if (selectedId === ticket.id) setSelectedId(null);
      setConfirmDeleteId(null);
      void deleteSupportMessageFromCloud(ticket.id);
      await onSyncNotifications();
      toast({
        title: lang === 'ar' ? 'تم حذف الرسالة.' : 'Message deleted.',
      });
    } catch (err) {
      toast({
        title:
          err instanceof Error
            ? err.message
            : lang === 'ar'
              ? 'تعذر حذف الرسالة'
              : 'Could not delete message',
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">
            {lang === 'ar' ? 'الدعم الفني والتواصل' : 'Customer Support & Contact'}
          </p>
          <h1 className="mt-0.5 font-serif text-3xl font-normal text-[hsl(var(--wine))] sm:text-4xl">
            {lang === 'ar' ? 'رسائل العملاء' : 'Customer Messages'}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {lang === 'ar'
              ? 'اطّلع على رسائل العملاء ولقطات الشاشة، ورد عليها مباشرة مع سجل محادثة كامل.'
              : 'Review customer inquiries and screenshots, update ticket status, and reply with full conversation history.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void onRefresh()}
          className="btn-outline inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {lang === 'ar' ? 'تحديث' : 'Refresh'}
        </button>
      </div>

      {/* Optional Email Delivery Info */}
      {emailConfig?.configured ? (
        <div
          className="flex flex-wrap items-center gap-2.5 rounded-[1.4rem] border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-xs text-emerald-950"
          data-testid="support-email-status-active"
        >
          <MailCheck className="h-4 w-4 shrink-0 text-emerald-700" />
          <p className="font-semibold">
            {lang === 'ar'
              ? 'إرسال البريد الإلكتروني التلقائي مفعّل. ستصل ردودك مباشرة إلى بريد العميل.'
              : 'Automatic email replies are active. Every reply is emailed directly to the customer.'}
          </p>
        </div>
      ) : (
        <div
          className="flex items-start gap-2.5 rounded-[1.4rem] border border-[hsl(var(--rose))]/30 bg-secondary/45 px-4 py-3 text-xs leading-relaxed text-[hsl(var(--wine))]"
          data-testid="support-email-status-unconfigured"
        >
          <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--rose-dark))]" />
          <div className="space-y-0.5">
            <p className="font-bold">
              {lang === 'ar'
                ? 'تُحفظ الردود داخل الموقع وتصل كإشعار فوري للعميل.'
                : 'Replies are saved in-app and notify customers immediately via the notification bell.'}
            </p>
            <p className="text-muted-foreground">
              {lang === 'ar'
                ? 'لا يحتاج المتجر إلى إعداد خدمة بريد خارجية؛ يمكنك أيضاً إرسال نسخة عبر البريد في أي وقت باستخدام زر «فتح في تطبيق البريد» داخل أي تذكرة.'
                : 'No external email configuration is required. Whenever you want to send an email directly, use the “Open in email app” button on any ticket.'}
            </p>
          </div>
        </div>
      )}

      {/* Filters & Search */}
      <div className="soft-card space-y-3 rounded-[1.6rem] p-4">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', ...STATUS_ORDER] as const).map((st) => {
            const active = statusFilter === st;
            const count = counts[st];
            const label =
              st === 'all'
                ? lang === 'ar'
                  ? 'الكل'
                  : 'All'
                : lang === 'ar'
                  ? SUPPORT_STATUS_META[st].ar
                  : SUPPORT_STATUS_META[st].en;
            return (
              <button
                key={st}
                type="button"
                data-testid={`filter-support-status-${st}`}
                onClick={() => setStatusFilter(st)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'bg-[hsl(var(--wine))] text-white shadow-sm'
                    : 'border border-border bg-card text-[hsl(var(--wine))] hover:bg-secondary/70'
                }`}
              >
                {st === 'unread' && count > 0 && !active && (
                  <span className="h-2 w-2 rounded-full bg-[hsl(var(--rose))]" />
                )}
                <span>{label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-secondary text-[hsl(var(--wine))]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                lang === 'ar'
                  ? 'ابحث بالاسم، البريد، رقم التذكرة، أو الموضوع...'
                  : 'Search name, email, ticket ref, order ref, or subject...'
              }
              className="h-11 w-full rounded-full border border-input bg-card pe-4 ps-10 text-sm text-[hsl(var(--wine))] outline-none transition focus:border-[hsl(var(--rose))]"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | SupportCategory)}
            aria-label={lang === 'ar' ? 'تصفية حسب الفئة' : 'Filter by category'}
            className="h-11 w-full rounded-full border border-input bg-card px-4 text-xs font-bold text-[hsl(var(--wine))] outline-none transition focus:border-[hsl(var(--rose))]"
          >
            <option value="all">{lang === 'ar' ? 'كل الفئات' : 'All categories'}</option>
            {CATEGORY_ORDER.map((cat) => (
              <option key={cat} value={cat}>
                {lang === 'ar' ? SUPPORT_CATEGORY_META[cat].ar : SUPPORT_CATEGORY_META[cat].en}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Messages List */}
      {filtered.length === 0 ? (
        <div className="soft-card flex flex-col items-center justify-center rounded-[1.8rem] p-10 text-center">
          <MessageSquare className="mb-3 h-9 w-9 text-[hsl(var(--rose))]/70" />
          <p className="font-serif text-xl text-[hsl(var(--wine))]">
            {messages.length === 0
              ? lang === 'ar'
                ? 'لا توجد رسائل عملاء بعد'
                : 'No customer messages yet'
              : lang === 'ar'
                ? 'لا توجد رسائل تطابق البحث'
                : 'No messages match these filters'}
          </p>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            {lang === 'ar'
              ? 'عندما يرسل عميل رسالة من صفحة «تواصل معنا والدعم» ستظهر هنا فوراً مع إشعار.'
              : 'Whenever a customer submits a request from Contact & Support, it appears here right away with an alert.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((ticket) => {
            const catMeta = SUPPORT_CATEGORY_META[ticket.category] || SUPPORT_CATEGORY_META.general;
            const statusMeta = SUPPORT_STATUS_META[ticket.status] || SUPPORT_STATUS_META.unread;
            const isUnread = ticket.status === 'unread';
            const isHighlighted = selectedId === ticket.id;
            const draft = replyDrafts[ticket.id] || '';
            const selectedNextStatus = replyStatusByTicket[ticket.id] || 'pending';
            const mailtoHref = buildMailtoHref(ticket, draft, lang);

            return (
              <article
                key={ticket.id}
                ref={(el) => {
                  cardRefs.current[ticket.id] = el;
                }}
                data-testid={`admin-support-ticket-${ticket.reference}`}
                className={`soft-card space-y-4 rounded-[1.8rem] p-5 transition sm:p-6 ${
                  isUnread
                    ? 'border-[hsl(var(--rose))] bg-secondary/30'
                    : isHighlighted
                      ? 'ring-2 ring-[hsl(var(--rose))]/50'
                      : ''
                }`}
              >
                {/* Ticket Header */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {isUnread && (
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full bg-[hsl(var(--rose))]"
                          title={lang === 'ar' ? 'غير مقروء' : 'Unread'}
                        />
                      )}
                      <span
                        className="rounded-full bg-card px-2.5 py-0.5 font-mono text-[11px] font-bold text-[hsl(var(--wine))] border border-border"
                        dir="ltr"
                      >
                        {ticket.reference}
                      </span>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${catMeta.badgeClass}`}>
                        {lang === 'ar' ? catMeta.ar : catMeta.en}
                      </span>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusMeta.badgeClass}`}>
                        {lang === 'ar' ? statusMeta.ar : statusMeta.en}
                      </span>
                      {ticket.orderReference && (
                        <span
                          className="rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground"
                          dir="ltr"
                        >
                          {lang === 'ar' ? `طلب: ${ticket.orderReference}` : `Order: ${ticket.orderReference}`}
                        </span>
                      )}
                    </div>

                    <h2 className="font-serif text-xl font-normal text-[hsl(var(--wine))] sm:text-2xl">
                      {ticket.subject}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="font-bold text-[hsl(var(--wine))]">{ticket.customerName}</span>
                      {ticket.customerEmail && (
                        <a
                          href={`mailto:${encodeURIComponent(ticket.customerEmail)}`}
                          className="inline-flex items-center gap-1 font-semibold text-[hsl(var(--rose))] hover:underline"
                          dir="ltr"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          {ticket.customerEmail}
                        </a>
                      )}
                      <span className="inline-flex items-center gap-1" dir="ltr">
                        <Clock className="h-3.5 w-3.5" />
                        {fmtDate(ticket.createdAt)}
                      </span>
                      <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold text-[hsl(var(--wine))] uppercase">
                        {ticket.customerLanguage}
                      </span>
                    </div>
                  </div>

                  {/* Delete control with inline confirmation */}
                  <div className="flex shrink-0 items-center gap-2">
                    {confirmDeleteId === ticket.id ? (
                      <div className="flex items-center gap-1.5 rounded-full border border-rose-300 bg-rose-50 px-2.5 py-1">
                        <span className="text-[11px] font-bold text-rose-900">
                          {lang === 'ar' ? 'تأكيد الحذف؟' : 'Delete?'}
                        </span>
                        <button
                          type="button"
                          disabled={deletingId === ticket.id}
                          onClick={() => void handleDelete(ticket)}
                          data-testid={`button-confirm-delete-support-${ticket.reference}`}
                          className="rounded-full bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-rose-700 disabled:opacity-60"
                        >
                          {deletingId === ticket.id
                            ? lang === 'ar'
                              ? '...'
                              : '...'
                            : lang === 'ar'
                              ? 'نعم'
                              : 'Yes'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-full bg-white px-2 py-1 text-[11px] font-bold text-[hsl(var(--wine))] hover:bg-secondary"
                        >
                          {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(ticket.id)}
                        aria-label={lang === 'ar' ? 'حذف الرسالة' : 'Delete message'}
                        data-testid={`button-delete-support-${ticket.reference}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Status quick-actions */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="me-1 text-[11px] font-bold text-muted-foreground">
                    {lang === 'ar' ? 'الحالة:' : 'Mark as:'}
                  </span>
                  {STATUS_ORDER.map((st) => {
                    const active = ticket.status === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        disabled={updatingStatusId === ticket.id || active}
                        data-testid={`button-support-status-${ticket.reference}-${st}`}
                        onClick={() => void handleStatusChange(ticket, st)}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                          active
                            ? `${SUPPORT_STATUS_META[st].badgeClass} shadow-xs`
                            : 'border border-border bg-card text-[hsl(var(--wine))] hover:bg-secondary/80 disabled:opacity-60'
                        }`}
                      >
                        {active && <Check className="h-3 w-3" />}
                        {lang === 'ar' ? SUPPORT_STATUS_META[st].ar : SUPPORT_STATUS_META[st].en}
                      </button>
                    );
                  })}
                </div>

                {/* Original customer message */}
                <div className="rounded-[1.4rem] border border-border bg-card p-4">
                  <p className="mb-1.5 text-[11px] font-bold text-muted-foreground">
                    {lang === 'ar' ? 'الرسالة الأصلية' : 'Original message'}
                  </p>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-[hsl(var(--wine))]">
                    {ticket.message}
                  </p>

                  {ticket.attachments && ticket.attachments.length > 0 && (
                    <div className="mt-3 space-y-2 border-t border-border/70 pt-3">
                      <p className="text-[11px] font-bold text-muted-foreground">
                        {lang === 'ar'
                          ? `المرفقات (${ticket.attachments.length})`
                          : `Attachments (${ticket.attachments.length})`}
                      </p>
                      <div className="flex flex-wrap gap-2.5">
                        {ticket.attachments.map((att) => (
                          <SecureAttachmentThumb
                            key={att.id}
                            ticketId={ticket.id}
                            attachmentId={att.id}
                            fileName={att.fileName}
                            sizeBytes={att.sizeBytes}
                            adminFetch={adminFetch}
                            lang={lang}
                            onOpen={(url, name) => setLightbox({ url, name })}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Conversation Thread */}
                {ticket.replies && ticket.replies.length > 0 && (
                  <div className="space-y-2.5">
                    <p className="text-[11px] font-bold text-muted-foreground">
                      {lang === 'ar'
                        ? `سجل المحادثة (${ticket.replies.length})`
                        : `Conversation history (${ticket.replies.length})`}
                    </p>
                    <div className="space-y-2">
                      {ticket.replies.map((reply) => {
                        const isAdminReply = reply.sender === 'admin';
                        return (
                          <div
                            key={reply.id}
                            className={`rounded-[1.3rem] border p-3.5 text-sm ${
                              isAdminReply
                                ? 'border-[hsl(var(--rose))]/40 bg-secondary/50'
                                : 'border-border bg-card'
                            }`}
                          >
                            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-[hsl(var(--wine))]">
                                  {isAdminReply
                                    ? lang === 'ar'
                                      ? `أنت (${reply.senderName})`
                                      : `You (${reply.senderName})`
                                    : reply.senderName}
                                </span>
                                {isAdminReply && reply.emailStatus === 'sent' && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                                    <CheckCircle2 className="h-3 w-3" />
                                    {lang === 'ar' ? 'أُرسل بالبريد' : 'Email sent'}
                                  </span>
                                )}
                                {isAdminReply && reply.emailStatus === 'not_configured' && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold text-[hsl(var(--wine))]">
                                    <CheckCircle2 className="h-3 w-3" />
                                    {lang === 'ar' ? 'تم الحفظ وإشعار العميل' : 'Saved & notified in-app'}
                                  </span>
                                )}
                                {isAdminReply && reply.emailStatus === 'failed' && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-900">
                                    <AlertCircle className="h-3 w-3" />
                                    {lang === 'ar' ? 'فشل إرسال البريد' : 'Email failed'}
                                  </span>
                                )}
                              </div>
                              <span className="text-muted-foreground" dir="ltr">
                                {fmtDate(reply.createdAt)}
                              </span>
                            </div>
                            <p className="whitespace-pre-wrap leading-relaxed text-[hsl(var(--wine))]">
                              {reply.body}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Reply Composer */}
                <form
                  onSubmit={(e) => void handleSendReply(ticket, e)}
                  className="space-y-3 rounded-[1.4rem] border border-border bg-background/70 p-4"
                >
                  <label className="block text-xs font-bold text-[hsl(var(--wine))]">
                    {lang === 'ar' ? 'إرسال رد إلى العميل' : 'Reply to customer'}
                  </label>
                  <textarea
                    rows={3}
                    value={draft}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [ticket.id]: e.target.value }))
                    }
                    placeholder={
                      lang === 'ar'
                        ? 'اكتب ردك هنا... سيُحفظ في سجل المحادثة ويصل إشعار للعميل.'
                        : 'Write your reply here... It saves in the conversation history and notifies the customer.'
                    }
                    data-testid={`input-support-reply-${ticket.reference}`}
                    className="w-full rounded-[1.2rem] border border-input bg-card p-3.5 text-sm leading-relaxed text-[hsl(var(--wine))] outline-none transition focus:border-[hsl(var(--rose))]"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="text-[11px] font-bold text-muted-foreground">
                        {lang === 'ar' ? 'بعد الإرسال:' : 'After reply:'}
                      </label>
                      <select
                        value={selectedNextStatus}
                        onChange={(e) =>
                          setReplyStatusByTicket((prev) => ({
                            ...prev,
                            [ticket.id]: e.target.value as 'pending' | 'resolved' | 'read',
                          }))
                        }
                        className="h-9 rounded-full border border-input bg-card px-3 text-xs font-bold text-[hsl(var(--wine))] outline-none focus:border-[hsl(var(--rose))]"
                      >
                        <option value="pending">
                          {lang === 'ar' ? 'قيد المتابعة' : 'Mark Pending'}
                        </option>
                        <option value="resolved">
                          {lang === 'ar' ? 'تم الحل' : 'Mark Resolved'}
                        </option>
                        <option value="read">
                          {lang === 'ar' ? 'مقروء' : 'Mark Read'}
                        </option>
                      </select>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {mailtoHref && (
                        <a
                          href={mailtoHref}
                          className="btn-outline inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          {lang === 'ar' ? 'فتح في تطبيق البريد' : 'Open in email app'}
                        </a>
                      )}
                      <button
                        type="submit"
                        disabled={sendingId === ticket.id}
                        data-testid={`button-send-support-reply-${ticket.reference}`}
                        className="btn-rose inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold disabled:opacity-60"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {sendingId === ticket.id
                          ? lang === 'ar'
                            ? 'جارٍ الإرسال...'
                            : 'Sending...'
                          : lang === 'ar'
                            ? 'إرسال الرد'
                            : 'Send reply'}
                      </button>
                    </div>
                  </div>
                </form>
              </article>
            );
          })}
        </div>
      )}

      {/* Attachment Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setLightbox(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative max-h-[90vh] max-w-3xl overflow-hidden rounded-[1.8rem] bg-card p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between gap-3 px-2">
              <p className="truncate text-xs font-bold text-[hsl(var(--wine))]">{lightbox.name}</p>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
                className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-[hsl(var(--wine))] hover:bg-[hsl(var(--rose))] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={lightbox.url}
              alt={lightbox.name}
              className="max-h-[78vh] w-auto rounded-2xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
