import { useEffect, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { apiRequest, formatDateTime, formatInr } from '../services/api.ts';
import { MandiQueryResponse, MarketPrice, Product } from '../types/index.ts';

export function ProductsPage() {
  const { t } = useLanguage();
  const [products, setProducts] = useState<Product[]>([]);
  const [marketSummary, setMarketSummary] = useState<{
    apiConfigured: boolean;
    resourceId?: string;
    rawCommodityDisclaimer?: string;
    prices: MarketPrice[];
  } | null>(null);
  const [mandiData, setMandiData] = useState<MandiQueryResponse | null>(null);
  const [mandiState, setMandiState] = useState('Tamil Nadu');
  const [mandiCommodity, setMandiCommodity] = useState('Groundnut');
  const [mandiLoading, setMandiLoading] = useState(false);
  const [mandiError, setMandiError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [extraction, setExtraction] = useState<'all' | 'chekku' | 'modern'>('all');

  const fetchMandi = async (stateFilter = mandiState, commodityFilter = mandiCommodity) => {
    setMandiLoading(true);
    setMandiError('');
    try {
      const qs = new URLSearchParams({
        state: stateFilter,
        commodity: commodityFilter,
        limit: '10',
      });
      const res = await apiRequest<MandiQueryResponse>(`/api/market-prices/mandi?${qs.toString()}`);
      setMandiData(res);
    } catch (err) {
      setMandiError(err instanceof Error ? err.message : 'Unable to fetch mandi records.');
      setMandiData(null);
    } finally {
      setMandiLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest<{ products: Product[] }>('/api/products'),
      apiRequest<{
        apiConfigured: boolean;
        resourceId?: string;
        rawCommodityDisclaimer?: string;
        prices: MarketPrice[];
      }>('/api/market-prices'),
    ])
      .then(([prodRes, mktRes]) => {
        if (!active) return;
        setProducts(prodRes.products);
        setMarketSummary(mktRes);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load catalog.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    fetchMandi('Tamil Nadu', 'Groundnut');
    return () => {
      active = false;
    };
  }, []);

  const filtered = products.filter((p) => {
    const matchesSearch =
      !search.trim() ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.nameTa.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase());
    const matchesMethod =
      extraction === 'all' ||
      (extraction === 'chekku' && p.extractionMethod.toLowerCase().includes('chekku')) ||
      (extraction === 'modern' && p.extractionMethod.toLowerCase().includes('modern'));
    return matchesSearch && matchesMethod;
  });

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-2xl mb-10">
        <p className="text-xs tracking-[0.14em] uppercase text-[#87621B] font-medium mb-2">
          Catalog
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#1A3C2A] leading-tight">
          {t.pages.productsTitle}
        </h1>
        <p className="mt-3 text-base text-[#58655C] leading-relaxed">
          {t.pages.productsSubtitle}
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-8 mb-8 border-b border-[#E3DFD3]">
        <div className="relative w-full sm:max-w-xs">
          <Search className="w-4 h-4 text-[#758279] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.pages.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFFFFF] border border-[#D2CCB8] focus:border-[#1A3C2A] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F3F0E7] border border-[#E3DFD3] self-start">
          {[
            { id: 'all', label: t.pages.allOils },
            { id: 'chekku', label: t.pages.chekkuTab },
            { id: 'modern', label: t.pages.modernTab },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setExtraction(tab.id as 'all' | 'chekku' | 'modern')}
              className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                extraction === tab.id
                  ? 'bg-[#1A3C2A] text-[#FAF9F5]'
                  : 'text-[#3C4740] hover:text-[#1A3C2A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-[440px] bg-[#FFFFFF] border border-[#E3DFD3] animate-pulse" />
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="p-6 border border-[#DCABA6] bg-[#FDF4F3] text-sm text-[#7B2821]">{error}</div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="p-10 text-center bg-[#FFFFFF] border border-[#E3DFD3]">
          <p className="font-display text-2xl text-[#1A3C2A]">No matching cooking oils found</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setExtraction('all');
            }}
            className="mt-4 px-4 py-2 text-sm border border-[#1A3C2A] text-[#1A3C2A] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {/* Commodity Market Reference Summary Table */}
      {marketSummary && (
        <section className="mt-16 pt-12 border-t border-[#E3DFD3]">
          <div className="mb-6">
            <h2 className="font-display text-3xl font-semibold text-[#1A3C2A]">
              {t.pages.marketSheetTitle}
            </h2>
            <p className="mt-2 text-sm text-[#58655C] max-w-3xl">
              {marketSummary.apiConfigured
                ? 'Source: Government of India Open Government Data (AGMARKNET / data.gov.in). Live API entries show raw agricultural commodity mandi prices (INR per Quintal) — not finished cooking oil prices. NATURORA selling prices are always managed independently.'
                : 'Live data.gov.in API credentials (DATA_GOV_IN_API_KEY) are not configured on this server. Until configured or manually verified by an administrator, market reference values are honestly displayed as Unavailable — no sample figures are shown as live prices.'}
            </p>
          </div>

          <div className="overflow-x-auto bg-[#FFFFFF] border border-[#E3DFD3]">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E3DFD3] bg-[#F3F0E7] text-xs text-[#3C4740]">
                  <th className="py-3 px-4 font-semibold">Product</th>
                  <th className="py-3 px-4 font-semibold">Commodity</th>
                  <th className="py-3 px-4 font-semibold">Reference Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Reference Price</th>
                  <th className="py-3 px-4 font-semibold">Market / District</th>
                  <th className="py-3 px-4 font-semibold">Arrival / Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3DFD3]">
                {marketSummary.prices.map((row) => {
                  const isRaw = Boolean(row.isRawCommodity && row.sourceType === 'api' && row.rawPrice !== null);
                  const locationText = [
                    row.market || row.marketLocation,
                    row.district && !row.marketLocation.toLowerCase().includes(row.district.toLowerCase())
                      ? row.district
                      : '',
                    row.state,
                  ]
                    .filter(Boolean)
                    .join(', ');
                  return (
                    <tr key={row.id} className="hover:bg-[#FAF9F5]">
                      <td className="py-3 px-4 font-medium text-[#1F2922]">{row.productName || row.commodityName}</td>
                      <td className="py-3 px-4 text-xs text-[#58655C]">
                        {row.commodityName}
                        {isRaw && <span className="block text-[11px] text-[#87621B]">Raw commodity</span>}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {isRaw
                          ? row.status === 'stale'
                            ? 'Raw Ref (Stale)'
                            : 'Raw Ref (Live)'
                          : row.status === 'live'
                          ? t.product.liveLabel
                          : row.status === 'stale'
                          ? t.product.staleLabel
                          : row.status === 'manual'
                          ? t.product.manualLabel
                          : 'Unavailable'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        {isRaw
                          ? `${formatInr(row.rawPrice!)} / Quintal`
                          : row.pricePerLitreInr !== null
                          ? `${formatInr(row.pricePerLitreInr)} / L`
                          : '—'}
                      </td>
                      <td className="py-3 px-4 text-[#58655C]">{locationText || '—'}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#58655C] whitespace-nowrap">
                        {row.arrivalDate || formatDateTime(row.lastVerifiedAt || row.lastFetchedAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Live data.gov.in Mandi Raw Commodity Records */}
      <section className="mt-12 pt-10 border-t border-[#E3DFD3]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
          <div>
            <p className="text-xs tracking-[0.14em] uppercase text-[#87621B] font-medium mb-1">
              Government of India · data.gov.in
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1A3C2A]">
              Mandi Raw Commodity Reference Quotes
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-[#58655C] max-w-3xl">
              <strong className="text-[#87621B]">Important:</strong> These are{' '}
              <strong>raw agricultural commodity reference prices</strong> (INR per Quintal / 100 kg),{' '}
              <strong>not finished cooking oil prices</strong>. Data is fetched through the NATURORA backend server from
              dataset <span className="font-mono">{mandiData?.resourceId || '9ef84268-d588-465a-a308-a864a43d0070'}</span>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              aria-label="Mandi state filter"
              value={mandiState}
              onChange={(e) => {
                setMandiState(e.target.value);
                fetchMandi(e.target.value, mandiCommodity);
              }}
              className="px-3 py-2 text-xs bg-[#FFFFFF] border border-[#D2CCB8]"
            >
              <option value="Tamil Nadu">Tamil Nadu</option>
              <option value="Karnataka">Karnataka</option>
              <option value="Andhra Pradesh">Andhra Pradesh</option>
              <option value="Gujarat">Gujarat</option>
              <option value="">All States</option>
            </select>
            <select
              aria-label="Mandi commodity filter"
              value={mandiCommodity}
              onChange={(e) => {
                setMandiCommodity(e.target.value);
                fetchMandi(mandiState, e.target.value);
              }}
              className="px-3 py-2 text-xs bg-[#FFFFFF] border border-[#D2CCB8]"
            >
              <option value="Groundnut">Groundnut</option>
              <option value="Sesamum(Sesame,Gingelly,Til)">Sesamum / Gingelly</option>
              <option value="Coconut">Coconut</option>
              <option value="Copra">Copra</option>
              <option value="Sunflower">Sunflower</option>
              <option value="Mustard">Mustard</option>
            </select>
            <button
              type="button"
              disabled={mandiLoading}
              onClick={() => fetchMandi(mandiState, mandiCommodity)}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#1A3C2A] text-[#FAF9F5] text-xs font-medium cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${mandiLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {mandiLoading && (
          <div className="bg-[#FFFFFF] border border-[#E3DFD3] p-6 text-sm text-[#58655C]">
            Fetching mandi records via backend server…
          </div>
        )}

        {!mandiLoading && mandiError && (
          <div className="bg-[#FDF4F3] border border-[#DCABA6] p-5 text-sm text-[#7B2821]">
            {mandiError}
          </div>
        )}

        {!mandiLoading && !mandiError && mandiData && mandiData.records.length === 0 && (
          <div className="bg-[#FBF4E4] border border-[#E3D1A3] p-5 text-sm text-[#87621B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="font-medium">
                {!mandiData.configured
                  ? 'Live Mandi API Key Not Configured'
                  : !mandiData.ok
                  ? 'Mandi API Request Unavailable'
                  : 'No Matching Mandi Records Returned'}
              </p>
              <p className="text-xs leading-relaxed text-[#58655C]">{mandiData.message}</p>
            </div>
            {mandiData.configured && mandiData.ok && mandiState && (
              <button
                type="button"
                onClick={() => {
                  setMandiState('');
                  fetchMandi('', mandiCommodity);
                }}
                className="px-3 py-2 bg-[#1A3C2A] text-[#FAF9F5] text-xs font-medium whitespace-nowrap cursor-pointer self-start sm:self-center"
              >
                Check All States
              </button>
            )}
          </div>
        )}

        {!mandiLoading && !mandiError && mandiData && mandiData.records.length > 0 && (
          <div className="overflow-x-auto bg-[#FFFFFF] border border-[#E3DFD3]">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E3DFD3] bg-[#F3F0E7] text-xs text-[#3C4740]">
                  <th className="py-3 px-4 font-semibold">Commodity</th>
                  <th className="py-3 px-4 font-semibold">Market</th>
                  <th className="py-3 px-4 font-semibold">District</th>
                  <th className="py-3 px-4 font-semibold">State</th>
                  <th className="py-3 px-4 font-semibold text-right">Min (₹/Q)</th>
                  <th className="py-3 px-4 font-semibold text-right">Max (₹/Q)</th>
                  <th className="py-3 px-4 font-semibold text-right">Modal (₹/Q)</th>
                  <th className="py-3 px-4 font-semibold">Arrival Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3DFD3]">
                {mandiData.records.map((rec, idx) => (
                  <tr key={`${rec.market}-${rec.district}-${rec.commodity}-${rec.arrivalDate}-${idx}`} className="hover:bg-[#FAF9F5]">
                    <td className="py-3 px-4 font-medium text-[#1F2922]">
                      {rec.commodity || '—'}
                      {rec.variety && <span className="block text-[11px] text-[#758279]">{rec.variety}</span>}
                    </td>
                    <td className="py-3 px-4 text-[#3C4740]">{rec.market || '—'}</td>
                    <td className="py-3 px-4 text-[#58655C]">{rec.district || '—'}</td>
                    <td className="py-3 px-4 text-[#58655C]">{rec.state || '—'}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      {rec.minPriceInrPerQuintal !== null ? formatInr(rec.minPriceInrPerQuintal) : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      {rec.maxPriceInrPerQuintal !== null ? formatInr(rec.maxPriceInrPerQuintal) : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-[#1A3C2A] whitespace-nowrap">
                      {rec.modalPriceInrPerQuintal !== null ? formatInr(rec.modalPriceInrPerQuintal) : '—'}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#58655C] whitespace-nowrap">
                      {rec.arrivalDate || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
