import { useI18n } from '../context/I18nContext';
import { useStore } from '../context/StoreContext';
import { convertDzdToUsd, formatNumberSpace } from '../data/i18n';

/**
 * Renders an amount in the active store currency (or explicit override) with strict
 * Unicode bidirectional isolation so prices never reverse or scramble in Arabic RTL mode.
 *
 * - USD always renders cleanly LTR: "$5.20"
 * - DZD in English renders LTR: "1 300 DZD"
 * - DZD in Arabic renders inline-flex RTL with the digits kept LTR next to "د.ج": "1 300 د.ج"
 */
export function PriceDisplay({
  amountDzd,
  overrideCurrency,
  className = '',
}: {
  amountDzd: number | null;
  overrideCurrency?: 'DZD' | 'USD';
  className?: string;
}) {
  const { t, lang } = useI18n();
  const { currency, settings } = useStore();

  if (amountDzd === null || !(amountDzd > 0)) {
    return <span className={className}>{t.price.onRequest}</span>;
  }

  const activeCurrency = overrideCurrency ?? currency;

  if (activeCurrency === 'USD') {
    const usdVal = convertDzdToUsd(amountDzd, settings.usdToDzdRate);
    return (
      <bdi dir="ltr" className={`inline-block whitespace-nowrap tabular-nums ${className}`}>
        ${usdVal.toFixed(2)}
      </bdi>
    );
  }

  const formattedNum = formatNumberSpace(Math.round(amountDzd));
  if (lang === 'ar') {
    return (
      <span
        dir="rtl"
        className={`inline-flex items-baseline gap-1 whitespace-nowrap tabular-nums ${className}`}
      >
        <bdi dir="ltr">{formattedNum}</bdi>
        <span>د.ج</span>
      </span>
    );
  }

  return (
    <bdi dir="ltr" className={`inline-block whitespace-nowrap tabular-nums ${className}`}>
      {formattedNum} DZD
    </bdi>
  );
}

/**
 * Renders "qty × price" without RTL bidi scrambling (e.g., "2 × $5.20" or "2 × 1 300 د.ج").
 */
export function QtyPriceLine({
  qty,
  unitDzd,
  shortOnRequest = false,
  className = '',
}: {
  qty: number;
  unitDzd: number | null;
  shortOnRequest?: boolean;
  className?: string;
}) {
  const { t } = useI18n();

  return (
    <span className={`inline-flex items-baseline gap-1 whitespace-nowrap ${className}`}>
      <bdi dir="ltr" className="tabular-nums">
        {qty} ×
      </bdi>
      {unitDzd === null || !(unitDzd > 0) ? (
        <span>{shortOnRequest ? t.price.onRequestShort : t.price.onRequest}</span>
      ) : (
        <PriceDisplay amountDzd={unitDzd} />
      )}
    </span>
  );
}
