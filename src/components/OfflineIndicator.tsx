import React from 'react';
import { WifiOff } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const { lang } = useI18n();
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      data-testid="status-offline-indicator"
      className="fixed bottom-4 start-4 z-50 flex items-center gap-2 rounded-full border border-border bg-[hsl(var(--wine))] px-3.5 py-2 text-xs font-bold text-[hsl(30_60%_98%)] shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-[hsl(var(--primary))]" />
      <span>
        {lang === 'ar'
          ? 'وضع عدم الاتصال — يتم عرض البيانات المحفوظة'
          : 'Offline Mode — Cached data is being used'}
      </span>
    </div>
  );
};
