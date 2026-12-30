import { Minus, Plus } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { useStore } from '../context/StoreContext';

export function QtyStepper({
  value,
  onChange,
  label,
  id,
  size = 'md',
}: {
  value: number;
  onChange: (next: number) => void;
  label: string;
  id: string;
  size?: 'sm' | 'md';
}) {
  const { t } = useI18n();
  const { settings } = useStore();
  const btnCls = size === 'sm' ? 'h-9 w-9' : 'h-10 w-10';

  return (
    <div
      className="inline-flex items-center justify-between rounded-full border border-border bg-card p-0.5"
      role="group"
      aria-label={label}
      data-testid={`qty-stepper-${id}`}
    >
      <button
        type="button"
        onClick={() => onChange(Math.max(1, value - 1))}
        disabled={value <= 1}
        aria-label={t.game.dec}
        data-testid={`button-dec-${id}`}
        className={`grid ${btnCls} place-items-center rounded-full text-[hsl(var(--wine))] transition hover:bg-secondary disabled:opacity-40`}
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span
        className="min-w-8 text-center text-sm font-bold tabular-nums text-[hsl(var(--wine))]"
        data-testid={`text-qty-${id}`}
      >
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(settings.maxQty, value + 1))}
        disabled={value >= settings.maxQty}
        aria-label={t.game.inc}
        data-testid={`button-inc-${id}`}
        className={`grid ${btnCls} place-items-center rounded-full text-[hsl(var(--wine))] transition hover:bg-secondary disabled:opacity-40`}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
