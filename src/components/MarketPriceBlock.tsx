import { useLanguage } from '../context/LanguageContext.tsx';
import { formatDateTime, formatInr } from '../services/api.ts';
import { MarketPrice } from '../types/index.ts';

interface MarketPriceBlockProps {
  marketPrice: MarketPrice | null;
  compact?: boolean;
}

export function MarketPriceBlock({ marketPrice, compact = false }: MarketPriceBlockProps) {
  const { t } = useLanguage();

  const isRawQuote = Boolean(marketPrice?.isRawCommodity && marketPrice.sourceType === 'api' && marketPrice.rawPrice !== null);

  if (
    !marketPrice ||
    marketPrice.status === 'unavailable' ||
    (!isRawQuote && marketPrice.pricePerLitreInr === null)
  ) {
    return (
      <div className={compact ? 'text-xs text-[#58655C] space-y-0.5' : 'text-sm text-[#58655C] space-y-1'}>
        <p className="font-medium text-[#58655C]">{t.product.marketRef}: Unavailable</p>
        {!compact && (
          <p className="text-xs leading-relaxed">
            {marketPrice?.note ||
              'Live mandi commodity feed not configured. No sample price is shown as live data.'}
          </p>
        )}
      </div>
    );
  }

  const label = isRawQuote
    ? marketPrice.status === 'stale'
      ? 'Raw Commodity Ref (Stale)'
      : 'Raw Commodity Ref (Live)'
    : marketPrice.status === 'live'
    ? t.product.liveLabel
    : marketPrice.status === 'stale'
    ? t.product.staleLabel
    : t.product.manualLabel;

  const toneClass =
    marketPrice.status === 'live'
      ? 'text-[#1A3C2A]'
      : marketPrice.status === 'stale'
      ? 'text-[#87621B]'
      : 'text-[#58655C]';

  const displayPrice = isRawQuote
    ? `${formatInr(marketPrice.rawPrice!)} / Quintal`
    : `${formatInr(marketPrice.pricePerLitreInr!)} / L`;

  const locationParts = [
    marketPrice.market || marketPrice.marketLocation,
    marketPrice.district && !marketPrice.marketLocation.toLowerCase().includes(marketPrice.district.toLowerCase())
      ? marketPrice.district
      : '',
    marketPrice.state,
  ].filter(Boolean);

  return (
    <div className={compact ? 'space-y-0.5 text-xs' : 'space-y-1.5 text-sm'}>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className={`font-medium ${toneClass}`}>{label}</span>
        <span aria-hidden="true" className="text-[#D2CCB8]">·</span>
        <span className="font-mono tabular-nums font-medium text-[#1F2922]">
          {displayPrice}
        </span>
      </div>
      {compact && isRawQuote && (
        <p className="text-[11px] text-[#758279]">
          Raw commodity ({marketPrice.commodityName}) — not cooking oil price
        </p>
      )}
      {!compact && (
        <div className="text-xs text-[#58655C] space-y-1 leading-relaxed">
          {isRawQuote && (
            <p className="font-medium text-[#87621B]">
              Raw agricultural commodity reference price ({marketPrice.commodityName}) — not finished cooking oil price.
            </p>
          )}
          <p>
            {locationParts.length > 0 ? locationParts.join(', ') : 'Market location unspecified'}
            {' · '}
            {marketPrice.sourceName}
          </p>
          {isRawQuote && (marketPrice.minPrice !== null || marketPrice.maxPrice !== null) && (
            <p className="font-mono tabular-nums">
              Range: {marketPrice.minPrice !== null ? formatInr(marketPrice.minPrice) : '—'} –{' '}
              {marketPrice.maxPrice !== null ? formatInr(marketPrice.maxPrice) : '—'} / Quintal
              {marketPrice.modalPrice !== null ? ` (Modal: ${formatInr(marketPrice.modalPrice)})` : ''}
            </p>
          )}
          <p className="font-mono tabular-nums">
            Updated: {formatDateTime(marketPrice.lastVerifiedAt || marketPrice.lastFetchedAt || marketPrice.updatedAt)}
            {marketPrice.arrivalDate ? ` · Arrival: ${marketPrice.arrivalDate}` : ''}
          </p>
          {!isRawQuote && marketPrice.conversionFactorNote && <p>{marketPrice.conversionFactorNote}</p>}
          {(marketPrice.status === 'stale' || marketPrice.status === 'manual') && marketPrice.note && (
            <p className="text-[#87621B]">{marketPrice.note}</p>
          )}
        </div>
      )}
    </div>
  );
}
