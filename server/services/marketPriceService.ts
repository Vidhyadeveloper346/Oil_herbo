import { ENV, isMarketApiConfigured } from '../config/env.ts';
import { repo } from '../db/repository.ts';
import { MandiApiRecord, MandiQueryResult, MarketPriceRecord, ProductRecord } from '../types.ts';

interface AgmarknetRow {
  state?: string;
  district?: string;
  market?: string;
  commodity?: string;
  variety?: string;
  grade?: string;
  arrival_date?: string;
  min_price?: string | number;
  max_price?: string | number;
  modal_price?: string | number;
}

interface DataGovPayload {
  status?: string;
  message?: string;
  error?: string;
  total?: number;
  count?: number;
  records?: AgmarknetRow[];
}

export const DEFAULT_MANDI_RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070';
export const MANDI_SOURCE_NAME = 'Government of India OGD (AGMARKNET / data.gov.in)';
export const RAW_COMMODITY_DISCLAIMER =
  'Raw agricultural commodity mandi reference prices (INR per Quintal / 100 kg). These are NOT finished cooking oil retail or manufacturing prices.';

// Raw agricultural commodity aliases present in data.gov.in mandi dataset 9ef84268-d588-465a-a308-a864a43d0070.
// Do NOT confuse raw seeds/nuts/copra with finished edible oil selling prices.
const RAW_COMMODITY_ALIASES: Array<{ matchProduct: (p: ProductRecord) => boolean; aliases: string[] }> = [
  {
    matchProduct: (p) => p.slug === 'groundnut-oil' || p.commodityKeyword.toLowerCase().includes('groundnut'),
    aliases: ['groundnut'],
  },
  {
    matchProduct: (p) =>
      p.slug === 'sesame-oil' ||
      p.commodityKeyword.toLowerCase().includes('sesame') ||
      p.commodityKeyword.toLowerCase().includes('gingelly'),
    aliases: ['sesamum', 'sesame', 'gingelly', 'til'],
  },
  {
    matchProduct: (p) => p.slug === 'coconut-oil' || p.commodityKeyword.toLowerCase().includes('coconut'),
    aliases: ['copra', 'coconut'],
  },
  {
    matchProduct: (p) => p.slug === 'sunflower-oil' || p.commodityKeyword.toLowerCase().includes('sunflower'),
    aliases: ['sunflower'],
  },
  {
    matchProduct: (p) => p.slug === 'rice-bran-oil' || p.commodityKeyword.toLowerCase().includes('rice bran'),
    // Strict match so plain food grain "Rice" is never mistaken for rice bran oilseed material
    aliases: ['rice bran', 'ricebran'],
  },
  {
    matchProduct: (p) => p.slug === 'mustard-oil' || p.commodityKeyword.toLowerCase().includes('mustard'),
    aliases: ['mustard', 'rapeseed', 'toria'],
  },
];

const STALE_AFTER_HOURS = 36;
const REQUEST_TIMEOUT_MS = 12000;

function toNumber(v: string | number | undefined): number | null {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function cleanText(v: unknown): string {
  return typeof v === 'string' ? v.trim() : v === undefined || v === null ? '' : String(v).trim();
}

function sanitizeErrorMessage(raw: string): string {
  let msg = raw || 'Unknown error';
  if (ENV.DATA_GOV_IN_API_KEY) {
    msg = msg.split(ENV.DATA_GOV_IN_API_KEY).join('[REDACTED]');
  }
  msg = msg.replace(/api-key=[^&\s]+/gi, 'api-key=[REDACTED]');
  return msg.slice(0, 260);
}

function normalizeRow(row: AgmarknetRow): MandiApiRecord {
  return {
    state: cleanText(row.state),
    district: cleanText(row.district),
    market: cleanText(row.market),
    commodity: cleanText(row.commodity),
    variety: cleanText(row.variety),
    grade: cleanText(row.grade),
    arrivalDate: cleanText(row.arrival_date),
    minPriceInrPerQuintal: toNumber(row.min_price),
    maxPriceInrPerQuintal: toNumber(row.max_price),
    modalPriceInrPerQuintal: toNumber(row.modal_price),
    unit: 'INR / Quintal (100 kg)',
    priceType: 'raw_agricultural_commodity',
  };
}

function getResourceId(): string {
  return (ENV.DATA_GOV_IN_RESOURCE_ID || DEFAULT_MANDI_RESOURCE_ID).trim() || DEFAULT_MANDI_RESOURCE_ID;
}

export function evaluateFreshness(record: MarketPriceRecord): MarketPriceRecord {
  if (record.sourceType === 'manual' && record.pricePerLitreInr !== null) {
    return { ...record, status: 'manual' };
  }
  const hasApiPrice = record.rawPrice !== null || record.pricePerLitreInr !== null;
  if (record.sourceType === 'api' && hasApiPrice && record.lastFetchedAt) {
    const ageMs = Date.now() - new Date(record.lastFetchedAt).getTime();
    const ageHours = ageMs / (1000 * 60 * 60);
    if (ageHours > STALE_AFTER_HOURS) {
      return {
        ...record,
        status: 'stale',
        note: `Showing last verified raw agricultural commodity mandi price fetched ${Math.round(ageHours)} hours ago. Not a finished cooking oil price.`,
      };
    }
    return { ...record, status: 'live' };
  }
  return { ...record, status: 'unavailable' };
}

export async function fetchMandiRecords(options: {
  state?: string;
  commodity?: string;
  limit?: number;
} = {}): Promise<MandiQueryResult> {
  const resourceId = getResourceId();
  const state = (options.state ?? '').trim();
  const commodity = (options.commodity ?? '').trim();
  const limit = Math.min(500, Math.max(1, Math.floor(Number(options.limit) || 10)));
  const fetchedAt = new Date().toISOString();

  const baseResult: Omit<MandiQueryResult, 'ok' | 'httpStatus' | 'total' | 'count' | 'message' | 'error' | 'records'> = {
    configured: isMarketApiConfigured(),
    resourceId,
    sourceName: MANDI_SOURCE_NAME,
    priceType: 'raw_agricultural_commodity',
    disclaimer: RAW_COMMODITY_DISCLAIMER,
    query: { state, commodity, format: 'json', limit },
    fetchedAt,
  };

  if (!isMarketApiConfigured()) {
    return {
      ...baseResult,
      configured: false,
      ok: false,
      httpStatus: null,
      total: 0,
      count: 0,
      message:
        'DATA_GOV_IN_API_KEY is not configured on the server. No external API call was made and no prices were fabricated.',
      error: 'DATA_GOV_IN_API_KEY missing in server environment.',
      records: [],
    };
  }

  const endpoint = new URL(`https://api.data.gov.in/resource/${encodeURIComponent(resourceId)}`);
  endpoint.searchParams.set('api-key', ENV.DATA_GOV_IN_API_KEY);
  endpoint.searchParams.set('format', 'json');
  endpoint.searchParams.set('limit', String(limit));
  if (state) endpoint.searchParams.set('filters[state]', state);
  if (commodity) endpoint.searchParams.set('filters[commodity]', commodity);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(endpoint.toString(), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent': 'NATURORA-Server/1.0',
      },
      signal: controller.signal,
    });
    clearTimeout(timer);

    const rawText = await response.text();
    let payload: DataGovPayload | null = null;
    try {
      payload = rawText ? (JSON.parse(rawText) as DataGovPayload) : null;
    } catch {
      payload = null;
    }

    if (!response.ok) {
      const apiDetail = payload?.message || payload?.error || rawText.slice(0, 160) || `HTTP ${response.status}`;
      const statusHint =
        response.status === 401 || response.status === 403
          ? 'Verify that DATA_GOV_IN_API_KEY is valid and active on data.gov.in.'
          : response.status === 429
          ? 'Rate limit reached on data.gov.in. Please retry shortly.'
          : 'Upstream data.gov.in API returned an error.';
      return {
        ...baseResult,
        ok: false,
        httpStatus: response.status,
        total: 0,
        count: 0,
        message: `${statusHint} (${sanitizeErrorMessage(apiDetail)})`,
        error: `HTTP ${response.status}: ${sanitizeErrorMessage(apiDetail)}`,
        records: [],
      };
    }

    if (!payload || typeof payload !== 'object') {
      return {
        ...baseResult,
        ok: false,
        httpStatus: response.status,
        total: 0,
        count: 0,
        message: 'data.gov.in returned a non-JSON or empty response body.',
        error: 'Invalid JSON response from data.gov.in.',
        records: [],
      };
    }

    if (payload.status === 'error') {
      const apiErr = sanitizeErrorMessage(payload.message || payload.error || 'Unknown API error');
      return {
        ...baseResult,
        ok: false,
        httpStatus: response.status,
        total: 0,
        count: 0,
        message: `data.gov.in reported an error: ${apiErr}`,
        error: apiErr,
        records: [],
      };
    }

    const rows = Array.isArray(payload.records) ? payload.records.map(normalizeRow) : [];
    const total = Number.isFinite(Number(payload.total)) ? Number(payload.total) : rows.length;

    if (rows.length === 0) {
      const scope = [commodity || 'all commodities', state || 'all states'].join(' in ');
      return {
        ...baseResult,
        ok: true,
        httpStatus: response.status,
        total,
        count: 0,
        message: `Connected to data.gov.in successfully, but 0 records were returned for ${scope}. No prices were fabricated.`,
        error: null,
        records: [],
      };
    }

    return {
      ...baseResult,
      ok: true,
      httpStatus: response.status,
      total,
      count: rows.length,
      message: `Retrieved ${rows.length} raw agricultural commodity mandi record(s) from data.gov.in${
        state || commodity ? ` (${[commodity, state].filter(Boolean).join(', ')})` : ''
      }.`,
      error: null,
      records: rows,
    };
  } catch (err) {
    clearTimeout(timer);
    const isAbort = err instanceof Error && err.name === 'AbortError';
    const cleanErr = sanitizeErrorMessage(
      isAbort ? `Request timed out after ${REQUEST_TIMEOUT_MS / 1000}s.` : err instanceof Error ? err.message : 'Network error'
    );
    return {
      ...baseResult,
      ok: false,
      httpStatus: null,
      total: 0,
      count: 0,
      message: `Unable to reach data.gov.in API: ${cleanErr}`,
      error: cleanErr,
      records: [],
    };
  }
}

export async function fetchGroundnutTamilNaduMandiPrices(limit = 10): Promise<MandiQueryResult> {
  return fetchMandiRecords({
    state: 'Tamil Nadu',
    commodity: 'Groundnut',
    limit,
  });
}

function getAliasesForProduct(product: ProductRecord): string[] {
  const entry = RAW_COMMODITY_ALIASES.find((a) => a.matchProduct(product));
  return entry ? entry.aliases : [product.commodityKeyword.toLowerCase()];
}

function pickBestMandiRow(rows: MandiApiRecord[], product: ProductRecord): MandiApiRecord | null {
  const aliases = getAliasesForProduct(product);
  const matches = rows.filter((r) => {
    const name = r.commodity.toLowerCase();
    if (product.slug === 'coconut-oil' && name.includes('tender coconut')) {
      return false;
    }
    return aliases.some((alias) => name.includes(alias));
  });
  if (matches.length === 0) return null;

  const priced = matches.filter((r) => r.modalPriceInrPerQuintal !== null);
  if (priced.length === 0) return null;

  const tnRow = priced.find((r) => r.state.toLowerCase().includes('tamil'));
  return tnRow || priced[0];
}

export async function refreshMarketPricesFromApi(): Promise<{
  configured: boolean;
  fetchedCount: number;
  updatedProducts: string[];
  message: string;
  mandiTest: MandiQueryResult;
  prices: MarketPriceRecord[];
}> {
  const products = await repo.listProducts(true);
  const mandiTest = await fetchGroundnutTamilNaduMandiPrices(10);

  if (!mandiTest.configured) {
    const existing = await repo.listMarketPrices();
    return {
      configured: false,
      fetchedCount: 0,
      updatedProducts: [],
      message: mandiTest.message,
      mandiTest,
      prices: existing.map(evaluateFreshness),
    };
  }

  // First try Groundnut in Tamil Nadu (requirement #5), then pull a broader batch for other raw oilseed commodities.
  const broaderBatch = await fetchMandiRecords({ limit: 200 });
  const combinedRows: MandiApiRecord[] = [...mandiTest.records, ...broaderBatch.records];

  if (!mandiTest.ok && !broaderBatch.ok) {
    const all = await repo.listMarketPrices();
    for (const mp of all) {
      if (mp.sourceType === 'api' && (mp.rawPrice !== null || mp.pricePerLitreInr !== null)) {
        await repo.upsertMarketPrice(mp.productId, {
          commodityName: mp.commodityName,
          status: 'stale',
          note: `Live refresh failed (${mandiTest.error || broaderBatch.error || 'Network error'}). Displaying last verified raw commodity mandi price.`,
        });
      }
    }
    const refreshed = await repo.listMarketPrices();
    return {
      configured: true,
      fetchedCount: 0,
      updatedProducts: [],
      message: mandiTest.message,
      mandiTest,
      prices: refreshed.map(evaluateFreshness),
    };
  }

  const nowIso = new Date().toISOString();
  const updatedProducts: string[] = [];

  for (const product of products) {
    const existing = await repo.getMarketPriceByProductId(product.id);
    const matched = pickBestMandiRow(combinedRows, product);

    if (!matched || matched.modalPriceInrPerQuintal === null) {
      if (existing && (existing.rawPrice !== null || existing.pricePerLitreInr !== null) && existing.sourceType === 'api') {
        await repo.upsertMarketPrice(product.id, {
          commodityName: existing.commodityName || product.commodityKeyword,
          status: 'stale',
          note: `No fresh raw commodity record returned for "${product.name}" in the latest data.gov.in batch. Retaining last verified mandi quote.`,
        });
      } else if (!existing || existing.sourceType !== 'manual') {
        await repo.upsertMarketPrice(product.id, {
          commodityName: product.commodityKeyword,
          status: 'unavailable',
          pricePerLitreInr: null,
          rawPrice: null,
          rawUnit: '',
          minPrice: null,
          maxPrice: null,
          modalPrice: null,
          isRawCommodity: true,
          sourceName: MANDI_SOURCE_NAME,
          sourceType: 'none',
          lastFetchedAt: nowIso,
          note: `No live raw agricultural commodity quote returned for "${product.name}" in the latest data.gov.in batch.`,
        });
      }
      continue;
    }

    const marketLoc = [matched.market, matched.district].filter(Boolean).join(', ');
    const modalPrice = matched.modalPriceInrPerQuintal;

    // Store actual raw agricultural commodity mandi prices (INR / Quintal).
    // Do NOT invent or fabricate finished cooking oil per-litre prices from raw seed/nut quotes.
    await repo.upsertMarketPrice(product.id, {
      commodityName: matched.commodity || product.commodityKeyword,
      status: 'live',
      pricePerLitreInr: null,
      rawPrice: modalPrice,
      rawUnit: 'INR / Quintal (100 kg)',
      conversionFactorNote: 'Raw agricultural commodity mandi quote — NOT finished cooking oil price.',
      marketLocation: marketLoc || matched.state || 'India Wholesale Mandi',
      market: matched.market,
      district: matched.district,
      state: matched.state,
      variety: matched.variety,
      grade: matched.grade,
      minPrice: matched.minPriceInrPerQuintal,
      maxPrice: matched.maxPriceInrPerQuintal,
      modalPrice,
      isRawCommodity: true,
      sourceName: MANDI_SOURCE_NAME,
      sourceType: 'api',
      arrivalDate: matched.arrivalDate,
      lastFetchedAt: nowIso,
      lastVerifiedAt: nowIso,
      note: RAW_COMMODITY_DISCLAIMER,
    });

    if (!existing || existing.rawPrice !== modalPrice || existing.sourceType !== 'api') {
      await repo.appendPriceHistory({
        productId: product.id,
        productName: product.name,
        packageId: null,
        packageLabel: 'Raw commodity (1 Quintal)',
        priceType: 'market_api',
        previousPriceInr: existing?.rawPrice ?? existing?.pricePerLitreInr ?? null,
        newPriceInr: modalPrice,
        unit: 'INR / Quintal',
        source: `AGMARKNET · ${marketLoc || matched.state || 'India'}`,
        changedBy: 'market-api-sync',
      });
    }

    updatedProducts.push(product.name);
  }

  const all = await repo.listMarketPrices();
  return {
    configured: true,
    fetchedCount: combinedRows.length,
    updatedProducts,
    message:
      updatedProducts.length > 0
        ? `Retrieved Groundnut (Tamil Nadu): ${mandiTest.count} record(s); broader batch: ${broaderBatch.count} record(s). Updated ${updatedProducts.length} raw agricultural commodity reference(s).`
        : `Connected to data.gov.in (Groundnut/TN: ${mandiTest.count}, broader batch: ${broaderBatch.count}), but no matching raw oilseed commodity records were returned.`,
    mandiTest,
    prices: all.map(evaluateFreshness),
  };
}
