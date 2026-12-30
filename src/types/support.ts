export type SupportCategory = 'bug' | 'payment' | 'order' | 'technical' | 'general';
export type SupportStatus = 'unread' | 'read' | 'pending' | 'resolved';

export interface SupportAttachmentItem {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface SupportReplyItem {
  id: string;
  sender: 'admin' | 'customer';
  senderName: string;
  body: string;
  createdAt: string;
  emailStatus?: 'sent' | 'not_configured' | 'failed' | 'none';
  emailProvider?: 'smtp' | 'resend' | null;
  emailError?: string | null;
}

export interface SupportMessageItem {
  id: string;
  reference: string;
  customerName: string;
  customerEmail?: string;
  customerLanguage: 'en' | 'ar';
  category: SupportCategory;
  subject: string;
  orderReference: string | null;
  message: string;
  status: SupportStatus;
  attachments: SupportAttachmentItem[];
  replies: SupportReplyItem[];
  customerUnreadReplies: number;
  createdAt: string;
  updatedAt: string;
}

export interface SupportEmailConfig {
  configured: boolean;
  provider: 'smtp' | 'resend' | null;
}

export const SUPPORT_CATEGORY_META: Record<
  SupportCategory,
  { en: string; ar: string; badgeClass: string }
> = {
  bug: {
    en: 'Website Error / Bug',
    ar: 'خطأ أو عطل في الموقع',
    badgeClass: 'bg-rose-100 text-rose-900',
  },
  payment: {
    en: 'Payment Problem',
    ar: 'مشكلة في الدفع',
    badgeClass: 'bg-amber-100 text-amber-900',
  },
  order: {
    en: 'Order Issue',
    ar: 'مشكلة في طلب',
    badgeClass: 'bg-purple-100 text-purple-900',
  },
  technical: {
    en: 'Technical Difficulty',
    ar: 'صعوبة تقنية',
    badgeClass: 'bg-sky-100 text-sky-900',
  },
  general: {
    en: 'General Inquiry',
    ar: 'استفسار عام',
    badgeClass: 'bg-secondary text-[hsl(var(--wine))]',
  },
};

export const SUPPORT_STATUS_META: Record<
  SupportStatus,
  { en: string; ar: string; badgeClass: string }
> = {
  unread: {
    en: 'Unread',
    ar: 'غير مقروء',
    badgeClass: 'bg-[hsl(var(--rose))] text-white',
  },
  read: {
    en: 'Read',
    ar: 'مقروء',
    badgeClass: 'bg-secondary text-[hsl(var(--wine))]',
  },
  pending: {
    en: 'Pending',
    ar: 'قيد المتابعة',
    badgeClass: 'bg-amber-100 text-amber-900',
  },
  resolved: {
    en: 'Resolved',
    ar: 'تم الحل',
    badgeClass: 'bg-emerald-100 text-emerald-900',
  },
};
