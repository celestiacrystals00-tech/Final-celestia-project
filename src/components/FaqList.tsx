import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { useStore } from '../context/StoreContext';

export function FaqList({ limit }: { limit?: number }) {
  const { t, lang } = useI18n();
  const { contentOverrides } = useStore();
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  const indices = Array.from({ length: Math.max(t.faq.items.length, 6) }, (_, idx) => idx);
  const items = indices
    .map((idx) => {
      const fallback = t.faq.items[idx];
      const qOverride = contentOverrides[`faq.q${idx}`]?.[lang]?.trim();
      const aOverride = contentOverrides[`faq.a${idx}`]?.[lang]?.trim();
      const q = qOverride || fallback?.q || '';
      const a = aOverride || fallback?.a || '';
      if (!q && !a) return null;
      return { q, a };
    })
    .filter((item): item is { q: string; a: string } => item !== null);

  const visible = limit ? items.slice(0, limit) : items;

  return (
    <div className="mt-5 space-y-3">
      {visible.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={item.q} className="soft-card overflow-hidden rounded-[1.5rem]">
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-start font-bold text-[hsl(var(--wine))] transition hover:bg-secondary/40"
            >
              <span className="text-sm sm:text-base">{item.q}</span>
              <span
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-full bg-secondary text-[hsl(var(--wine))] transition-transform duration-200 ${
                  isOpen ? 'rotate-45' : ''
                }`}
              >
                <Plus className="h-4 w-4" />
              </span>
            </button>
            {isOpen && (
              <div className="border-t border-border/60 px-5 pb-5 pt-3 text-sm leading-relaxed text-foreground/80">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
