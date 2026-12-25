import type { CompanyItem, RepoMeta, TickerBCTC } from '@/types/bctc';
import type { ScreenerDataset } from '@/types/screener';
import type { ValuationDataset } from '@/types/valuation';

const RAW_BASE = (import.meta.env.VITE_DATA_BASE_URL as string | undefined)?.trim() || '/data';
export const DATA_BASE_URL = RAW_BASE.replace(/\/+$/, '');
const LOCAL_FALLBACK_BASE = '/data';

const COMPANIES_CACHE_KEY = 'vn-bctc-companies-v1';
const COMPANIES_CACHE_TS_KEY = 'vn-bctc-companies-ts-v1';
const RECENT_KEY = 'vn-bctc-recent-tickers-v1';
const MAX_CACHE_AGE_MS = 1000 * 60 * 60 * 6; // 6 hours

let companiesMemory: CompanyItem[] | null = null;
let metaMemory: RepoMeta | null = null;
let screenerMemory: ScreenerDataset | null = null;
let valuationMemory: ValuationDataset | null = null;
let activeBaseUrl: string | null = null;
const tickerMemory = new Map<string, TickerBCTC>();

function candidateBases(): string[] {
  if (activeBaseUrl && activeBaseUrl !== DATA_BASE_URL) {
    return [activeBaseUrl, DATA_BASE_URL];
  }
  if (DATA_BASE_URL !== LOCAL_FALLBACK_BASE) {
    return [DATA_BASE_URL, LOCAL_FALLBACK_BASE];
  }
  return [DATA_BASE_URL];
}

async function fetchJsonWithFallback<T>(
  relativePath: string,
  init?: RequestInit
): Promise<{ data: T; status: number; base: string }> {
  let lastStatus = 0;
  let lastError: unknown = null;

  for (const base of candidateBases()) {
    try {
      const res = await fetch(`${base}/${relativePath}`, init);
      lastStatus = res.status;
      if (!res.ok) continue;

      const text = await res.text();
      // Phòng trường hợp SPA fallback trả về index.html với HTTP 200
      if (text.trimStart().startsWith('<!doctype') || text.trimStart().startsWith('<html')) {
        lastStatus = 404;
        continue;
      }

      const data = JSON.parse(text) as T;
      activeBaseUrl = base;
      return { data, status: res.status, base };
    } catch (err) {
      lastError = err;
    }
  }

  if (lastStatus > 0) {
    throw new Error(`HTTP_${lastStatus}`);
  }
  throw lastError instanceof Error ? lastError : new Error('NETWORK_ERROR');
}

export async function fetchCompanies(forceRefresh = false): Promise<CompanyItem[]> {
  if (!forceRefresh && companiesMemory) return companiesMemory;

  if (!forceRefresh) {
    try {
      const ts = Number(sessionStorage.getItem(COMPANIES_CACHE_TS_KEY) || 0);
      const raw = sessionStorage.getItem(COMPANIES_CACHE_KEY);
      if (raw && Date.now() - ts < MAX_CACHE_AGE_MS) {
        const parsed = JSON.parse(raw) as CompanyItem[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          companiesMemory = parsed;
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
  }

  try {
    const { data } = await fetchJsonWithFallback<CompanyItem[]>('companies.json', {
      cache: forceRefresh ? 'reload' : 'default',
    });
    companiesMemory = data;
    try {
      sessionStorage.setItem(COMPANIES_CACHE_KEY, JSON.stringify(data));
      sessionStorage.setItem(COMPANIES_CACHE_TS_KEY, String(Date.now()));
    } catch {
      // ignore quota errors
    }
    return data;
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    const status = msg.startsWith('HTTP_') ? ` (HTTP ${msg.slice(5)})` : '';
    throw new Error(`Không tải được danh sách doanh nghiệp${status}`);
  }
}

export async function fetchRepoMeta(): Promise<RepoMeta | null> {
  if (metaMemory) return metaMemory;
  try {
    const { data } = await fetchJsonWithFallback<RepoMeta>('meta.json');
    metaMemory = data;
    return data;
  } catch {
    return null;
  }
}

export async function fetchValueScreener(forceRefresh = false): Promise<ScreenerDataset> {
  if (!forceRefresh && screenerMemory) return screenerMemory;
  try {
    const { data } = await fetchJsonWithFallback<ScreenerDataset>('value_screener.json', {
      cache: forceRefresh ? 'reload' : 'default',
    });
    screenerMemory = data;
    return data;
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    const status = msg.startsWith('HTTP_') ? ` (HTTP ${msg.slice(5)})` : '';
    throw new Error(`Không tải được dữ liệu lọc đầu tư giá trị${status}`);
  }
}

export async function fetchValuationData(forceRefresh = false): Promise<ValuationDataset> {
  if (!forceRefresh && valuationMemory) return valuationMemory;
  try {
    const { data } = await fetchJsonWithFallback<ValuationDataset>('valuation_data.json', {
      cache: forceRefresh ? 'reload' : 'default',
    });
    valuationMemory = data;
    return data;
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    const status = msg.startsWith('HTTP_') ? ` (HTTP ${msg.slice(5)})` : '';
    throw new Error(`Không tải được dữ liệu định giá cổ phiếu${status}`);
  }
}

export async function fetchTickerBCTC(symbol: string): Promise<TickerBCTC> {
  const ticker = symbol.toUpperCase().trim();
  const cached = tickerMemory.get(ticker);
  if (cached) return cached;

  try {
    const { data } = await fetchJsonWithFallback<TickerBCTC>(
      `tickers/${encodeURIComponent(ticker)}.json`
    );
    tickerMemory.set(ticker, data);
    return data;
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg === 'HTTP_404') {
      throw new Error(`NOT_FOUND:${ticker}`);
    }
    const suffix = msg.startsWith('HTTP_') ? ` (HTTP ${msg.slice(5)})` : '';
    throw new Error(`Không tải được dữ liệu ${ticker}${suffix}`);
  }
}

export function getRecentTickers(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string').slice(0, 10) : [];
  } catch {
    return [];
  }
}

export function pushRecentTicker(symbol: string): string[] {
  const ticker = symbol.toUpperCase().trim();
  const next = [ticker, ...getRecentTickers().filter((s) => s !== ticker)].slice(0, 10);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function getParquetDownloadUrl(): string {
  return `${activeBaseUrl || DATA_BASE_URL}/all_bctc.parquet`;
}
