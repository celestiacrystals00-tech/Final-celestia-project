import React, { createContext, useCallback, useContext, useState } from 'react';
import { X } from 'lucide-react';
import { Link } from './RouterContext';

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  actionHref?: string;
  actionLabel?: string;
}

interface ToastContextValue {
  toast: (item: Omit<ToastItem, 'id'>) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback((item: Omit<ToastItem, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setItems((prev) => [...prev.slice(-2), { ...item, id }]);
    window.setTimeout(() => {
      setItems((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 end-4 z-50 flex w-[min(92vw,360px)] flex-col gap-2"
      >
        {items.map((item) => (
          <div
            key={item.id}
            role="status"
            className="soft-card pointer-events-auto flex items-start justify-between gap-3 rounded-2xl p-4 shadow-lg"
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[hsl(var(--wine))]">{item.title}</p>
              {item.description && (
                <p className="mt-0.5 text-xs text-muted-foreground">{item.description}</p>
              )}
              {item.actionHref && item.actionLabel && (
                <Link
                  href={item.actionHref}
                  onClick={() => dismiss(item.id)}
                  className="mt-2 inline-block text-xs font-bold text-[hsl(var(--rose))] underline underline-offset-2"
                >
                  {item.actionLabel}
                </Link>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Close"
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-[hsl(var(--wine))]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
