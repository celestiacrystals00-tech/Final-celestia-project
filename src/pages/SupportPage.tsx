import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Headphones,
  ImagePlus,
  MessageSquare,
  RefreshCw,
  Send,
  X,
} from 'lucide-react';
import { PageHead } from '../components/PageHead';
import { useI18n } from '../context/I18nContext';
import { useRouter } from '../context/RouterContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { prepareImageForUpload } from '../lib/imageUpload';
import {
  getPushBrowserStatus,
  subscribeBrowserToWebPush,
  type PushBrowserStatus,
} from '../lib/pushClient';
import { getSavedOrders } from '../lib/savedOrders';
import {
  getSavedSupportTickets,
  saveSupportTicketEntry,
  type SavedSupportTicketEntry,
} from '../lib/savedSupportTickets';
import {
  SUPPORT_CATEGORY_META,
  SUPPORT_STATUS_META,
  type SupportCategory,
  type SupportMessageItem,
} from '../types/support';

interface DraftAttachment {
  id: string;
  fileName: string;
  mimeType: string;
  dataUrl: string;
}

const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const MAX_ATTACHMENTS = 3;

const CATEGORY_OPTIONS: SupportCategory[] = ['bug', 'payment', 'order', 'technical', 'general'];

export function SupportPage() {
  const { lang } = useI18n();
  const { search } = useRouter();
  const { toast } = useToast();
  const { settings, refreshNotifications } = useStore();
  const isAr = lang === 'ar';
  const targetTicketId = new URLSearchParams(search).get('ticket');
  const ticketRefs = useRef<Record<string, HTMLElement | null>>({});
  const handledDeepLinkRef = useRef<string | null>(null);

  const [savedOrders] = useState(() => getSavedOrders());
  const [savedTickets, setSavedTickets] = useState<SavedSupportTicketEntry[]>(() =>
    getSavedSupportTickets()
  );
  const [tickets, setTickets] = useState<SupportMessageItem[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);

  const [category, setCategory] = useState<SupportCategory>('general');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [orderReference, setOrderReference] = useState('');
  const [message, setMessage] = useState('');
  const [attachments, setAttachments] = useState<DraftAttachment[]>([]);
  const [attaching, setAttaching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [followUpDrafts, setFollowUpDrafts] = useState<Record<string, string>>({});
  const [sendingFollowUpId, setSendingFollowUpId] = useState<string | null>(null);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  const [pushStatus, setPushStatus] = useState<PushBrowserStatus>({
    supported: false,
    permission: 'unsupported',
    subscribed: false,
    endpoint: null,
  });
  const [enablingPush, setEnablingPush] = useState(false);

  const tokenById = useCallback(
    (id: string) => savedTickets.find((t) => t.id === id)?.token || '',
    [savedTickets]
  );

  const loadMyTickets = useCallback(async (entries?: SavedSupportTicketEntry[]) => {
    const list = entries ?? getSavedSupportTickets();
    setSavedTickets(list);
    if (list.length === 0) {
      setTickets([]);
      return;
    }
    setLoadingTickets(true);
    try {
      const res = await fetch('/api/support/my-tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tickets: list.map((x) => ({ id: x.id, token: x.token })) }),
      });
      if (res.ok) {
        const data = (await res.json()) as { tickets?: SupportMessageItem[] };
        setTickets(Array.isArray(data.tickets) ? data.tickets : []);
      }
    } catch {
      // ignore transient error
    } finally {
      setLoadingTickets(false);
    }
  }, []);

  useEffect(() => {
    void loadMyTickets();
    void getPushBrowserStatus().then(setPushStatus);
  }, [loadMyTickets]);

  // Auto-open and mark read the exact conversation when navigating from a bell notification
  useEffect(() => {
    if (!targetTicketId || tickets.length === 0) return;
    if (handledDeepLinkRef.current === targetTicketId) return;
    const match = tickets.find((t) => t.id === targetTicketId);
    if (!match) return;
    handledDeepLinkRef.current = targetTicketId;
    setExpandedId(match.id);
    window.setTimeout(() => {
      ticketRefs.current[match.id]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
    if (match.customerUnreadReplies > 0) {
      const token = tokenById(match.id);
      if (token) {
        fetch(`/api/support/${encodeURIComponent(match.id)}/read`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        })
          .then((res) => {
            if (res.ok) {
              setTickets((prev) =>
                prev.map((item) =>
                  item.id === match.id ? { ...item, customerUnreadReplies: 0 } : item
                )
              );
              void refreshNotifications();
            }
          })
          .catch(() => {
            // ignore
          });
      }
    }
  }, [refreshNotifications, targetTicketId, tickets, tokenById]);

  const handleAttachFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const remaining = MAX_ATTACHMENTS - attachments.length;
    if (remaining <= 0) {
      toast({
        title: isAr
          ? `يمكنك إرفاق حتى ${MAX_ATTACHMENTS} صور فقط`
          : `You can attach up to ${MAX_ATTACHMENTS} images`,
      });
      return;
    }

    setAttaching(true);
    setFormError('');
    try {
      const next: DraftAttachment[] = [];
      for (const file of files.slice(0, remaining)) {
        if (!ALLOWED_TYPES.has(file.type)) {
          toast({
            title: isAr
              ? 'يرجى اختيار صور PNG أو JPG أو WEBP أو GIF فقط'
              : 'Please select PNG, JPG, WEBP, or GIF images only',
          });
          continue;
        }
        const prepared = await prepareImageForUpload(file);
        next.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          fileName: prepared.fileName,
          mimeType: prepared.mimeType,
          dataUrl: prepared.dataUrl,
        });
      }
      if (next.length > 0) {
        setAttachments((prev) => [...prev, ...next].slice(0, MAX_ATTACHMENTS));
      }
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذرت معالجة الصورة المرفقة'
            : 'Could not process the selected image.'
      );
    } finally {
      setAttaching(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmittedRef(null);

    const name = customerName.trim();
    const email = customerEmail.trim();
    const subj = subject.trim();
    const body = message.trim();

    if (name.length < 2) {
      setFormError(isAr ? 'يرجى إدخال اسمك.' : 'Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormError(
        isAr
          ? 'يرجى إدخال بريد إلكتروني صحيح لنتمكن من الرد عليك.'
          : 'Please enter a valid contact email address.'
      );
      return;
    }
    if (subj.length < 2) {
      setFormError(isAr ? 'يرجى كتابة عنوان مختصر للرسالة.' : 'Please add a short subject.');
      return;
    }
    if (body.length < 5) {
      setFormError(
        isAr
          ? 'يرجى وصف المشكلة أو السؤال (5 أحرف على الأقل).'
          : 'Please describe your issue or question (at least 5 characters).'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: name,
          customerEmail: email,
          customerLanguage: lang,
          category,
          subject: subj,
          orderReference: orderReference.trim() || null,
          message: body,
          attachments: attachments.map((a) => ({
            fileName: a.fileName,
            mimeType: a.mimeType,
            dataUrl: a.dataUrl,
          })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ticket || !data.trackingToken) {
        setFormError(
          data.error ||
            (isAr ? 'تعذر إرسال الرسالة، يرجى المحاولة مرة أخرى.' : 'Failed to send your message. Please try again.')
        );
        return;
      }

      const newEntry: SavedSupportTicketEntry = {
        id: data.ticket.id,
        reference: data.ticket.reference,
        token: data.trackingToken,
        createdAt: data.ticket.createdAt,
      };
      saveSupportTicketEntry(newEntry);
      const updatedEntries = [newEntry, ...savedTickets.filter((t) => t.id !== newEntry.id)];
      setSavedTickets(updatedEntries);
      setTickets((prev) => [data.ticket as SupportMessageItem, ...prev]);
      setExpandedId(data.ticket.id);
      setSubmittedRef(data.ticket.reference);

      setCategory('general');
      setSubject('');
      setOrderReference('');
      setMessage('');
      setAttachments([]);
      void refreshNotifications();
      toast({
        title: isAr ? 'تم إرسال رسالتك بنجاح' : 'Message sent to Celestia Support',
        description: `${data.ticket.reference}`,
      });
    } catch {
      setFormError(
        isAr ? 'حدث خطأ في الاتصال بالخادم.' : 'Network error. Please check your connection and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenTicket = async (ticket: SupportMessageItem) => {
    const nextOpen = expandedId === ticket.id ? null : ticket.id;
    setExpandedId(nextOpen);
    if (nextOpen && ticket.customerUnreadReplies > 0) {
      const token = tokenById(ticket.id);
      if (!token) return;
      try {
        const res = await fetch(`/api/support/${encodeURIComponent(ticket.id)}/read`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        });
        if (res.ok) {
          setTickets((prev) =>
            prev.map((item) =>
              item.id === ticket.id ? { ...item, customerUnreadReplies: 0 } : item
            )
          );
          void refreshNotifications();
        }
      } catch {
        // ignore
      }
    }
  };

  const handleSendFollowUp = async (ticketId: string) => {
    const body = (followUpDrafts[ticketId] || '').trim();
    const token = tokenById(ticketId);
    if (!token || body.length < 2) return;

    setSendingFollowUpId(ticketId);
    try {
      const res = await fetch(`/api/support/${encodeURIComponent(ticketId)}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, message: body }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ticket) {
        toast({
          title: data.error || (isAr ? 'تعذر إرسال المتابعة' : 'Could not send follow-up'),
        });
        return;
      }
      setTickets((prev) =>
        prev.map((item) => (item.id === ticketId ? (data.ticket as SupportMessageItem) : item))
      );
      setFollowUpDrafts((prev) => ({ ...prev, [ticketId]: '' }));
      toast({ title: isAr ? 'تم إرسال متابعتك' : 'Follow-up sent' });
    } finally {
      setSendingFollowUpId(null);
    }
  };

  const handleEnableSupportPush = async () => {
    if (savedTickets.length === 0) return;
    setEnablingPush(true);
    try {
      const subResult = await subscribeBrowserToWebPush();
      if (!subResult.ok) {
        toast({ title: subResult.error });
        setPushStatus(await getPushBrowserStatus());
        return;
      }
      const res = await fetch('/api/support/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subscription: subResult.subscription,
          tickets: savedTickets.map((t) => ({ id: t.id, token: t.token })),
        }),
      });
      if (!res.ok) {
        toast({
          title: isAr ? 'تعذر تفعيل التنبيهات' : 'Could not enable reply alerts',
        });
        return;
      }
      setPushStatus(await getPushBrowserStatus());
      toast({
        title: isAr
          ? 'تم تفعيل تنبيهات الردود على هذا الجهاز'
          : 'Support reply alerts enabled on this device',
      });
    } finally {
      setEnablingPush(false);
    }
  };

  const fmtDate = (iso: string) =>
    new Intl.DateTimeFormat(isAr ? 'ar-DZ' : 'en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));

  const fieldLabelCls = 'block text-xs font-bold text-[hsl(var(--wine))]';
  const inputCls =
    'mt-1.5 h-12 w-full rounded-full border border-input bg-card px-4 text-sm font-medium text-[hsl(var(--wine))] outline-none transition focus:border-[hsl(var(--rose))]';
  const textareaCls =
    'mt-1.5 w-full rounded-[1.4rem] border border-input bg-card p-4 text-sm leading-relaxed text-[hsl(var(--wine))] outline-none transition focus:border-[hsl(var(--rose))]';

  return (
    <div className={isAr ? 'support-ar-font' : ''}>
      <PageHead
        eyebrow={isAr ? 'مساعدة سريعة ومباشرة' : 'Help & Assistance'}
        title={isAr ? 'التواصل والدعم' : 'Contact & Support'}
      >
        {isAr
          ? 'أبلغ عن أي خطأ في الموقع أو مشكلة في الدفع أو الطلب، أو أرسل استفسارك مباشرة إلى فريق سيليستيا.'
          : 'Report any website error, payment problem, order issue, or send a general question straight to the Celestia team.'}
      </PageHead>

      <div className="mx-auto max-w-4xl space-y-8 px-4 pt-8 sm:px-5">
        {/* Support Submission Form */}
        <form
          onSubmit={handleSubmit}
          data-testid="form-support-submit"
          className="soft-card space-y-5 rounded-[2rem] p-5 sm:p-8"
        >
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-secondary text-[hsl(var(--wine))]">
              <Headphones className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-serif text-2xl font-normal text-[hsl(var(--wine))]">
                {isAr ? 'أرسل رسالة إلى الدعم' : 'Send a message to support'}
              </h2>
              <p className="text-xs text-muted-foreground">
                {isAr ? (
                  <>
                    سنرد عليك عبر البريد الإلكتروني وداخل هذه الصفحة (<bdi dir="ltr">{settings.contactEmail}</bdi>).
                  </>
                ) : (
                  <>
                    We will reply to your email address and right here in your conversation history (<bdi dir="ltr">{settings.contactEmail}</bdi>).
                  </>
                )}
              </p>
            </div>
          </div>

          {submittedRef && (
            <div
              role="status"
              data-testid="status-support-submitted"
              className="flex items-start gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950"
            >
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
              <div>
                <p className="font-bold">
                  {isAr
                    ? `تم استلام رسالتك بنجاح! رقم التذكرة: ${submittedRef}`
                    : `Your message has been sent! Ticket ID: ${submittedRef}`}
                </p>
                <p className="mt-1 text-xs text-emerald-900/80">
                  {isAr
                    ? 'تم إشعار الإدارة برسالتك. يمكنك متابعة الردود في قسم «رسائلي السابقة» بالأسفل أو عبر بريدك الإلكتروني.'
                    : 'The admin has been notified right away. You can track replies below in "My Support Requests" or in your email inbox.'}
                </p>
              </div>
            </div>
          )}

          {/* Topic Selector */}
          <div>
            <p className={fieldLabelCls}>{isAr ? 'نوع الرسالة' : 'What can we help you with?'}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {CATEGORY_OPTIONS.map((cat) => {
                const active = category === cat;
                const meta = SUPPORT_CATEGORY_META[cat];
                return (
                  <button
                    key={cat}
                    type="button"
                    data-testid={`button-support-cat-${cat}`}
                    onClick={() => setCategory(cat)}
                    className={`rounded-full border px-4 py-2 text-xs font-bold transition ${
                      active
                        ? 'border-transparent bg-primary text-[hsl(var(--primary-foreground))] shadow-sm'
                        : 'border-border bg-card text-[hsl(var(--wine))] hover:bg-secondary'
                    }`}
                  >
                    {isAr ? meta.ar : meta.en}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="support-name" className={fieldLabelCls}>
                {isAr ? 'الاسم الكامل *' : 'Your name *'}
              </label>
              <input
                id="support-name"
                required
                maxLength={80}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder={isAr ? 'أدخل اسمك' : 'Enter your name'}
                data-testid="input-support-name"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="support-email" className={fieldLabelCls}>
                {isAr ? 'البريد الإلكتروني للتواصل *' : 'Contact email *'}
              </label>
              <input
                id="support-email"
                type="email"
                required
                dir="ltr"
                maxLength={120}
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="you@example.com"
                data-testid="input-support-email"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-[1.5fr_1fr]">
            <div>
              <label htmlFor="support-subject" className={fieldLabelCls}>
                {isAr ? 'عنوان الرسالة *' : 'Subject *'}
              </label>
              <input
                id="support-subject"
                required
                maxLength={160}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={
                  isAr ? 'مثال: لم يصلني تأكيد الدفع' : 'e.g. Payment confirmation issue'
                }
                data-testid="input-support-subject"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="support-order-ref" className={fieldLabelCls}>
                {isAr ? 'رقم الطلب (اختياري)' : 'Order reference (optional)'}
              </label>
              <input
                id="support-order-ref"
                dir="ltr"
                maxLength={40}
                list="saved-order-refs"
                value={orderReference}
                onChange={(e) => setOrderReference(e.target.value)}
                placeholder="CEL-..."
                data-testid="input-support-order-ref"
                className={inputCls}
              />
              {savedOrders.length > 0 && (
                <datalist id="saved-order-refs">
                  {savedOrders.map((o) => (
                    <option key={o.reference} value={o.reference} />
                  ))}
                </datalist>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="support-message" className={fieldLabelCls}>
              {isAr ? 'تفاصيل المشكلة أو الاستفسار *' : 'Message details *'}
            </label>
            <textarea
              id="support-message"
              required
              rows={5}
              maxLength={4000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                isAr
                  ? 'اشرح لنا المشكلة أو سؤالك بالتفصيل لنساعدك بأسرع وقت...'
                  : 'Tell us what happened or ask your question in detail...'
              }
              data-testid="input-support-message"
              className={textareaCls}
            />
          </div>

          {/* Optional Screenshots Upload */}
          <div>
            <p className={fieldLabelCls}>
              {isAr
                ? `لقطات شاشة أو صور (اختياري، بحد أقصى ${MAX_ATTACHMENTS})`
                : `Screenshots or images (optional, up to ${MAX_ATTACHMENTS})`}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              {attachments.length < MAX_ATTACHMENTS && (
                <label
                  data-testid="label-support-attach"
                  className="btn-outline inline-flex cursor-pointer items-center gap-2 rounded-full bg-card px-4 py-2.5 text-xs font-bold"
                >
                  <ImagePlus className="h-4 w-4" />
                  <span>
                    {attaching
                      ? isAr
                        ? 'جارٍ تجهيز الصورة...'
                        : 'Processing image...'
                      : isAr
                        ? 'إرفاق صورة أو لقطة شاشة'
                        : 'Attach screenshot / image'}
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="sr-only"
                    onChange={handleAttachFiles}
                    disabled={attaching}
                    data-testid="input-support-attachments"
                  />
                </label>
              )}
              <span className="text-[11px] text-muted-foreground">
                {isAr ? 'PNG / JPG / WEBP / GIF' : 'PNG, JPG, WEBP, or GIF'}
              </span>
            </div>

            {attachments.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-3">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="relative h-20 w-20 overflow-hidden rounded-2xl border border-border bg-secondary"
                  >
                    <img
                      src={att.dataUrl}
                      alt={att.fileName}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setAttachments((prev) => prev.filter((item) => item.id !== att.id))
                      }
                      aria-label={isAr ? 'إزالة الصورة' : 'Remove image'}
                      className="absolute end-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-[hsl(var(--wine))]/85 text-white transition hover:bg-[hsl(var(--wine))]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {formError && (
            <p
              role="alert"
              className="rounded-2xl bg-destructive/10 px-4 py-3 text-xs font-semibold text-destructive"
            >
              {formError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-[11px] text-muted-foreground">
              {isAr
                ? 'رسالتك خاصة ولا يمكن لأي عميل آخر الاطلاع عليها.'
                : 'Your message and attachments are private and visible only to you and the store admin.'}
            </p>
            <button
              type="submit"
              disabled={submitting || attaching}
              data-testid="button-support-submit"
              className="btn-rose inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-bold disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {submitting
                ? isAr
                  ? 'جارٍ الإرسال...'
                  : 'Sending...'
                : isAr
                  ? 'إرسال الرسالة'
                  : 'Send message'}
            </button>
          </div>
        </form>

        {/* Customer's Own Conversation History */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl font-normal text-[hsl(var(--wine))]">
                {isAr ? 'رسائلي السابقة' : 'My support requests'}
              </h2>
              <p className="text-xs text-muted-foreground">
                {isAr
                  ? 'تابع رسائلك وردود فريق سيليستيا من هذا الجهاز.'
                  : 'View your submitted tickets and replies from the Celestia team on this device.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {savedTickets.length > 0 && pushStatus.supported && !pushStatus.subscribed && pushStatus.permission !== 'denied' && (
                <button
                  type="button"
                  disabled={enablingPush}
                  onClick={() => void handleEnableSupportPush()}
                  className="btn-outline inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold disabled:opacity-60"
                >
                  <BellRing className="h-3.5 w-3.5" />
                  {enablingPush
                    ? isAr
                      ? 'جارٍ التفعيل...'
                      : 'Enabling...'
                    : isAr
                      ? 'تنبيهات الردود'
                      : 'Enable reply alerts'}
                </button>
              )}
              <button
                type="button"
                onClick={() => void loadMyTickets()}
                className="btn-outline inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingTickets ? 'animate-spin' : ''}`} />
                {isAr ? 'تحديث' : 'Refresh'}
              </button>
            </div>
          </div>

          {tickets.length === 0 ? (
            <div className="soft-card rounded-[1.8rem] p-8 text-center">
              <MessageSquare className="mx-auto h-9 w-9 text-[hsl(var(--primary))]" />
              <p className="mt-3 text-sm font-semibold text-[hsl(var(--wine))]">
                {isAr ? 'لا توجد رسائل سابقة على هذا الجهاز.' : 'No support messages sent from this device yet.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {tickets.map((ticket) => {
                const isOpen = expandedId === ticket.id;
                const statusMeta = SUPPORT_STATUS_META[ticket.status];
                const catMeta = SUPPORT_CATEGORY_META[ticket.category];
                const token = tokenById(ticket.id);
                return (
                  <article
                    key={ticket.id}
                    ref={(el) => {
                      ticketRefs.current[ticket.id] = el;
                    }}
                    data-testid={`customer-support-ticket-${ticket.reference}`}
                    className={`soft-card overflow-hidden rounded-[1.6rem] transition ${
                      ticket.customerUnreadReplies > 0 ? 'border-[hsl(var(--rose))]' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => void handleOpenTicket(ticket)}
                      className="flex w-full items-start justify-between gap-3 p-4 text-start hover:bg-secondary/30 sm:p-5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-muted-foreground" dir="ltr">
                            {ticket.reference}
                          </span>
                          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${catMeta.badgeClass}`}>
                            {isAr ? catMeta.ar : catMeta.en}
                          </span>
                          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusMeta.badgeClass}`}>
                            {isAr ? statusMeta.ar : statusMeta.en}
                          </span>
                          {ticket.customerUnreadReplies > 0 && (
                            <span className="rounded-full bg-[hsl(var(--wine))] px-2.5 py-0.5 text-[11px] font-bold text-white">
                              {isAr
                                ? `${ticket.customerUnreadReplies} رد جديد`
                                : `${ticket.customerUnreadReplies} new ${ticket.customerUnreadReplies === 1 ? 'reply' : 'replies'}`}
                            </span>
                          )}
                        </div>
                        <p className="mt-2 truncate font-bold text-[hsl(var(--wine))]">
                          {ticket.subject}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {fmtDate(ticket.createdAt)}
                          {ticket.orderReference ? ` · ${ticket.orderReference}` : ''}
                        </p>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="space-y-4 border-t border-border/70 bg-background/40 p-4 sm:p-5">
                        <div className="rounded-2xl bg-card p-4 text-sm text-[hsl(var(--wine))]">
                          <p className="text-[11px] font-bold text-muted-foreground">
                            {isAr ? 'رسالتك الأصلية' : 'Your message'}
                          </p>
                          <p className="mt-1.5 whitespace-pre-wrap leading-relaxed">
                            {ticket.message}
                          </p>
                        </div>

                        {ticket.attachments.length > 0 && token && (
                          <div className="flex flex-wrap gap-2.5">
                            {ticket.attachments.map((att) => {
                              const attUrl = `/api/support/${encodeURIComponent(ticket.id)}/attachments/${encodeURIComponent(att.id)}?token=${encodeURIComponent(token)}`;
                              return (
                                <button
                                  key={att.id}
                                  type="button"
                                  onClick={() => setLightboxSrc(attUrl)}
                                  className="h-20 w-20 overflow-hidden rounded-2xl border border-border bg-secondary transition hover:opacity-90"
                                >
                                  <img
                                    src={attUrl}
                                    alt={att.fileName}
                                    className="h-full w-full object-cover"
                                  />
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {ticket.replies.length > 0 && (
                          <div className="space-y-2.5">
                            {ticket.replies.map((reply) => {
                              const fromAdmin = reply.sender === 'admin';
                              return (
                                <div
                                  key={reply.id}
                                  className={`rounded-2xl p-4 text-sm ${
                                    fromAdmin
                                      ? 'border border-[hsl(var(--rose))]/40 bg-secondary/70 text-[hsl(var(--wine))]'
                                      : 'bg-card text-[hsl(var(--wine))]'
                                  }`}
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                    <span className="font-bold">
                                      {fromAdmin
                                        ? isAr
                                          ? 'فريق دعم سيليستيا'
                                          : 'Celestia Support'
                                        : isAr
                                          ? 'أنت'
                                          : 'You'}
                                    </span>
                                    <span className="text-muted-foreground">{fmtDate(reply.createdAt)}</span>
                                  </div>
                                  <p className="mt-1.5 whitespace-pre-wrap leading-relaxed">
                                    {reply.body}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Follow-up Reply */}
                        <div className="space-y-2 pt-1">
                          <textarea
                            rows={2}
                            maxLength={4000}
                            value={followUpDrafts[ticket.id] || ''}
                            onChange={(e) =>
                              setFollowUpDrafts((prev) => ({ ...prev, [ticket.id]: e.target.value }))
                            }
                            placeholder={
                              isAr ? 'أضف ردًا أو تفاصيل إضافية...' : 'Add a follow-up message...'
                            }
                            className={textareaCls}
                          />
                          <div className="flex justify-end">
                            <button
                              type="button"
                              disabled={
                                sendingFollowUpId === ticket.id ||
                                !(followUpDrafts[ticket.id] || '').trim()
                              }
                              onClick={() => void handleSendFollowUp(ticket.id)}
                              className="btn-rose inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold disabled:opacity-60"
                            >
                              <Send className="h-3.5 w-3.5" />
                              {sendingFollowUpId === ticket.id
                                ? isAr
                                  ? 'جارٍ الإرسال...'
                                  : 'Sending...'
                                : isAr
                                  ? 'إرسال متابعة'
                                  : 'Send follow-up'}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Image Lightbox */}
      {lightboxSrc && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxSrc(null)}
          className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxSrc(null)}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="absolute end-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white text-[hsl(var(--wine))]"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxSrc}
            alt=""
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
